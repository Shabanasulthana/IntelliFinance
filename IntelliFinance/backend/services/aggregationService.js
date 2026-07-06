class AggregationService {
  /**
   * Convert Excel serial date to JavaScript Date
   * Excel serial date: days since January 1, 1900
   */
  excelSerialToDate(serialDate) {
    if (typeof serialDate !== 'number') return null;

    // Excel's epoch is 1/1/1900, but it has a leap year bug (thinks 1900 is a leap year)
    const excelEpoch = new Date(1900, 0, 1);
    const daysOffset = serialDate - 1; // Excel starts at 1, not 0
    const date = new Date(excelEpoch.getTime() + daysOffset * 24 * 60 * 60 * 1000);

    return date;
  }

  /**
   * Parse various date formats and return a Date object
   */
  parseDate(dateValue) {
    if (!dateValue) return null;

    // If it's already a Date, return it
    if (dateValue instanceof Date) return dateValue;

    const numValue = parseFloat(dateValue);

    // Check if it's an Excel serial date (typically between 1 and 60000)
    if (!isNaN(numValue) && numValue > 0 && numValue < 100000) {
      const converted = this.excelSerialToDate(numValue);
      if (converted && !isNaN(converted.getTime())) {
        return converted;
      }
    }

    // Try parsing as standard date string
    const date = new Date(dateValue);
    if (!isNaN(date.getTime())) {
      return date;
    }

    return null;
  }

  /**
   * Format date for display
   */
  formatDateKey(date, period = 'month') {
    if (!(date instanceof Date) || isNaN(date.getTime())) {
      return null;
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    if (period === 'day') {
      return `${year}-${month}-${day}`;
    } else if (period === 'month') {
      return `${year}-${month}`;
    } else if (period === 'year') {
      return `${year}`;
    }

    return `${year}-${month}-${day}`;
  }

  /**
   * Detect date columns and calculate time-series groupings
   */
  detectDateColumn(data, columns) {
    for (const col of columns) {
      if (this.isDateColumn(data, col)) {
        return col;
      }
    }
    return null;
  }

  isDateColumn(data, col) {
    const datePatterns = ['date', 'day', 'month', 'time', 'timestamp', 'period', 'year', 'week', 'quarter'];
    const colLower = col.toLowerCase();

    // Direct match for date-like column names
    if (datePatterns.some(p => colLower.includes(p))) {
      return true;
    }

    // Check if values are month names or dates
    const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
                       'january', 'february', 'march', 'april', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

    const sample = data.slice(0, Math.min(50, data.length));
    let monthCount = 0;
    let dateCount = 0;
    let dateFormatCount = 0;

    sample.forEach(row => {
      const val = String(row[col]).toLowerCase().trim();
      if (val && val !== 'null' && val !== 'undefined' && val !== '') {
        // Check for month names
        if (monthNames.some(month => val === month || val.startsWith(month))) {
          monthCount++;
        } else if (/^\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}$/.test(val)) {
          // Check for date format (MM/DD/YYYY, DD-MM-YYYY, etc.)
          dateFormatCount++;
        } else {
          // Check for actual dates
          const date = new Date(val);
          if (!isNaN(date.getTime()) && date.getFullYear() > 1900 && date.getFullYear() < 2100) {
            dateCount++;
          }
        }
      }
    });

    const totalDateLike = monthCount + dateCount + dateFormatCount;
    const threshold = sample.length > 0 ? (totalDateLike / sample.length) >= 0.3 : false;

    return totalDateLike > 0 && threshold;
  }

  /**
   * Detect location columns
   */
  detectLocationColumn(data, columns) {
    for (const col of columns) {
      if (this.isLocationColumn(col)) {
        return col;
      }
    }
    return null;
  }

  isLocationColumn(col) {
    const locationPatterns = ['location', 'region', 'city', 'country', 'state', 'territory', 'area', 'branch'];
    const colLower = col.toLowerCase();
    return locationPatterns.some(p => colLower.includes(p));
  }

  /**
   * Detect revenue/profit/expense columns
   */
  detectFinancialColumns(columns) {
    const financialMap = {
      revenue: ['revenue', 'sales', 'income', 'turnover', 'gross sales', 'total sales', 'earned', 'proceeds', 'receipts', 'amount'],
      expenses: ['expenses', 'costs', 'expenditure', 'spending', 'cost of goods', 'cogs', 'cost', 'expense', 'outlay', 'disbursement', 'cost_of_goods'],
      profit: ['profit', 'earnings', 'net income', 'net profit', 'net earnings', 'gain', 'net', 'surplus'],
      units: ['units', 'quantity', 'qty', 'sold', 'units_sold', 'units sold', 'quantity sold', 'count', 'volume', 'order_qty'],
      price: ['price', 'unit price', 'rate', 'unit cost', 'cost per unit', 'unit_price', 'unit_cost', 'value', 'unit_price_sell']
    };

    const detected = {};

    console.log('Detecting financial columns from:', columns);

    columns.forEach(col => {
      const colLower = col.toLowerCase().trim();
      Object.keys(financialMap).forEach(type => {
        if (!detected[type]) {
          if (financialMap[type].some(p => colLower.includes(p) || colLower === p)) {
            detected[type] = col;
            console.log(`Detected ${type}: ${col}`);
          }
        }
      });
    });

    console.log('Final detected columns:', detected);
    return detected;
  }

  /**
   * Calculate derived metrics (profit = revenue - expenses, margin, etc.)
   */
  calculateDerivedMetrics(data, financialColumns) {
    const enhanced = data.map(row => {
      const newRow = { ...row };
      const revenue = parseFloat(row[financialColumns.revenue]) || 0;
      const expenses = parseFloat(row[financialColumns.expenses]) || 0;
      const profitValue = parseFloat(row[financialColumns.profit]) || 0;
      const units = parseFloat(row[financialColumns.units]) || 0;

      // Calculate profit if revenue and expenses exist (and profit column doesn't)
      if (financialColumns.revenue && financialColumns.expenses && !financialColumns.profit) {
        newRow.calculatedProfit = revenue - expenses;
      }

      // Use existing profit or calculated profit for margin
      const finalProfit = financialColumns.profit ? profitValue : (revenue - expenses);

      // Calculate profit margin
      if (revenue > 0) {
        newRow.profitMargin = (finalProfit / revenue) * 100;
      } else {
        newRow.profitMargin = 0;
      }

      // Calculate average selling price
      if (financialColumns.revenue && financialColumns.units && units > 0) {
        newRow.avgPrice = revenue / units;
      }

      // Calculate expense ratio
      if (financialColumns.expenses && revenue > 0) {
        newRow.expenseRatio = (expenses / revenue) * 100;
      }

      return newRow;
    });

    return enhanced;
  }

  /**
   * Group data by time period
   */
  groupByTimePeriod(data, dateColumn, period = 'month') {
    if (!dateColumn) return null;

    const grouped = {};
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    data.forEach(row => {
      let dateValue = row[dateColumn];
      if (!dateValue) return;

      let groupKey;
      const dateStrLower = String(dateValue).toLowerCase().trim();

      // Check if it's a month name
      const monthIndex = monthNames.findIndex(m => dateStrLower.startsWith(m.toLowerCase()));

      if (monthIndex !== -1) {
        // It's a month name, use it as the key
        groupKey = String(dateValue).trim();
      } else {
        // Try to parse the date using the new parser
        const date = this.parseDate(dateValue);
        if (!date || isNaN(date.getTime())) {
          return;
        }

        groupKey = this.formatDateKey(date, period);
      }

      if (!groupKey) return;

      if (!grouped[groupKey]) {
        grouped[groupKey] = [];
      }
      grouped[groupKey].push(row);
    });

    return grouped;
  }

  /**
   * Aggregate metrics by time period
   */
  aggregateByTime(data, dateColumn, financialColumns, period = 'month') {
    const grouped = this.groupByTimePeriod(data, dateColumn, period);
    if (!grouped || Object.keys(grouped).length === 0) return null;

    const aggregated = {};

    Object.keys(grouped).forEach(timeKey => {
      const rows = grouped[timeKey];
      aggregated[timeKey] = {
        count: rows.length,
        metrics: {}
      };

      // Aggregate revenue
      if (financialColumns && financialColumns.revenue) {
        const values = rows.map(r => parseFloat(r[financialColumns.revenue]) || 0).filter(v => !isNaN(v));
        if (values.length > 0) {
          aggregated[timeKey].metrics.totalRevenue = values.reduce((a, b) => a + b, 0);
          aggregated[timeKey].metrics.avgRevenue = aggregated[timeKey].metrics.totalRevenue / values.length;
        }
      }

      // Aggregate expenses
      if (financialColumns && financialColumns.expenses) {
        const values = rows.map(r => parseFloat(r[financialColumns.expenses]) || 0).filter(v => !isNaN(v));
        if (values.length > 0) {
          aggregated[timeKey].metrics.totalExpenses = values.reduce((a, b) => a + b, 0);
          aggregated[timeKey].metrics.avgExpenses = aggregated[timeKey].metrics.totalExpenses / values.length;
        }
      }

      // Aggregate profit (calculated or from column)
      if (financialColumns && financialColumns.profit) {
        const values = rows.map(r => parseFloat(r[financialColumns.profit]) || 0).filter(v => !isNaN(v));
        if (values.length > 0) {
          aggregated[timeKey].metrics.totalProfit = values.reduce((a, b) => a + b, 0);
          aggregated[timeKey].metrics.avgProfit = aggregated[timeKey].metrics.totalProfit / values.length;
        }
      } else if (financialColumns && financialColumns.revenue && financialColumns.expenses) {
        // Calculate profit from revenue - expenses if not provided
        const revenue = aggregated[timeKey].metrics.totalRevenue || 0;
        const expenses = aggregated[timeKey].metrics.totalExpenses || 0;
        aggregated[timeKey].metrics.totalProfit = revenue - expenses;
        aggregated[timeKey].metrics.avgProfit = aggregated[timeKey].metrics.totalProfit / rows.length;
      }

      // Aggregate units
      if (financialColumns && financialColumns.units) {
        const values = rows.map(r => parseFloat(r[financialColumns.units]) || 0).filter(v => !isNaN(v));
        if (values.length > 0) {
          aggregated[timeKey].metrics.totalUnits = values.reduce((a, b) => a + b, 0);
        }
      }

      // Calculate margin
      const revenue = aggregated[timeKey].metrics.totalRevenue;
      const profit = aggregated[timeKey].metrics.totalProfit;
      if (revenue !== undefined && profit !== undefined && revenue > 0) {
        aggregated[timeKey].metrics.profitMargin = (profit / revenue) * 100;
      } else {
        aggregated[timeKey].metrics.profitMargin = 0;
      }
    });

    return Object.keys(aggregated).length > 0 ? aggregated : null;
  }

  /**
   * Group data by location
   */
  groupByLocation(data, locationColumn) {
    if (!locationColumn) return null;

    const grouped = {};

    data.forEach(row => {
      const location = row[locationColumn];
      if (!location) return;

      if (!grouped[location]) {
        grouped[location] = [];
      }
      grouped[location].push(row);
    });

    return grouped;
  }

  /**
   * Aggregate metrics by location
   */
  aggregateByLocation(data, locationColumn, financialColumns) {
    const grouped = this.groupByLocation(data, locationColumn);
    if (!grouped || Object.keys(grouped).length === 0) return null;

    const aggregated = {};

    Object.keys(grouped).forEach(location => {
      const rows = grouped[location];
      aggregated[location] = {
        count: rows.length,
        metrics: {}
      };

      // Aggregate revenue
      if (financialColumns && financialColumns.revenue) {
        const values = rows.map(r => parseFloat(r[financialColumns.revenue]) || 0).filter(v => !isNaN(v));
        if (values.length > 0) {
          aggregated[location].metrics.totalRevenue = values.reduce((a, b) => a + b, 0);
          aggregated[location].metrics.avgRevenue = aggregated[location].metrics.totalRevenue / values.length;
        }
      }

      // Aggregate expenses
      if (financialColumns && financialColumns.expenses) {
        const values = rows.map(r => parseFloat(r[financialColumns.expenses]) || 0).filter(v => !isNaN(v));
        if (values.length > 0) {
          aggregated[location].metrics.totalExpenses = values.reduce((a, b) => a + b, 0);
          aggregated[location].metrics.avgExpenses = aggregated[location].metrics.totalExpenses / values.length;
        }
      }

      // Aggregate profit (calculated or from column)
      if (financialColumns && financialColumns.profit) {
        const values = rows.map(r => parseFloat(r[financialColumns.profit]) || 0).filter(v => !isNaN(v));
        if (values.length > 0) {
          aggregated[location].metrics.totalProfit = values.reduce((a, b) => a + b, 0);
          aggregated[location].metrics.avgProfit = aggregated[location].metrics.totalProfit / values.length;
        }
      } else if (financialColumns && financialColumns.revenue && financialColumns.expenses) {
        // Calculate profit from revenue - expenses if not provided
        const revenue = aggregated[location].metrics.totalRevenue || 0;
        const expenses = aggregated[location].metrics.totalExpenses || 0;
        aggregated[location].metrics.totalProfit = revenue - expenses;
        aggregated[location].metrics.avgProfit = aggregated[location].metrics.totalProfit / rows.length;
      }

      // Aggregate units
      if (financialColumns && financialColumns.units) {
        const values = rows.map(r => parseFloat(r[financialColumns.units]) || 0).filter(v => !isNaN(v));
        if (values.length > 0) {
          aggregated[location].metrics.totalUnits = values.reduce((a, b) => a + b, 0);
        }
      }

      // Calculate margin
      const revenue = aggregated[location].metrics.totalRevenue;
      const profit = aggregated[location].metrics.totalProfit;
      if (revenue !== undefined && profit !== undefined && revenue > 0) {
        aggregated[location].metrics.profitMargin = (profit / revenue) * 100;
      } else {
        aggregated[location].metrics.profitMargin = 0;
      }
    });

    return Object.keys(aggregated).length > 0 ? aggregated : null;
  }

  /**
   * Generate dashboard KPIs from financial data
   */
  generateDashboardKPIs(data, financialColumns) {
    const kpis = {
      totalRecords: data.length,
      metrics: {}
    };

    // Ensure financialColumns is an object
    if (!financialColumns || typeof financialColumns !== 'object') {
      financialColumns = {};
    }

    console.log('Generating KPIs from', data.length, 'records');
    console.log('Financial columns:', financialColumns);

    // Overall revenue
    if (financialColumns.revenue) {
      try {
        const values = data.map(r => {
          const val = r[financialColumns.revenue];
          const num = parseFloat(val);
          return !isNaN(num) ? num : 0;
        });

        if (values.length > 0) {
          kpis.metrics.totalRevenue = values.reduce((a, b) => a + b, 0);
          kpis.metrics.avgRevenue = kpis.metrics.totalRevenue / values.length;
          const positiveValues = values.filter(v => v > 0);
          if (positiveValues.length > 0) {
            kpis.metrics.maxRevenue = Math.max(...positiveValues);
            kpis.metrics.minRevenue = Math.min(...positiveValues);
          }
          console.log('Revenue calculated:', kpis.metrics.totalRevenue);
        }
      } catch (e) {
        console.error('Error calculating revenue:', e);
      }
    }

    // Overall expenses
    if (financialColumns.expenses) {
      try {
        const values = data.map(r => {
          const val = r[financialColumns.expenses];
          const num = parseFloat(val);
          return !isNaN(num) ? num : 0;
        });

        if (values.length > 0) {
          kpis.metrics.totalExpenses = values.reduce((a, b) => a + b, 0);
          kpis.metrics.avgExpenses = kpis.metrics.totalExpenses / values.length;
          console.log('Expenses calculated:', kpis.metrics.totalExpenses);
        }
      } catch (e) {
        console.error('Error calculating expenses:', e);
      }
    }

    // Overall profit (calculated or from column)
    if (financialColumns.profit) {
      try {
        const values = data.map(r => {
          const val = r[financialColumns.profit];
          const num = parseFloat(val);
          return !isNaN(num) ? num : 0;
        });

        if (values.length > 0) {
          kpis.metrics.totalProfit = values.reduce((a, b) => a + b, 0);
          kpis.metrics.avgProfit = kpis.metrics.totalProfit / values.length;
          console.log('Profit calculated:', kpis.metrics.totalProfit);
        }
      } catch (e) {
        console.error('Error calculating profit:', e);
      }
    } else if (financialColumns.revenue && financialColumns.expenses &&
               kpis.metrics.totalRevenue !== undefined && kpis.metrics.totalExpenses !== undefined) {
      // Calculate profit from revenue - expenses if not provided
      kpis.metrics.totalProfit = kpis.metrics.totalRevenue - kpis.metrics.totalExpenses;
      kpis.metrics.avgProfit = kpis.metrics.totalProfit / data.length;
      console.log('Profit calculated (revenue - expenses):', kpis.metrics.totalProfit);
    }

    // Overall units
    if (financialColumns.units) {
      try {
        const values = data.map(r => {
          const val = r[financialColumns.units];
          const num = parseFloat(val);
          return !isNaN(num) ? num : 0;
        });

        if (values.length > 0) {
          kpis.metrics.totalUnits = values.reduce((a, b) => a + b, 0);
        }
      } catch (e) {
        console.error('Error calculating units:', e);
      }
    }

    // Profit margin
    if (kpis.metrics.totalRevenue !== undefined && kpis.metrics.totalProfit !== undefined &&
        kpis.metrics.totalRevenue > 0) {
      kpis.metrics.profitMargin = (kpis.metrics.totalProfit / kpis.metrics.totalRevenue) * 100;
    } else {
      kpis.metrics.profitMargin = 0;
    }

    // ROI (if applicable)
    if (kpis.metrics.totalExpenses !== undefined && kpis.metrics.totalProfit !== undefined &&
        kpis.metrics.totalExpenses > 0) {
      kpis.metrics.roi = (kpis.metrics.totalProfit / kpis.metrics.totalExpenses) * 100;
    }

    // Additional metrics
    if (kpis.metrics.totalExpenses !== undefined && kpis.metrics.totalRevenue !== undefined &&
        kpis.metrics.totalRevenue > 0) {
      kpis.metrics.expenseRatio = (kpis.metrics.totalExpenses / kpis.metrics.totalRevenue) * 100;
    }

    console.log('Final KPIs:', kpis);
    return kpis;
  }
}

export default new AggregationService();
