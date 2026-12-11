import { readFileSync } from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";
import ts from "typescript";

// Yükleme öncesi tarayıcıda küçültme (lib/images/prepare-image.ts) gerçek tarayıcıda sınanır.
// Sunucu gerekmez: modüller TypeScript'ten çevrilip sahte bir kökenden (page.route) verilir.

const ORIGIN = "http://gorsel.test";

function compile(file: string): string {
  const source = readFileSync(path.join(__dirname, "..", "lib", "images", file), "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  return output.replace(/from "\.\/image-plan"/g, 'from "./image-plan.js"');
}

test.beforeEach(async ({ page }) => {
  const modules: Record<string, string> = {
    "/image-plan.js": compile("image-plan.ts"),
    "/prepare-image.js": compile("prepare-image.ts"),
  };
  await page.route(`${ORIGIN}/**`, (route) => {
    const { pathname } = new URL(route.request().url());
    if (modules[pathname]) return route.fulfill({ contentType: "text/javascript", body: modules[pathname] });
    return route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><script type="module">import * as m from "./prepare-image.js"; window.__img = m; window.__ready = true;</script>`,
    });
  });
  await page.goto(`${ORIGIN}/`);
  await page.waitForFunction(() => (window as unknown as { __ready?: boolean }).__ready === true);
});

type Result = { inSize: number; outSize: number; outType: string; width: number; height: number; same: boolean; cornerAlpha?: number };

test("büyük JPEG: kapak 1920'ye iner, WebP olur (Safari'de JPEG), oran korunur", async ({ page, browserName }) => {
  const r: Result = await page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 4000; c.height = 3000;
    const x = c.getContext("2d")!;
    const img = x.createImageData(4000, 3000);
    for (let i = 0; i < img.data.length; i += 4) {
      img.data[i] = (i * 7) % 255; img.data[i + 1] = Math.random() * 255; img.data[i + 2] = (i / 4000) % 255; img.data[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    const blob: Blob = await new Promise((res) => c.toBlob((b) => res(b!), "image/jpeg", 0.92));
    const file = new File([blob], "kapak.jpg", { type: "image/jpeg" });
    const { prepareImage } = (window as unknown as { __img: { prepareImage: (file: File, preset: string) => Promise<Blob> } }).__img;
    const out: Blob = await prepareImage(file, "cover");
    const bmp = await createImageBitmap(out);
    return { inSize: file.size, outSize: out.size, outType: out.type, width: bmp.width, height: bmp.height, same: out === file };
  });
  console.log("büyük JPEG", r);
  // Safari canvas'tan WebP üretemez → JPEG'e düşer.
  expect(r.outType).toBe(browserName === "webkit" ? "image/jpeg" : "image/webp");
  expect([r.width, r.height]).toEqual([1920, 1440]);
  expect(r.outSize).toBeLessThan(r.inSize / 2);
});

test("EXIF yönü (6 = 90° sağa) uygulanır", async ({ page }) => {
  const r: Result = await page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 2000; c.height = 1000;
    const x = c.getContext("2d")!;
    x.fillStyle = "#c00"; x.fillRect(0, 0, 1000, 1000);
    x.fillStyle = "#00c"; x.fillRect(1000, 0, 1000, 1000);
    const blob: Blob = await new Promise((res) => c.toBlob((b) => res(b!), "image/jpeg", 0.9));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    // APP1 Exif: big-endian TIFF, tek IFD girdisi Orientation (0x0112) = 6
    const app1 = new Uint8Array([
      0xff, 0xe1, 0x00, 0x22, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
      0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08,
      0x00, 0x01, 0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, 0x06, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00,
    ]);
    const withExif = new Uint8Array(bytes.length + app1.length);
    withExif.set(bytes.subarray(0, 2), 0);
    withExif.set(app1, 2);
    withExif.set(bytes.subarray(2), 2 + app1.length);
    const file = new File([withExif], "dondurulmus.jpg", { type: "image/jpeg" });
    const { prepareImage } = (window as unknown as { __img: { prepareImage: (file: File, preset: string) => Promise<Blob> } }).__img;
    const out: Blob = await prepareImage(file, "gallery");
    // Çıktıda EXIF yok: ham boyut zaten döndürülmüş olmalı.
    const bmp = await createImageBitmap(out, { imageOrientation: "none" });
    const k = document.createElement("canvas");
    k.width = bmp.width; k.height = bmp.height;
    const kx = k.getContext("2d")!;
    kx.drawImage(bmp, 0, 0);
    const top = kx.getImageData(bmp.width / 2, 10, 1, 1).data; // 90° sağa: sol (kırmızı) üste gelir
    return { inSize: file.size, outSize: out.size, outType: out.type, width: bmp.width, height: bmp.height, same: out === file, cornerAlpha: top[0] > top[2] ? 1 : 0 };
  });
  console.log("EXIF", r);
  expect([r.width, r.height]).toEqual([800, 1600]);
  expect(r.cornerAlpha).toBe(1);
});

test("şeffaf PNG logo: 512 kare, şeffaflık korunur", async ({ page }) => {
  const r: Result = await page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 1600; c.height = 1200;
    const x = c.getContext("2d")!;
    x.fillStyle = "#1a7f5a";
    x.beginPath(); x.arc(800, 600, 400, 0, Math.PI * 2); x.fill();
    const blob: Blob = await new Promise((res) => c.toBlob((b) => res(b!), "image/png"));
    const file = new File([blob], "logo.png", { type: "image/png" });
    const { prepareImage } = (window as unknown as { __img: { prepareImage: (file: File, preset: string) => Promise<Blob> } }).__img;
    const out: Blob = await prepareImage(file, "logo");
    const bmp = await createImageBitmap(out);
    const k = document.createElement("canvas");
    k.width = bmp.width; k.height = bmp.height;
    const kx = k.getContext("2d")!;
    kx.drawImage(bmp, 0, 0);
    const corner = kx.getImageData(2, 2, 1, 1).data[3];
    const center = kx.getImageData(256, 256, 1, 1).data[3];
    return { inSize: file.size, outSize: out.size, outType: out.type, width: bmp.width, height: bmp.height, same: out === file, cornerAlpha: corner + center / 1000 };
  });
  console.log("şeffaf PNG", r);
  expect(["image/webp", "image/png"]).toContain(r.outType);
  expect([r.width, r.height]).toEqual([512, 512]);
  expect(Math.floor(r.cornerAlpha!)).toBe(0); // köşe şeffaf
  expect(Math.round((r.cornerAlpha! % 1) * 1000)).toBe(255); // merkez opak
});

test("küçük dosya büyütülmez, aynen kalır", async ({ page }) => {
  const r: Result = await page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 200; c.height = 150;
    const x = c.getContext("2d")!;
    x.fillStyle = "#eee"; x.fillRect(0, 0, 200, 150);
    const blob: Blob = await new Promise((res) => c.toBlob((b) => res(b!), "image/jpeg", 0.3));
    const file = new File([blob], "kucuk.jpg", { type: "image/jpeg" });
    const { prepareImage } = (window as unknown as { __img: { prepareImage: (file: File, preset: string) => Promise<Blob> } }).__img;
    const out: Blob = await prepareImage(file, "cover");
    const bmp = await createImageBitmap(out);
    return { inSize: file.size, outSize: out.size, outType: out.type, width: bmp.width, height: bmp.height, same: out === file };
  });
  console.log("küçük", r);
  expect([r.width, r.height]).toEqual([200, 150]);
  expect(r.outSize).toBeLessThanOrEqual(r.inSize);
});

test("animasyonlu GIF olduğu gibi kalır", async ({ page }) => {
  const same = await page.evaluate(async () => {
    const header = [0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 0, 1, 0, 0x80, 0, 0, 0, 0, 0, 255, 255, 255];
    const frame = [0x21, 0xf9, 4, 0, 0, 0, 0, 0, 0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2, 0x44, 0x01, 0];
    const bytes = new Uint8Array([...header, ...frame, ...frame, 0x3b]);
    const file = new File([bytes], "anim.gif", { type: "image/gif" });
    const { prepareImage } = (window as unknown as { __img: { prepareImage: (file: File, preset: string) => Promise<Blob> } }).__img;
    return (await prepareImage(file, "gallery")) === file;
  });
  expect(same).toBe(true);
});
