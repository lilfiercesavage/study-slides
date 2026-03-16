import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { generatePaper } from '../api/gemini';
import { useGemini } from '../hooks/useGemini';
import { exportTextToPDF, exportToDOCX } from '../utils/exportDocument';
import './PaperWriter.css';

const ALLOWED_TYPES = ['.pdf', '.csv', '.docx', '.jpg', '.jpeg', '.png', '.gif', '.webp'];
const MAX_FILE_SIZE = 50 * 1024 * 1024;

const PaperWriter = () => {
  const [topic, setTopic] = useState('');
  const [paperType, setPaperType] = useState('Essay');
  const [level, setLevel] = useState('Undergraduate');
  const [wordCount, setWordCount] = useState(2000);
  const [viewMode, setViewMode] = useState('preview');
  const [citation, setCitation] = useState('APA');
  const [paperContent, setPaperContent] = useState('');
  const [references, setReferences] = useState([]);
  const [contextFiles, setContextFiles] = useState([]);
  const [resultsFiles, setResultsFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [dragActive, setDragActive] = useState({ context: false, results: false });

  const { execute: makePaper, loading: isGenerating, error } = useGemini(generatePaper);

  const validateFile = (file) => {
    const ext = '.' + file.name.split('.').pop().toLowerCase();
    if (!ALLOWED_TYPES.includes(ext)) {
      return { valid: false, error: `File type ${ext} not allowed` };
    }
    if (file.size > MAX_FILE_SIZE) {
      return { valid: false, error: `File exceeds 50MB limit` };
    }
    return { valid: true };
  };

  const handleUpload = async (files, category) => {
    const fileArray = Array.from(files);
    setUploadError(null);
    setUploading(true);

    const uploaded = [];
    for (const file of fileArray) {
      const validation = validateFile(file);
      if (!validation.valid) {
        setUploadError(validation.error);
        break;
      }
      uploaded.push({
        filename: `${Date.now()}-${file.name}`,
        originalName: file.name,
        size: file.size,
        category
      });
    }

    if (category === 'context') {
      setContextFiles(prev => [...prev, ...uploaded]);
    } else {
      setResultsFiles(prev => [...prev, ...uploaded]);
    }
    setUploading(false);
  };

  const removeFile = (filename, category) => {
    if (category === 'context') {
      setContextFiles(prev => prev.filter(f => f.filename !== filename));
    } else {
      setResultsFiles(prev => prev.filter(f => f.filename !== filename));
    }
  };

  const handleDrag = (e, category, isActive) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(prev => ({ ...prev, [category]: isActive }));
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!topic) return;
    
    setPaperContent('');
    setReferences([]);

    try {
      const draft = await makePaper(topic, paperType, level, wordCount, citation);
      
      // Basic extraction of references if the model appended them at the end
      const refSplit = draft.split('## References');
      if (refSplit.length > 1) {
        setPaperContent(refSplit[0].trim());
        const refsRaw = refSplit[1].split('\n').filter(r => r.trim() && r.trim() !== '-');
        setReferences(refsRaw.map(r => r.replace(/^- /, '')));
      } else {
        setPaperContent(draft);
      }
    } catch (err) {
      // Handled by hook
    }
  };

  const handleExportPDF = () => {
    if (paperContent) {
      exportTextToPDF(paperContent, topic, `${topic.replace(/\s+/g, '_')}_Paper`);
    }
  };

  const handleExportDOCX = () => {
    if (paperContent) {
      exportToDOCX(paperContent, topic, `${topic.replace(/\s+/g, '_')}_Paper`);
    }
  };

  return (
    <div className="page-container paper-writer">
      <div className="pw-header">
        <h2>Academic Paper Writer</h2>
        <p>Draft high-quality essays, reports, and literature reviews.</p>
      </div>

      <div className="pw-layout">
        {/* Left Panel: Configuration */}
        <div className="pw-sidebar">
          <Card className="pw-form-card">
            <form onSubmit={handleGenerate}>
              <div className="form-group">
                <label>Paper Topic</label>
                <textarea 
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. The Socioeconomic Impact of Renewable Energy Transition"
                  rows={3}
                  required
                />
              </div>

              <div className="form-group">
                <label>Document Type</label>
                <select value={paperType} onChange={(e) => setPaperType(e.target.value)}>
                  <option value="Essay">Essay</option>
                  <option value="Research Paper">Research Paper</option>
                  <option value="Literature Review">Literature Review</option>
                  <option value="Report">Report</option>
                </select>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Level</label>
                  <select value={level} onChange={(e) => setLevel(e.target.value)}>
                    <option value="High School">High School</option>
                    <option value="Undergraduate">Undergraduate</option>
                    <option value="Postgraduate">Postgraduate</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Citation</label>
                  <select value={citation} onChange={(e) => setCitation(e.target.value)}>
                    <option value="APA">APA</option>
                    <option value="MLA">MLA</option>
                    <option value="Chicago">Chicago</option>
                    <option value="Harvard">Harvard</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Target words: {Number(wordCount).toLocaleString()}</label>
                <input
                  type="range"
                  min="500" max="15000" step="500"
                  value={wordCount}
                  onChange={(e) => setWordCount(e.target.value)}
                  className="word-slider"
                />
                <div className="slider-labels">
                  <span>500</span>
                  <span>15,000</span>
                </div>
              </div>

              <Button type="submit" variant="primary" className="generate-btn" isLoading={isGenerating}>
                Generate Draft
              </Button>
            </form>
            {error && <div className="error-message" style={{color: '#ff5f56', marginTop: '1rem', fontSize: '0.9rem'}}>{error}</div>}
          </Card>

          {/* Upload Section */}
          <Card className="upload-card">
            <div className="upload-section">
              <h4>Context Documents</h4>
              <p className="upload-hint">Upload sources, background materials (PDF, CSV, DOCX, images)</p>
              <div
                className={`upload-area ${dragActive.context ? 'drag-active' : ''}`}
                onDragEnter={(e) => handleDrag(e, 'context', true)}
                onDragLeave={(e) => handleDrag(e, 'context', false)}
                onDragOver={(e) => handleDrag(e, 'context', true)}
                onDrop={(e) => { handleDrag(e, 'context', false); handleUpload(e.dataTransfer.files, 'context'); }}
              >
                <input
                  type="file"
                  id="context-upload"
                  multiple
                  accept={ALLOWED_TYPES.join(',')}
                  onChange={(e) => handleUpload(e.target.files, 'context')}
                  className="file-input"
                />
                <label htmlFor="context-upload" className="file-label">
                  <span>Drag files or click</span>
                </label>
              </div>
              {contextFiles.length > 0 && (
                <ul className="file-list">
                  {contextFiles.map((file, idx) => (
                    <li key={file.filename} className="file-item">
                      <span className="file-name">{file.originalName}</span>
                      <button type="button" className="remove-btn" onClick={() => removeFile(file.filename, 'context')}>✕</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="upload-section">
              <h4>Results Documents</h4>
              <p className="upload-hint">Upload data, findings, analysis (PDF, CSV, DOCX, images)</p>
              <div
                className={`upload-area ${dragActive.results ? 'drag-active' : ''}`}
                onDragEnter={(e) => handleDrag(e, 'results', true)}
                onDragLeave={(e) => handleDrag(e, 'results', false)}
                onDragOver={(e) => handleDrag(e, 'results', true)}
                onDrop={(e) => { handleDrag(e, 'results', false); handleUpload(e.dataTransfer.files, 'results'); }}
              >
                <input
                  type="file"
                  id="results-upload"
                  multiple
                  accept={ALLOWED_TYPES.join(',')}
                  onChange={(e) => handleUpload(e.target.files, 'results')}
                  className="file-input"
                />
                <label htmlFor="results-upload" className="file-label">
                  <span>Drag files or click</span>
                </label>
              </div>
              {resultsFiles.length > 0 && (
                <ul className="file-list">
                  {resultsFiles.map((file, idx) => (
                    <li key={file.filename} className="file-item">
                      <span className="file-name">{file.originalName}</span>
                      <button type="button" className="remove-btn" onClick={() => removeFile(file.filename, 'results')}>✕</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {uploading && <p className="uploading">Uploading...</p>}
            {uploadError && <p className="error-message">{uploadError}</p>}
          </Card>
        </div>

        {/* Center Panel: Editor */}
        <div className="pw-editor-area">
          <div className="editor-toolbar">
            <div className="toolbar-group view-toggle">
              <button
                className={`tb-btn ${viewMode === 'preview' ? 'active' : ''}`}
                onClick={() => setViewMode('preview')}
                title="Rendered Preview"
              >
                👁 Preview
              </button>
              <button
                className={`tb-btn ${viewMode === 'edit' ? 'active' : ''}`}
                onClick={() => setViewMode('edit')}
                title="Edit Raw Markdown"
              >
                ✏️ Edit
              </button>
            </div>
            <div className="editor-actions">
              <Button variant="ghost" onClick={handleExportPDF} disabled={!paperContent}>Export PDF</Button>
              <Button variant="primary" onClick={handleExportDOCX} disabled={!paperContent}>Export DOCX</Button>
            </div>
          </div>
          
          <Card className="editor-container">
            {paperContent ? (
              viewMode === 'preview' ? (
                <div className="markdown-preview">
                  <ReactMarkdown>{paperContent}</ReactMarkdown>
                </div>
              ) : (
                <textarea
                  className="rich-text-area"
                  value={paperContent}
                  onChange={(e) => setPaperContent(e.target.value)}
                />
              )
            ) : (
              <div className="editor-placeholder">
                <div className="placeholder-icon">✍️</div>
                <p>Your generated paper will appear here. Switch to Edit mode to modify the raw markdown.</p>
              </div>
            )}
          </Card>
        </div>

        {/* Right Panel: References */}
        <div className="pw-references">
          <Card className="references-card">
            <div className="ref-header">
              <h3>References ({citation})</h3>
              <button className="add-ref-btn">+</button>
            </div>
            
            {references.length === 0 ? (
              <div className="ref-empty">
                No references generated yet.
              </div>
            ) : (
              <ul className="ref-list">
                {references.map((ref, idx) => (
                  <li key={idx} className="ref-item">
                    <p>{ref}</p>
                    <div className="ref-actions">
                      <button title="Edit">✏️</button>
                      <button title="Delete">🗑️</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default PaperWriter;
