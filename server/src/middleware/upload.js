const multer = require('multer');
const path = require('path');
const fs = require('fs');
const config = require('../config');
const AppError = require('../utils/AppError');

// Optional Cloudinary storage: when CLOUDINARY_* env vars are set, uploads are
// kept in memory and streamed to Cloudinary (secure_url is stored in the DB).
// Otherwise fall back to local disk under UPLOAD_DIR (ephemeral on Render free tier).
let cloudinary = null;
const c = config.cloudinary;
if (c.cloudName && c.apiKey && c.apiSecret) {
  try {
    const sdk = require('cloudinary').v2;
    sdk.config({ cloud_name: c.cloudName, api_key: c.apiKey, api_secret: c.apiSecret, secure: true });
    cloudinary = sdk;
  } catch (err) {
    console.warn(`[upload] Cloudinary env vars set but SDK failed to load, using local storage: ${err.message}`);
  }
}

const uploadDir = path.resolve(__dirname, '../../', config.uploadDir);
if (!cloudinary) fs.mkdirSync(uploadDir, { recursive: true });

const storage = cloudinary
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, uploadDir),
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
      },
    });

const fileFilter = (_req, file, cb) => {
  if (config.allowedFileTypes.includes(file.mimetype)) cb(null, true);
  else cb(new AppError(`File type ${file.mimetype} not allowed`, 400), false);
};

const multerInstance = multer({
  storage,
  fileFilter,
  limits: { fileSize: config.maxFileSizeMb * 1024 * 1024, files: 5 },
});

const uploadToCloudinary = (file) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'eventsphere', resource_type: 'auto' },
      (err, result) => (err ? reject(err) : resolve(result.secure_url))
    );
    stream.end(file.buffer);
  });

// After multer runs, persist each file and expose its URL on req.body[field]
// (single -> string, array -> string[]) so services/validators see a URL just
// like a manually entered one.
const processUploads = async (req, _res, next) => {
  try {
    const files = req.file ? [req.file] : req.files || [];
    if (!files.length) return next();
    const isArrayMode = !!req.files;
    const byField = {};
    for (const file of files) {
      const url = cloudinary ? await uploadToCloudinary(file) : `/uploads/${file.filename}`;
      (byField[file.fieldname] = byField[file.fieldname] || []).push(url);
    }
    for (const [field, urls] of Object.entries(byField)) {
      req.body[field] = isArrayMode ? urls : urls[0];
    }
    next();
  } catch (err) {
    next(err);
  }
};

// Drop-in replacement for the multer instance: upload.single()/upload.array()
// now return [multerMiddleware, processUploads] so file URLs land in req.body.
module.exports = {
  single: (field) => [multerInstance.single(field), processUploads],
  array: (field, max) => [multerInstance.array(field, max), processUploads],
};
