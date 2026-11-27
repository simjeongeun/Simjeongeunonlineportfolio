const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined;

export type CloudinaryUploadResult = {
  secureUrl: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
};

// Cloudinary's free plan rejects images above 10 MB, so anything close to that
// must be shrunk here or the upload fails.
const MAX_UPLOAD_BYTES = 9.5 * 1024 * 1024;
const SKIP_RESIZE_BELOW = 512 * 1024; // images under 512 KB are small enough
const TARGET_MAX_DIMENSION = 2400; // longest side in pixels after resize

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`${label} timed out after ${ms}ms`)),
      ms
    );
    p.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      }
    );
  });
}

function isOpaque(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement): boolean {
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 255) return false;
  }
  return true;
}

/**
 * Shrinks big images before upload. PNG and WebP are re-encoded as WebP (keeps
 * transparency), everything else as JPEG. If one pass is still over the upload
 * limit the size and quality are lowered until it fits.
 */
async function downscaleIfLarge(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) return file;
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') return file;
  if (file.size < SKIP_RESIZE_BELOW) return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await withTimeout(createImageBitmap(file), 15000, 'Image decode');
  } catch (err) {
    console.warn('[cloudinary-upload] could not decode image:', err);
    return file;
  }

  try {
    const longest = Math.max(bitmap.width, bitmap.height);
    if (longest <= TARGET_MAX_DIMENSION && file.size <= MAX_UPLOAD_BYTES) return file;

    const keepsAlpha = file.type === 'image/png' || file.type === 'image/webp';
    let maxSide = Math.min(TARGET_MAX_DIMENSION, longest);
    let quality = 0.9;

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const scale = maxSide / longest;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      const encode = (type: string) =>
        withTimeout(
          new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality)),
          15000,
          'Image encode'
        );
      let blob = await encode(keepsAlpha ? 'image/webp' : 'image/jpeg');
      // Without a WebP encoder (Safari) the result is a large PNG; a picture
      // with no transparency is much smaller as JPEG.
      if (keepsAlpha && blob?.type !== 'image/webp' && isOpaque(ctx, canvas)) {
        blob = await encode('image/jpeg');
      }
      if (blob && blob.size <= MAX_UPLOAD_BYTES) {
        if (blob.size >= file.size && file.size <= MAX_UPLOAD_BYTES) return file;
        const ext = blob.type.split('/')[1] || 'jpg';
        return new File([blob], file.name.replace(/\.\w+$/, '') + '.' + ext, {
          type: blob.type,
          lastModified: Date.now(),
        });
      }
      maxSide = Math.round(maxSide * 0.8);
      quality -= 0.08;
    }
    return file;
  } catch (err) {
    console.warn('[cloudinary-upload] downscale skipped:', err);
    return file;
  } finally {
    bitmap.close?.();
  }
}

const UPLOAD_TIMEOUT_MS = 60_000;

export async function uploadToCloudinary(
  file: File,
  opts: { folder?: string } = {}
): Promise<CloudinaryUploadResult> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    const missing = [
      !CLOUD_NAME && 'VITE_CLOUDINARY_CLOUD_NAME',
      !UPLOAD_PRESET && 'VITE_CLOUDINARY_UPLOAD_PRESET',
    ]
      .filter(Boolean)
      .join(', ');
    throw new Error(
      `Cloudinary 환경변수 누락: ${missing}. Vercel/로컬 .env.local에 설정 후 재배포하세요.`
    );
  }

  if (!file.type.startsWith('image/')) {
    throw new Error('이미지 파일만 올릴 수 있습니다. (JPG, PNG, WebP, GIF, SVG)');
  }

  const prepared = await downscaleIfLarge(file);
  if (prepared.size > MAX_UPLOAD_BYTES) {
    throw new Error('파일이 너무 큽니다. 10MB보다 작은 이미지로 올려주세요.');
  }

  const body = new FormData();
  body.append('file', prepared);
  body.append('upload_preset', UPLOAD_PRESET);
  if (opts.folder) body.append('folder', opts.folder);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
      method: 'POST',
      body,
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        `업로드 시간 초과 (${UPLOAD_TIMEOUT_MS / 1000}s). 네트워크 상태와 Cloudinary 프리셋을 확인하세요.`
      );
    }
    throw new Error(
      '네트워크 오류: ' + (err instanceof Error ? err.message : String(err))
    );
  }
  clearTimeout(timer);

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    let hint = '';
    if (res.status === 400 && /preset/i.test(text)) {
      hint =
        ' — 힌트: Cloudinary Console → Settings → Upload → 프리셋을 "Unsigned"로 설정했는지 확인하세요.';
    } else if (res.status === 401 || res.status === 403) {
      hint = ' — 힌트: 프리셋 권한/이름이 맞는지 확인하세요.';
    }
    throw new Error(`Cloudinary 업로드 실패 (${res.status}): ${text || res.statusText}${hint}`);
  }

  const json = await res.json();
  return {
    secureUrl: json.secure_url as string,
    publicId: json.public_id as string,
    width: json.width as number,
    height: json.height as number,
    format: json.format as string,
    bytes: json.bytes as number,
  };
}
