import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import Document from '../models/Document.js';
import enhancedRagService from '../services/enhancedRagService.js';

const router = express.Router();

const conversationHistory = new Map();

// Format financial data into a readable summary for the AI
function formatFinancialData(data) {
  if (!data || data.length === 0) return 'No data available';

  // Create a formatted table-like string
  let formatted = 'FINANCIAL DATA SUMMARY:\n\n';

  // Extract column names from first row
  const columns = Object.keys(data[0]);

  // Add column headers
  formatted += columns.join('\t') + '\n';
  formatted += '='.repeat(columns.length * 15) + '\n';

  // Add data rows
  data.forEach(row => {
    const values = columns.map(col => {
      const val = row[col];
      if (typeof val === 'number') {
        return val.toLocaleString();
      }
      return String(val);
    });
    formatted += values.join('\t') + '\n';
  });

  // Add summary statistics
  formatted += '\n\nDATA STATISTICS:\n';
  formatted += `Total Records: ${data.length}\n`;
  formatted += `Columns: ${columns.join(', ')}\n`;

  // Find numeric columns and add min/max
  columns.forEach(col => {
    const values = data.map(row => row[col]).filter(v => typeof v === 'number');
    if (values.length > 0) {
      const min = Math.min(...values);
      const max = Math.max(...values);
      const sum = values.reduce((a, b) => a + b, 0);
      const avg = sum / values.length;
      formatted += `${col}: Min=${min.toLocaleString()}, Max=${max.toLocaleString()}, Avg=${avg.toFixed(0).toLocaleString()}, Total=${sum.toLocaleString()}\n`;
    }
  });

  return formatted;
}

router.post('/message', verifyAuth, async (req, res) => {
  try {
    const { message, documentId } = req.body;
    const userId = req.userId;

    if (!message) {
      return res.status(400).json({ error: 'Message required' });
    }

    const conversationKey = `${userId}-${documentId || 'general'}`;

    if (!conversationHistory.has(conversationKey)) {
      conversationHistory.set(conversationKey, []);
    }

    const history = conversationHistory.get(conversationKey);
    history.push({ role: 'user', content: message });

    let response;

    console.log('Chat request - documentId:', documentId);

    if (documentId) {
      // Document-specific query with retrieval-augmented generation
      const document = await Document.findById(documentId);

      if (!document) {
        return res.status(404).json({ error: 'Document not found' });
      }

      console.log('Document has processedData:', !!document.processedData, 'length:', document.processedData?.length);

      if (document.processedData && document.processedData.length > 0) {
        // Use enhanced RAG with processed data
        console.log('Using Enhanced RAG with processedData');
        const formattedData = formatFinancialData(document.processedData);
        console.log('Formatted data length:', formattedData.length);

        // Use enhanced RAG service for intelligent analysis
        response = await enhancedRagService.processQuery(message, [{ text: formattedData }]);
      } else if (document.aiSummary) {
        // Fallback: use AI summary
        console.log('No processedData, using aiSummary');
        response = await enhancedRagService.processQuery(message, [{ text: document.aiSummary }]);
      } else {
        response = 'Document data not available for analysis. Please ensure the document has been processed.';
      }
    } else {
      // General knowledge question (no document context)
      response = 'Please upload and select a document to analyze financial data.';
    }

    console.log('Chat response:', response);

    history.push({ role: 'assistant', content: response });

    // Keep last 20 messages
    if (history.length > 20) {
      history.splice(0, 2);
    }

    res.json({
      success: true,
      message: response,
      conversationLength: history.length
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/conversation/:documentId', verifyAuth, async (req, res) => {
  try {
    const conversationKey = `${req.userId}-${req.params.documentId}`;
    const history = conversationHistory.get(conversationKey) || [];

    res.json({
      success: true,
      conversation: history
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/conversation/:documentId', verifyAuth, async (req, res) => {
  try {
    const conversationKey = `${req.userId}-${req.params.documentId}`;
    conversationHistory.delete(conversationKey);

    res.json({
      success: true,
      message: 'Conversation cleared'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/generate-report/:documentId', verifyAuth, async (req, res) => {
  try {
    const { format = 'pdf', includeForecasts = true, includeCharts = true } = req.body;
    const document = await Document.findById(req.params.documentId);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.userId.toString() !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const reportContent = await generateReportContent(document, {
      includeForecasts,
      includeCharts
    });

    let reportData;
    if (format === 'pdf') {
      reportData = await generatePDFReport(reportContent, document);
    } else if (format === 'ppt') {
      reportData = await generatePPTReport(reportContent, document);
    } else {
      reportData = await generateHTMLReport(reportContent, document);
    }

    res.json({
      success: true,
      message: 'Report generated successfully',
      format,
      reportUrl: reportData.url,
      downloadName: reportData.filename
    });
  } catch (error) {
    console.error('Report generation error:', error);
    res.status(500).json({ error: error.message });
  }
});

async function generateReportContent(document, options) {
  const content = {
    title: `Financial Analysis Report - ${document.originalName}`,
    generatedAt: new Date().toISOString(),
    sections: []
  };

  content.sections.push({
    type: 'executive-summary',
    title: 'Executive Summary',
    data: document.aiSummary || 'No summary available'
  });

  if (document.processedData && document.processedData.length > 0) {
    content.sections.push({
      type: 'data-overview',
      title: 'Data Overview',
      data: {
        rows: document.processedData.length,
        columns: document.metadata.columns || []
      }
    });
  }

  if (options.includeForecasts && document.forecastData) {
    content.sections.push({
      type: 'forecast',
      title: 'Financial Forecasts',
      data: document.forecastData
    });
  }

  content.sections.push({
    type: 'metadata',
    title: 'Document Information',
    data: {
      filename: document.originalName,
      uploadedAt: document.uploadedAt,
      documentType: document.documentType,
      fileSize: document.fileSize
    }
  });

  return content;
}

async function generatePDFReport(reportContent, document) {
  let htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        h1 { color: #1f2937; }
        h2 { color: #374151; margin-top: 30px; border-bottom: 2px solid #3b82f6; padding-bottom: 10px; }
        p { line-height: 1.6; color: #4b5563; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th, td { border: 1px solid #e5e7eb; padding: 12px; text-align: left; }
        th { background-color: #f3f4f6; }
        .metadata { background-color: #f9fafb; padding: 15px; border-left: 4px solid #3b82f6; margin: 20px 0; }
      </style>
    </head>
    <body>
      <h1>${reportContent.title}</h1>
      <p><strong>Generated:</strong> ${new Date(reportContent.generatedAt).toLocaleString()}</p>
  `;

  for (const section of reportContent.sections) {
    htmlContent += `<h2>${section.title}</h2>`;
    if (typeof section.data === 'string') {
      htmlContent += `<p>${section.data}</p>`;
    } else {
      htmlContent += `<pre>${JSON.stringify(section.data, null, 2)}</pre>`;
    }
  }

  htmlContent += `</body></html>`;

  return {
    url: `/reports/${document._id}.pdf`,
    filename: `report-${document._id}.pdf`,
    html: htmlContent
  };
}

async function generatePPTReport(reportContent, document) {
  return {
    url: `/reports/${document._id}.pptx`,
    filename: `report-${document._id}.pptx`,
    slides: reportContent.sections.length + 2
  };
}

async function generateHTMLReport(reportContent, document) {
  return {
    url: `/reports/${document._id}.html`,
    filename: `report-${document._id}.html`
  };
}

export default router;
