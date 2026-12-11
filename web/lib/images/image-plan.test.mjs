import test from "node:test";
import assert from "node:assert/strict";
import { IMAGE_PRESETS, extensionFor, isAnimatedGif, planDraw } from "./image-plan.ts";

test("kapak 4000x3000 → 1920x1440, oran korunur", () => {
  const p = planDraw(4000, 3000, IMAGE_PRESETS.cover);
  assert.deepEqual([p.width, p.height, p.changed], [1920, 1440, true]);
});

test("dikey galeri 3024x4032 → uzun kenar 1600", () => {
  const p = planDraw(3024, 4032, IMAGE_PRESETS.gallery);
  assert.deepEqual([p.width, p.height], [1200, 1600]);
});

test("logo ortadan kare 512, kırpma kaynağı ortada", () => {
  const p = planDraw(2000, 1000, IMAGE_PRESETS.logo);
  assert.deepEqual([p.sx, p.sy, p.sw, p.sh, p.width, p.height], [500, 0, 1000, 1000, 512, 512]);
});

test("avatar kırpılmaz, 512'ye iner", () => {
  const p = planDraw(1080, 1350, IMAGE_PRESETS.avatar);
  assert.deepEqual([p.width, p.height], [410, 512]);
});

test("küçük görsel büyütülmez", () => {
  const p = planDraw(300, 200, IMAGE_PRESETS.cover);
  assert.deepEqual([p.width, p.height, p.changed], [300, 200, false]);
  const sq = planDraw(256, 256, IMAGE_PRESETS.logo);
  assert.deepEqual([sq.width, sq.changed], [256, false]);
});

test("0 boyut hata verir", () => {
  assert.throws(() => planDraw(0, 10, IMAGE_PRESETS.cover));
});

function gif(frames) {
  const header = [0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 0, 1, 0, 0x80, 0, 0, 0, 0, 0, 255, 255, 255];
  const frame = [0x21, 0xf9, 4, 0, 0, 0, 0, 0, 0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2, 0x44, 0x01, 0];
  const out = [...header];
  for (let i = 0; i < frames; i++) out.push(...frame);
  out.push(0x3b);
  return new Uint8Array(out);
}

test("animasyonlu GIF tespiti", () => {
  assert.equal(isAnimatedGif(gif(1)), false);
  assert.equal(isAnimatedGif(gif(3)), true);
  assert.equal(isAnimatedGif(new Uint8Array([1, 2, 3])), false);
});

test("uzantı türden; bilinmeyende addan, yoksa jpg", () => {
  assert.equal(extensionFor("image/webp", "a.png"), "webp");
  assert.equal(extensionFor("image/png"), "png");
  assert.equal(extensionFor("image/gif"), "gif");
  assert.equal(extensionFor("", "foto.HEIC"), "heic");
  assert.equal(extensionFor("", "foto"), "jpg");
});
