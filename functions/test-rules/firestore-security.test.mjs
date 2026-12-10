// Firestore güvenlik kuralı testleri — emülatörde çalışır:
//   npm --prefix functions run test:rules
import test, { before, after, beforeEach } from "node:test";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, getDocs, collection, query, where, deleteDoc } from "firebase/firestore";

let env;
const BIZ = "biz1";

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-randevugo-rules",
    firestore: { rules: readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8") },
  });
});
after(async () => { await env?.cleanup(); });

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, `businesses/${BIZ}`), {
      name: "Erdem Kuaför", ownerUid: "owner", status: "active", approvalStatus: "approved",
      isPublished: true, slug: "erdem-kuafor", plan: "RANDEVUGO",
    });
    await setDoc(doc(db, `businesses/${BIZ}/members/owner`), { uid: "owner", role: "owner" });
    await setDoc(doc(db, `businesses/${BIZ}/members/manager`), { uid: "manager", role: "manager" });
    await setDoc(doc(db, `businesses/${BIZ}/members/staff1`), { uid: "staff1", role: "staff", staffId: "s1", permissions: {} });
    await setDoc(doc(db, `businesses/${BIZ}/customers/c1`), { fullName: "Müşteri", phone: "+905551112233" });
    await setDoc(doc(db, `appointmentTokens/11111111-1111-4111-8111-111111111111`), { businessId: BIZ, appointmentId: "a1" });
    await setDoc(doc(db, `businesses/${BIZ}/appointments/a1`), { customerId: "guest_a1", status: "confirmed", staffId: "s1" });
  });
});

const as = (uid, token = {}) => env.authenticatedContext(uid, token).firestore();

// ── P0: başkasının işletmesine "sahip" olarak sızma ─────────────────────────
test("yabancı kullanıcı kendini başka işletmeye owner olarak ekleyemez", async () => {
  const db = as("attacker");
  await assertFails(setDoc(doc(db, `businesses/${BIZ}/members/attacker`), { uid: "attacker", role: "owner" }));
});

test("gerçek sahip (ownerUid) kendi üyelik kaydını onarabilir (web self-heal)", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => deleteDoc(doc(ctx.firestore(), `businesses/${BIZ}/members/owner`)));
  await assertSucceeds(setDoc(doc(as("owner"), `businesses/${BIZ}/members/owner`), { uid: "owner", role: "owner" }));
});

test("sızma denemesi sonrası müşteri verisi okunamaz", async () => {
  const db = as("attacker");
  await assertFails(getDoc(doc(db, `businesses/${BIZ}/customers/c1`)));
});

// ── Yönetici işletmeyi ele geçiremez / onaysız yayın açamaz ────────────────
test("yönetici ownerUid'yi değiştiremez", async () => {
  await assertFails(updateDoc(doc(as("manager"), `businesses/${BIZ}`), { ownerUid: "manager" }));
});
test("sahip isPublished ve slug alanlarını istemciden değiştiremez", async () => {
  await assertFails(updateDoc(doc(as("owner"), `businesses/${BIZ}`), { isPublished: false }));
  await assertFails(updateDoc(doc(as("owner"), `businesses/${BIZ}`), { slug: "baska" }));
});
test("sahip operasyonel ayarları değiştirebilir", async () => {
  await assertSucceeds(updateDoc(doc(as("owner"), `businesses/${BIZ}`), { allowOnlineBooking: false, maximumBookingDaysAhead: 45 }));
});
test("yönetici canlı sıra ayarını değiştirebilir", async () => {
  await assertSucceeds(updateDoc(doc(as("manager"), `businesses/${BIZ}`), { liveQueueIntakePaused: true }));
});

// ── Randevu bağlantı tokenları listelenemez ────────────────────────────────
test("appointmentTokens koleksiyonu listelenemez ve okunamaz", async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(getDocs(collection(db, "appointmentTokens")));
  await assertFails(getDoc(doc(db, "appointmentTokens/11111111-1111-4111-8111-111111111111")));
});

// ── Platform yöneticisi e-postası doğrulanmış olmalı ───────────────────────
test("doğrulanmamış admin e-postası yönetici sayılmaz", async () => {
  const fake = as("x", { email: "cihatwin@gmail.com", email_verified: false });
  await assertFails(getDoc(doc(fake, "platformAdmins/x")));
  const real = as("y", { email: "cihatwin@gmail.com", email_verified: true });
  await assertSucceeds(getDoc(doc(real, "platformAdmins/y")));
});

// ── Mevcut davranışlar bozulmamalı (regresyon) ─────────────────────────────
test("yayındaki işletme herkese açık okunur", async () => {
  await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), `businesses/${BIZ}`)));
});
test("müşteri yalnızca kendi randevularını collection-group ile okur", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), `businesses/${BIZ}/appointments/a2`), { customerId: "cust", status: "confirmed", startAt: new Date() }));
  const { collectionGroup } = await import("firebase/firestore");
  await assertSucceeds(getDocs(query(collectionGroup(as("cust"), "appointments"), where("customerId", "==", "cust"))));
});
test("personel üye kaydını kendisi oluşturamaz/yükseltemez", async () => {
  await assertFails(setDoc(doc(as("staff1"), `businesses/${BIZ}/members/staff1`), { uid: "staff1", role: "owner" }));
});
test("sahip yeni yönetici ekleyebilir", async () => {
  await assertSucceeds(setDoc(doc(as("owner"), `businesses/${BIZ}/members/newbie`), { uid: "newbie", role: "manager" }));
});

// ── Asistan denetim kayıtları ──────────────────────────────────────────────
test("yönetici asistan denetim kaydı yazabilir, sahte aktör ve serbest alan reddedilir", async () => {
  const { serverTimestamp, addDoc } = await import("firebase/firestore");
  const db = as("manager");
  const col = collection(db, `businesses/${BIZ}/auditLogs`);
  await assertSucceeds(addDoc(col, { action: "assistant.staff_updated", entityId: "s1", summary: "x", source: "business_assistant", actorUid: "manager", createdAt: serverTimestamp() }));
  await assertFails(addDoc(col, { action: "assistant.staff_updated", entityId: "s1", source: "business_assistant", actorUid: "owner", createdAt: serverTimestamp() }));
  await assertFails(addDoc(col, { action: "subscription.extended", source: "business_assistant", actorUid: "manager", createdAt: serverTimestamp() }));
  await assertFails(addDoc(collection(as("staff1"), `businesses/${BIZ}/auditLogs`), { action: "assistant.x", source: "business_assistant", actorUid: "staff1", createdAt: serverTimestamp() }));
});
test("destek talebi istemciden oluşturulamaz (callable kullanılır)", async () => {
  const { addDoc } = await import("firebase/firestore");
  await assertFails(addDoc(collection(as("owner"), "supportTickets"), { title: "x", businessId: BIZ, userId: "owner" }));
});
test("destek mesajında senderRole taklit edilemez (admin yalnız platform yöneticisi)", async () => {
  const { addDoc, serverTimestamp } = await import("firebase/firestore");
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "supportTickets/tb"), { businessId: BIZ, userId: "owner", target: "platform", status: "open" });
    await setDoc(doc(ctx.firestore(), "supportTickets/tc"), { businessId: BIZ, userId: "cust1", target: "business", status: "open" });
  });
  const msg = (uid, senderRole) => ({ body: "merhaba", senderId: uid, senderRole, createdAt: serverTimestamp() });
  const add = (uid, t, role, token) => addDoc(collection(as(uid, token), `supportTickets/${t}/messages`), msg(uid, role));
  // İşletme sahibi/üyesi yalnız 'business' yazar.
  await assertSucceeds(add("owner", "tb", "business"));
  await assertSucceeds(add("staff1", "tc", "business"));
  await assertFails(add("owner", "tb", "admin"));
  await assertFails(add("owner", "tb", "system"));
  await assertFails(add("manager", "tc", "admin"));
  // Talep sahibi müşteri yalnız 'customer' yazar; işletme ya da yönetici gibi görünemez.
  await assertSucceeds(add("cust1", "tc", "customer"));
  await assertFails(add("cust1", "tc", "business"));
  await assertFails(add("cust1", "tc", "admin"));
  // Talepte olmayan kullanıcı hiçbir rolle yazamaz.
  await assertFails(add("attacker", "tc", "customer"));
  // Platform yöneticisi yolu ayrı: 'admin' yazabilir.
  await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), "platformAdmins/padmin"), { role: "admin" }));
  await assertSucceeds(add("padmin", "tb", "admin"));
  await assertSucceeds(add("cihat", "tc", "admin", { email: "cihatwin@gmail.com", email_verified: true }));
});

// ── Platform uyarıları: yalnızca "okundu" işaretlenebilir ──────────────────
test("platform yöneticisi uyarıyı yalnızca okundu olarak işaretleyebilir", async () => {
  const { serverTimestamp, addDoc } = await import("firebase/firestore");
  await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), "platformAlerts/al1"), {
    severity: "critical", category: "sms", title: "SMS hatası", message: "x", businessId: BIZ, isRead: false, createdAt: new Date(),
  }));
  const admin = as("admin1", { email: "cihatwin@gmail.com", email_verified: true });
  const alertRef = doc(admin, "platformAlerts/al1");
  // Okundu dışında alan değiştirilemez, başkası adına okundu yazılamaz, geri "okunmadı" yapılamaz.
  await assertFails(updateDoc(alertRef, { isRead: true, readAt: serverTimestamp(), readBy: "admin1", severity: "warning" }));
  await assertFails(updateDoc(alertRef, { isRead: true, readAt: serverTimestamp(), readBy: "someone-else" }));
  await assertFails(updateDoc(alertRef, { isRead: false, readAt: serverTimestamp(), readBy: "admin1" }));
  await assertSucceeds(updateDoc(alertRef, { isRead: true, readAt: serverTimestamp(), readBy: "admin1" }));
  // Yönetici olmayan kullanıcı okuyamaz/işaretleyemez; kimse istemciden uyarı oluşturamaz/silemez.
  await assertFails(getDoc(doc(as("owner"), "platformAlerts/al1")));
  await assertFails(updateDoc(doc(as("owner"), "platformAlerts/al1"), { isRead: true, readAt: serverTimestamp(), readBy: "owner" }));
  await assertFails(addDoc(collection(admin, "platformAlerts"), { severity: "warning", category: "sms", title: "x", isRead: false }));
  await assertFails(deleteDoc(alertRef));
});

// ── Askıya alma: önceki durum yalnızca platform yöneticisi tarafından yazılır ──
test("askı öncesi durum (statusBeforeSuspension) yalnızca yönetici tarafından yazılır", async () => {
  const admin = as("admin1", { email: "cihatwin@gmail.com", email_verified: true });
  await assertSucceeds(updateDoc(doc(admin, `businesses/${BIZ}`), { isSuspended: true, status: "suspended", statusBeforeSuspension: "pending_review" }));
  // Askıdaki işletmenin sahibi/yöneticisi, geri dönülecek durumu kendisi belirleyemez.
  await assertFails(updateDoc(doc(as("owner"), `businesses/${BIZ}`), { statusBeforeSuspension: "active" }));
  await assertFails(updateDoc(doc(as("manager"), `businesses/${BIZ}`), { statusBeforeSuspension: "active" }));
  const { deleteField } = await import("firebase/firestore");
  await assertSucceeds(updateDoc(doc(admin, `businesses/${BIZ}`), { isSuspended: false, status: "active", statusBeforeSuspension: deleteField() }));
});

// ── Ek randevu alanları yalnızca süper admin onayıyla yayınlanır ───────────
test("sahip ek randevu alanlarını onaysız yayınlayamaz", async () => {
  await assertFails(updateDoc(doc(as("owner"), `businesses/${BIZ}`), { customBookingFields: [{ id: "x", label: "X", type: "text", required: false }] }));
  await assertFails(updateDoc(doc(as("manager"), `businesses/${BIZ}`), { bookingFieldsRequest: { status: "approved" } }));
});
test("ek alan talepleri yalnızca işletme yöneticisi ve süper admin tarafından okunur", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), "bookingFieldRequests/r1"), { businessId: BIZ, status: "pending", fields: [] }));
  await assertSucceeds(getDoc(doc(as("owner"), "bookingFieldRequests/r1")));
  await assertFails(getDoc(doc(as("attacker"), "bookingFieldRequests/r1")));
  await assertFails(setDoc(doc(as("owner"), "bookingFieldRequests/r2"), { businessId: BIZ, status: "approved", fields: [] }));
});

test("müşteri kendi yorumlarını collection group ile okuyabilir, başkasınınkini okuyamaz", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), `businesses/${BIZ}/reviews/r1`), { customerId: "cust1", appointmentId: "a1", status: "pending", isVisible: false });
    await setDoc(doc(ctx.firestore(), `businesses/${BIZ}/reviews/r2`), { customerId: "cust2", appointmentId: "a2", status: "pending", isVisible: false });
  });
  const { collectionGroup } = await import("firebase/firestore");
  await assertSucceeds(getDocs(query(collectionGroup(as("cust1"), "reviews"), where("customerId", "==", "cust1"))));
  await assertFails(getDocs(query(collectionGroup(as("cust1"), "reviews"), where("customerId", "==", "cust2"))));
});

// ── PayTR ödeme kayıtları ──────────────────────────────────────────────────
test("abonelik ödemesini yalnız işletme üyesi okur, kimse istemciden yazamaz", async () => {
  const path = "subscriptionPayments/SRTEST12345678";
  await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), path), { businessId: BIZ, status: "pending", amountKurus: 49000 }));
  await assertSucceeds(getDoc(doc(as("owner"), path)));
  await assertSucceeds(getDoc(doc(as("manager"), path)));
  await assertFails(getDoc(doc(as("staff1"), path)));
  await assertFails(getDoc(doc(as("attacker"), path)));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), path)));
  await assertFails(updateDoc(doc(as("owner"), path), { status: "paid" }));
  await assertFails(setDoc(doc(as("owner"), "subscriptionPayments/SRFAKE12345678"), { businessId: BIZ, status: "paid" }));
});

test("SMS kullanımını yalnız işletme üyesi okur; kredi istemciden artırılamaz", async () => {
  const path = `smsUsage/${BIZ}`;
  await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), path), { periodKey: "2026-10", used: 10, extraBalance: 0 }));
  await assertSucceeds(getDoc(doc(as("owner"), path)));
  await assertSucceeds(getDoc(doc(as("staff1"), path)));
  await assertFails(getDoc(doc(as("attacker"), path)));
  await assertFails(updateDoc(doc(as("owner"), path), { extraBalance: 9999 }));
});

test("fatura bilgilerini yalnız sahip/yönetici okur; çalışan ve yabancı okuyamaz, kimse istemciden yazamaz", async () => {
  const path = `businesses/${BIZ}/billing/profile`;
  await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), path), { type: "individual", taxId: "10000000146" }));
  await assertSucceeds(getDoc(doc(as("owner"), path)));
  await assertSucceeds(getDoc(doc(as("manager"), path)));
  await assertFails(getDoc(doc(as("staff1"), path)));
  await assertFails(getDoc(doc(as("attacker"), path)));
  await assertFails(setDoc(doc(as("owner"), path), { type: "individual", taxId: "10000000146" }));
});

test("otomasyon çalışma geçmişini ekip okur; kimse istemciden yazamaz", async () => {
  const path = `businesses/${BIZ}/automationRuns/r1`;
  await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), path), { ruleId: "x", trigger: "appointment_created" }));
  await assertSucceeds(getDoc(doc(as("owner"), path)));
  await assertSucceeds(getDoc(doc(as("staff1"), path)));
  await assertFails(getDoc(doc(as("attacker"), path)));
  await assertFails(setDoc(doc(as("owner"), `businesses/${BIZ}/automationRuns/r2`), { ruleId: "x" }));
  await assertFails(deleteDoc(doc(as("owner"), path)));
});

test("işletme sahibi konumu (geo) istemciden değiştiremez", async () => {
  await assertFails(updateDoc(doc(as("owner"), `businesses/${BIZ}`), { geo: { lat: 41, lng: 29, precision: "address", fingerprint: "x" } }));
  await assertFails(updateDoc(doc(as("manager"), `businesses/${BIZ}`), { geoAttemptFingerprint: "x" }));
});

test("WhatsApp memnuniyet yanıtları: yönetici okur, kimse yazamaz, personel ve yabancı okuyamaz", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), `businesses/${BIZ}/feedback/a1`), { rating: 5, label: "Harikaydı" }));
  await assertSucceeds(getDoc(doc(as("owner"), `businesses/${BIZ}/feedback/a1`)));
  await assertSucceeds(getDoc(doc(as("manager"), `businesses/${BIZ}/feedback/a1`)));
  await assertFails(getDoc(doc(as("staff1"), `businesses/${BIZ}/feedback/a1`)));
  await assertFails(getDoc(doc(as("attacker"), `businesses/${BIZ}/feedback/a1`)));
  await assertFails(setDoc(doc(as("owner"), `businesses/${BIZ}/feedback/a2`), { rating: 5 }));
  await assertFails(getDoc(doc(as("owner"), `whatsappFollowUps/${BIZ}_a1`)));
});

// ── İşletme bildirimleri: yalnız sunucu yazar; üye okundu işaretler ve siler ──
test("bildirim: üye sahte 'system' bildirimi oluşturamaz, metni değiştiremez; okundu işaretler ve siler", async () => {
  const { serverTimestamp, addDoc } = await import("firebase/firestore");
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), `businesses/${BIZ}/notifications/n1`), { type: "new_appointment", title: "Yeni randevu", body: "x", isRead: false });
  });
  await assertFails(addDoc(collection(as("staff1"), `businesses/${BIZ}/notifications`), {
    type: "system", title: "Aboneliğiniz askıya alındı", body: "Ödemeyi IBAN'a yapın", isRead: false, createdAt: serverTimestamp(),
  }));
  await assertFails(setDoc(doc(as("owner"), `businesses/${BIZ}/notifications/sahte`), { type: "system", title: "x", isRead: false }));
  await assertFails(updateDoc(doc(as("staff1"), `businesses/${BIZ}/notifications/n1`), { title: "Değiştirildi", type: "system" }));
  await assertFails(updateDoc(doc(as("attacker"), `businesses/${BIZ}/notifications/n1`), { isRead: true }));
  // Web: updateDoc {isRead, updatedAt}; iOS: setData(merge) {isRead, updatedAt}
  await assertSucceeds(updateDoc(doc(as("staff1"), `businesses/${BIZ}/notifications/n1`), { isRead: true, updatedAt: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(as("manager"), `businesses/${BIZ}/notifications/n1`), { isRead: true, updatedAt: serverTimestamp() }, { merge: true }));
  await assertSucceeds(getDoc(doc(as("staff1"), `businesses/${BIZ}/notifications/n1`)));
  await assertFails(deleteDoc(doc(as("attacker"), `businesses/${BIZ}/notifications/n1`)));
  await assertSucceeds(deleteDoc(doc(as("owner"), `businesses/${BIZ}/notifications/n1`)));
});

// ── Denetim 2026-12: kullanıcı verisi, rol yükseltme, sunucuya ait koleksiyonlar ─────
test("kullanıcı başkasının profilini okuyamaz; girişsiz kimse kullanıcı listeleyemez", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "users/u1"), { phone: "+905551112233" });
  });
  await assertSucceeds(getDoc(doc(as("u1"), "users/u1")));
  await assertFails(getDoc(doc(as("u2"), "users/u1")));
  await assertFails(getDocs(collection(env.unauthenticatedContext().firestore(), "users")));
  await assertFails(getDocs(collection(as("u2"), "users")));
});
test("kullanıcı kendine abonelik, platform yöneticiliği ya da doğrulanmış telefon yazamaz", async () => {
  await assertFails(setDoc(doc(as("owner"), `subscriptions/${BIZ}`), { plan: "TAM", status: "active" }));
  await assertFails(setDoc(doc(as("owner"), "platformAdmins/owner"), { role: "admin" }));
  await assertFails(setDoc(doc(as("owner"), "users/owner/verifiedIdentity/phone"), { phone: "+905551112233" }));
  await assertFails(setDoc(doc(as("owner"), "verificationCodes/+905551112233"), { verified: true }));
  await assertFails(setDoc(doc(as("owner"), "securityRateLimits/x"), { count: 0 }));
});
test("yönetici paketi (plan) ve onay durumunu istemciden değiştiremez; personel rolünü yükseltemez", async () => {
  await assertFails(updateDoc(doc(as("manager"), `businesses/${BIZ}`), { plan: "TAM" }));
  await assertFails(updateDoc(doc(as("owner"), `businesses/${BIZ}`), { approvalStatus: "approved", isSuspended: false, status: "active" }));
  await assertFails(updateDoc(doc(as("staff1"), `businesses/${BIZ}/members/staff1`), { role: "owner" }));
  await assertFails(updateDoc(doc(as("manager"), `businesses/${BIZ}/members/manager`), { role: "owner" }));
});
test("yabancı müşteri listesini ve randevuları listeleyemez; personel yalnız kendi randevusunu okur", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), `businesses/${BIZ}/appointments/a2`), { customerId: "guest_a2", status: "confirmed", staffId: "s2" });
  });
  await assertFails(getDocs(collection(as("stranger"), `businesses/${BIZ}/customers`)));
  await assertFails(getDocs(collection(as("stranger"), `businesses/${BIZ}/appointments`)));
  await assertSucceeds(getDoc(doc(as("staff1"), `businesses/${BIZ}/appointments/a1`)));
  await assertFails(getDoc(doc(as("staff1"), `businesses/${BIZ}/appointments/a2`)));
  await assertSucceeds(getDocs(collection(as("manager"), `businesses/${BIZ}/appointments`)));
});
