# Paper Writer - Document Upload System

## Overview

This module provides secure file upload functionality for the Paper Writer tool, supporting separate uploads for "context" (background materials, sources) and "results" (data, findings) sections.

## Features

- **Categorized Uploads**: Separate handling for context and results documents
- **File Validation**: 
  - Maximum file size: 50MB
  - Allowed formats: PDF, CSV, DOCX, JPEG, PNG, GIF, WebP
- **Security**:
  - Filename sanitization to prevent path traversal attacks
  - Directory permission controls
  - Allowed file type enforcement

## Project Structure

```
src/
├── api/document-upload/
│   └── upload-handler.js      # Backend file handling
├── paper-writer/
│   └── upload-section.jsx      # Frontend upload UI
├── models/
│   └── research-paper-template.json  # Paper template
public/
└── uploads/
    ├── context/               # Context document storage
    └── results/              # Results document storage
```

## API Endpoints

### POST /api/upload

Upload a file to the system.

**Request:**
- Content-Type: `multipart/form-data`
- Body:
  - `file`: File to upload
  - `category`: Either "context" or "results"

**Response:**
```json
{
  "filename": "1234567890-document.pdf",
  "originalName": "document.pdf",
  "category": "context",
  "path": "/uploads/context/1234567890-document.pdf",
  "size": 1024000,
  "uploadedAt": "2026-03-16T12:00:00.000Z"
}
```

## Usage

### Frontend Component

```jsx
import UploadSection from './paper-writer/upload-section';

function App() {
  return (
    <div>
      <UploadSection />
    </div>
  );
}
```

### Backend Handler

```javascript
const { handleUpload } = require('./api/document-upload/upload-handler');

// In your route handler
const result = await handleUpload(file, 'context');
// or
const result = await handleUpload(file, 'results');
```

## Error Handling

| Error | Description |
|-------|-------------|
| Invalid category | Must be "context" or "results" |
| File type not allowed | File extension not in allowed list |
| File size exceeded | File larger than 50MB |
| Upload failed | General upload error |

## Security Considerations

1. **Path Traversal Prevention**: Filenames are sanitized to remove dangerous characters
2. **File Type Validation**: Both MIME type and extension are checked server-side
3. **Size Limits**: Enforced 50MB limit on all uploads
4. **Directory Isolation**: Context and results files stored in separate directories
