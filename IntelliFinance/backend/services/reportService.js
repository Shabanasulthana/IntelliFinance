import PptxGenJS from 'pptxgenjs';
import fs from 'fs';
import path from 'path';

class ReportService {
  constructor() {
    this.reportsDir = process.env.REPORTS_DIR || './reports';
    if (!fs.existsSync(this.reportsDir)) {
      fs.mkdirSync(this.reportsDir, { recursive: true });
    }
  }

  async generatePDFReport(reportContent, document) {
    const htmlContent = this.generateHTMLContent(reportContent, document);
    const filename = `report-${document._id}-${Date.now()}.html`;
    const filepath = path.join(this.reportsDir, filename);

    fs.writeFileSync(filepath, htmlContent, 'utf-8');

    return {
      filename,
      filepath,
      url: `/reports/${filename}`,
      type: 'pdf'
    };
  }

  async generatePPTReport(reportContent, document) {
    const pres = new PptxGenJS();

    pres.defineLayout({ name: 'LAYOUT1', master: 'MASTER1' });

    pres.addSlide();
    const slide1 = pres.slides[0];
    slide1.background = { color: 'FFFFFF' };

    slide1.addText(document.originalName, {
      x: 0.5, y: 0.5, w: 9, h: 1,
      fontSize: 44, bold: true, color: '1F2937'
    });

    slide1.addText('Financial Analysis Report', {
      x: 0.5, y: 1.6, w: 9, h: 0.5,
      fontSize: 28, color: '4B5563'
    });

    slide1.addText(`Generated: ${new Date().toLocaleString()}`, {
      x: 0.5, y: 8.5, w: 9, h: 0.4,
      fontSize: 12, color: '6B7280', italic: true
    });

    let slideIndex = 1;

    if (reportContent.sections) {
      for (const section of reportContent.sections) {
        slideIndex = this.addSectionSlide(pres, section, slideIndex);
      }
    }

    const filename = `report-${document._id}-${Date.now()}.pptx`;
    const filepath = path.join(this.reportsDir, filename);

    await pres.writeFile({ path: filepath });

    return {
      filename,
      filepath,
      url: `/reports/${filename}`,
      type: 'pptx'
    };
  }

  addSectionSlide(pres, section, index) {
    const slide = pres.addSlide();
    slide.background = { color: 'FFFFFF' };

    slide.addText(section.title, {
      x: 0.5, y: 0.5, w: 9, h: 0.8,
      fontSize: 32, bold: true, color: '1F2937',
      border: { pt: 3, color: '3B82F6' }
    });

    let yPosition = 1.5;

    if (typeof section.data === 'string') {
      slide.addText(section.data, {
        x: 0.5, y: yPosition, w: 9, h: 5,
        fontSize: 14, color: '4B5563',
        align: 'left', valign: 'top', wrap: true
      });
    } else if (Array.isArray(section.data)) {
      let tableData = [['Item', 'Value']];
      section.data.forEach(item => {
        if (typeof item === 'object') {
          tableData.push([Object.keys(item)[0] || '', Object.values(item)[0] || '']);
        }
      });

      if (tableData.length > 1) {
        slide.addTable(tableData, {
          x: 0.5, y: yPosition, w: 9, h: 5,
          border: { pt: 1, color: 'D1D5DB' },
          fill: { color: 'F9FAFB' },
          fontSize: 11,
          rowH: 0.4
        });
      }
    } else {
      const dataStr = JSON.stringify(section.data, null, 2);
      slide.addText(dataStr, {
        x: 0.5, y: yPosition, w: 9, h: 5,
        fontSize: 11, color: '4B5563',
        fontFace: 'Courier New', align: 'left', valign: 'top', wrap: true
      });
    }

    return index + 1;
  }

  generateHTMLContent(reportContent, document) {
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${reportContent.title}</title>
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }

          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            color: #1F2937;
            line-height: 1.6;
            background: #FFFFFF;
          }

          .container {
            max-width: 900px;
            margin: 0 auto;
            padding: 40px;
          }

          .header {
            border-bottom: 4px solid #3B82F6;
            padding-bottom: 30px;
            margin-bottom: 40px;
            text-align: center;
          }

          .header h1 {
            font-size: 2.5em;
            color: #1F2937;
            margin-bottom: 10px;
          }

          .header p {
            color: #6B7280;
            font-size: 0.95em;
          }

          .metadata {
            background: #F0F9FF;
            border-left: 4px solid #3B82F6;
            padding: 15px 20px;
            margin-bottom: 30px;
            border-radius: 4px;
          }

          .metadata-item {
            display: inline-block;
            margin-right: 30px;
            margin-bottom: 10px;
          }

          .metadata-label {
            color: #6B7280;
            font-weight: 600;
            font-size: 0.9em;
          }

          .metadata-value {
            color: #1F2937;
            font-weight: bold;
            font-size: 1.05em;
          }

          section {
            margin-bottom: 40px;
            page-break-inside: avoid;
          }

          section h2 {
            font-size: 1.8em;
            color: #374151;
            border-bottom: 2px solid #3B82F6;
            padding-bottom: 12px;
            margin-bottom: 20px;
          }

          .stat-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin: 20px 0;
          }

          .stat-card {
            background: #F3F4F6;
            border-left: 4px solid #3B82F6;
            padding: 15px;
            border-radius: 4px;
          }

          .stat-label {
            font-size: 0.85em;
            color: #6B7280;
            font-weight: 600;
            text-transform: uppercase;
            margin-bottom: 8px;
          }

          .stat-value {
            font-size: 1.5em;
            font-weight: bold;
            color: #1F2937;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
            background: #FFFFFF;
          }

          th {
            background: #F3F4F6;
            color: #374151;
            padding: 12px;
            text-align: left;
            font-weight: 600;
            border-bottom: 2px solid #E5E7EB;
          }

          td {
            padding: 12px;
            border-bottom: 1px solid #E5E7EB;
          }

          tr:hover {
            background: #F9FAFB;
          }

          .alert {
            padding: 15px 20px;
            border-left: 4px solid;
            margin: 20px 0;
            border-radius: 4px;
          }

          .alert-info {
            background: #EFF6FF;
            border-color: #3B82F6;
            color: #1E40AF;
          }

          .alert-success {
            background: #F0FDF4;
            border-color: #22C55E;
            color: #166534;
          }

          .alert-warning {
            background: #FFFBEB;
            border-color: #F59E0B;
            color: #92400E;
          }

          .alert-error {
            background: #FEF2F2;
            border-color: #EF4444;
            color: #991B1B;
          }

          .footer {
            text-align: center;
            color: #9CA3AF;
            font-size: 0.85em;
            margin-top: 50px;
            padding-top: 20px;
            border-top: 1px solid #E5E7EB;
          }

          pre {
            background: #F3F4F6;
            padding: 15px;
            border-radius: 4px;
            overflow-x: auto;
            font-family: 'Courier New', monospace;
            font-size: 0.9em;
            line-height: 1.4;
          }

          @media print {
            body {
              background: #FFFFFF;
            }

            section {
              page-break-inside: avoid;
            }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${reportContent.title}</h1>
            <p>Generated on ${new Date(reportContent.generatedAt).toLocaleString()}</p>
          </div>

          <div class="metadata">
            <div class="metadata-item">
              <span class="metadata-label">File Name:</span>
              <span class="metadata-value">${document.originalName}</span>
            </div>
            <div class="metadata-item">
              <span class="metadata-label">Upload Date:</span>
              <span class="metadata-value">${new Date(document.uploadedAt).toLocaleDateString()}</span>
            </div>
            <div class="metadata-item">
              <span class="metadata-label">Document Type:</span>
              <span class="metadata-value">${document.documentType.toUpperCase()}</span>
            </div>
            <div class="metadata-item">
              <span class="metadata-label">File Size:</span>
              <span class="metadata-value">${this.formatBytes(document.fileSize)}</span>
            </div>
          </div>

          ${reportContent.sections?.map(section => this.renderSection(section)).join('\n')}

          <div class="footer">
            <p>This report was automatically generated by IntelliFinance AI</p>
            <p>&copy; ${new Date().getFullYear()} IntelliFinance. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  renderSection(section) {
    let html = `<section><h2>${section.title}</h2>`;

    if (typeof section.data === 'string') {
      html += `<p>${section.data}</p>`;
    } else if (Array.isArray(section.data)) {
      html += `<div class="stat-grid">`;
      section.data.forEach(item => {
        if (typeof item === 'object') {
          Object.entries(item).forEach(([key, value]) => {
            html += `<div class="stat-card">
              <div class="stat-label">${key}</div>
              <div class="stat-value">${value}</div>
            </div>`;
          });
        }
      });
      html += `</div>`;
    } else {
      html += `<pre>${JSON.stringify(section.data, null, 2)}</pre>`;
    }

    html += `</section>`;
    return html;
  }

  formatBytes(bytes) {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  }

  cleanupOldReports() {
    const files = fs.readdirSync(this.reportsDir);
    const now = Date.now();
    const maxAge = 7 * 24 * 60 * 60 * 1000;

    files.forEach(file => {
      const filepath = path.join(this.reportsDir, file);
      const stats = fs.statSync(filepath);
      if (now - stats.mtime.getTime() > maxAge) {
        fs.unlinkSync(filepath);
      }
    });
  }
}

export default new ReportService();
