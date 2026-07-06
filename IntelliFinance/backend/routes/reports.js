import express from 'express'
import { verifyAuth } from '../middleware/auth.js'
import Document from '../models/Document.js'
import reportService from '../services/reportService.js'
import forecastService from '../services/forecastService.js'
import fs from 'fs'

const router = express.Router()

router.post('/generate/:documentId', verifyAuth, async (req, res) => {
  try {
    const { format = 'pdf', includeForecasts = true, includeCharts = true, includeRawData = false } = req.body
    const document = await Document.findById(req.params.documentId)

    if (!document) {
      return res.status(404).json({ error: 'Document not found' })
    }

    if (document.userId.toString() !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized' })
    }

    if (!document.processedData || document.processedData.length === 0) {
      return res.status(400).json({ error: 'Document not processed yet' })
    }

    const reportContent = buildReportContent(
      document,
      includeForecasts,
      includeCharts,
      includeRawData
    )

    let reportFile
    if (format === 'ppt' || format === 'pptx') {
      reportFile = await reportService.generatePPTReport(reportContent, document)
    } else {
      reportFile = await reportService.generatePDFReport(reportContent, document)
    }

    res.json({
      success: true,
      message: 'Report generated successfully',
      filename: reportFile.filename,
      downloadName: reportFile.filename,
      url: reportFile.url,
      type: reportFile.type
    })
  } catch (error) {
    console.error('Report generation error:', error)
    res.status(500).json({ error: error.message || 'Failed to generate report' })
  }
})

router.get('/download/:filename', verifyAuth, (req, res) => {
  try {
    const filename = req.params.filename
    const reportPath = `${process.env.REPORTS_DIR || './reports'}/${filename}`

    if (!fs.existsSync(reportPath)) {
      return res.status(404).json({ error: 'Report file not found' })
    }

    res.download(reportPath)
  } catch (error) {
    console.error('Download error:', error)
    res.status(500).json({ error: 'Failed to download report' })
  }
})

function buildReportContent(document, includeForecasts, includeCharts, includeRawData) {
  const sections = []

  // Executive Summary
  sections.push({
    title: 'Executive Summary',
    data: document.aiSummary || 'Analysis of financial data and key insights'
  })

  // Document Information
  const docInfo = [
    { 'Document': document.originalName },
    { 'File Type': document.documentType.toUpperCase() },
    { 'Records': document.metadata?.rowCount || 'N/A' },
    { 'Columns': document.metadata?.columns?.length || 0 },
    { 'Upload Date': new Date(document.uploadedAt).toLocaleDateString() }
  ]

  sections.push({
    title: 'Document Information',
    data: docInfo
  })

  // Data Validation
  if (document.metadata?.validationWarnings?.length > 0) {
    sections.push({
      title: 'Data Quality & Warnings',
      data: document.metadata.validationWarnings
    })
  }

  // Forecasting Results
  if (includeForecasts && document.forecastData) {
    const forecastInfo = [
      { 'Model': document.forecastData.forecast?.model || 'Linear Regression' },
      { 'R² Score': document.forecastData.forecast?.r2Score || 'N/A' },
      { 'Trend': document.forecastData.trend?.trend || 'Stable' },
      { 'Recommendation': document.forecastData.recommendation || 'Monitor' }
    ]
    sections.push({
      title: 'Forecast Analysis',
      data: forecastInfo
    })
  }

  // Raw Data (Sample)
  if (includeRawData && document.processedData) {
    const sampleData = document.processedData.slice(0, 10)
    sections.push({
      title: 'Data Sample (First 10 Rows)',
      data: sampleData
    })
  }

  return {
    title: `Financial Analysis Report - ${document.originalName}`,
    date: new Date().toLocaleDateString(),
    sections: sections
  }
}

export default router
