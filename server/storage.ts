import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const ALLOWED_VIDEO_MIME = new Set(['video/mp4', 'video/webm']);
export const ALLOWED_MEDIA_MIME = new Set([...ALLOWED_IMAGE_MIME, ...ALLOWED_VIDEO_MIME]);

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
};

export function isR2Configured(): boolean {
  return Boolean(
    process.env['R2_ACCOUNT_ID'] &&
      process.env['R2_BUCKET_NAME'] &&
      process.env['R2_ACCESS_KEY_ID'] &&
      process.env['R2_SECRET_ACCESS_KEY']
  );
}

function getR2Client(): S3Client {
  return new S3Client({
    region: 'auto',
    endpoint: `https://${process.env['R2_ACCOUNT_ID']}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env['R2_ACCESS_KEY_ID'] || '',
      secretAccessKey: process.env['R2_SECRET_ACCESS_KEY'] || '',
    },
  });
}

export function validateMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (mimeType === 'image/webp') {
    return buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  if (mimeType === 'video/mp4') {
    return buffer.subarray(4, 8).toString('ascii') === 'ftyp';
  }
  if (mimeType === 'video/webm') {
    return buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3;
  }
  return false;
}

export async function saveUploadedMedia(
  buffer: Buffer,
  mimeType: string
): Promise<{ mediaUrl: string; r2Key: string; mediaType: 'image' | 'video'; storage: 'r2' | 'local' }> {
  if (!ALLOWED_MEDIA_MIME.has(mimeType)) {
    throw new Error('Unsupported file type. Only JPG, PNG, WebP, MP4, and WebM are permitted.');
  }
  const mediaType: 'image' | 'video' = ALLOWED_VIDEO_MIME.has(mimeType) ? 'video' : 'image';
  const maxBytes = mediaType === 'video' ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
  if (buffer.length > maxBytes) {
    throw new Error(mediaType === 'video' ? 'Video exceeds 50 MB size limit.' : 'Image exceeds 10 MB size limit.');
  }
  if (!validateMagicBytes(buffer, mimeType)) {
    throw new Error('File content does not match its declared media format.');
  }

  const ext = MIME_TO_EXT[mimeType] || '.bin';
  const safeFileName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
  const r2Key = `${mediaType === 'video' ? 'videos' : 'images'}/${safeFileName}`;

  if (isR2Configured()) {
    const client = getR2Client();
    await client.send(
      new PutObjectCommand({
        Bucket: process.env['R2_BUCKET_NAME'],
        Key: r2Key,
        Body: buffer,
        ContentType: mimeType,
      })
    );
    const publicBase = (process.env['R2_PUBLIC_URL'] || '').replace(/\/+$/, '');
    const mediaUrl = publicBase ? `${publicBase}/${r2Key}` : `/uploads/${safeFileName}`;
    // Also mirror locally if no public R2 domain is set so preview renders immediately
    if (!publicBase) {
      const destPath = path.resolve(UPLOADS_DIR, safeFileName);
      if (destPath.startsWith(UPLOADS_DIR + path.sep)) {
        fs.writeFileSync(destPath, buffer);
      }
    }
    return { mediaUrl, r2Key, mediaType, storage: 'r2' };
  }

  const destPath = path.resolve(UPLOADS_DIR, safeFileName);
  if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid destination path.');
  }
  fs.writeFileSync(destPath, buffer);
  return {
    mediaUrl: `/uploads/${safeFileName}`,
    r2Key,
    mediaType,
    storage: 'local',
  };
}

export async function deleteUploadedMedia(r2Key: string, mediaUrl: string): Promise<void> {
  if (r2Key && isR2Configured()) {
    try {
      const client = getR2Client();
      await client.send(
        new DeleteObjectCommand({
          Bucket: process.env['R2_BUCKET_NAME'],
          Key: r2Key,
        })
      );
    } catch (err) {
      console.error('Failed to delete R2 object:', err);
    }
  }
  if (mediaUrl.startsWith('/uploads/')) {
    const fileName = path.basename(mediaUrl);
    const resolved = path.resolve(UPLOADS_DIR, fileName);
    if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  }
}
