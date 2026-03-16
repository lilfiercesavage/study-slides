import React, { useState, useCallback } from 'react';

const ALLOWED_TYPES = ['.pdf', '.csv', '.docx', '.jpg', '.jpeg', '.png', '.gif', '.webp'];
const MAX_FILE_SIZE = 50 * 1024 * 1024;

const UploadSection = () => {
  const [contextFiles, setContextFiles] = useState([]);
  const [resultsFiles, setResultsFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [dragActive, setDragActive] = useState({ context: false, results: false });

  const validateFile = (file) => {
    const ext = '.' + file.name.split('.').pop().toLowerCase();
    if (!ALLOWED_TYPES.includes(ext)) {
      return { valid: false, error: `File type ${ext} not allowed. Allowed: PDF, CSV, DOCX, images` };
    }
    if (file.size > MAX_FILE_SIZE) {
      return { valid: false, error: `File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit` };
    }
    return { valid: true };
  };

  const uploadFile = async (file, category) => {
    const validation = validateFile(file);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('category', category);

    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Upload failed');
    }

    return response.json();
  };

  const handleFiles = async (files, category, setFiles) => {
    setError(null);
    setUploading(true);

    const fileArray = Array.from(files);
    const uploaded = [];

    for (const file of fileArray) {
      try {
        const result = await uploadFile(file, category);
        uploaded.push(result);
      } catch (err) {
        setError(err.message);
        break;
      }
    }

    setFiles(prev => [...prev, ...uploaded]);
    setUploading(false);
  };

  const handleDrag = useCallback((e, category, isActive) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(prev => ({ ...prev, [category]: isActive }));
  }, []);

  const removeFile = (filename, category, setFiles) => {
    setFiles(prev => prev.filter(f => f.filename !== filename));
  };

  const renderUploadArea = (category, files, setFiles, label, description) => (
    <div className="upload-section">
      <h3>{label}</h3>
      <p className="upload-description">{description}</p>
      
      <div
        className={`upload-area ${dragActive[category] ? 'drag-active' : ''}`}
        onDragEnter={(e) => handleDrag(e, category, true)}
        onDragLeave={(e) => handleDrag(e, category, false)}
        onDragOver={(e) => handleDrag(e, category, true)}
        onDrop={(e) => {
          handleDrag(e, category, false);
          handleFiles(e.dataTransfer.files, category, setFiles);
        }}
      >
        <input
          type="file"
          id={`${category}-upload`}
          multiple
          accept={ALLOWED_TYPES.join(',')}
          onChange={(e) => handleFiles(e.target.files, category, setFiles)}
          className="file-input"
        />
        <label htmlFor={`${category}-upload`} className="file-label">
          <span className="upload-icon">📁</span>
          <span>Drag & drop files here or click to browse</span>
          <span className="file-hint">Max 50MB • PDF, CSV, DOCX, Images</span>
        </label>
      </div>

      {files.length > 0 && (
        <ul className="file-list">
          {files.map((file, index) => (
            <li key={file.filename || index} className="file-item">
              <span className="file-name">{file.originalName}</span>
              <span className="file-size">{(file.size / 1024).toFixed(1)} KB</span>
              <button
                type="button"
                className="remove-btn"
                onClick={() => removeFile(file.filename, category, setFiles)}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      {uploading && <p className="uploading">Uploading...</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );

  return (
    <div className="upload-container">
      <h2>Document Upload</h2>
      <p className="section-description">
        Upload supporting documents for your research paper. Separate context (background, sources) 
        from results (data, findings) for better organization.
      </p>

      {renderUploadArea(
        'context',
        contextFiles,
        setContextFiles,
        'Context Documents',
        'Upload background materials, research sources, literature reviews, and reference documents.'
      )}

      {renderUploadArea(
        'results',
        resultsFiles,
        setResultsFiles,
        'Results Documents',
        'Upload data files, experimental results, charts, figures, and analysis outputs.'
      )}
    </div>
  );
};

export default UploadSection;
