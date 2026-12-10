// Callable güvenlik testleri — derlenmiş callable'lar (.run) aynı süreçte, Auth + Firestore emülatörüne karşı:
//   npm --prefix functions run test:callable
// Functions emülatörü istekleri sırayla işlediği için yarışlar .run() ile eşzamanlı çağrılarak denenir
// (üretimde örnek başına onlarca eşzamanlı istek işlenir).
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";

const require = createRequire(new URL("../package.json", import.meta.url));
process.env.GCLOUD_PROJECT ||= "demo-randevugo-callable";
const fns = require("./lib/index.js");
const { getFirestore, Timestamp } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");
const db = getFirestore();
const auth = getAuth();

const raw = { headers: { "x-forwarded-for": "203.0.113.7" }, ip: "203.0.113.7" };
const run = async (fn, data, uid, token = {}) => {
  try { return { result: await fn.run({ data, auth: uid ? { uid, token } : undefined, rawRequest: raw }) }; }
  catch (error) { return { error: { code: error.code, message: error.message } }; }
};
const hash = (email, code) => createHash("sha256").update(`${email}:${code}`).digest("hex");
let seq = 0;
const newUser = async (verified = false, email = `kisi${Date.now()}-${seq++}@example.com`) =>
  auth.createUser({ email, password: "Parola123!", emailVerified: verified });
const seedCode = (email, data) => db.doc(`emailVerificationCodes/${email}`).set({
  email, type: "email_verification", attempts: 0, verified: false,
  expiresAt: Timestamp.fromMillis(Date.now() + 5 * 60_000), ...data,
});

before(async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST, "emülatör gerekli");
});

test("verifyEmailCode: eşzamanlı tahmin dalgalarında toplam en çok 5 tahmin değerlendirilir, e-posta doğrulanmaz", async () => {
  for (let trial = 0; trial < 3; trial++) {
    const user = await newUser();
    const codeRef = db.doc(`emailVerificationCodes/${user.email}`);
    await seedCode(user.email, { codeHash: hash(user.email, "777777") });
    // Kod silinene kadar 60'lık dalgalar (Firestore çekişmesinde bazı istekler ABORTED döner, hiç değerlendirilmez).
    let wrong = 0, waves = 0, next = 300000;
    while ((await codeRef.get()).exists && waves < 10) {
      const guesses = Array.from({ length: 60 }, () => String(next++));
      const results = await Promise.all(guesses.map((code) => run(fns.verifyEmailCode, { email: user.email, code }, user.uid, { email: user.email })));
      assert.equal(results.filter((r) => r.result).length, 0);
      wrong += results.filter((r) => r.error?.code === "invalid-argument").length;
      waves++;
      const left = (await codeRef.get()).data();
      if (left) assert.equal(left.attempts, wrong, "sayaç her değerlendirilen tahmini saymalı");
    }
    // 1-4. yanlış "invalid-argument" döner, 5. yanlış kodu siler.
    assert.ok(wrong <= 4, `değerlendirilen yanlış tahmin ${wrong + 1} > 5`);
    assert.equal((await codeRef.get()).exists, false);
    assert.equal((await auth.getUser(user.uid)).emailVerified, false);
    const after = await run(fns.verifyEmailCode, { email: user.email, code: "777777" }, user.uid, { email: user.email });
    assert.equal(after.error?.code, "not-found");
    assert.equal((await auth.getUser(user.uid)).emailVerified, false);
  }
});

test("verifyEmailCode: sırayla 5 yanlıştan sonra doğru kod reddedilir", async () => {
  const user = await newUser();
  await seedCode(user.email, { codeHash: hash(user.email, "123456") });
  for (let i = 0; i < 5; i++) {
    const r = await run(fns.verifyEmailCode, { email: user.email, code: String(200000 + i) }, user.uid, { email: user.email });
    assert.ok(r.error, "yanlış kod hata dönmeli");
  }
  const r = await run(fns.verifyEmailCode, { email: user.email, code: "123456" }, user.uid, { email: user.email });
  assert.ok(r.error);
  assert.equal((await auth.getUser(user.uid)).emailVerified, false);
});

test("verifyEmailCode (meşru): doğru kod tek seferde doğrular, ikinci kullanım reddedilir", async () => {
  const user = await newUser();
  await seedCode(user.email, { codeHash: hash(user.email, "246810") });
  const first = await run(fns.verifyEmailCode, { email: user.email, code: " 246810 " }, user.uid, { email: user.email });
  assert.deepEqual(first.result, { success: true, verified: true });
  assert.equal((await auth.getUser(user.uid)).emailVerified, true);
  assert.equal((await db.doc(`users/${user.uid}`).get()).data()?.emailVerified, true);
  assert.equal((await db.doc(`emailVerificationCodes/${user.email}`).get()).exists, false);
  const second = await run(fns.verifyEmailCode, { email: user.email, code: "246810" }, user.uid, { email: user.email });
  assert.equal(second.error?.code, "not-found");
});

test("verifyEmailCode (meşru): eski düz metin kayıt geçiş süresince kabul edilir; yanlış kod tek deneme düşer", async () => {
  const user = await newUser();
  await seedCode(user.email, { code: "135790" });
  const wrong = await run(fns.verifyEmailCode, { email: user.email, code: "000000" }, user.uid, { email: user.email });
  assert.equal(wrong.error?.code, "invalid-argument");
  assert.match(wrong.error.message, /4 deneme/);
  const ok = await run(fns.verifyEmailCode, { email: user.email, code: "135790" }, user.uid, { email: user.email });
  assert.equal(ok.result?.verified, true);
});

test("verifyEmailCode: eşzamanlı doğru kodlardan yalnız biri başarılı olur", async () => {
  const user = await newUser();
  await seedCode(user.email, { codeHash: hash(user.email, "555111") });
  const results = await Promise.all(Array.from({ length: 10 }, () =>
    run(fns.verifyEmailCode, { email: user.email, code: "555111" }, user.uid, { email: user.email })));
  assert.equal(results.filter((r) => r.result?.verified).length, 1);
  assert.equal((await auth.getUser(user.uid)).emailVerified, true);
});

test("verifyEmailCode: başkasının e-postası için çağrı reddedilir", async () => {
  const victim = await newUser();
  const attacker = await newUser();
  await seedCode(victim.email, { codeHash: hash(victim.email, "111111") });
  const r = await run(fns.verifyEmailCode, { email: victim.email, code: "111111" }, attacker.uid, { email: attacker.email });
  assert.equal(r.error?.code, "permission-denied");
});

test("sendEmailVerificationCode: kod düz metin değil, hash olarak saklanır", async () => {
  const user = await newUser();
  const r = await run(fns.sendEmailVerificationCode, { email: user.email }, user.uid, { email: user.email });
  assert.equal(r.result?.success, true);
  const saved = (await db.doc(`emailVerificationCodes/${user.email}`).get()).data();
  assert.equal(saved.code, undefined);
  assert.match(saved.codeHash, /^[0-9a-f]{64}$/);
});

test("getMyCustomerBenefits: misafir kaydı bağlanır, ETKİN başka hesaba bağlı kayıt devralınmaz, silinmiş hesabınki bağlanır", async () => {
  const owner = await newUser(true);
  const me = await newUser(true);
  const gone = await newUser(true);
  await auth.deleteUser(gone.uid);
  const B = `b${Date.now()}`;
  const phoneOwned = "+905551110001", phoneGuest = "+905551110002", phoneGone = "+905551110003";
  await db.doc(`businesses/${B}`).set({ name: "Erdem Kuaför", slug: B, ownerUid: "o" });
  await db.doc(`businesses/${B}/customers/owned`).set({ fullName: "Asıl", email: me.email, phone: phoneOwned, phoneKey: phoneOwned, userId: owner.uid });
  await db.doc(`businesses/${B}/customers/guest`).set({ fullName: "Misafir", email: me.email, phone: phoneGuest, phoneKey: phoneGuest, userId: null });
  await db.doc(`businesses/${B}/customers/stale`).set({ fullName: "Eski", email: me.email, phone: phoneGone, phoneKey: phoneGone, userId: gone.uid });
  await db.doc(`businesses/${B}/customerPackages/pOwned`).set({ customerPhone: phoneOwned, customerUserId: owner.uid, packageName: "Lazer", totalSessions: 10, remainingSessions: 8, status: "active" });
  await db.doc(`businesses/${B}/customerPackages/pGuest`).set({ customerPhone: phoneGuest, packageName: "Bakım", totalSessions: 5, remainingSessions: 5, status: "active" });
  const r = await run(fns.getMyCustomerBenefits, {}, me.uid, { email: me.email, email_verified: true });
  assert.ok(r.result, JSON.stringify(r.error));
  const get = async (path) => (await db.doc(`businesses/${B}/${path}`).get()).data();
  assert.equal((await get("customers/owned")).userId, owner.uid);
  assert.equal((await get("customerPackages/pOwned")).customerUserId, owner.uid);
  assert.equal((await get("customers/guest")).userId, me.uid);
  assert.equal((await get("customerPackages/pGuest")).customerUserId, me.uid);
  assert.equal((await get("customers/stale")).userId, me.uid);
});

test("isPlatformAdminAccount: doğrulanmamış süper admin e-postası yetki almaz", async () => {
  const fake = await newUser(false, "cihatwin@gmail.com");
  const denied = await run(fns.getSmsOperations, {}, fake.uid, { email: "cihatwin@gmail.com", email_verified: false });
  assert.equal(denied.error?.code, "permission-denied");
  // Meşru: doğrulanmış hesap (Google girişi) yetki alır.
  await auth.updateUser(fake.uid, { emailVerified: true });
  const ok = await run(fns.getSmsOperations, {}, fake.uid, { email: "cihatwin@gmail.com", email_verified: true });
  assert.ok(ok.result, JSON.stringify(ok.error));
  const random = await newUser(true);
  const other = await run(fns.getSmsOperations, {}, random.uid, { email: random.email });
  assert.equal(other.error?.code, "permission-denied");
});
