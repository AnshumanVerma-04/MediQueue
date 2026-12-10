import env from '../config/env.js';

export function formatUploadedAttachments(files = []) {
  if (!Array.isArray(files) || files.length === 0) return [];

  return files.map((file) => ({
    filename: file.filename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    // Uses local disk URL when Cloudinary credentials are not configured
    url: env.cloudinary.enabled
      ? `https://res.cloudinary.com/${env.cloudinary.cloudName}/raw/upload/${file.filename}`
      : `/uploads/${file.filename}`,
  }));
}
