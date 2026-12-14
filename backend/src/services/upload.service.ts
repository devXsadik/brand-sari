import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { cloudinary, cloudinaryEnabled } from '../config/cloudinary';
import { env, isProd } from '../config/env';
import { ApiError } from '../utils/ApiError';

export const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
const IMAGE_MAX = 10 * 1024 * 1024;

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

export interface Uploaded {
  url: string;
  type: 'IMAGE' | 'VIDEO';
  width?: number;
  height?: number;
  storage: 'cloudinary' | 'local';
}

export async function uploadFile(file: Express.Multer.File | undefined): Promise<Uploaded> {
  if (!file) throw ApiError.badRequest('Choose a file to upload', { file: ['Required'] });
  const type = file.mimetype.startsWith('video/') ? 'VIDEO' : 'IMAGE';
  if (type === 'IMAGE' && file.size > IMAGE_MAX) throw ApiError.badRequest('Images must be under 10 MB');

  if (cloudinaryEnabled) {
    const res = await new Promise<{ secure_url: string; width?: number; height?: number }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder: 'resham', resource_type: type === 'VIDEO' ? 'video' : 'image' }, (err, out) =>
          err || !out ? reject(err ?? new Error('Upload failed')) : resolve(out),
        )
        .end(file.buffer);
    });
    return { url: res.secure_url, type, width: res.width, height: res.height, storage: 'cloudinary' };
  }

  // no Cloudinary keys: keep files on this server (fine for development, not for production hosts)
  if (isProd) throw new ApiError(503, 'Uploads need CLOUDINARY_* settings in production');
  await mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${Date.now().toString(36)}-${randomBytes(6).toString('hex')}.${EXT[file.mimetype] ?? 'bin'}`;
  await writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return { url: `${env.API_URL}/uploads/${name}`, type, storage: 'local' };
}
