import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SEO_ARTICLES, relatedLabel } from "./index.ts";

const appDir = join(fileURLToPath(import.meta.url), "../../../../app/[lang]");

function routeExists(path) {
  if (path.startsWith("/rehber/")) return SEO_ARTICLES.some((item) => item.path === path);
  return existsSync(join(appDir, path.slice(1), "page.tsx"));
}

test("içerik sayfaları: benzersiz yol, route dosyası ve SEO uzunlukları", () => {
  const paths = new Set();
  for (const item of SEO_ARTICLES) {
    assert.ok(!paths.has(item.path), `tekrar eden yol ${item.path}`);
    paths.add(item.path);
    assert.ok(routeExists(item.path), `route yok: ${item.path}`);
    assert.ok(item.metaTitle.length <= 70, `başlık uzun (${item.metaTitle.length}): ${item.path}`);
    assert.ok(item.metaDescription.length >= 110 && item.metaDescription.length <= 200, `açıklama boyu (${item.metaDescription.length}): ${item.path}`);
    assert.ok(item.blocks.length >= 1 && item.faq.length >= 1, `içerik eksik: ${item.path}`);
    assert.match(item.updated, /^\d{4}-\d{2}-\d{2}$/);
  }
});

test("ilgili bağlantıların hepsi var olan sayfalara gider ve adı vardır", () => {
  for (const item of SEO_ARTICLES) {
    for (const href of item.related) {
      assert.ok(routeExists(href), `${item.path} → kırık bağlantı ${href}`);
      assert.notEqual(relatedLabel(href), href, `${item.path} → ${href} için ad yok`);
      assert.notEqual(href, item.path, `${item.path} kendine bağlanıyor`);
    }
  }
});
