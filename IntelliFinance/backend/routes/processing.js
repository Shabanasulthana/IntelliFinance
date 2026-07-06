import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import Document from '../models/Document.js';
import { parseExcelFile, parseCSVFile, validateData, processFinancialData } from '../utils/fileProcessor.js';
import ragService from '../services/ragService.js';
import forecastService from '../services/forecastService.js';
import aggregationService from '../services/aggregationService.js';
import FinancialAnalysisService from '../services/financialAnalysisService.js';

const router = express.Router();

// Filter and keep only important columns
function filterImportantColumns(data, columns) {
  // Define important column patterns
  const importantPatterns = {
    temporal: ['day', 'month', 'year', 'date', 'time'],
    location: ['location', 'city', 'state', 'country', 'region'],
    financial: ['revenue', 'expenses', 'expense', 'profit', 'sales', 'income', 'cost'],
    calculation: ['units', 'quantity', 'qty', 'price', 'amount', 'units sold', 'unit price']
  };

  const filteredColumns = [];
  const colsToKeep = new Set();

  // Check each column
  columns.forEach(col => {
    const colLower = col.toLowerCase();

    // Check if column matches important patterns
    for (const [category, patterns] of Object.entries(importantPatterns)) {
      if (patterns.some(pattern => colLower.includes(pattern))) {
        filteredColumns.push(col);
        colsToKeep.add(col);
        break;
      }
    }
  });

  // If no financial metrics found, keep units/price for calculation
  const hasFinancial = filteredColumns.some(col =>
    ['revenue', 'expenses', 'expense', 'profit', 'sales', 'income', 'cost'].some(f => col.toLowerCase().includes(f))
  );

  if (!hasFinancial) {
    columns.forEach(col => {
      const colLower = col.toLowerCase();
      if ((colLower.includes('unit') || colLower.includes('price') || colLower.includes('qty') || colLower.includes('quantity')) && !colsToKeep.has(col)) {
        filteredColumns.push(col);
        colsToKeep.add(col);
      }
    });
  }

  // Filter data to keep only selected columns
  const filteredData = data.map(row => {
    const newRow = {};
    filteredColumns.forEach(col => {
      newRow[col] = row[col];
    });
    return newRow;
  });

  return { filteredData, filteredColumns };
}

router.post('/validate/:documentId', verifyAuth, async (req, res) => {
  try {
    const document = await Document.findById(req.params.documentId);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.userId.toString() !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    let data, columns;

    if (document.documentType === 'excel') {
      const parsed = parseExcelFile(document.filePath);
      data = Object.values(parsed.data).flat();
      columns = parsed.columns;
    } else if (document.documentType === 'csv') {
      const parsed = parseCSVFile(document.filePath);
      data = parsed.data;
      columns = parsed.columns;
    } else {
      return res.status(400).json({ error: 'Unsupported document type' });
    }

    const validation = validateData(data, columns);

    document.metadata.columns = columns;
    document.metadata.rowCount = data.length;
    document.metadata.validationErrors = validation.errors;
    document.metadata.validationWarnings = validation.warnings;

    if (validation.isValid) {
      document.status = 'processing';
      document.processingStartedAt = new Date();
    } else {
      document.status = 'failed';
      document.errorMessage = validation.errors.join(', ');
    }

    await document.save();

    res.json({
      success: true,
      validation,
      metadata: document.metadata,
      status: document.status
    });
  } catch (error) {
    console.error('Validation error:', error);
    res.status(500).json({ error: error.message });
  }
});

const createChunks = (data, chunkSize = 50) => {
  const chunks = [];
  if (!data || data.length === 0) return chunks;

  const columns = Object.keys(data[0]);

  for (let i = 0; i < data.length; i += chunkSize) {
    const chunk = data.slice(i, i + chunkSize);

    // Format chunk as readable table
    let chunkText = `Financial Data (Rows ${i + 1}-${Math.min(i + chunkSize, data.length)}):\n\n`;
    chunkText += columns.join('\t') + '\n';
    chunkText += '='.repeat(columns.length * 15) + '\n';

    chunk.forEach(row => {
      const values = columns.map(col => {
        const val = row[col];
        if (typeof val === 'number') {
          return val.toLocaleString('en-IN'); // Indian number format (1,00,000)
        }
        return String(val);
      });
      chunkText += values.join('\t') + '\n';
    });

    chunks.push({
      index: Math.floor(i / chunkSize),
      text: chunkText
    });
  }
  return chunks;
};

router.post('/process/:documentId', verifyAuth, async (req, res) => {
  try {
    const document = await Document.findById(req.params.documentId);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    console.log('Processing document:', document._id, 'Type:', document.documentType);

    let data, columns;

    try {
      if (document.documentType === 'excel') {
        const parsed = parseExcelFile(document.filePath);
        data = Object.values(parsed.data).flat();
        columns = parsed.columns;
      } else if (document.documentType === 'csv') {
        const parsed = parseCSVFile(document.filePath);
        data = parsed.data;
        columns = parsed.columns;
      } else {
        return res.status(400).json({ error: 'Unsupported document type' });
      }
    } catch (parseError) {
      console.error('File parsing error:', parseError);
      document.status = 'failed';
      document.errorMessage = `Failed to parse file: ${parseError.message}`;
      await document.save();
      return res.status(400).json({ error: parseError.message });
    }

    console.log('File parsed. Columns:', columns);
    console.log('Data rows:', data.length);
    console.log('Columns array length:', columns ? columns.length : 0);

    // Filter columns to keep only important ones
    const { filteredData, filteredColumns } = filterImportantColumns(data, columns);

    console.log('Original columns:', columns);
    console.log('Filtered columns:', filteredColumns);
    console.log('Removed columns count:', columns.length - filteredColumns.length);

    // Save filtered columns to metadata
    document.metadata.columns = filteredColumns || [];
    document.metadata.rowCount = filteredData.length || 0;
    document.metadata.originalColumns = columns;

    console.log('Metadata columns after filtering:', document.metadata.columns);
    console.log('Metadata rowCount after filtering:', document.metadata.rowCount);

    const processedData = processFinancialData(filteredData);

    // Detect financial columns and enhance data with derived metrics
    const financialColumns = aggregationService.detectFinancialColumns(filteredColumns);
    const enhancedData = aggregationService.calculateDerivedMetrics(processedData, financialColumns);

    console.log('Processing complete:', {
      originalColumnsCount: columns.length,
      filteredColumnsCount: filteredColumns.length,
      financialColumnsDetected: Object.keys(financialColumns).length,
      detectedColumns: financialColumns,
      dataRows: enhancedData.length
    });

    // Store both original and processed data
    document.processedData = enhancedData;
    document.metadata.financialColumns = financialColumns;
    document.metadata.originalColumns = columns;
    document.metadata.filteredColumns = filteredColumns;
    document.status = 'completed';
    document.processingCompletedAt = new Date();

    try {
      const summary = await ragService.generateFinancialInsights(
        enhancedData.slice(0, 100),
        document.documentType
      );
      document.aiSummary = summary;
    } catch (summaryError) {
      console.warn('Failed to generate AI summary:', summaryError.message);
      document.aiSummary = 'Could not generate summary';
    }

    try {
      const chunks = createChunks(enhancedData);
      const embeddings = await ragService.storeVectorEmbeddings(document._id, chunks);
      document.vectorEmbeddings = embeddings;
    } catch (embeddingError) {
      console.warn('Failed to store embeddings:', embeddingError.message);
      document.vectorEmbeddings = [];
    }

    await document.save();

    console.log('Document saved. Verifying metadata:');
    const savedDoc = await Document.findById(document._id);
    console.log('Saved document metadata.columns:', savedDoc.metadata.columns);
    console.log('Saved document metadata.rowCount:', savedDoc.metadata.rowCount);

    res.json({
      success: true,
      message: 'Document processed successfully',
      rowsProcessed: enhancedData.length,
      summary: document.aiSummary,
      status: document.status,
      financialColumns,
      metadata: {
        columns: document.metadata.columns,
        rowCount: document.metadata.rowCount
      }
    });
  } catch (error) {
    console.error('Processing error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/forecast/:documentId', verifyAuth, async (req, res) => {
  try {
    const { valueKey, periods = 12 } = req.body;
    const document = await Document.findById(req.params.documentId);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (!document.processedData || document.processedData.length === 0) {
      return res.status(400).json({ error: 'Data not processed yet' });
    }

    const forecastResult = forecastService.predictFutureValues(
      document.processedData,
      valueKey,
      parseInt(periods)
    );

    document.forecastData = forecastResult;
    await document.save();

    res.json({
      success: true,
      forecast: forecastResult
    });
  } catch (error) {
    console.error('Forecasting error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/analytics/:documentId', verifyAuth, async (req, res) => {
  try {
    const document = await Document.findById(req.params.documentId);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (!document.processedData || document.processedData.length === 0) {
      return res.status(400).json({ error: 'Data not processed yet' });
    }

    const columns = document.metadata.columns || [];
    const analytics = {};

    console.log('Analyzing columns:', columns, 'Data rows:', document.processedData.length);

    columns.forEach(col => {
      try {
        const metrics = forecastService.generateFinancialMetrics(document.processedData, col);
        if (metrics && Object.keys(metrics).length > 0) {
          analytics[col] = {
            metrics,
            trend: forecastService.calculateTrend(document.processedData, col),
            volatility: forecastService.calculateVolatility(document.processedData, col),
            anomalies: forecastService.identifyAnomalies(document.processedData, col)
          };
        }
      } catch (e) {
        console.log(`Could not analyze column ${col}:`, e.message);
      }
    });

    console.log('Analytics computed for columns:', Object.keys(analytics).length);

    res.json({
      success: true,
      analytics
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/rag-query/:documentId', verifyAuth, async (req, res) => {
  try {
    const { query } = req.body;
    const document = await Document.findById(req.params.documentId);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (!document.vectorEmbeddings || document.vectorEmbeddings.length === 0) {
      return res.status(400).json({ error: 'Document embeddings not available' });
    }

    const response = await ragService.queryWithRAG(query, {
      embeddings: document.vectorEmbeddings
    });

    res.json({
      success: true,
      query,
      response
    });
  } catch (error) {
    console.error('RAG query error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/dashboard-kpis/:documentId', verifyAuth, async (req, res) => {
  try {
    console.log('=== KPI REQUEST ===');
    console.log('Document ID:', req.params.documentId);

    const document = await Document.findById(req.params.documentId);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    console.log('Document found. Status:', document.status);
    console.log('Has processedData:', !!document.processedData);
    console.log('ProcessedData length:', document.processedData?.length || 0);

    if (!document.processedData || document.processedData.length === 0) {
      console.log('No processed data available');
      return res.status(400).json({
        error: 'Data not processed yet',
        status: document.status,
        message: 'Please wait for the file to finish processing'
      });
    }

    const columns = document.metadata.columns || [];
    let financialColumns = document.metadata.financialColumns;

    console.log('Columns:', columns);
    console.log('Financial columns from metadata:', financialColumns);

    // If financial columns not detected during processing, detect now
    if (!financialColumns || typeof financialColumns !== 'object' || Object.keys(financialColumns).length === 0) {
      console.log('Detecting financial columns now...');
      financialColumns = aggregationService.detectFinancialColumns(columns);
      console.log('Detected:', financialColumns);
    }

    const kpis = aggregationService.generateDashboardKPIs(document.processedData, financialColumns);

    console.log('Generated KPIs:', {
      totalRecords: kpis.totalRecords,
      totalRevenue: kpis.metrics?.totalRevenue,
      totalExpenses: kpis.metrics?.totalExpenses,
      totalProfit: kpis.metrics?.totalProfit
    });

    res.json({
      success: true,
      kpis,
      financialColumns
    });
  } catch (error) {
    console.error('Dashboard KPIs error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/time-series/:documentId', verifyAuth, async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    const document = await Document.findById(req.params.documentId);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (!document.processedData || document.processedData.length === 0) {
      return res.status(400).json({ error: 'Data not processed yet' });
    }

    const columns = document.metadata.columns || [];
    let financialColumns = document.metadata.financialColumns;

    // If financial columns not detected during processing, detect now
    if (!financialColumns || typeof financialColumns !== 'object' || Object.keys(financialColumns).length === 0) {
      financialColumns = aggregationService.detectFinancialColumns(columns);
    }

    // Try to find a date column first
    let dateColumn = aggregationService.detectDateColumn(document.processedData, columns);

    // If no date column, try to find any dimension column (non-numeric, non-financial)
    if (!dateColumn) {
      const financialColumnNames = Object.values(financialColumns).filter(Boolean);

      for (const col of columns) {
        // Skip if it's a financial column
        if (financialColumnNames.includes(col)) {
          continue;
        }

        // Check if this column has text/non-numeric values
        let hasNonNumeric = false;
        for (const row of document.processedData.slice(0, 10)) {
          const val = String(row[col]).trim();
          if (val && isNaN(parseFloat(val))) {
            hasNonNumeric = true;
            break;
          }
        }

        if (hasNonNumeric) {
          dateColumn = col;
          break;
        }
      }
    }

    if (!dateColumn) {
      // Return empty but valid response
      return res.json({
        success: true,
        timeSeries: null,
        message: 'No date/dimension column found for time series'
      });
    }

    const timeSeries = aggregationService.aggregateByTime(
      document.processedData,
      dateColumn,
      financialColumns,
      period
    );

    res.json({
      success: true,
      timeSeries,
      dateColumn,
      period
    });
  } catch (error) {
    console.error('Time series error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/location-analysis/:documentId', verifyAuth, async (req, res) => {
  try {
    const document = await Document.findById(req.params.documentId);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (!document.processedData || document.processedData.length === 0) {
      return res.status(400).json({ error: 'Data not processed yet' });
    }

    const columns = document.metadata.columns || [];
    let financialColumns = document.metadata.financialColumns;

    // If financial columns not detected during processing, detect now
    if (!financialColumns || typeof financialColumns !== 'object' || Object.keys(financialColumns).length === 0) {
      financialColumns = aggregationService.detectFinancialColumns(columns);
    }

    // Look for location column
    let locationColumn = columns.find(col =>
      col.toLowerCase().includes('location') ||
      col.toLowerCase().includes('region') ||
      col.toLowerCase().includes('city') ||
      col.toLowerCase().includes('country') ||
      col.toLowerCase().includes('state') ||
      col.toLowerCase().includes('area') ||
      col.toLowerCase().includes('branch')
    );

    // If no location column found, return empty response
    if (!locationColumn) {
      return res.json({
        success: true,
        locationAnalysis: null,
        message: 'No location column detected in the data'
      });
    }

    const locationAnalysis = aggregationService.aggregateByLocation(
      document.processedData,
      locationColumn,
      financialColumns
    );

    res.json({
      success: true,
      locationAnalysis,
      locationColumn
    });
  } catch (error) {
    console.error('Location analysis error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/financial-analysis/:documentId', verifyAuth, async (req, res) => {
  try {
    const document = await Document.findById(req.params.documentId);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    let data, columns;

    if (document.documentType === 'excel') {
      const parsed = parseExcelFile(document.filePath);
      data = Object.values(parsed.data).flat();
      columns = parsed.columns;
    } else if (document.documentType === 'csv') {
      const parsed = parseCSVFile(document.filePath);
      data = parsed.data;
      columns = parsed.columns;
    } else {
      return res.status(400).json({ error: 'Unsupported document type' });
    }

    // Ensure data is properly formatted
    if (!data || data.length === 0) {
      return res.status(400).json({
        error: 'No data found in file',
        availableColumns: columns
      });
    }

    // Analyze the financial data
    console.log('About to analyze. Data rows:', data.length);
    console.log('Available columns:', columns);
    if (data.length > 0) console.log('Sample row data:', data[0]);
    const analysis = FinancialAnalysisService.analyzeDataset(data, columns);
    console.log('Analysis result:', analysis);

    if (!analysis.success) {
      console.error('Financial analysis failed:', analysis);
      return res.status(400).json({
        success: false,
        error: analysis.error,
        mapping: analysis.mapping,
        availableColumns: columns,
        debug: {
          dataRows: data.length,
          totalColumns: columns.length,
          columns: columns,
          firstRow: data[0],
          mappingDetails: analysis.mapping
        }
      });
    }

    // Log successful analysis
    console.log('Financial analysis successful');
    console.log('Detected columns:', analysis.financialColumns);
    console.log('First aggregated item:', analysis.aggregatedData[0]);

    res.json({
      success: true,
      analysis: {
        financialColumns: analysis.financialColumns,
        selectedCategory: analysis.selectedCategory,
        aggregatedData: analysis.aggregatedData,
        summary: analysis.summary,
        categoryOptions: [analysis.selectedCategory]
      }
    });
  } catch (error) {
    console.error('Financial analysis error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
