import multer from 'multer';
import path from 'path';

// Temporary storage (memory mein)
const storage = multer.memoryStorage();

// File filter - sirf images, videos aur PDFs allow karenge
const fileFilter = (req, file, cb) => {
  // Check file type
  const allowedTypes = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'video/mp4': 'mp4',
    'video/webm': 'webm',
    'video/quicktime': 'mov',
    'application/pdf': 'pdf'
  };

  if (allowedTypes[file.mimetype]) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only images, videos and PDFs are allowed.'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB max file size
  }
});

// Specific upload middlewares
export const uploadThumbnail = upload.single('thumbnail');
export const uploadVideo = upload.single('video');
export const uploadPDF = upload.single('pdf');

export default upload;