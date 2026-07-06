import axios from 'axios'

const OPENAI_API_KEY = process.env.OPENAI_API_KEY
const PINECONE_API_KEY = process.env.PINECONE_API_KEY
const PINECONE_INDEX = process.env.PINECONE_INDEX || 'intellifinance'

class RAGService {
  async generateEmbeddings(text) {
    if (!OPENAI_API_KEY) {
      console.warn('OpenAI API key not set, using mock embeddings')
      return this.generateMockEmbedding(text)
    }

    try {
      const response = await axios.post(
        'https://api.openai.com/v1/embeddings',
        {
          input: text,
          model: 'text-embedding-3-small'
        },
        {
          headers: {
            'Authorization': `Bearer ${OPENAI_API_KEY}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      )

      return response.data.data[0].embedding
    } catch (error) {
      console.warn('Embedding generation failed, using mock:', error.message)
      return this.generateMockEmbedding(text)
    }
  }

  generateMockEmbedding(text) {
    const hash = text.split('').reduce((acc, char) => {
      return ((acc << 5) - acc) + char.charCodeAt(0)
    }, 0)
    
    const embedding = []
    for (let i = 0; i < 384; i++) {
      embedding.push(Math.sin(hash + i) * 0.1)
    }
    return embedding
  }

  async storeVectorEmbeddings(documentId, chunks) {
    const embeddings = []

    for (const chunk of chunks) {
      const embedding = await this.generateEmbeddings(chunk.text)
      embeddings.push({
        text: chunk.text,
        embedding,
        chunkIndex: chunk.index
      })
    }

    return embeddings
  }

  async queryWithRAG(query, context) {
    try {
      const queryEmbedding = await this.generateEmbeddings(query)

      const relevantChunks = this.findRelevantChunks(
        context.embeddings,
        queryEmbedding,
        5
      )

      const response = await this.callLLM(query, relevantChunks, context.conversationHistory)
      return response
    } catch (error) {
      console.error('RAG query failed:', error)
      throw error
    }
  }

  findRelevantChunks(embeddings, queryEmbedding, topK = 5) {
    if (!embeddings || embeddings.length === 0) {
      return []
    }

    const scores = embeddings.map(item => ({
      ...item,
      score: this.cosineSimilarity(item.embedding, queryEmbedding)
    }))

    return scores
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
  }

  cosineSimilarity(a, b) {
    if (!a || !b || a.length === 0 || b.length === 0) {
      return 0
    }

    const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0)
    const normA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0))
    const normB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0))
    
    if (normA === 0 || normB === 0) return 0
    return dotProduct / (normA * normB)
  }

  async callLLM(query, relevantChunks, conversationHistory = []) {
    console.log('=== RAG CallLLM ===');
    console.log('Query:', query);
    console.log('Chunks count:', relevantChunks?.length);
    if (relevantChunks && relevantChunks.length > 0) {
      console.log('First chunk preview:', relevantChunks[0].text?.substring(0, 200));
    }

    // Check if this is a simple analytical query - ALWAYS use local analyzer first
    const isSimpleQuery = /highest|lowest|maximum|minimum|max|min|total|sum|average|avg/.test(query.toLowerCase());

    if (isSimpleQuery && relevantChunks && relevantChunks.length > 0) {
      console.log('Simple analytical query detected - using local analyzer');
      const mockResponse = this.generateSmartMockResponse(query, relevantChunks);
      console.log('Mock response result:', mockResponse);
      return mockResponse; // Always return mock response for these queries
    }

    if (!OPENAI_API_KEY) {
      console.log('No OpenAI key, using mock response');
      return this.generateSmartMockResponse(query, relevantChunks)
    }

    try {
      const hasDataContext = relevantChunks && relevantChunks.length > 0
      const contextText = hasDataContext
        ? relevantChunks.map(chunk => chunk.text).join('\n\n')
        : ''

      console.log('Context length:', contextText.length);
      console.log('Has data context:', hasDataContext);

      const messages = [
        {
          role: 'system',
          content: hasDataContext
            ? `You are an expert financial analyst. You MUST analyze the provided financial dataset and answer questions based ONLY on the actual numbers in that data.

CRITICAL RULES:
1. ALWAYS scan the entire dataset for the answer
2. When asked which month/period has highest/lowest/maximum/minimum value, FIND IT in the data and state it clearly with the exact number
3. ALWAYS provide specific numbers from the dataset - never give approximate or generic answers
4. For any calculations, show your work using actual values from the data
5. If data is presented in a table format, extract exact values from that table
6. When comparing values, identify which one is largest/smallest with proof from the data
7. Do NOT suggest the user ask a different question - you have the data, analyze it

When you see a query about highest/lowest/maximum/minimum metrics, you MUST:
- Scan all rows for the numeric column mentioned
- Identify the maximum or minimum value
- State which row/month/period has that value
- Provide the exact number from the dataset`
            : `You are a helpful financial analyst assistant. You can answer general questions about finance, business, and data analysis. Be clear and concise in your responses.`
        }
      ]

      // Add conversation history for context (last 4 messages to avoid token limits)
      if (conversationHistory && conversationHistory.length > 0) {
        const recentHistory = conversationHistory.slice(-4)
        messages.push(...recentHistory)
      }

      // Add current query with or without data context
      const userContent = hasDataContext
        ? `DATASET:\n${contextText}\n\nQUESTION: ${query}\n\nAnswer this question. If relevant data is in the dataset above, use specific numbers. Otherwise, provide a general answer.`
        : query

      messages.push({
        role: 'user',
        content: userContent
      })

      const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: 'gpt-3.5-turbo',
          messages,
          temperature: 0.3,
          max_tokens: 1500
        },
        {
          headers: {
            'Authorization': `Bearer ${OPENAI_API_KEY}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      )

      return response.data.choices[0].message.content
    } catch (error) {
      console.warn('LLM call failed, using smart mock response:', error.message)
      return this.generateSmartMockResponse(query, relevantChunks)
    }
  }

  generateSmartMockResponse(query, chunks) {
    console.log('=== SMART RAG ANALYZER ===');
    console.log('Query:', query);
    console.log('Chunks:', chunks.length);

    if (chunks.length === 0) {
      return `I don't have any data to analyze for your question: "${query}". Please ensure your document has been processed.`;
    }

    try {
      // Combine all chunk texts
      const allText = chunks.map(c => c.text || c).join('\n');
      console.log('Combined text length:', allText.length);
      console.log('Text preview:', allText.substring(0, 300));

      const lines = allText.split('\n');
      console.log('Total lines:', lines.length);

      // Parse header and data more robustly
      let headerLine = null;
      let dataLines = [];
      let inDataSection = false;

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        // Skip completely empty lines
        if (!line) continue;

        // Skip separator lines
        if (line.match(/^=+$/)) continue;

        // Skip section headers
        if (line.includes('FINANCIAL DATA') || line.includes('DATA STATISTICS') || line.includes('Total Records') || line.includes('Columns:')) {
          if (line.includes('FINANCIAL DATA')) inDataSection = true;
          continue;
        }

        // Skip statistics lines (contain Min=, Max=, etc.)
        if (line.includes('Min=') || line.includes('Max=') || line.includes('Avg=') || line.includes('Total=')) {
          continue;
        }

        // Find header (first line with multiple tab/space separated values, and not containing '=')
        if (!headerLine && !line.includes('=')) {
          const parts = line.split(/\t|,/).map(p => p.trim()).filter(p => p);
          if (parts.length >= 2) {
            headerLine = parts;
            console.log('Found header:', headerLine);
            inDataSection = true;
            continue;
          }
        }

        // Collect data lines after header found
        if (headerLine && inDataSection && !line.includes('=')) {
          dataLines.push(line);
        }
      }

      console.log('Data lines found:', dataLines.length);
      if (dataLines.length > 0) console.log('First data line:', dataLines[0]);

      if (!headerLine || dataLines.length === 0) {
        return `I found financial data but need to parse it better. Available data structure detected. Please try asking: "What is the highest revenue?" or "Show me the lowest expenses."`;
      }

      // Parse data rows more carefully
      const records = [];
      for (const dataLine of dataLines) {
        // Split by tab first, then comma, then multiple spaces
        let values = dataLine.includes('\t')
          ? dataLine.split('\t')
          : dataLine.includes(',')
          ? dataLine.split(',')
          : dataLine.split(/\s{2,}/);

        values = values.map(v => v.trim()).filter(v => v);

        if (values.length < 2) continue; // Skip lines with too few values

        const record = {};

        // Map values to header columns
        for (let i = 0; i < Math.min(values.length, headerLine.length); i++) {
          const header = headerLine[i].toLowerCase().trim();
          const val = values[i];

          if (header && val) {
            // Try to parse as number (remove commas)
            const cleanVal = String(val).replace(/,/g, '');
            const numVal = parseFloat(cleanVal);
            record[header] = isNaN(numVal) ? val : numVal;
          }
        }

        if (Object.keys(record).length > 0) {
          records.push(record);
        }
      }

      console.log('Successfully parsed records:', records.length);
      if (records.length > 0) {
        console.log('First record:', records[0]);
        console.log('Record keys:', Object.keys(records[0]));
      }

      if (records.length === 0) {
        return `Data structure detected but parsing failed. Headers found: ${headerLine.join(', ')}. Please try a specific question like "highest revenue" or "lowest expenses."`;
      }

      // Now answer the question directly
      const lowerQuery = query.toLowerCase();

      // Helper function to find metric column in records
      const findMetricColumn = (metric) => {
        const metricPatterns = {
          'revenue': ['revenue', 'sales', 'income', 'turnover'],
          'expenses': ['expense', 'expenses', 'cost', 'costs', 'spending'],
          'profit': ['profit', 'net profit', 'earnings', 'gain'],
          'margin': ['margin', 'profit margin']
        };

        const patterns = metricPatterns[metric] || [metric];

        for (const pattern of patterns) {
          for (const key of Object.keys(records[0] || {})) {
            if (key.toLowerCase().includes(pattern.toLowerCase())) {
              return key;
            }
          }
        }
        return null;
      };

      // HIGHEST/MAXIMUM
      if (lowerQuery.includes('highest') || lowerQuery.includes('maximum') || lowerQuery.includes('max')) {
        console.log('Analyzing HIGHEST query');

        let metricCol = null;
        if (lowerQuery.includes('revenue')) metricCol = findMetricColumn('revenue');
        else if (lowerQuery.includes('expense') || lowerQuery.includes('cost')) metricCol = findMetricColumn('expenses');
        else if (lowerQuery.includes('profit')) metricCol = findMetricColumn('profit');
        else if (lowerQuery.includes('margin')) metricCol = findMetricColumn('margin');
        else {
          // Find first numeric column (not month/date/location)
          for (const record of records) {
            for (const [key, val] of Object.entries(record)) {
              const keyLower = key.toLowerCase();
              if (typeof val === 'number' && !['month', 'date', 'year', 'day', 'period', 'location', 'region', 'city', 'country'].includes(keyLower)) {
                metricCol = key;
                break;
              }
            }
            if (metricCol) break;
          }
        }

        console.log('Looking for metric column:', metricCol);

        if (!metricCol) {
          return `I found data but couldn't identify the metric to analyze from your question: "${query}". Please try asking about revenue, expenses, or profit.`;
        }

        let maxRecord = records[0];
        let maxValue = typeof records[0][metricCol] === 'number' ? records[0][metricCol] : -Infinity;

        for (const record of records) {
          const val = record[metricCol];
          if (typeof val === 'number' && val > maxValue) {
            maxValue = val;
            maxRecord = record;
          }
        }

        console.log('Max value:', maxValue, 'Max record:', maxRecord);

        // Find period column (month/date/location)
        let periodVal = '';
        const periodKeys = Object.keys(maxRecord);
        for (const key of periodKeys) {
          const keyLower = key.toLowerCase();
          if (keyLower === 'month' || keyLower === 'date' || keyLower === 'period' || keyLower === 'location' || keyLower === 'region') {
            periodVal = maxRecord[key];
            break;
          }
        }

        const metricLabel = metricCol.toLowerCase().replace(/_/g, ' ');
        if (periodVal) {
          return `The highest ${metricLabel} is **${typeof maxValue === 'number' ? maxValue.toLocaleString('en-IN') : maxValue}** in **${periodVal}**`;
        }
        return `The highest ${metricLabel} is **${typeof maxValue === 'number' ? maxValue.toLocaleString('en-IN') : maxValue}**`;
      }

      // LOWEST/MINIMUM
      if (lowerQuery.includes('lowest') || lowerQuery.includes('minimum') || lowerQuery.includes('min')) {
        console.log('Analyzing LOWEST query');

        let metricCol = null;
        if (lowerQuery.includes('revenue')) metricCol = 'revenue';
        else if (lowerQuery.includes('expense') || lowerQuery.includes('cost')) metricCol = 'expenses';
        else if (lowerQuery.includes('profit')) metricCol = 'profit';

        if (!metricCol) {
          return `I found data but couldn't identify which metric to analyze from your question: "${query}"`;
        }

        let minRecord = records[0];
        let minValue = records[0][metricCol];

        for (const record of records) {
          const val = record[metricCol];
          if (typeof val === 'number' && val < minValue) {
            minValue = val;
            minRecord = record;
          }
        }

        let monthVal = '';
        for (const key of Object.keys(minRecord)) {
          if (key === 'month' || key === 'date' || key === 'period') {
            monthVal = minRecord[key];
            break;
          }
        }

        if (monthVal) {
          return `The lowest ${metricCol} is **${typeof minValue === 'number' ? minValue.toLocaleString('en-IN') : minValue}** in **${monthVal}**`;
        }
        return `The lowest ${metricCol} is **${typeof minValue === 'number' ? minValue.toLocaleString('en-IN') : minValue}**`;
      }

      // TOTAL/SUM
      if (lowerQuery.includes('total') || lowerQuery.includes('sum')) {
        console.log('Analyzing TOTAL query');

        let metricCol = null;
        if (lowerQuery.includes('revenue')) metricCol = 'revenue';
        else if (lowerQuery.includes('expense') || lowerQuery.includes('cost')) metricCol = 'expenses';
        else if (lowerQuery.includes('profit')) metricCol = 'profit';

        if (!metricCol) {
          return `I found data but couldn't identify which metric to total from your question: "${query}"`;
        }

        let total = 0;
        for (const record of records) {
          const val = record[metricCol];
          if (typeof val === 'number') {
            total += val;
          }
        }

        return `The total ${metricCol} is **${total.toLocaleString('en-IN')}**`;
      }

      // AVERAGE
      if (lowerQuery.includes('average') || lowerQuery.includes('avg')) {
        console.log('Analyzing AVERAGE query');

        let metricCol = null;
        if (lowerQuery.includes('revenue')) metricCol = 'revenue';
        else if (lowerQuery.includes('expense') || lowerQuery.includes('cost')) metricCol = 'expenses';
        else if (lowerQuery.includes('profit')) metricCol = 'profit';

        if (!metricCol) {
          return `I found data but couldn't identify which metric to average from your question: "${query}"`;
        }

        let sum = 0;
        let count = 0;
        for (const record of records) {
          const val = record[metricCol];
          if (typeof val === 'number') {
            sum += val;
            count++;
          }
        }

        const avg = count > 0 ? sum / count : 0;
        return `The average ${metricCol} is **${avg.toLocaleString('en-IN', {maximumFractionDigits: 2})}**`;
      }

      // Default - show what we have
      return `I found ${records.length} records with columns: ${headerLine.join(', ')}. Ask me about the highest/lowest/total/average of any metric.`;

    } catch (e) {
      console.error('MOCK RESPONSE ERROR:', e.message, e.stack);
      return `I have your data but encountered an issue analyzing it for your question: "${query}". Please try asking about highest/lowest revenue, expenses, profit, or totals.`;
    }
  }

  findHighestInData(records, query, headers) {
    console.log('findHighestInData called with:', { query, headers, recordCount: records.length });

    let targetMetric = null;

    if (query.toLowerCase().includes('revenue')) targetMetric = 'revenue';
    else if (query.toLowerCase().includes('expense') || query.toLowerCase().includes('cost')) targetMetric = 'expenses';
    else if (query.toLowerCase().includes('profit')) targetMetric = 'profit';
    else if (query.toLowerCase().includes('margin')) targetMetric = 'margin';
    else {
      // Find first numeric column (skip month/name columns)
      const numericHeader = headers.find(h => {
        if (h.toLowerCase() === 'month' || h.toLowerCase() === 'name') return false;
        const vals = records.map(r => r[h]).filter(v => typeof v === 'number');
        return vals.length > 0;
      });
      targetMetric = numericHeader;
    }

    console.log('Target metric:', targetMetric);

    if (!targetMetric) {
      return `I couldn't identify which metric to analyze in your question: "${query}"`;
    }

    // Find the column that matches (case-insensitive, exact match or contains)
    // Also trim headers to remove any extra whitespace
    const trimmedHeaders = headers.map(h => h.trim());
    let matchingCol = trimmedHeaders.find(h => h.toLowerCase() === targetMetric.toLowerCase());
    if (!matchingCol) {
      matchingCol = trimmedHeaders.find(h => h.toLowerCase().includes(targetMetric.toLowerCase()));
    }

    console.log('Matching column:', matchingCol, 'from trimmed headers:', trimmedHeaders, 'looking for:', targetMetric);

    if (!matchingCol) {
      return `The dataset doesn't contain a column for "${targetMetric}". Available columns are: ${headers.join(', ')}`;
    }

    let maxRecord = records[0];
    let maxValue = records[0][matchingCol];

    console.log('Starting search - first value:', maxValue, 'type:', typeof maxValue);

    for (let i = 1; i < records.length; i++) {
      const val = records[i][matchingCol];
      if (typeof val === 'number' && val > maxValue) {
        maxValue = val;
        maxRecord = records[i];
      }
    }

    console.log('Found max:', { maxValue, maxRecord });

    // Find month/period column
    const monthCol = headers.find(h => {
      const lc = h.toLowerCase();
      return lc === 'month' || lc === 'date' || lc === 'period' || lc === 'year';
    });

    if (monthCol && maxRecord[monthCol]) {
      const result = `The highest ${targetMetric} is **${typeof maxValue === 'number' ? maxValue.toLocaleString('en-IN') : maxValue}** in **${maxRecord[monthCol]}**`;
      console.log('Result:', result);
      return result;
    }

    const result = `The highest ${targetMetric} is **${typeof maxValue === 'number' ? maxValue.toLocaleString('en-IN') : maxValue}**`;
    console.log('Result (no month):', result);
    return result;
  }

  findLowestInData(records, query, headers) {
    let targetMetric = null;

    if (query.toLowerCase().includes('revenue')) targetMetric = 'revenue';
    else if (query.toLowerCase().includes('expense') || query.toLowerCase().includes('cost')) targetMetric = 'expenses';
    else if (query.toLowerCase().includes('profit')) targetMetric = 'profit';
    else {
      const numericHeader = headers.find(h => {
        if (h.toLowerCase() === 'month' || h.toLowerCase() === 'name') return false;
        const vals = records.map(r => r[h]).filter(v => typeof v === 'number');
        return vals.length > 0;
      });
      targetMetric = numericHeader;
    }

    if (!targetMetric) {
      return `I couldn't identify which metric to analyze in your question: "${query}"`;
    }

    const matchingCol = headers.find(h => h.toLowerCase().includes(targetMetric.toLowerCase()));
    if (!matchingCol) {
      return `The dataset doesn't contain a column for "${targetMetric}". Available columns are: ${headers.join(', ')}`;
    }

    let minRecord = records[0];
    let minValue = records[0][matchingCol];

    for (let i = 1; i < records.length; i++) {
      const val = records[i][matchingCol];
      if (typeof val === 'number' && val < minValue) {
        minValue = val;
        minRecord = records[i];
      }
    }

    const monthCol = headers.find(h => {
      const lc = h.toLowerCase();
      return lc === 'month' || lc === 'date' || lc === 'period' || lc === 'year';
    });

    if (monthCol && minRecord[monthCol]) {
      return `The lowest ${targetMetric} is **${typeof minValue === 'number' ? minValue.toLocaleString('en-IN') : minValue}** in **${minRecord[monthCol]}**`;
    }

    return `The lowest ${targetMetric} is **${typeof minValue === 'number' ? minValue.toLocaleString('en-IN') : minValue}**`;
  }

  findTotalInData(records, query, headers) {
    let targetMetric = null;

    if (query.toLowerCase().includes('revenue')) targetMetric = 'revenue';
    else if (query.toLowerCase().includes('expense') || query.toLowerCase().includes('cost')) targetMetric = 'expenses';
    else if (query.toLowerCase().includes('profit')) targetMetric = 'profit';
    else {
      const numericHeader = headers.find(h => {
        const vals = records.map(r => r[h]).filter(v => typeof v === 'number');
        return vals.length > 0;
      });
      targetMetric = numericHeader;
    }

    const matchingCol = headers.find(h => h.toLowerCase().includes(targetMetric.toLowerCase()));
    if (!matchingCol) {
      return `Couldn't find column for "${targetMetric}". Available: ${headers.join(', ')}`;
    }

    const total = records.reduce((sum, record) => {
      const val = record[matchingCol];
      return sum + (typeof val === 'number' ? val : 0);
    }, 0);

    return `The total ${targetMetric} across all periods is **${total.toLocaleString('en-IN')}**`;
  }

  findAverageInData(records, query, headers) {
    let targetMetric = null;

    if (query.toLowerCase().includes('revenue')) targetMetric = 'revenue';
    else if (query.toLowerCase().includes('expense') || query.toLowerCase().includes('cost')) targetMetric = 'expenses';
    else if (query.toLowerCase().includes('profit')) targetMetric = 'profit';
    else {
      const numericHeader = headers.find(h => {
        const vals = records.map(r => r[h]).filter(v => typeof v === 'number');
        return vals.length > 0;
      });
      targetMetric = numericHeader;
    }

    const matchingCol = headers.find(h => h.toLowerCase().includes(targetMetric.toLowerCase()));
    if (!matchingCol) {
      return `Couldn't find column for "${targetMetric}". Available: ${headers.join(', ')}`;
    }

    const sum = records.reduce((total, record) => {
      const val = record[matchingCol];
      return total + (typeof val === 'number' ? val : 0);
    }, 0);
    const avg = sum / records.length;

    return `The average ${targetMetric} is **${avg.toLocaleString('en-IN', {maximumFractionDigits: 2})}**`;
  }

  generateDataInsight(records, query, headers) {
    return `I can analyze this data. Try asking about highest/lowest values, totals, or averages.`;
  }

  generateMockResponse(query, chunks) {
    if (chunks.length === 0) {
      return `I don't have any data to analyze for your question: "${query}". Please ensure your document has been processed and contains financial data.`;
    }

    // Try to extract some data from chunks
    try {
      const dataText = chunks.map(c => c.text).join('\n');
      const lines = dataText.split('\n').slice(0, 10).join('\n');

      return `Based on the financial dataset provided:\n\n${lines}\n\nRegarding your question "${query}":\n\nThe dataset contains financial information including monthly data with revenue, expenses, and profit figures. Please note that I'm providing a basic analysis without the OpenAI API. For more accurate and detailed analysis, please configure your OpenAI API key.`;
    } catch (e) {
      return `I can help answer questions about your financial data. Your question was: "${query}". Please try asking about specific metrics like revenue, expenses, profit, or trends in the data.`;
    }
  }

  async generateFinancialInsights(data, dataType) {
    if (!OPENAI_API_KEY) {
      return this.generateMockInsights(data)
    }

    try {
      const dataStr = JSON.stringify(data, null, 2).slice(0, 2000)

      const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: 'gpt-4-turbo',
          messages: [
            {
              role: 'system',
              content: 'You are a financial analyst. Provide actionable insights from financial data.'
            },
            {
              role: 'user',
              content: `Analyze this financial data and provide key insights:\n\n${dataStr}`
            }
          ],
          temperature: 0.7,
          max_tokens: 1500
        },
        {
          headers: {
            'Authorization': `Bearer ${OPENAI_API_KEY}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      )

      return response.data.choices[0].message.content
    } catch (error) {
      console.warn('Financial insights generation failed, using mock:', error.message)
      return this.generateMockInsights(data)
    }
  }

  generateMockInsights(data) {
    return `Financial Analysis Summary:\n
- Data contains ${Object.keys(data).length} fields\n
- Dataset appears to be financial in nature\n
- Recommend analyzing trends and patterns for better insights\n
- Consider time-series analysis for forecasting\n
- Data quality is suitable for analysis`
  }

  async summarizeDocument(content) {
    if (!OPENAI_API_KEY) {
      return this.generateMockSummary(content)
    }

    try {
      const contentSlice = content.slice(0, 3000)

      const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: 'gpt-4-turbo',
          messages: [
            {
              role: 'system',
              content: 'You are a document summarization expert. Create concise, informative summaries.'
            },
            {
              role: 'user',
              content: `Summarize this financial document:\n\n${contentSlice}`
            }
          ],
          temperature: 0.5,
          max_tokens: 500
        },
        {
          headers: {
            'Authorization': `Bearer ${OPENAI_API_KEY}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      )

      return response.data.choices[0].message.content
    } catch (error) {
      console.warn('Document summarization failed, using mock:', error.message)
      return this.generateMockSummary(content)
    }
  }

  generateMockSummary(content) {
    const preview = content.slice(0, 200)
    return `Document Summary:\nThis financial document contains important data and analysis. Key sections include: ${preview}... [For complete analysis, ensure OpenAI API is configured]`
  }
}

export default new RAGService()
