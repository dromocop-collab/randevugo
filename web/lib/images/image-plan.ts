/**
 * Görsel küçültmenin saf (DOM'suz) kısmı: hedef boyut, animasyonlu GIF tespiti, uzantı.
 * Tarayıcı tarafı lib/images/prepare-image.ts'te; burası node --test ile sınanır.
 */

export type ImagePresetName = "cover" | "gallery" | "logo" | "avatar" | "service" | "review";

export interface ImagePreset {
  /** En uzun kenar (kare kırpmada kenar) üst sınırı, piksel. */
  maxSide: number;
  /** Ortadan kare kırp (logo, hizmet görseli). */
  square?: boolean;
  /** WebP/JPEG kalitesi. */
  quality: number;
}

export const IMAGE_PRESETS: Record<ImagePresetName, ImagePreset> = {
  cover: { maxSide: 1920, quality: 0.82 },
  gallery: { maxSide: 1600, quality: 0.82 },
  logo: { maxSide: 512, square: true, quality: 0.82 },
  avatar: { maxSide: 512, quality: 0.82 },
  service: { maxSide: 600, square: true, quality: 0.82 },
  review: { maxSide: 1600, quality: 0.82 },
};

/** Storage kuralının kabul ettiği, olduğu gibi yüklenebilen biçimler (SVG yok: storage.rules raster ister). */
export const PASSTHROUGH_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/heic", "image/heif"]);

/** Şeffaflık taşıyabilen kaynak biçimler (JPEG/HEIC taşımaz; taramaya gerek yok). */
export function mayHaveAlpha(type: string): boolean {
  return type === "image/png" || type === "image/webp" || type === "image/gif" || type === "image/avif" || type === "image/svg+xml";
}

export interface DrawPlan {
  /** Kaynakta okunacak dikdörtgen. */
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  /** Çıktı tuval boyutu. */
  width: number;
  height: number;
  /** Boyut değişti mi (kırpma ya da küçültme). false ise küçük dosya aynen kalabilir. */
  changed: boolean;
}

/** Hedef boyutu hesaplar; asla büyütmez. */
export function planDraw(width: number, height: number, preset: Pick<ImagePreset, "maxSide" | "square">): DrawPlan {
  if (!(width > 0) || !(height > 0)) throw new Error("image-decode");
  if (preset.square) {
    const side = Math.min(width, height);
    const target = Math.min(preset.maxSide, side);
    return {
      sx: Math.round((width - side) / 2),
      sy: Math.round((height - side) / 2),
      sw: side,
      sh: side,
      width: target,
      height: target,
      changed: target !== width || target !== height,
    };
  }
  const ratio = Math.min(1, preset.maxSide / Math.max(width, height));
  const outW = Math.max(1, Math.round(width * ratio));
  const outH = Math.max(1, Math.round(height * ratio));
  return { sx: 0, sy: 0, sw: width, sh: height, width: outW, height: outH, changed: ratio < 1 };
}

/**
 * GIF'te birden çok görüntü karesi var mı (animasyon)? Blokları gezer; ikinci "Image Descriptor"da true döner.
 * Bozuk/eksik veride false (tek kare gibi işlenir).
 */
export function isAnimatedGif(bytes: Uint8Array): boolean {
  if (bytes.length < 13) return false;
  const sig = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3], bytes[4], bytes[5]);
  if (sig !== "GIF87a" && sig !== "GIF89a") return false;
  let pos = 13;
  const flags = bytes[10];
  if (flags & 0x80) pos += 3 * (1 << ((flags & 0x07) + 1));
  let frames = 0;
  const skipSubBlocks = () => {
    while (pos < bytes.length) {
      const size = bytes[pos];
      pos += 1;
      if (size === 0) return;
      pos += size;
    }
  };
  while (pos < bytes.length) {
    const block = bytes[pos];
    if (block === 0x2c) {
      frames += 1;
      if (frames > 1) return true;
      if (pos + 10 > bytes.length) return false;
      const localFlags = bytes[pos + 9];
      pos += 10;
      if (localFlags & 0x80) pos += 3 * (1 << ((localFlags & 0x07) + 1));
      pos += 1; // LZW minimum kod boyu
      skipSubBlocks();
    } else if (block === 0x21) {
      pos += 2; // uzantı tanıtıcısı + etiket
      skipSubBlocks();
    } else {
      return false; // 0x3b (son) ya da bozuk
    }
  }
  return false;
}

/** Blob türüne göre dosya uzantısı; bilinmiyorsa dosya adından. */
export function extensionFor(type: string, fallbackName = ""): string {
  switch (type) {
    case "image/webp": return "webp";
    case "image/png": return "png";
    case "image/jpeg": return "jpg";
    case "image/gif": return "gif";
    case "image/avif": return "avif";
    case "image/heic": return "heic";
    case "image/heif": return "heif";
  }
  const fromName = fallbackName.split(".").pop()?.toLowerCase() ?? "";
  return /^[a-z0-9]{2,5}$/.test(fromName) && fromName !== fallbackName.toLowerCase() ? fromName : "jpg";
}
