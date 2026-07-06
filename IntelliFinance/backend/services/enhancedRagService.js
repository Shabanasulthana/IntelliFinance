import axios from 'axios'

const OPENAI_API_KEY = process.env.OPENAI_API_KEY

/**
 * Enhanced RAG Service with comprehensive data parsing and intelligent query analysis
 * Handles: highest, lowest, total, average, trends, comparisons, and any financial questions
 */
class EnhancedRAGService {
  /**
   * Parse financial data from formatted text
   * Handles multiple formats and creates a structured dataset
   */
  parseFinancialData(text) {
    console.log('=== PARSING FINANCIAL DATA ===');
    console.log('Input text length:', text.length);

    if (!text || text.length === 0) {
      return { success: false, records: [], headers: [], error: 'Empty data' };
    }

    const lines = text.split('\n').map(l => l.trim()).filter(l => l && !l.match(/^=+$/) && !l.includes('FINANCIAL') && !l.includes('DATA STATISTICS'));
    console.log('Filtered lines:', lines.length);

    // Find header line (first line with multiple values)
    let headers = [];
    let dataStartLine = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Skip metadata lines
      if (line.includes('Total Records:') || line.includes('Columns:') || line.includes('Min=') || line.includes('Max=')) {
        continue;
      }

      // Try to parse as header
      const parts = this.splitLine(line);
      if (parts.length >= 2 && !parts.every(p => !isNaN(parseFloat(p.replace(/,/g, ''))))) {
        headers = parts;
        dataStartLine = i + 1;
        console.log('Found headers:', headers);
        break;
      }
    }

    if (headers.length === 0) {
      console.error('No headers found');
      return { success: false, records: [], headers: [], error: 'Could not detect headers' };
    }

    // Parse data rows
    const records = [];
    for (let i = dataStartLine; i < lines.length; i++) {
      const line = lines[i];
      
      // Skip metadata and empty lines
      if (!line || line.includes('Min=') || line.includes('Max=') || line.includes('Avg=') || line.includes('Total=')) {
        continue;
      }

      const values = this.splitLine(line);
      if (values.length === 0) continue;

      const record = {};
      for (let j = 0; j < headers.length && j < values.length; j++) {
        const header = headers[j].toLowerCase().trim();
        const value = values[j].trim();

        if (header && value) {
          // Try to parse as number
          const cleaned = value.replace(/,/g, '');
          const num = parseFloat(cleaned);
          record[header] = isNaN(num) ? value : num;
        }
      }

      if (Object.keys(record).length > 0) {
        records.push(record);
      }
    }

    console.log('Parsed records:', records.length);
    if (records.length > 0) {
      console.log('Sample record:', records[0]);
    }

    return {
      success: records.length > 0,
      records,
      headers,
      error: records.length === 0 ? 'No data rows found' : null
    };
  }

  /**
   * Split line by various delimiters (tab, comma, multiple spaces)
   */
  splitLine(line) {
    let parts = [];
    
    if (line.includes('\t')) {
      parts = line.split('\t');
    } else if (line.includes(',')) {
      parts = line.split(',');
    } else {
      // Multiple spaces
      parts = line.split(/\s{2,}|(?<=[0-9])\s+(?=[A-Za-z])/);
    }

    return parts.map(p => p.trim()).filter(p => p);
  }

  /**
   * Find period column (month, date, day, location, etc.)
   */
  findPeriodColumn(headers, records) {
    const periodPatterns = ['month', 'date', 'day', 'period', 'year', 'location', 'region', 'city', 'state', 'country', 'branch'];
    
    for (const pattern of periodPatterns) {
      const col = headers.find(h => h.toLowerCase().includes(pattern));
      if (col) {
        // Verify it has text values
        const hasText = records.some(r => typeof r[col.toLowerCase()] === 'string');
        if (hasText) return col.toLowerCase();
      }
    }
    
    return null;
  }

  /**
   * Find metric column (revenue, expenses, profit, etc.)
   */
  findMetricColumn(headers, records, metricType) {
    const patterns = {
      revenue: ['revenue', 'sales', 'income', 'turnover', 'earnings'],
      expenses: ['expenses', 'expense', 'costs', 'cost', 'spending', 'spending', 'expenditure'],
      profit: ['profit', 'net profit', 'net_profit', 'earnings', 'gain', 'net income'],
      margin: ['margin', 'profit_margin', 'margin %', '%'],
      units: ['units', 'quantity', 'qty', 'units sold', 'volume']
    };

    const searchPatterns = patterns[metricType] || [metricType];

    for (const pattern of searchPatterns) {
      const col = headers.find(h => h.toLowerCase().includes(pattern.toLowerCase()));
      if (col) {
        const hasNumbers = records.some(r => typeof r[col.toLowerCase()] === 'number');
        if (hasNumbers) return col.toLowerCase();
      }
    }

    return null;
  }

  /**
   * Get all numeric columns (for analysis)
   */
  getNumericColumns(headers, records) {
    return headers.filter(h => {
      const hLower = h.toLowerCase();
      // Exclude period columns
      if (['month', 'date', 'day', 'year', 'period', 'location', 'region', 'city', 'country', 'branch'].some(p => hLower.includes(p))) {
        return false;
      }
      // Check if column has numbers
      return records.some(r => typeof r[hLower] === 'number');
    }).map(h => h.toLowerCase());
  }

  /**
   * Process user query and generate answer
   */
  async processQuery(query, chunks) {
    console.log('=== PROCESSING QUERY ===');
    console.log('Query:', query);

    if (!chunks || chunks.length === 0) {
      return "I don't have any data to analyze. Please ensure your document has been processed.";
    }

    // Combine all chunks
    const combinedText = chunks.map(c => c.text || c).join('\n');
    
    // Parse data
    const parseResult = this.parseFinancialData(combinedText);
    
    if (!parseResult.success || parseResult.records.length === 0) {
      console.error('Parse failed:', parseResult.error);
      return `I found financial data but encountered a parsing issue. Error: ${parseResult.error}. Please try asking "What is the highest revenue?" or similar specific questions.`;
    }

    const records = parseResult.records;
    const headers = parseResult.headers;

    console.log('Parsed successfully:', { recordCount: records.length, headers });

    // Analyze query type
    const lowerQuery = query.toLowerCase();

    // HIGHEST/MAXIMUM queries
    if (this.isHighestQuery(lowerQuery)) {
      return this.handleHighestQuery(lowerQuery, records, headers);
    }

    // LOWEST/MINIMUM queries
    if (this.isLowestQuery(lowerQuery)) {
      return this.handleLowestQuery(lowerQuery, records, headers);
    }

    // TOTAL/SUM queries
    if (this.isTotalQuery(lowerQuery)) {
      return this.handleTotalQuery(lowerQuery, records, headers);
    }

    // AVERAGE queries
    if (this.isAverageQuery(lowerQuery)) {
      return this.handleAverageQuery(lowerQuery, records, headers);
    }

    // COMPARISON queries
    if (this.isComparisonQuery(lowerQuery)) {
      return this.handleComparisonQuery(lowerQuery, records, headers);
    }

    // Default: show overview
    return this.generateOverview(records, headers, query);
  }

  /**
   * Check if query asks for highest/maximum
   */
  isHighestQuery(query) {
    return /highest|maximum|max|greatest|most|largest|biggest/.test(query);
  }

  /**
   * Check if query asks for lowest/minimum
   */
  isLowestQuery(query) {
    return /lowest|minimum|min|least|smallest/.test(query);
  }

  /**
   * Check if query asks for total/sum
   */
  isTotalQuery(query) {
    return /total|sum|combined|all together/.test(query);
  }

  /**
   * Check if query asks for average/mean
   */
  isAverageQuery(query) {
    return /average|avg|mean|typical|median/.test(query);
  }

  /**
   * Check if query asks for comparison
   */
  isComparisonQuery(query) {
    return /compare|vs|versus|which|better|higher|lower|difference/.test(query);
  }

  /**
   * Handle highest/maximum queries
   */
  handleHighestQuery(query, records, headers) {
    console.log('HIGHEST QUERY:', query);

    // Identify metric
    let metric = null;
    if (query.includes('revenue')) metric = 'revenue';
    else if (query.includes('expense') || query.includes('cost')) metric = 'expenses';
    else if (query.includes('profit')) metric = 'profit';
    else if (query.includes('margin')) metric = 'margin';
    else {
      // Auto-detect numeric column
      const numCols = this.getNumericColumns(headers, records);
      metric = numCols[0] || null;
    }

    if (!metric) {
      return 'I could not identify which metric to analyze. Please ask about revenue, expenses, profit, or another financial metric.';
    }

    const metricCol = this.findMetricColumn(headers, records, metric);
    if (!metricCol) {
      return `No data found for "${metric}". Available metrics: ${this.getNumericColumns(headers, records).join(', ')}`;
    }

    // Find highest value
    let maxRecord = records[0];
    let maxValue = records[0][metricCol];

    for (const record of records) {
      const val = record[metricCol];
      if (typeof val === 'number' && val > (typeof maxValue === 'number' ? maxValue : -Infinity)) {
        maxValue = val;
        maxRecord = record;
      }
    }

    // Find period
    const periodCol = this.findPeriodColumn(headers, records);
    const period = periodCol ? maxRecord[periodCol] : null;

    return this.formatAnswer(metric, maxValue, period, 'highest');
  }

  /**
   * Handle lowest/minimum queries
   */
  handleLowestQuery(query, records, headers) {
    console.log('LOWEST QUERY:', query);

    // Identify metric
    let metric = null;
    if (query.includes('revenue')) metric = 'revenue';
    else if (query.includes('expense') || query.includes('cost')) metric = 'expenses';
    else if (query.includes('profit')) metric = 'profit';
    else if (query.includes('margin')) metric = 'margin';
    else {
      const numCols = this.getNumericColumns(headers, records);
      metric = numCols[0] || null;
    }

    if (!metric) {
      return 'I could not identify which metric to analyze. Please ask about revenue, expenses, profit, or another financial metric.';
    }

    const metricCol = this.findMetricColumn(headers, records, metric);
    if (!metricCol) {
      return `No data found for "${metric}". Available metrics: ${this.getNumericColumns(headers, records).join(', ')}`;
    }

    // Find lowest value
    let minRecord = records[0];
    let minValue = records[0][metricCol];

    for (const record of records) {
      const val = record[metricCol];
      if (typeof val === 'number' && val < (typeof minValue === 'number' ? minValue : Infinity)) {
        minValue = val;
        minRecord = record;
      }
    }

    // Find period
    const periodCol = this.findPeriodColumn(headers, records);
    const period = periodCol ? minRecord[periodCol] : null;

    return this.formatAnswer(metric, minValue, period, 'lowest');
  }

  /**
   * Handle total/sum queries
   */
  handleTotalQuery(query, records, headers) {
    console.log('TOTAL QUERY:', query);

    // Identify metric
    let metric = null;
    if (query.includes('revenue')) metric = 'revenue';
    else if (query.includes('expense') || query.includes('cost')) metric = 'expenses';
    else if (query.includes('profit')) metric = 'profit';
    else if (query.includes('units') || query.includes('quantity')) metric = 'units';
    else {
      const numCols = this.getNumericColumns(headers, records);
      metric = numCols[0] || null;
    }

    if (!metric) {
      return 'I could not identify which metric to total. Please ask about revenue, expenses, profit, or another metric.';
    }

    const metricCol = this.findMetricColumn(headers, records, metric);
    if (!metricCol) {
      return `No data found for "${metric}".`;
    }

    // Calculate total
    let total = 0;
    for (const record of records) {
      const val = record[metricCol];
      if (typeof val === 'number') {
        total += val;
      }
    }

    return this.formatAnswer(metric, total, null, 'total');
  }

  /**
   * Handle average queries
   */
  handleAverageQuery(query, records, headers) {
    console.log('AVERAGE QUERY:', query);

    // Identify metric
    let metric = null;
    if (query.includes('revenue')) metric = 'revenue';
    else if (query.includes('expense') || query.includes('cost')) metric = 'expenses';
    else if (query.includes('profit')) metric = 'profit';
    else {
      const numCols = this.getNumericColumns(headers, records);
      metric = numCols[0] || null;
    }

    if (!metric) {
      return 'I could not identify which metric to average. Please ask about revenue, expenses, profit, or another metric.';
    }

    const metricCol = this.findMetricColumn(headers, records, metric);
    if (!metricCol) {
      return `No data found for "${metric}".`;
    }

    // Calculate average
    let sum = 0;
    let count = 0;
    for (const record of records) {
      const val = record[metricCol];
      if (typeof val === 'number') {
        sum += val;
        count++;
      }
    }

    const average = count > 0 ? sum / count : 0;
    return this.formatAnswer(metric, average, null, 'average');
  }

  /**
   * Handle comparison queries
   */
  handleComparisonQuery(query, records, headers) {
    console.log('COMPARISON QUERY:', query);

    // For now, redirect to highest/lowest
    if (query.includes('which') && (query.includes('highest') || query.includes('most') || query.includes('best'))) {
      return this.handleHighestQuery(query, records, headers);
    } else if (query.includes('which') && (query.includes('lowest') || query.includes('least'))) {
      return this.handleLowestQuery(query, records, headers);
    }

    return 'Please ask which period has the highest or lowest metric.';
  }

  /**
   * Format answer with proper number formatting
   */
  formatAnswer(metric, value, period, type) {
    const formattedValue = typeof value === 'number' ? 
      value.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : 
      value;

    const metricLabel = metric.toLowerCase().replace(/_/g, ' ').replace(/col$/, '');

    if (period) {
      return `The ${type} ${metricLabel} is **${formattedValue}** in **${period}**.`;
    } else {
      return `The ${type} ${metricLabel} is **${formattedValue}**.`;
    }
  }

  /**
   * Generate overview if query doesn't match patterns
   */
  generateOverview(records, headers, query) {
    const recordCount = records.length;
    const numericCols = this.getNumericColumns(headers, records);

    return `I found ${recordCount} records with the following data:\n\n` +
      `**Columns:** ${headers.join(', ')}\n\n` +
      `**Numeric Metrics:** ${numericCols.join(', ')}\n\n` +
      `I can analyze this data. Try asking:\n` +
      `• "What is the highest revenue?"\n` +
      `• "Which month has the lowest expenses?"\n` +
      `• "What is the total profit?"\n` +
      `• "What is the average revenue?"\n` +
      `• "Which period has the highest profit?"`;
  }
}

export default new EnhancedRAGService();
