import React, { useState } from 'react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { enhanceDocument } from '../api/gemini';
import { useGemini } from '../hooks/useGemini';
import jsPDF from 'jspdf';
import './DocumentConverter.css';

// Read file content using browser APIs
const readFileContent = (file) => {
  return new Promise((resolve, reject) => {
    const ext = file.name.split('.').pop().toLowerCase();

    if (ext === 'txt' || ext === 'md') {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = reject;
      reader.readAsText(file);
    } else if (ext === 'docx') {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          // Dynamically import mammoth to avoid SSR issues
          const mammoth = await import('mammoth');
          const result = await mammoth.extractRawText({ arrayBuffer: e.target.result });
          resolve(result.value);
        } catch (err) {
          reject(new Error('Could not read DOCX file. Make sure it is a valid Word document.'));
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    } else {
      // For binary files (PDF) we can't easily extract text in the browser without a paid lib
      // Return a notice
      resolve(`[File: ${file.name}]\n\nNote: Direct PDF text extraction is not supported in the browser. Please convert your PDF to TXT or DOCX first, or use the AI enhancement to process a description of your document.`);
    }
  });
};

// Download helpers
const downloadText = (content, filename) => {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

const downloadMarkdown = (content, filename) => {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

const downloadPDF = (content, title, filename) => {
  const doc = new jsPDF();
  const margin = 15;
  const maxWidth = 180;

  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  const titleLines = doc.splitTextToSize(title, maxWidth);
  doc.text(titleLines, margin, 20);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  let y = 20 + titleLines.length * 9 + 8;

  // Parse basic markdown: ## heading, # heading
  const lines = content.split('\n');
  for (const line of lines) {
    if (y > 280) { doc.addPage(); y = 15; }

    if (line.startsWith('## ')) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      const wrapped = doc.splitTextToSize(line.replace(/^## /, ''), maxWidth);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 7 + 4;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
    } else if (line.startsWith('# ')) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      const wrapped = doc.splitTextToSize(line.replace(/^# /, ''), maxWidth);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 8 + 4;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
    } else {
      // Strip ** bold markers for plain rendering
      const cleaned = line.replace(/\*\*(.*?)\*\*/g, '$1');
      const wrapped = doc.splitTextToSize(cleaned, maxWidth);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 6 + 2;
    }
  }

  doc.save(filename);
};

const DocumentConverter = () => {
  const [file, setFile] = useState(null);
  const [fileContent, setFileContent] = useState('');
  const [targetFormat, setTargetFormat] = useState('PDF');
  const [enhancement, setEnhancement] = useState('None');
  const [result, setResult] = useState(null);
  const [isReading, setIsReading] = useState(false);

  const { execute: applyEnhancement, loading: isConverting, error } = useGemini(enhanceDocument);

  const handleFileChange = async (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const f = e.target.files[0];
      setFile(f);
      setResult(null);
      setIsReading(true);
      try {
        const content = await readFileContent(f);
        setFileContent(content);
      } catch (err) {
        setFileContent('Error reading file: ' + err.message);
      } finally {
        setIsReading(false);
      }
    }
  };

  const handleDragOver = (e) => e.preventDefault();

  const handleDrop = async (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const f = e.dataTransfer.files[0];
      setFile(f);
      setResult(null);
      setIsReading(true);
      try {
        const content = await readFileContent(f);
        setFileContent(content);
      } catch (err) {
        setFileContent('Error reading file: ' + err.message);
      } finally {
        setIsReading(false);
      }
    }
  };

  const handleConvert = async (e) => {
    e.preventDefault();
    if (!file) return;

    setResult(null);

    let outputContent = fileContent;

    if (enhancement !== 'None') {
      outputContent = await applyEnhancement(fileContent, enhancement);
      if (!outputContent) return; // hook handles error
    }

    const baseName = file.name.split('.').slice(0, -1).join('.');
    const outName = `${baseName}_converted`;

    setResult({
      fileName: `${outName}.${targetFormat.toLowerCase()}`,
      content: outputContent,
      title: baseName,
      format: targetFormat,
      size: `${(new Blob([outputContent]).size / 1024).toFixed(1)} KB`,
    });
  };

  const handleDownload = () => {
    if (!result) return;
    const { content, title, fileName, format } = result;
    if (format === 'TXT') {
      downloadText(content, fileName);
    } else if (format === 'MD') {
      downloadMarkdown(content, fileName);
    } else if (format === 'PDF') {
      downloadPDF(content, title, fileName);
    } else if (format === 'DOCX') {
      // Real RTF export — MS Word opens this natively without errors
      const escRtf = (s) => String(s)
        .replace(/\\/g, '\\\\').replace(/\{/g, '\\{').replace(/\}/g, '\\}')
        .replace(/[^\x00-\x7F]/g, c => `\\u${c.charCodeAt(0)}?`);
      const rtfLines = content.split('\n');
      let rtfBody = `{\\pard\\sb480\\sa120\\b\\fs44 ${escRtf(title)}\\par}\n`;
      for (const ln of rtfLines) {
        if (ln.startsWith('# '))        rtfBody += `{\\pard\\sb360\\sa120\\b\\fs36 ${escRtf(ln.replace(/^# /, ''))}\\par}\n`;
        else if (ln.startsWith('## '))  rtfBody += `{\\pard\\sb280\\sa100\\b\\fs28 ${escRtf(ln.replace(/^## /, ''))}\\par}\n`;
        else if (ln.startsWith('### ')) rtfBody += `{\\pard\\sb200\\sa80\\b\\fs24 ${escRtf(ln.replace(/^### /, ''))}\\par}\n`;
        else if (!ln.trim())            rtfBody += `{\\pard\\sa80 \\par}\n`;
        else {
          const parts = ln.split(/(\*\*.*?\*\*)/g);
          let row = '{\\pard\\sa100\\fs22 ';
          for (const p of parts) row += (p.startsWith('**') && p.endsWith('**')) ? `\\b ${escRtf(p.slice(2,-2))}\\b0 ` : escRtf(p);
          rtfBody += row + '\\par}\n';
        }
      }
      const rtf = `{\\rtf1\\ansi\\deff0\n{\\fonttbl{\\f0 Calibri;}}\n\\margl1800\\margr1800\\margt1440\\margb1440\n${rtfBody}}`;
      const rtfBlob = new Blob([rtf], { type: 'application/rtf' });
      const rtfUrl = URL.createObjectURL(rtfBlob);
      const rtfLink = document.createElement('a');
      rtfLink.href = rtfUrl;
      rtfLink.download = result.fileName.replace(/\.docx$/i, '.rtf');
      document.body.appendChild(rtfLink);
      rtfLink.click();
      document.body.removeChild(rtfLink);
      URL.revokeObjectURL(rtfUrl);
    }
  };

  return (
    <div className="page-container document-converter">
      <div className="dc-header">
        <h2>Document Converter</h2>
        <p>Convert file formats and intelligently enhance your documents.</p>
      </div>

      <div className="dc-layout">
        {/* Main Interface */}
        <div className="dc-main">
          <Card className="dc-card">

            {/* Upload Zone */}
            <div
              className={`upload-zone ${file ? 'has-file' : ''}`}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => document.getElementById('fileUpload').click()}
            >
              <input
                id="fileUpload"
                type="file"
                className="hidden-input"
                onChange={handleFileChange}
                accept=".pdf,.docx,.txt,.md"
              />
              {file ? (
                <div className="file-preview">
                  <div className="file-icon">{isReading ? '⏳' : '📄'}</div>
                  <div className="file-details">
                    <span className="file-name">{file.name}</span>
                    <span className="file-size">
                      {isReading ? 'Reading file...' : `${(file.size / 1024 / 1024).toFixed(2)} MB`}
                    </span>
                  </div>
                  <Button variant="ghost" className="change-file-btn" onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                    setFileContent('');
                    setResult(null);
                  }}>
                    ✕ Remove
                  </Button>
                </div>
              ) : (
                <div className="upload-prompt">
                  <div className="upload-cloud-icon">☁️</div>
                  <h3>Click or drag file to this area to upload</h3>
                  <p>Supports TXT, MD, and DOCX files for full AI processing.</p>
                  <span className="supported-formats">Supported formats: PDF, DOCX, TXT, MD</span>
                </div>
              )}
            </div>

            {/* Settings Form */}
            <form className="conversion-settings" onSubmit={handleConvert}>
              <div className="settings-grid">
                <div className="form-group">
                  <label>Target Format</label>
                  <select
                    value={targetFormat}
                    onChange={(e) => setTargetFormat(e.target.value)}
                    disabled={!file}
                  >
                    <option value="PDF">PDF Document (.pdf)</option>
                    <option value="DOCX">Word Document (.docx)</option>
                    <option value="TXT">Plain Text (.txt)</option>
                    <option value="MD">Markdown (.md)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>AI Enhancement (Optional)</label>
                  <select
                    value={enhancement}
                    onChange={(e) => setEnhancement(e.target.value)}
                    disabled={!file}
                  >
                    <option value="None">None (Direct Conversion)</option>
                    <option value="Summarize">Generate Summary Notes</option>
                    <option value="Simplify">Simplify Complex Language</option>
                    <option value="Translate">Translate to English</option>
                  </select>
                </div>
              </div>

              <div className="action-row">
                <Button
                  type="submit"
                  variant="primary"
                  className="convert-btn"
                  disabled={!file || isConverting || isReading}
                  isLoading={isConverting}
                >
                  {isReading ? 'Reading file…' : 'Start Conversion'}
                </Button>
              </div>
            </form>
            {error && <div className="error-message" style={{color: '#ff5f56', marginTop: '1rem', fontSize: '0.9rem'}}>{error}</div>}

            {/* Results Output */}
            {result && (
              <div className="conversion-result">
                <div className="success-banner">
                  <span className="success-icon">✅</span>
                  <div>
                    <h4>Conversion Successful!</h4>
                    <p>Your document is ready to download.</p>
                  </div>
                </div>

                <div className="result-card">
                  <div className="result-info">
                    <span className="result-name">{result.fileName}</span>
                    <span className="result-size">{result.size}</span>
                  </div>

                  {enhancement !== 'None' && result.content && (
                    <div className="ai-summary-note">
                      <strong>AI Output Preview:</strong>
                      <p style={{marginTop: '0.5rem', opacity: 0.9, fontSize: '0.9rem', whiteSpace: 'pre-wrap', maxHeight: '120px', overflow: 'auto'}}>
                        {result.content.substring(0, 300)}{result.content.length > 300 ? '…' : ''}
                      </p>
                    </div>
                  )}

                  <Button variant="outline" className="download-btn" onClick={handleDownload}>
                    ↓ Download {result.format} File
                  </Button>
                </div>
              </div>
            )}

          </Card>
        </div>

        {/* Info Sidebar */}
        <div className="dc-sidebar">
          <Card className="info-card">
            <h3>How it works</h3>
            <ul className="steps-list">
              <li>
                <span className="step-num">1</span>
                <div>
                  <strong>Upload a file</strong>
                  <p>Drop a TXT, DOCX, or MD file. Content is read directly in your browser.</p>
                </div>
              </li>
              <li>
                <span className="step-num">2</span>
                <div>
                  <strong>Choose settings</strong>
                  <p>Select your desired output format and optional AI enhancement.</p>
                </div>
              </li>
              <li>
                <span className="step-num">3</span>
                <div>
                  <strong>Download</strong>
                  <p>Click Download to save the real converted file to your computer.</p>
                </div>
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default DocumentConverter;
