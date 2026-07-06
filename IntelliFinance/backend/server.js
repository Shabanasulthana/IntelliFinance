import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import uploadRoutes from './routes/upload.js';
import documentRoutes from './routes/documents.js';
import userRoutes from './routes/users.js';
import processingRoutes from './routes/processing.js';
import chatRoutes from './routes/chat.js';
import reportRoutes from './routes/reports.js';
import { generateSampleCSV, generateSampleFinancialData } from './utils/sampleDataGenerator.js';
import fs from 'fs';
import path from 'path';

dotenv.config();

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:5173',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'x-user-id']
}));
app.use(express.json());
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'Server is running', timestamp: new Date() });
});

// Test database connection
app.post('/api/test-upload', async (req, res) => {
  try {
    const Document = (await import('./models/Document.js')).default;

    const testDoc = new Document({
      filename: 'test.csv',
      originalName: 'test.csv',
      mimeType: 'text/csv',
      fileSize: 1024,
      filePath: './test.csv',
      documentType: 'csv',
      userId: 'test-user-123',
      status: 'uploaded'
    });

    await testDoc.save();

    res.json({
      success: true,
      message: 'Test document created successfully',
      documentId: testDoc._id
    });
  } catch (error) {
    console.error('Test error:', error);
    res.status(500).json({
      error: 'Test failed',
      details: error.message
    });
  }
});

// Generate sample financial data for testing
app.post('/api/generate-sample-data', async (req, res) => {
  try {
    const Document = (await import('./models/Document.js')).default;
    const { rowCount = 100, userId = 'demo-user-123', type = 'full' } = req.body;

    // Generate CSV content
    const csvContent = generateSampleCSV(rowCount, type);
    const typeNames = {
      'full': 'Complete Financial Data',
      'date-revenue': 'Daily Revenue Data',
      'location-revenue': 'Location Revenue & Expenses',
      'product-revenue': 'Product Revenue & Profit'
    };

    const filename = `sample-${type}-${Date.now()}.csv`;
    const uploadDir = process.env.UPLOAD_DIR || './uploads';

    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const filePath = path.join(uploadDir, filename);
    fs.writeFileSync(filePath, csvContent);

    // Parse columns from first row
    const lines = csvContent.split('\n');
    const columns = lines[0].split(',');

    // Create document record
    const testDoc = new Document({
      filename,
      originalName: `${typeNames[type] || 'Sample Data'}.csv`,
      mimeType: 'text/csv',
      fileSize: Buffer.byteLength(csvContent),
      filePath,
      documentType: 'csv',
      userId,
      status: 'uploaded',
      metadata: {
        columns,
        rowCount,
        validationWarnings: [],
        validationErrors: []
      }
    });

    await testDoc.save();

    res.json({
      success: true,
      message: 'Sample document created successfully',
      documentId: testDoc._id,
      filename: testDoc.originalName,
      rowCount,
      columns
    });
  } catch (error) {
    console.error('Sample data generation error:', error);
    res.status(500).json({
      error: 'Sample data generation failed',
      details: error.message
    });
  }
});

app.use('/api/upload', uploadRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/users', userRoutes);
app.use('/api/processing', processingRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/reports', reportRoutes);

// Static file serving for reports
app.use('/reports', express.static(process.env.REPORTS_DIR || './reports'));

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: err.message || 'Internal Server Error',
    status: 500 
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✓ Server running on http://localhost:${PORT}`);
  console.log(`✓ Node environment: ${process.env.NODE_ENV}`);
});

export default app;
