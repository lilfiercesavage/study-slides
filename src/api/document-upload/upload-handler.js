const fs = require('fs');
const path = require('path');

const ALLOWED_TYPES = [
  'application/pdf',
  'text/csv',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp'
];

const ALLOWED_EXTENSIONS = ['.pdf', '.csv', '.docx', '.jpg', '.jpeg', '.png', '.gif', '.webp'];
const MAX_FILE_SIZE = 50 * 1024 * 1024;

const UPLOAD_DIRS = {
  context: path.join(__dirname, '../../public/uploads/context'),
  results: path.join(__dirname, '../../public/uploads/results')
};

function sanitizeFilename(filename) {
  const basename = path.basename(filename);
  const sanitized = basename.replace(/[^a-zA-Z0-9._-]/g, '_');
  return sanitized.substring(0, 255);
}

function validateFileType(mimetype, ext) {
  const lowerExt = ext.toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(lowerExt)) {
    return { valid: false, error: `File type ${ext} not allowed` };
  }
  return { valid: true };
}

function validateFileSize(size) {
  if (size > MAX_FILE_SIZE) {
    return { valid: false, error: `File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit` };
  }
  return { valid: true };
}

function ensureUploadDirs() {
  Object.values(UPLOAD_DIRS).forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true, mode: 0o755 });
    }
  });
}

async function handleUpload(file, category) {
  ensureUploadDirs();

  if (!UPLOAD_DIRS[category]) {
    throw new Error(`Invalid category: ${category}. Must be 'context' or 'results'`);
  }

  const ext = path.extname(file.originalname);
  const typeValidation = validateFileType(file.mimetype, ext);
  if (!typeValidation.valid) {
    throw new Error(typeValidation.error);
  }

  const sizeValidation = validateFileSize(file.size);
  if (!sizeValidation.valid) {
    throw new Error(sizeValidation.error);
  }

  const sanitizedName = sanitizeFilename(file.originalname);
  const timestamp = Date.now();
  const filename = `${timestamp}-${sanitizedName}`;
  const filepath = path.join(UPLOAD_DIRS[category], filename);

  return new Promise((resolve, reject) => {
    const writeStream = fs.createWriteStream(filepath);
    writeStream.on('error', reject);
    writeStream.on('finish', () => {
      resolve({
        filename,
        originalName: file.originalname,
        category,
        path: `/uploads/${category}/${filename}`,
        size: file.size,
        uploadedAt: new Date().toISOString()
      });
    });
    writeStream.end(file.buffer);
  });
}

module.exports = {
  handleUpload,
  validateFileType,
  validateFileSize,
  sanitizeFilename,
  ALLOWED_TYPES,
  ALLOWED_EXTENSIONS,
  MAX_FILE_SIZE,
  UPLOAD_DIRS
};
