export class FinancialAnalysisService {
  static detectColumns(columns) {
    // Create lowercase to actual name mapping
    const colsMap = {};
    columns.forEach(col => {
      colsMap[col.toLowerCase()] = col;
    });

    // Initialize mapping with all possible fields
    const mapping = {
      revenue: null,
      profit: null,
      expense: null,
      quantity: null,
      price: null,
      date: null,
      month: null,
      day: null,
      location: null,
      year: null
    };

    const revenueNames = ['sales', 'revenue', 'total sales', 'income'];
    const quantityNames = ['quantity', 'qty', 'units sold', 'units'];
    const priceNames = ['price', 'unit price', 'selling price'];
    const expenseNames = ['expense', 'expenses', 'cost', 'total cost'];
    const profitNames = ['profit', 'net profit', 'profits'];
    const dateNames = ['date', 'order date'];
    const monthNames = ['month'];
    const dayNames = ['day'];
    const yearNames = ['year'];
    const locationNames = ['city', 'state', 'country', 'region', 'location'];

    // Exact matching
    for (const [key, val] of Object.entries(colsMap)) {
      if (revenueNames.includes(key)) mapping.revenue = val;
      if (quantityNames.includes(key)) mapping.quantity = val;
      if (priceNames.includes(key)) mapping.price = val;
      if (expenseNames.includes(key)) mapping.expense = val;
      if (profitNames.includes(key)) mapping.profit = val;
      if (dateNames.includes(key)) mapping.date = val;
      if (monthNames.includes(key)) mapping.month = val;
      if (dayNames.includes(key)) mapping.day = val;
      if (yearNames.includes(key)) mapping.year = val;
      if (locationNames.includes(key)) mapping.location = val;
    }

    console.log('Detected mapping:', mapping);
    console.log('All columns:', columns);
    return mapping;
  }

  static calculate(data, mapping) {
    console.log('Calculate input mapping:', mapping);

    const result = data.map(row => {
      const newRow = { ...row };

      // Identify revenue column (case-insensitive)
      const revenueCol = Object.values(mapping).find(col => col && col.toLowerCase() === 'revenue');
      const expenseCol = Object.values(mapping).find(col => col && col.toLowerCase().includes('expense'));
      const profitCol = Object.values(mapping).find(col => col && col.toLowerCase() === 'profit');

      // Calculate Revenue: quantity * price
      if (mapping.revenue === null && mapping.quantity && mapping.price) {
        const qty = this.parseNumber(row[mapping.quantity]);
        const price = this.parseNumber(row[mapping.price]);
        if (qty !== null && price !== null) {
          newRow['Revenue'] = qty * price;
        }
      }

      // Calculate Profit: revenue - expense (ALWAYS calculate if both exist)
      const rev = this.parseNumber(row[revenueCol] || row[mapping.revenue]);
      const exp = this.parseNumber(row[expenseCol] || row[mapping.expense]);

      if (rev !== null && exp !== null) {
        newRow['Profit'] = rev - exp;
        console.log('Calculated profit:', rev, '-', exp, '=', newRow['Profit']);
      }

      // Calculate Expense: revenue - profit (if expense is missing)
      if (mapping.expense === null && mapping.revenue && mapping.profit) {
        const prof = this.parseNumber(row[profitCol] || row[mapping.profit]);
        if (rev !== null && prof !== null) {
          newRow['Expense'] = rev - prof;
        }
      }

      return newRow;
    });

    // Update mapping for calculated fields
    if (mapping.revenue === null && mapping.quantity && mapping.price) {
      mapping.revenue = 'Revenue';
    }
    if (!mapping.profit) {
      mapping.profit = 'Profit';
    }
    if (mapping.expense === null && mapping.revenue && mapping.profit) {
      mapping.expense = 'Expense';
    }

    console.log('Calculate output mapping:', mapping);
    return { data: result, mapping };
  }

  static chooseDimension(mapping, columns, data) {
    // Smart dimension selection based on data cardinality
    // Priority: If a dimension has duplicates, prefer more granular dimension

    const priority = ['date', 'month', 'day', 'location'];
    let selectedDimension = null;
    let selectedColumn = null;

    // Find first available dimension from priority
    for (const col of priority) {
      if (mapping[col]) {
        selectedDimension = col;
        selectedColumn = mapping[col];
        break;
      }
    }

    if (!selectedColumn) {
      // Fallback: any non-numeric column
      const financialCols = Object.values(mapping).filter(Boolean);
      for (const col of columns) {
        if (!financialCols.includes(col)) {
          console.log('Using fallback dimension:', col);
          return col;
        }
      }
      return null;
    }

    // Analyze cardinality - if current dimension has many duplicates, use finer grain
    if (data && data.length > 1) {
      const dimValues = data.map(row => row[selectedColumn]);
      const uniqueValues = new Set(dimValues);
      const cardinality = uniqueValues.size / data.length;

      console.log(`Dimension analysis for ${selectedDimension}:`, {
        totalRows: data.length,
        uniqueValues: uniqueValues.size,
        cardinality: cardinality.toFixed(2),
        column: selectedColumn
      });

      // If cardinality is low (many duplicates), switch to finer dimension
      if (cardinality < 1 && selectedDimension === 'month' && mapping.day) {
        console.log('Low cardinality in month (duplicates detected), switching to day');
        selectedDimension = 'day';
        selectedColumn = mapping.day;
      } else if (cardinality < 1 && selectedDimension === 'day' && mapping.date) {
        console.log('Low cardinality in day (duplicates detected), switching to date');
        selectedDimension = 'day';
        selectedColumn = mapping.date;
      }
    }

    console.log('Final chosen dimension:', selectedDimension, '=', selectedColumn);
    return selectedColumn;
  }

  static parseNumber(val) {
    if (val === null || val === undefined || val === '') return null;
    const num = parseFloat(String(val).trim());
    return isNaN(num) ? null : num;
  }

  static analyzeDataset(data, columns) {
    console.log('=== FINANCIAL ANALYSIS START ===');
    console.log('Input columns:', columns);
    console.log('Input data rows:', data.length);
    if (data.length > 0) console.log('Sample row:', data[0]);

    // Step 1: Detect columns
    const mapping = this.detectColumns(columns);
    
    // Step 2: Calculate missing metrics
    const { data: calculatedData, mapping: updatedMapping } = this.calculate(data, mapping);
    console.log('After calculate - updatedMapping:', updatedMapping);
    console.log('Sample calculated row:', calculatedData[0]);
    
    // Step 3: Choose dimension (pass data for smart selection)
    const dimension = this.chooseDimension(updatedMapping, columns, calculatedData);

    console.log('=== FINAL MAPPING ===');
    console.log('Revenue column:', updatedMapping.revenue);
    console.log('Expense column:', updatedMapping.expense);
    console.log('Profit column:', updatedMapping.profit);
    console.log('Dimension:', dimension);
    console.log('=== END MAPPING ===')

    // Check for financial metrics
    if (!updatedMapping.revenue && !updatedMapping.expense && !updatedMapping.profit) {
      console.error('ERROR: No financial metrics found');
      return {
        success: false,
        error: 'No financial metrics found (revenue, expense, or profit required)',
        mapping: updatedMapping,
        availableColumns: columns
      };
    }

    // If no dimension found, use row index
    let finalDimension = dimension;
    if (!finalDimension) {
      console.log('No dimension column found, using row index');
      finalDimension = '__row_index__';
      // Add row index to data
      calculatedData.forEach((row, idx) => {
        row[finalDimension] = `Row ${idx + 1}`;
      });
    }

    // Step 4: Group data by dimension
    const grouped = {};

    calculatedData.forEach((row, idx) => {
      const dimValue = String(row[finalDimension] || '').trim();

      if (!dimValue) {
        console.warn(`Row ${idx} has empty dimension value`);
        return;
      }

      if (!grouped[dimValue]) {
        grouped[dimValue] = {
          [finalDimension]: dimValue,
          revenue: 0,
          expense: 0,
          profit: 0
        };
      }

      // Sum revenue
      if (updatedMapping.revenue) {
        const val = this.parseNumber(row[updatedMapping.revenue]);
        if (val !== null) grouped[dimValue].revenue += val;
      }

      // Sum expense
      if (updatedMapping.expense) {
        const val = this.parseNumber(row[updatedMapping.expense]);
        if (val !== null) grouped[dimValue].expense += val;
      }

      // Sum profit
      if (updatedMapping.profit) {
        const val = this.parseNumber(row[updatedMapping.profit]);
        if (val !== null) grouped[dimValue].profit += val;
      }
    });

    const aggregatedData = Object.values(grouped);

    console.log('Grouped data before calculation:', aggregatedData.slice(0, 3));

    // Ensure metrics are calculated correctly
    aggregatedData.forEach(item => {
      // Ensure all exist with at least 0
      if (!item.revenue) item.revenue = 0;
      if (!item.expense) item.expense = 0;
      if (!item.profit) item.profit = 0;

      // Always calculate profit from revenue - expense if both exist
      if (updatedMapping.revenue && updatedMapping.expense) {
        item.profit = item.revenue - item.expense;
      }
    });

    console.log('Grouped data after calculation:', aggregatedData.slice(0, 3));
    console.log('Financial columns in result:', { revenue: updatedMapping.revenue, expense: updatedMapping.expense, profit: updatedMapping.profit });

    const summary = {
      totalRevenue: aggregatedData.reduce((sum, item) => sum + (item.revenue || 0), 0),
      totalExpense: aggregatedData.reduce((sum, item) => sum + (item.expense || 0), 0),
      totalProfit: aggregatedData.reduce((sum, item) => sum + (item.profit || 0), 0),
      dataPoints: aggregatedData.length
    };

    console.log('Aggregated data:', aggregatedData);
    console.log('Summary:', summary);
    console.log('=== FINANCIAL ANALYSIS COMPLETE ===');

    return {
      success: true,
      financialColumns: {
        revenue: updatedMapping.revenue,
        expense: updatedMapping.expense,
        profit: updatedMapping.profit
      },
      selectedCategory: {
        name: finalDimension,
        cardinality: aggregatedData.length
      },
      aggregatedData,
      summary
    };
  }
}

export default FinancialAnalysisService;
