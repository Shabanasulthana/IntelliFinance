// Generate data with Date + Revenue only
export const generateDateRevenueData = (rowCount = 50) => {
  const data = [];
  const startDate = new Date('2023-01-01');

  for (let i = 0; i < rowCount; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);

    data.push({
      Date: date.toISOString().split('T')[0],
      Revenue: Math.floor(Math.random() * 50000) + 5000
    });
  }
  return data;
};

// Generate data with Location + Revenue + Expenses
export const generateLocationRevenueExpensesData = (rowCount = 50) => {
  const locations = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego'];

  const data = [];
  for (let i = 0; i < rowCount; i++) {
    const revenue = Math.floor(Math.random() * 50000) + 5000;
    const expenses = Math.floor(revenue * (0.3 + Math.random() * 0.2));

    data.push({
      Location: locations[Math.floor(Math.random() * locations.length)],
      Revenue: revenue,
      Expenses: expenses
    });
  }
  return data;
};

// Generate data with Product + Revenue + Profit
export const generateProductRevenueData = (rowCount = 50) => {
  const products = ['Laptop', 'Monitor', 'Keyboard', 'Mouse', 'Headphones'];

  const data = [];
  for (let i = 0; i < rowCount; i++) {
    const revenue = Math.floor(Math.random() * 50000) + 5000;
    const profit = Math.floor(revenue * (0.2 + Math.random() * 0.4));

    data.push({
      Product: products[Math.floor(Math.random() * products.length)],
      Revenue: revenue,
      Profit: profit
    });
  }
  return data;
};

// Generate data with Date + Location + Revenue + Expenses + Profit
export const generateSampleFinancialData = (rowCount = 100) => {
  const locations = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix'];
  const products = ['Product A', 'Product B', 'Product C', 'Product D', 'Product E'];

  const data = [];
  const startDate = new Date('2023-01-01');

  for (let i = 0; i < rowCount; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);

    const unitsSold = Math.floor(Math.random() * 100) + 10;
    const unitPrice = Math.floor(Math.random() * 500) + 50;
    const revenue = unitsSold * unitPrice;
    const expenses = Math.floor(revenue * (0.3 + Math.random() * 0.3));
    const profit = revenue - expenses;

    data.push({
      Date: date.toISOString().split('T')[0],
      Location: locations[Math.floor(Math.random() * locations.length)],
      Product: products[Math.floor(Math.random() * products.length)],
      UnitsSold: unitsSold,
      UnitPrice: unitPrice,
      Revenue: revenue,
      Expenses: expenses,
      Profit: profit
    });
  }

  return data;
};

export const generateSampleCSV = (rowCount = 100, type = 'full') => {
  let data;

  switch(type) {
    case 'date-revenue':
      data = generateDateRevenueData(rowCount);
      break;
    case 'location-revenue':
      data = generateLocationRevenueExpensesData(rowCount);
      break;
    case 'product-revenue':
      data = generateProductRevenueData(rowCount);
      break;
    default:
      data = generateSampleFinancialData(rowCount);
  }

  // Headers
  const headers = Object.keys(data[0]);
  let csv = headers.join(',') + '\n';

  // Rows
  data.forEach(row => {
    csv += headers.map(h => {
      const val = row[h];
      if (typeof val === 'string' && val.includes(',')) {
        return `"${val}"`;
      }
      return val;
    }).join(',') + '\n';
  });

  return csv;
};
