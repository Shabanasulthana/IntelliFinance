import { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell
} from 'recharts';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export default function FinancialAnalysisDashboard({ documentId, onDataLoaded }) {
  const [analysis, setAnalysis] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchFinancialAnalysis();
  }, [documentId]);

  const fetchFinancialAnalysis = async () => {
    try {
      setLoading(true);
      setError(null);

      const userId = localStorage.getItem('userId') || 'user123';
      const response = await axios.get(
        `${API_BASE_URL}/processing/financial-analysis/${documentId}`,
        {
          headers: { 'x-user-id': userId }
        }
      );

      if (response.data.success) {
        setAnalysis(response.data.analysis);
        setSelectedCategory(response.data.analysis.selectedCategory);
        if (onDataLoaded) {
          onDataLoaded(response.data.analysis);
        }
      }
    } catch (err) {
      console.error('Error fetching financial analysis:', err);
      setError(err.response?.data?.error || 'Failed to analyze data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Analyzing financial data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <h3 className="text-red-900 font-semibold mb-2">Analysis Error</h3>
        <p className="text-red-800">{error}</p>
        <button
          onClick={fetchFinancialAnalysis}
          className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!analysis) {
    return <div className="text-gray-500">No analysis data available</div>;
  }

  const { financialColumns = {}, selectedCategory: category, aggregatedData = [], summary = {}, categoryOptions = [] } = analysis;

  const hasProfit = !!financialColumns.profit;
  const hasRevenue = !!financialColumns.revenue;
  const hasExpense = !!financialColumns.expense;

  if (!aggregatedData || aggregatedData.length === 0) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
        <h3 className="text-yellow-900 font-semibold mb-2">No Data</h3>
        <p className="text-yellow-800">No aggregated data available for charts</p>
      </div>
    );
  }

  const chartData = aggregatedData.map(item => ({
    ...item,
    profit: item.profit || 0,
    revenue: item.revenue || 0,
    expense: item.expense || 0,
    [category?.name]: item[category?.name] || item[Object.keys(item)[0]] || 'Unknown'
  }));

  const colors = {
    profit: '#10b981',
    revenue: '#3b82f6',
    expenses: '#ef4444'
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        {categoryOptions.length > 1 && (
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Categorize by:
            </label>
            <select
              value={selectedCategory?.name || ''}
              onChange={(e) => {
                const selected = categoryOptions.find(opt => opt.name === e.target.value);
                setSelectedCategory(selected);
              }}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {categoryOptions.map(cat => (
                <option key={cat.name} value={cat.name}>
                  {cat.name} ({cat.cardinality} categories)
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="text-sm text-gray-600">
          <p>Analyzed by: <strong>{category?.name}</strong></p>
          <p>Data points: <strong>{summary.dataPoints}</strong></p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {hasRevenue && (
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
            <h3 className="text-sm font-medium text-gray-600 mb-2">Total Revenue</h3>
            <p className="text-3xl font-bold text-gray-900">
              ${summary.totalRevenue?.toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </p>
          </div>
        )}

        {hasExpense && (
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-red-500">
            <h3 className="text-sm font-medium text-gray-600 mb-2">Total Expenses</h3>
            <p className="text-3xl font-bold text-gray-900">
              ${summary.totalExpense?.toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </p>
          </div>
        )}

        {hasProfit && (
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500">
            <h3 className="text-sm font-medium text-gray-600 mb-2">Total Profit</h3>
            <p className="text-3xl font-bold text-gray-900">
              ${summary.totalProfit?.toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </p>
            {hasRevenue && hasExpense && (
              <p className="text-sm text-gray-500 mt-2">
                Margin: {((summary.totalProfit / summary.totalRevenue) * 100).toFixed(1)}%
              </p>
            )}
          </div>
        )}
      </div>

      {/* Profit vs Revenue Chart */}
      {chartData && chartData.length > 0 && hasRevenue && hasProfit && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Profit vs Revenue by {category?.name || 'Category'}</h3>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={category?.name || Object.keys(chartData[0]).find(k => k !== 'revenue' && k !== 'profit' && k !== 'expense')} />
              <YAxis />
              <Tooltip
                formatter={(value) => `$${value?.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}
              />
              <Legend />
              <Bar dataKey="revenue" fill={colors.revenue} name="Revenue" />
              <Bar dataKey="profit" fill={colors.profit} name="Profit" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Profit vs Expenses Chart */}
      {chartData && chartData.length > 0 && hasExpense && hasProfit && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Profit vs Expenses by {category?.name || 'Category'}</h3>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={category?.name || Object.keys(chartData[0]).find(k => k !== 'revenue' && k !== 'profit' && k !== 'expense')} />
              <YAxis />
              <Tooltip
                formatter={(value) => `$${value?.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}
              />
              <Legend />
              <Bar dataKey="expense" fill={colors.expenses} name="Expenses" />
              <Bar dataKey="profit" fill={colors.profit} name="Profit" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Expenses Only Chart */}
      {chartData && chartData.length > 0 && hasExpense && !hasProfit && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Expenses by {category?.name || 'Category'}</h3>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={category?.name || Object.keys(chartData[0]).find(k => k !== 'revenue' && k !== 'profit' && k !== 'expense')} />
              <YAxis />
              <Tooltip
                formatter={(value) => `$${value?.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}
              />
              <Legend />
              <Bar dataKey="expense" fill={colors.expenses} name="Expenses" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Comparison Chart - whichever metrics are available */}
      {chartData && chartData.length > 0 && (hasRevenue || hasExpense || hasProfit) && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Financial Metrics Overview</h3>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={category?.name || Object.keys(chartData[0]).find(k => k !== 'revenue' && k !== 'profit' && k !== 'expense')} />
              <YAxis />
              <Tooltip
                formatter={(value) => `$${value?.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}
              />
              <Legend />
              {hasRevenue && (
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke={colors.revenue}
                  name="Revenue"
                  strokeWidth={2}
                />
              )}
              {hasExpense && (
                <Line
                  type="monotone"
                  dataKey="expense"
                  stroke={colors.expenses}
                  name="Expenses"
                  strokeWidth={2}
                />
              )}
              {hasProfit && (
                <Line
                  type="monotone"
                  dataKey="profit"
                  stroke={colors.profit}
                  name="Profit"
                  strokeWidth={2}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Detailed Data Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Detailed Data</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">{category?.name}</th>
                {hasRevenue && <th className="px-6 py-3 text-right text-sm font-medium text-gray-700">Revenue</th>}
                {hasExpense && <th className="px-6 py-3 text-right text-sm font-medium text-gray-700">Expenses</th>}
                {hasProfit && <th className="px-6 py-3 text-right text-sm font-medium text-gray-700">Profit</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {chartData.map((row, idx) => (
                <tr key={idx} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm text-gray-900 font-medium">{row[category?.name]}</td>
                  {hasRevenue && (
                    <td className="px-6 py-4 text-right text-sm text-gray-900">
                      ${row.revenue?.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </td>
                  )}
                  {hasExpense && (
                    <td className="px-6 py-4 text-right text-sm text-gray-900">
                      ${row.expense?.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </td>
                  )}
                  {hasProfit && (
                    <td className="px-6 py-4 text-right text-sm font-medium">
                      <span className={row.profit >= 0 ? 'text-green-600' : 'text-red-600'}>
                        ${row.profit?.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                      </span>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
