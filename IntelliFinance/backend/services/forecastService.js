class ForecastService {
  calculateLinearRegression(data, valueKey) {
    if (!data || data.length < 2) {
      throw new Error('Insufficient data for forecasting');
    }

    const values = data.map(d => parseFloat(d[valueKey]) || 0).filter(v => !isNaN(v));
    const n = values.length;
    const indices = Array.from({ length: n }, (_, i) => i);

    const sumX = indices.reduce((a, b) => a + b, 0);
    const sumY = values.reduce((a, b) => a + b, 0);
    const sumXY = indices.reduce((sum, x, i) => sum + x * values[i], 0);
    const sumX2 = indices.reduce((sum, x) => sum + x * x, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    return { slope, intercept, r2: this.calculateR2(values, slope, intercept, indices) };
  }

  calculateR2(values, slope, intercept, indices) {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const ssRes = values.reduce((sum, y, i) => {
      const predicted = slope * indices[i] + intercept;
      return sum + Math.pow(y - predicted, 2);
    }, 0);
    const ssTot = values.reduce((sum, y) => sum + Math.pow(y - mean, 2), 0);
    return ssTot === 0 ? 0 : 1 - (ssRes / ssTot);
  }

  forecast(data, valueKey, periods = 12) {
    const { slope, intercept, r2 } = this.calculateLinearRegression(data, valueKey);
    const n = data.length;
    const forecasts = [];

    for (let i = 0; i < periods; i++) {
      const forecastValue = slope * (n + i) + intercept;
      forecasts.push({
        period: n + i + 1,
        value: Math.round(forecastValue * 100) / 100,
        confidence: r2 > 0.7 ? 'high' : r2 > 0.5 ? 'medium' : 'low'
      });
    }

    return {
      model: 'linear-regression',
      r2Score: Math.round(r2 * 100) / 100,
      slope: Math.round(slope * 100) / 100,
      forecasts
    };
  }

  calculateMovingAverage(data, valueKey, period = 12) {
    const values = data.map(d => parseFloat(d[valueKey]) || 0).filter(v => !isNaN(v));
    const movingAverages = [];

    for (let i = period - 1; i < values.length; i++) {
      const average = values.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0) / period;
      movingAverages.push({
        index: i,
        value: Math.round(average * 100) / 100
      });
    }

    return movingAverages;
  }

  calculateTrend(data, valueKey) {
    const values = data.map(d => parseFloat(d[valueKey]) || 0).filter(v => !isNaN(v));
    const current = values[values.length - 1];
    const previous = values[values.length - 2] || current;
    const change = current - previous;
    const percentChange = (change / previous) * 100;

    return {
      current,
      change: Math.round(change * 100) / 100,
      percentChange: Math.round(percentChange * 100) / 100,
      trend: change > 0 ? 'uptrend' : change < 0 ? 'downtrend' : 'stable'
    };
  }

  calculateVolatility(data, valueKey) {
    const values = data.map(d => parseFloat(d[valueKey]) || 0).filter(v => !isNaN(v));
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);
    const coefficientOfVariation = (stdDev / mean) * 100;

    return {
      stdDeviation: Math.round(stdDev * 100) / 100,
      variance: Math.round(variance * 100) / 100,
      coefficientOfVariation: Math.round(coefficientOfVariation * 100) / 100
    };
  }

  identifyAnomalies(data, valueKey, threshold = 2) {
    const values = data.map(d => parseFloat(d[valueKey]) || 0).filter(v => !isNaN(v));
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);

    const anomalies = [];
    values.forEach((value, index) => {
      const zScore = Math.abs((value - mean) / stdDev);
      if (zScore > threshold) {
        anomalies.push({
          index,
          value,
          zScore: Math.round(zScore * 100) / 100,
          type: zScore > threshold * 1.5 ? 'severe' : 'mild'
        });
      }
    });

    return anomalies;
  }

  generateFinancialMetrics(data, valueKey) {
    const values = data.map(d => parseFloat(d[valueKey]) || 0).filter(v => !isNaN(v));

    return {
      min: Math.min(...values),
      max: Math.max(...values),
      mean: Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100,
      median: this.calculateMedian(values),
      mode: this.calculateMode(values),
      range: Math.max(...values) - Math.min(...values),
      q1: this.calculatePercentile(values, 25),
      q3: this.calculatePercentile(values, 75)
    };
  }

  calculateMedian(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  calculateMode(values) {
    const frequency = {};
    values.forEach(v => {
      frequency[v] = (frequency[v] || 0) + 1;
    });
    let maxFreq = 0;
    let mode = null;
    Object.keys(frequency).forEach(key => {
      if (frequency[key] > maxFreq) {
        maxFreq = frequency[key];
        mode = parseFloat(key);
      }
    });
    return mode;
  }

  calculatePercentile(values, percentile) {
    const sorted = [...values].sort((a, b) => a - b);
    const index = (percentile / 100) * (sorted.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index % 1;

    if (lower === upper) {
      return sorted[lower];
    }

    return sorted[lower] * (1 - weight) + sorted[upper] * weight;
  }

  predictFutureValues(data, valueKey, periods = 12) {
    const forecast = this.forecast(data, valueKey, periods);
    const trend = this.calculateTrend(data, valueKey);
    const volatility = this.calculateVolatility(data, valueKey);

    return {
      forecast,
      trend,
      volatility,
      recommendation: this.generateRecommendation(forecast, trend)
    };
  }

  generateRecommendation(forecast, trend) {
    let recommendation = 'Monitor';
    
    if (trend.trend === 'uptrend' && forecast.r2Score > 0.6) {
      recommendation = 'Positive Outlook - Consider increasing allocation';
    } else if (trend.trend === 'downtrend' && forecast.r2Score > 0.6) {
      recommendation = 'Negative Outlook - Consider reducing exposure';
    } else if (trend.trend === 'stable') {
      recommendation = 'Stable Trend - Maintain current position';
    }

    return recommendation;
  }
}

export default new ForecastService();
