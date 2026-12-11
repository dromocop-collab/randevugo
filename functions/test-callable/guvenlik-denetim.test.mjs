// Güvenlik denetimi (2026-12) callable testleri — Auth + Firestore emülatörüne karşı, derlenmiş callable'lar .run() ile:
//   npm --prefix functions run test:callable
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";

const require = createRequire(new URL("../package.json", import.meta.url));
process.env.GCLOUD_PROJECT ||= "demo-randevugo-callable";
const fns = require("./lib/index.js");
const { getFirestore, Timestamp } = require("firebase-admin/firestore");
const db = getFirestore();

let ipSeq = 10;
const run = async (fn, data, uid, token = {}) => {
  const ip = `198.51.100.${ipSeq++ % 250}`;
  const rawRequest = { headers: { "x-forwarded-for": ip, "user-agent": "test" }, ip };
  try { return { result: await fn.run({ data, auth: uid ? { uid, token } : undefined, rawRequest }) }; }
  catch (error) { return { error: { code: error.code, message: error.message } }; }
};
const otp = (phone, code) => createHash("sha256").update(`${phone}:${code}`).digest("hex");

before(async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST, "emülatör gerekli");
});

test("verifyPhoneCode: başkasının doğruladığı numara rastgele kodla hesaba bağlanamaz", async () => {
  const phone = "+905550000101";
  await db.doc(`verificationCodes/${phone}`).set({
    codeHash: otp(phone, "424242"), attempts: 0, verified: true, verifiedAt: Timestamp.now(),
    expiresAt: Timestamp.fromMillis(Date.now() + 5 * 60_000),
  });
  for (const code of ["000000", "111111"]) {
    const r = await run(fns.verifyPhoneCode, { phone, code }, "saldirgan");
    assert.equal(r.error?.code, "invalid-argument", JSON.stringify(r));
  }
  const third = await run(fns.verifyPhoneCode, { phone, code: "222222" }, "saldirgan");
  assert.equal(third.error?.code, "permission-denied");
  // Kilitlendikten sonra doğru kod da kabul edilmez; ama belge silinmez, sahibinin randevu doğrulaması sürer.
  const afterLock = await run(fns.verifyPhoneCode, { phone, code: "424242" }, "saldirgan");
  assert.equal(afterLock.error?.code, "permission-denied");
  assert.equal((await db.doc("users/saldirgan/verifiedIdentity/phone").get()).exists, false);
  const left = (await db.doc(`verificationCodes/${phone}`).get()).data();
  assert.equal(left?.verified, true);
});

test("verifyPhoneCode: meşru akış — doğru kod, ardından aynı kodla tekrar (yeniden deneme) ok", async () => {
  const phone = "+905550000102";
  await db.doc(`verificationCodes/${phone}`).set({
    codeHash: otp(phone, "135790"), attempts: 0, verified: false,
    expiresAt: Timestamp.fromMillis(Date.now() + 5 * 60_000),
  });
  const first = await run(fns.verifyPhoneCode, { phone, code: "135790" }, "musteri1");
  assert.equal(first.result?.verified, true, JSON.stringify(first));
  const again = await run(fns.verifyPhoneCode, { phone, code: "135790" }, "musteri1");
  assert.equal(again.result?.verified, true, JSON.stringify(again));
  assert.equal((await db.doc("users/musteri1/verifiedIdentity/phone").get()).data()?.phone, phone);
});

const seedBusiness = async (id, owner) => {
  await db.doc(`businesses/${id}`).set({ name: "Test", ownerUid: owner, status: "active", isPublished: true });
  await db.doc(`businesses/${id}/members/${owner}`).set({ uid: owner, role: "owner" });
};

test("requestSubscriptionPurchase: okunamayan ya da 0 girilmiş yıllık fiyat paketi bedava açmaz", async () => {
  await seedBusiness("bizSec1", "sahip1");
  await db.doc("platformPlans/SECTR").set({ name: "Tr", monthlyPrice: "1.499,00", isActive: true });
  await db.doc("platformPlans/SECYIL").set({ name: "Yıl", monthlyPrice: 499, yearlyPrice: 0, isActive: true });
  const nan = await run(fns.requestSubscriptionPurchase, { businessId: "bizSec1", planId: "SECTR", billingCycle: "monthly" }, "sahip1");
  assert.equal(nan.error?.code, "failed-precondition", JSON.stringify(nan));
  const yearly = await run(fns.requestSubscriptionPurchase, { businessId: "bizSec1", planId: "SECYIL", billingCycle: "yearly" }, "sahip1");
  assert.equal(yearly.error?.code, "failed-precondition", JSON.stringify(yearly));
  assert.equal((await db.doc("subscriptions/bizSec1").get()).exists, false);
});

test("requestSubscriptionPurchase: meşru akış — gerçekten ücretsiz paket açılır, ücretli paket ödeme bekler", async () => {
  await seedBusiness("bizSec2", "sahip2");
  await db.doc("platformPlans/SECFREE").set({ name: "Ücretsiz", monthlyPrice: 0, yearlyPrice: 0, isActive: true });
  await db.doc("platformPlans/SECPAID").set({ name: "Ücretli", monthlyPrice: 499, isActive: true });
  const free = await run(fns.requestSubscriptionPurchase, { businessId: "bizSec2", planId: "SECFREE", billingCycle: "monthly" }, "sahip2");
  assert.equal(free.result?.status, "completed", JSON.stringify(free));
  const paid = await run(fns.requestSubscriptionPurchase, { businessId: "bizSec2", planId: "SECPAID", billingCycle: "yearly" }, "sahip2");
  assert.ok(["pending_payment", "checkout_ready"].includes(paid.result?.status), JSON.stringify(paid));
  assert.equal((await db.doc("subscriptionPurchaseRequests/bizSec2").get()).data()?.amount, 499 * 12);
  const stranger = await run(fns.requestSubscriptionPurchase, { businessId: "bizSec2", planId: "SECFREE" }, "yabanci");
  assert.equal(stranger.error?.code, "permission-denied");
});

test("submitPublicSupportRequest: telefon değiştirerek IP sınırı aşılamaz", async () => {
  const rawRequest = { headers: { "x-forwarded-for": "1.2.3.4, 203.0.113.99" }, ip: "203.0.113.99" };
  const codes = [];
  for (let i = 0; i < 12; i++) {
    const data = { name: "Ziyaretçi", phone: `0555 000 ${String(1000 + i)}`, message: "Merhaba, bir sorum var lütfen.", audience: "customer" };
    try { await fns.submitPublicSupportRequest.run({ data, rawRequest }); codes.push("ok"); }
    catch (error) { codes.push(error.code); }
  }
  assert.equal(codes.filter((c) => c === "ok").length, 10, codes.join(","));
  assert.equal(codes.at(-1), "resource-exhausted");
});
