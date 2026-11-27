// Resolve file paths/URLs stored in the DB to absolute URLs.
// - Full https URLs (e.g. Cloudinary secure_url) are used as-is.
// - "/uploads/..." paths are served by the API, so prefix VITE_API_URL.
// - Anything else (already absolute or relative) is returned unchanged.
import { apiOrigin } from '../services/api';

export const fileUrl = (p) => {
  if (!p) return p;
  if (/^https?:\/\//i.test(p)) return p;
  if (p.startsWith('/uploads')) {
    const origin = apiOrigin();
    return origin ? `${origin}${p}` : p;
  }
  return p;
};
