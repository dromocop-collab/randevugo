/**
 * Yüklemeden önce tarayıcıda görsel küçültme (harici kütüphane yok: createImageBitmap + canvas).
 * - En uzun kenar ön ayara göre (kapak 1920, galeri 1600, logo/avatar 512); asla büyütmez.
 * - WebP (kalite ~0.82); tarayıcı WebP üretemiyorsa JPEG (şeffaf görselde PNG).
 * - EXIF yönü uygulanır (createImageBitmap imageOrientation "from-image"; <img> zaten uygular).
 * - Şeffaf PNG/WebP'de arka plan boyanmaz, şeffaflık korunur.
 * - Animasyonlu GIF olduğu gibi yüklenir.
 * - Boyutu değişmeyen küçük dosya yeniden kodlanınca büyüyorsa orijinal gider.
 * Çözülemeyen biçimde (ör. Chrome'da HEIC) orijinal döner; tür/boyut sınırı storage.rules'ta.
 */
import { IMAGE_PRESETS, PASSTHROUGH_TYPES, isAnimatedGif, mayHaveAlpha, planDraw, type ImagePreset, type ImagePresetName } from "./image-plan";

export { IMAGE_PRESETS, extensionFor } from "./image-plan";
export type { ImagePresetName } from "./image-plan";

type Decoded = { source: CanvasImageSource; width: number; height: number; release: () => void };

async function decode(file: Blob): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
    } catch {
      // Eski Safari ya da SVG gibi biçimlerde <img> ile dene.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("image-decode"));
      element.src = url;
    });
    return { source: image, width: image.naturalWidth, height: image.naturalHeight, release: () => URL.revokeObjectURL(url) };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

function hasTransparency(context: CanvasRenderingContext2D, width: number, height: number): boolean {
  const data = context.getImageData(0, 0, width, height).data;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 255) return true;
  }
  return false;
}

/** Görseli ön ayara göre yüklemeye hazırlar; dönen Blob'un `type`ı content-type olarak kullanılmalı. */
export async function prepareImage(file: File, preset: ImagePresetName | ImagePreset): Promise<Blob> {
  const options = typeof preset === "string" ? IMAGE_PRESETS[preset] : preset;
  const type = (file.type || "").toLowerCase();

  if (type === "image/gif") {
    const head = new Uint8Array(await file.arrayBuffer());
    if (isAnimatedGif(head)) return file;
  }

  let decoded: Decoded;
  try {
    decoded = await decode(file);
  } catch {
    if (PASSTHROUGH_TYPES.has(type)) return file;
    throw new Error("image-decode");
  }

  try {
    const plan = planDraw(decoded.width, decoded.height, options);
    const canvas = document.createElement("canvas");
    canvas.width = plan.width;
    canvas.height = plan.height;
    const context = canvas.getContext("2d", { willReadFrequently: false });
    if (!context) throw new Error("canvas-unavailable");
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(decoded.source, plan.sx, plan.sy, plan.sw, plan.sh, 0, 0, plan.width, plan.height);

    const transparent = mayHaveAlpha(type) && hasTransparency(context, plan.width, plan.height);

    let output = await toBlob(canvas, "image/webp", options.quality);
    if (!output || output.type !== "image/webp") {
      if (transparent) {
        output = await toBlob(canvas, "image/png");
      } else {
        // JPEG'te alfa yok: şeffaf pikseller siyaha dönmesin diye beyaz zemin arkaya.
        context.globalCompositeOperation = "destination-over";
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, plan.width, plan.height);
        context.globalCompositeOperation = "source-over";
        output = await toBlob(canvas, "image/jpeg", options.quality);
      }
    }
    if (!output) throw new Error("image-encode");

    // Zaten küçük olan dosya: boyutu değişmediyse ve yeniden kodlamak büyüttüyse orijinal kalsın.
    if (!plan.changed && output.size >= file.size && PASSTHROUGH_TYPES.has(type)) return file;
    return output;
  } finally {
    decoded.release();
  }
}
