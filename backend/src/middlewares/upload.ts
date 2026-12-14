import multer from 'multer';
import { ApiError } from '../utils/ApiError';

const ALLOWED = /^(image\/(jpeg|png|webp|avif|gif|svg\+xml)|video\/(mp4|webm|quicktime))$/;

/** One file in memory, field "file". Images up to 10 MB, video up to 60 MB (checked in the service). */
export const uploadOne = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 60 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.test(file.mimetype)) cb(null, true);
    else cb(ApiError.badRequest('Upload a JPG, PNG, WebP, AVIF, GIF, SVG, MP4, WebM or MOV file'));
  },
}).single('file');
