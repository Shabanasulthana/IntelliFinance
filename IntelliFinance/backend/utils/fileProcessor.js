import path from 'path'
import XLSX from 'xlsx'
import fs from 'fs'

export const getFileType = (mimetype, filename) => {
  const ext = path.extname(filename).toLowerCase();

  if (mimetype.includes('spreadsheet') || mimetype.includes('excel') || ext.includes('xls')) {
    return 'excel';
  } else if (mimetype.includes('csv') || ext === '.csv') {
    return 'csv';
  } else if (mimetype.includes('pdf') || ext === '.pdf') {
    return 'pdf';
  } else if (mimetype.includes('image')) {
    return 'image';
  }

  return 'unknown';
};

export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

export const createDocumentMetadata = (file) => {
  const docType = getFileType(file.mimetype, file.originalname);
  let columns = [];
  let rowCount = 0;

  // Try to extract columns and row count immediately
  try {
    if (docType === 'excel' || docType === 'csv') {
      console.log('Attempting to parse file:', file.path);
      const workbook = XLSX.readFile(file.path);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      if (jsonData.length > 0) {
        columns = Object.keys(jsonData[0]);
        rowCount = jsonData.length;
        console.log('Successfully extracted columns:', columns);
        console.log('Row count:', rowCount);
      } else {
        console.warn('No data rows found in file');
      }
    }
  } catch (err) {
    console.error('Could not pre-parse file:', err.message);
    console.error('File path:', file.path);
    console.error('File exists:', fs.existsSync(file.path));
  }

  console.log('Metadata being created with columns:', columns, 'rowCount:', rowCount);

  return {
    filename: file.filename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    fileSize: file.size,
    filePath: file.path,
    documentType: docType,
    status: 'uploaded',
    uploadedAt: new Date(),
    metadata: {
      columns: columns && columns.length > 0 ? columns : [],
      rowCount: rowCount || 0,
      imageFormat: docType === 'image'
        ? path.extname(file.originalname).toLowerCase().replace('.', '')
        : null
    }
  };
};

export const parseExcelFile = (filePath) => {
  try {
    const workbook = XLSX.readFile(filePath);
    const sheets = workbook.SheetNames;
    const data = {};
    const columns = [];
    let totalRows = 0;

    sheets.forEach(sheet => {
      const worksheet = workbook.Sheets[sheet];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);
      data[sheet] = jsonData;
      totalRows += jsonData.length;

      if (jsonData.length > 0) {
        const sheetColumns = Object.keys(jsonData[0]);
        columns.push(...sheetColumns);
      }
    });

    const uniqueColumns = [...new Set(columns)];

    return {
      sheets,
      columns: uniqueColumns,
      columnCount: uniqueColumns.length,
      data,
      rowCount: totalRows,
      metadata: {
        totalSheets: sheets.length,
        columnTypes: detectColumnTypes(data, uniqueColumns),
        sampleData: Object.values(data)[0]?.slice(0, 5) || []
      }
    };
  } catch (error) {
    throw new Error(`Excel parsing failed: ${error.message}`);
  }
};

export const parseCSVFile = (filePath) => {
  try {
    const workbook = XLSX.readFile(filePath);
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const jsonData = XLSX.utils.sheet_to_json(worksheet);

    const columns = jsonData.length > 0 ? Object.keys(jsonData[0]) : [];

    return {
      columns,
      columnCount: columns.length,
      data: jsonData,
      rowCount: jsonData.length,
      metadata: {
        columnTypes: detectColumnTypes({ data: jsonData }, columns),
        sampleData: jsonData.slice(0, 5)
      }
    };
  } catch (error) {
    throw new Error(`CSV parsing failed: ${error.message}`);
  }
};

const detectColumnTypes = (data, columns) => {
  const types = {};
  const sampleData = data.data || Object.values(data)[0] || [];

  columns.forEach(col => {
    if (sampleData.length > 0) {
      const value = sampleData[0][col];
      if (!isNaN(parseFloat(value)) && value !== '') {
        types[col] = 'numeric';
      } else if (new Date(value).getTime() > 0) {
        types[col] = 'date';
      } else {
        types[col] = 'text';
      }
    } else {
      types[col] = 'unknown';
    }
  });

  return types;
};

export const validateData = (data, columns) => {
  const errors = [];
  const warnings = [];
  const stats = {
    emptyValues: {},
    duplicateRows: 0,
    outliers: {}
  };

  if (!data || data.length === 0) {
    errors.push('No data found in file');
    return { isValid: false, errors, warnings, stats };
  }

  if (columns.length === 0) {
    errors.push('No columns detected');
    return { isValid: false, errors, warnings, stats };
  }

  // Check for large datasets
  if (data.length > 100000) {
    warnings.push(`Large dataset detected: ${data.length.toLocaleString()} rows. Processing may take longer.`);
  }

  if (columns.length > 1000) {
    warnings.push(`Large number of columns detected: ${columns.length}. Processing performance may be affected.`);
  }

  // Check for missing values per column
  columns.forEach((col) => {
    let emptyCount = 0;
    data.forEach(row => {
      if (row[col] === undefined || row[col] === null || row[col] === '') {
        emptyCount++;
      }
    });

    const emptyPercentage = (emptyCount / data.length) * 100;
    stats.emptyValues[col] = { count: emptyCount, percentage: emptyPercentage };

    if (emptyPercentage > 50) {
      warnings.push(`Column "${col}" has ${emptyPercentage.toFixed(1)}% missing values`);
    }
  });

  // Check for duplicate rows
  const rowStrings = new Set();
  data.forEach(row => {
    const rowStr = JSON.stringify(row);
    if (rowStrings.has(rowStr)) {
      stats.duplicateRows++;
    } else {
      rowStrings.add(rowStr);
    }
  });

  if (stats.duplicateRows > 0) {
    warnings.push(`${stats.duplicateRows} duplicate rows detected`);
  }

  // Check if there's numeric data for analysis
  const hasNumericData = data.some(row =>
    columns.some(col => !isNaN(parseFloat(row[col])) && row[col] !== '')
  );

  if (!hasNumericData) {
    warnings.push('No numeric data detected - forecasting and analysis features may be limited');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    stats,
    dataQuality: calculateDataQuality(stats, data.length, columns.length)
  };
};

const calculateDataQuality = (stats, rowCount, colCount) => {
  let qualityScore = 100;

  // Reduce score for missing values
  Object.values(stats.emptyValues).forEach(({ percentage }) => {
    qualityScore -= percentage * 0.1;
  });

  // Reduce score for duplicates
  qualityScore -= (stats.duplicateRows / rowCount) * 10;

  return Math.max(0, Math.round(qualityScore));
};

export const extractTextFromPDF = async (filePath) => {
  // Placeholder - would use pdf-parse or pdfjs
  return {
    text: 'PDF content',
    pages: 1
  };
};

export const processFinancialData = (data) => {
  const processedData = data.map(row => {
    const processed = {};
    Object.keys(row).forEach(key => {
      const value = row[key];
      if (!isNaN(value) && value !== '') {
        processed[key] = parseFloat(value);
      } else {
        processed[key] = String(value).trim();
      }
    });
    return processed;
  });

  return processedData;
};
