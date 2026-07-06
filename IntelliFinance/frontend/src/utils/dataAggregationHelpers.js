// Advanced data aggregation helpers for complex scenarios

// Safely parse numeric values
export const parseNumber = (value) => {
  if (value === null || value === undefined || value === '') return 0
  const parsed = parseFloat(value)
  return isNaN(parsed) ? 0 : parsed
}

// Aggregate financial metrics from a group of records
export const aggregateMetrics = (records, columnMapping) => {
  const result = {
    revenue: 0,
    expenses: 0,
    profit: 0,
    count: records.length,
    details: {}
  }

  if (!records || records.length === 0) return result

  records.forEach(record => {
    result.revenue += parseNumber(record[columnMapping.revenue])
    result.expenses += parseNumber(record[columnMapping.expenses])
    result.profit += parseNumber(record[columnMapping.profit])
  })

  // Calculate derived metrics
  result.profitMargin = result.revenue > 0 
    ? (result.profit / result.revenue) * 100 
    : 0
  
  result.expenseRatio = result.revenue > 0 
    ? (result.expenses / result.revenue) * 100 
    : 0

  result.avgRevenue = result.revenue / result.count
  result.avgExpenses = result.expenses / result.count
  result.avgProfit = result.profit / result.count

  return result
}

// Detect outliers in a dataset
export const detectOutliers = (data, key, threshold = 2) => {
  const values = data.map(item => parseNumber(item[key]))
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length
  const stdDev = Math.sqrt(variance)

  return {
    mean,
    stdDev,
    outliers: data.filter(item => 
      Math.abs(parseNumber(item[key]) - mean) > threshold * stdDev
    )
  }
}

// Calculate year-over-year growth
export const calculateYoYGrowth = (currentYear, previousYear, key) => {
  const current = parseNumber(currentYear[key])
  const previous = parseNumber(previousYear[key])
  
  if (previous === 0) return previous === 0 && current === 0 ? 0 : 100
  
  return ((current - previous) / Math.abs(previous)) * 100
}

// Calculate month-over-month growth
export const calculateMoMGrowth = (currentMonth, previousMonth, key) => {
  return calculateYoYGrowth(currentMonth, previousMonth, key)
}

// Forecast future value using simple moving average
export const forecastMovingAverage = (data, key, periods = 3, steps = 1) => {
  const values = data.map(item => parseNumber(item[key]))
  
  if (values.length < periods) {
    return null // Not enough data
  }

  const lastValues = values.slice(-periods)
  const average = lastValues.reduce((a, b) => a + b, 0) / periods
  
  // Simple linear forecast
  const forecast = []
  for (let i = 0; i < steps; i++) {
    forecast.push(average * (1 + i * 0.05)) // Assumes 5% growth per period
  }
  
  return forecast
}

// Segment data by performance tier
export const segmentByPerformance = (data, key) => {
  const values = data.map(item => parseNumber(item[key]))
  const sorted = [...values].sort((a, b) => a - b)
  
  const q1 = sorted[Math.floor(sorted.length * 0.25)]
  const q3 = sorted[Math.floor(sorted.length * 0.75)]
  
  return {
    high: data.filter(item => parseNumber(item[key]) >= q3),
    medium: data.filter(item => {
      const val = parseNumber(item[key])
      return val >= q1 && val < q3
    }),
    low: data.filter(item => parseNumber(item[key]) < q1)
  }
}

// Calculate cumulative values for progression analysis
export const calculateCumulative = (data, key) => {
  let cumulative = 0
  return data.map(item => {
    cumulative += parseNumber(item[key])
    return {
      ...item,
      [`${key}_cumulative`]: cumulative
    }
  })
}

// Find peak and trough periods
export const findPeaksAndTroughs = (data, key, windowSize = 3) => {
  const peaks = []
  const troughs = []
  
  for (let i = windowSize; i < data.length - windowSize; i++) {
    const current = parseNumber(data[i][key])
    const before = data.slice(Math.max(0, i - windowSize), i)
      .map(d => parseNumber(d[key]))
      .reduce((a, b) => a + b, 0) / windowSize
    const after = data.slice(i + 1, Math.min(data.length, i + windowSize + 1))
      .map(d => parseNumber(d[key]))
      .reduce((a, b) => a + b, 0) / windowSize

    if (current > before && current > after) {
      peaks.push({ index: i, value: current, label: data[i] })
    } else if (current < before && current < after) {
      troughs.push({ index: i, value: current, label: data[i] })
    }
  }

  return { peaks, troughs }
}

// Generate statistical summary
export const generateStatistics = (data, key) => {
  const values = data.map(item => parseNumber(item[key]))
  const sorted = [...values].sort((a, b) => a - b)

  const sum = values.reduce((a, b) => a + b, 0)
  const mean = sum / values.length
  const median = values.length % 2 === 0
    ? (sorted[values.length / 2 - 1] + sorted[values.length / 2]) / 2
    : sorted[Math.floor(values.length / 2)]

  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length
  const stdDev = Math.sqrt(variance)

  return {
    count: values.length,
    sum,
    mean,
    median,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    variance,
    stdDev,
    range: sorted[sorted.length - 1] - sorted[0],
    quartile1: sorted[Math.floor(sorted.length * 0.25)],
    quartile3: sorted[Math.floor(sorted.length * 0.75)],
    iqr: sorted[Math.floor(sorted.length * 0.75)] - sorted[Math.floor(sorted.length * 0.25)]
  }
}

// Compare two time periods
export const comparePeriods = (period1Data, period2Data, columnMapping) => {
  const metrics1 = aggregateMetrics(period1Data, columnMapping)
  const metrics2 = aggregateMetrics(period2Data, columnMapping)

  return {
    revenueGrowth: calculateYoYGrowth(metrics2, metrics1, 'revenue'),
    expenseGrowth: calculateYoYGrowth(metrics2, metrics1, 'expenses'),
    profitGrowth: calculateYoYGrowth(metrics2, metrics1, 'profit'),
    marginChange: metrics2.profitMargin - metrics1.profitMargin,
    period1: metrics1,
    period2: metrics2
  }
}

// Identify top performers
export const getTopPerformers = (data, key, limit = 5) => {
  return [...data]
    .sort((a, b) => parseNumber(b[key]) - parseNumber(a[key]))
    .slice(0, limit)
}

// Identify bottom performers
export const getBottomPerformers = (data, key, limit = 5) => {
  return [...data]
    .sort((a, b) => parseNumber(a[key]) - parseNumber(b[key]))
    .slice(0, limit)
}

// Calculate category performance index
export const calculatePerformanceIndex = (data, revenueKey, profitKey) => {
  const maxRevenue = Math.max(...data.map(d => parseNumber(d[revenueKey])))
  const maxProfit = Math.max(...data.map(d => parseNumber(d[profitKey])))

  return data.map(item => ({
    ...item,
    performanceIndex: (
      (parseNumber(item[revenueKey]) / maxRevenue) * 0.6 +
      (parseNumber(item[profitKey]) / maxProfit) * 0.4
    ) * 100
  }))
}
