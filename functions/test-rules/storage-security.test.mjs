import test, { before, after } from "node:test";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, setDoc } from "firebase/firestore";
import { ref, uploadBytes, deleteObject } from "firebase/storage";

let env;
const BIZ = "biz1";
const png = new Uint8Array([137, 80, 78, 71]);
const meta = { contentType: "image/png" };

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-randevugo-rules",
    firestore: { rules: readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8") },
    storage: { rules: readFileSync(new URL("../../storage.rules", import.meta.url), "utf8") },
  });
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, `businesses/${BIZ}`), { ownerUid: "owner", isPublished: true });
    await setDoc(doc(db, `businesses/${BIZ}/members/manager`), { uid: "manager", role: "manager" });
    await setDoc(doc(db, `businesses/${BIZ}/members/staff1`), { uid: "staff1", role: "staff" });
  });
});
after(async () => { await env?.cleanup(); });
const st = (uid) => env.authenticatedContext(uid).storage();

test("sahip ve müdür vitrin görseli yükleyebilir", async () => {
  await assertSucceeds(uploadBytes(ref(st("owner"), `businesses/${BIZ}/public/logo.png`), png, meta));
  await assertSucceeds(uploadBytes(ref(st("manager"), `businesses/${BIZ}/public/staff/s1.png`), png, meta));
});
test("personel ve yabancı vitrin görselini değiştiremez", async () => {
  await assertFails(uploadBytes(ref(st("staff1"), `businesses/${BIZ}/public/logo.png`), png, meta));
  await assertFails(uploadBytes(ref(st("stranger"), `businesses/${BIZ}/public/cover.png`), png, meta));
});
test("hizmet görselini yönetici yükler ve silebilir; personel ve yabancı silemez", async () => {
  const path = `businesses/${BIZ}/public/services/1_a.jpg`;
  await assertSucceeds(uploadBytes(ref(st("manager"), path), png, meta));
  await assertFails(deleteObject(ref(st("staff1"), path)));
  await assertFails(deleteObject(ref(st("stranger"), path)));
  await assertSucceeds(deleteObject(ref(st("owner"), path)));
  // Hizmet klasörü dışındaki vitrin görselleri yine silinemez.
  await assertSucceeds(uploadBytes(ref(st("owner"), `businesses/${BIZ}/public/logo.png`), png, meta));
  await assertFails(deleteObject(ref(st("owner"), `businesses/${BIZ}/public/logo.png`)));
});
test("müşteri kendi yorum görselini bir kez yükler, üzerine yazamaz, başkası adına yükleyemez", async () => {
  const path = `businesses/${BIZ}/public/reviews/cust/r1.png`;
  await assertSucceeds(uploadBytes(ref(st("cust"), path), png, meta));
  await assertFails(uploadBytes(ref(st("cust"), path), png, meta));
  await assertFails(uploadBytes(ref(st("cust"), `businesses/${BIZ}/public/reviews/other/r1.png`), png, meta));
});
test("yorum görseli yalnız raster biçim olabilir (SVG/HTML reddedilir)", async () => {
  const dir = `businesses/${BIZ}/public/reviews/cust`;
  await assertFails(uploadBytes(ref(st("cust"), `${dir}/x.svg`), png, { contentType: "image/svg+xml" }));
  await assertFails(uploadBytes(ref(st("cust"), `${dir}/x.html`), png, { contentType: "text/html" }));
  await assertFails(uploadBytes(ref(st("cust"), `${dir}/x.gif`), png, { contentType: "image/gif" }));
  await assertSucceeds(uploadBytes(ref(st("cust"), `${dir}/a.jpg`), png, { contentType: "image/jpeg" }));
  await assertSucceeds(uploadBytes(ref(st("cust"), `${dir}/b.webp`), png, { contentType: "image/webp" }));
  await assertSucceeds(uploadBytes(ref(st("cust"), `${dir}/c.heic`), png, { contentType: "image/heic" }));
  await assertSucceeds(uploadBytes(ref(st("cust"), `${dir}/d.heif`), png, { contentType: "image/heif" }));
});

test("vitrin ve kullanıcı klasörüne SVG/HTML yüklenemez; raster ve boyut sınırı korunur", async () => {
  await assertFails(uploadBytes(ref(st("owner"), `businesses/${BIZ}/public/logo.svg`), png, { contentType: "image/svg+xml" }));
  await assertFails(uploadBytes(ref(st("manager"), `businesses/${BIZ}/public/staff/s1.svg`), png, { contentType: "image/svg+xml" }));
  await assertFails(uploadBytes(ref(st("owner"), `businesses/${BIZ}/public/x.html`), png, { contentType: "text/html" }));
  await assertFails(uploadBytes(ref(st("u1"), `users/u1/avatar.svg`), png, { contentType: "image/svg+xml" }));
  await assertFails(uploadBytes(ref(st("owner"), `businesses/${BIZ}/private/doc.svg`), png, { contentType: "image/svg+xml" }));
  await assertSucceeds(uploadBytes(ref(st("owner"), `businesses/${BIZ}/public/cover_1.webp`), png, { contentType: "image/webp" }));
  await assertSucceeds(uploadBytes(ref(st("manager"), `businesses/${BIZ}/public/staff/s2.gif`), png, { contentType: "image/gif" }));
  await assertSucceeds(uploadBytes(ref(st("u1"), `users/u1/avatar.jpg`), png, { contentType: "image/jpeg" }));
  await assertFails(uploadBytes(ref(st("u2"), `users/u1/avatar2.jpg`), png, { contentType: "image/jpeg" }));
  const big = new Uint8Array(5 * 1024 * 1024 + 1);
  await assertFails(uploadBytes(ref(st("owner"), `businesses/${BIZ}/public/big.jpg`), big, { contentType: "image/jpeg" }));
});
