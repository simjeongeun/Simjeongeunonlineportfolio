const UPLOAD_SEGMENT = '/image/upload/';

/**
 * Admin uploads are stored as the original file (often several MB). For display
 * we ask Cloudinary for a resized, re-encoded copy instead. Anything that is not
 * an untransformed Cloudinary upload URL is returned unchanged.
 */
export function sizedImage(url: string, width: number): string {
  if (!url.startsWith('https://res.cloudinary.com/')) return url;
  const at = url.indexOf(UPLOAD_SEGMENT);
  if (at < 0) return url;
  const head = url.slice(0, at + UPLOAD_SEGMENT.length);
  const tail = url.slice(at + UPLOAD_SEGMENT.length);
  // A version segment directly after "upload/" means no transformation yet.
  if (!/^v\d+\//.test(tail)) return url;
  return `${head}f_auto,q_auto,c_limit,w_${width}/${tail}`;
}

export function imageSrcSet(url: string): string | undefined {
  if (sizedImage(url, 800) === url) return undefined;
  return [640, 1200, 1800, 2400].map((w) => `${sizedImage(url, w)} ${w}w`).join(', ');
}
