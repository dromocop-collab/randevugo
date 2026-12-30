import test from "node:test";
import assert from "node:assert/strict";
import { aiDayKey, buildMessages, buildSystemPrompt, parseAiReply, plansText, shouldAiReply } from "../lib/whatsapp-ai-domain.js";

const NOW = Date.parse("2026-12-15T12:00:00+03:00");
const base = { enabled: true, type: "text", text: "fiyat ne", lastManualReplyAt: null, usedToday: 0, dailyLimit: 100, now: NOW };

test("yapay zekâ yalnız serbest metne, sınır içinde ve yönetici devralmadıysa cevap verir", () => {
  assert.equal(shouldAiReply(base), true);
  assert.equal(shouldAiReply({ ...base, enabled: false }), false);
  assert.equal(shouldAiReply({ ...base, type: "image" }), false);
  assert.equal(shouldAiReply({ ...base, text: "  " }), false);
  assert.equal(shouldAiReply({ ...base, usedToday: 100 }), false);
  assert.equal(shouldAiReply({ ...base, dailyLimit: 0 }), false);
  assert.equal(shouldAiReply({ ...base, aiPaused: true }), false);
  assert.equal(shouldAiReply({ ...base, lastManualReplyAt: NOW - 3_600_000 }), false);
  assert.equal(shouldAiReply({ ...base, lastManualReplyAt: NOW - 25 * 3_600_000 }), true);
});

test("gün anahtarı Türkiye saatine göre", () => {
  assert.equal(aiDayKey(Date.parse("2026-12-15T22:30:00Z")), "2026-12-16");
  assert.equal(aiDayKey(Date.parse("2026-12-15T20:30:00Z")), "2026-12-15");
});

test("paket metni ve sistem istemi gerçek fiyatları içerir", () => {
  const plans = [{ label: "Tam Kontrol", monthlyPrice: 1499, yearlyPrice: 15000, maxStores: 10, maxStaff: 250, smsMonthlyQuota: 750, description: null, recommended: true }];
  assert.match(plansText(plans), /Tam Kontrol \(önerilen\): aylık 1\.499 TL, yıllık 15\.000 TL, 10 şube, sınırsız çalışan, ayda 750 SMS/);
  assert.match(plansText([]), /fiyatlar/);
  const prompt = buildSystemPrompt(plans);
  assert.match(prompt, /İlk ay tamamen ücretsiz/);
  assert.match(prompt, /\*kaydol\*/);
});

test("nakliye soran kişi Senin Nakliyen'e yönlendirilir", () => {
  const prompt = buildSystemPrompt([]);
  assert.match(prompt, /seninnakliyen\.com\/teklif-al/);
  assert.match(prompt, /"Bağlantımız yok" deme/);
});

test("geçmiş birleşir, asistanla başlamaz, son mesaj kullanıcıdan olmalı", () => {
  const messages = buildMessages([
    { direction: "out", text: "Randevunuz onaylandı" },
    { direction: "in", text: "merhaba" },
    { direction: "in", text: "fiyat nedir?" },
  ], null, "Ayşe Yılmaz");
  assert.equal(messages.length, 1);
  assert.equal(messages[0].role, "user");
  assert.match(messages[0].content, /WhatsApp adı: Ayşe Yılmaz/);
  assert.match(messages[0].content, /merhaba\nfiyat nedir\?/);
  assert.deepEqual(buildMessages([{ direction: "in", text: "a" }, { direction: "out", text: "b" }], null, null), []);
});

test("salon müşterisi bilgisi istemde yer alır", () => {
  const [first] = buildMessages([{ direction: "in", text: "randevumu iptal edebilir miyim" }], {
    businessName: "Elif Güzellik", businessPhone: "+905551112233", businessSlug: "elif-guzellik", serviceName: "Manikür",
    appointmentStartAt: Date.parse("2026-12-16T14:00:00+03:00"), appointmentStatus: "confirmed",
  }, null);
  assert.match(first.content, /Elif Güzellik, Manikür/);
  assert.match(first.content, /\+905551112233/);
});

test("çıktı okuma bozuk JSON'da null döner", () => {
  assert.deepEqual(parseAiReply('{"cevap":" Selam! ","insanaDevret":true}'), { cevap: "Selam!", insanaDevret: true });
  assert.equal(parseAiReply("{bozuk"), null);
  assert.equal(parseAiReply('{"cevap":"","insanaDevret":false}'), null);
  assert.equal(parseAiReply(null), null);
});
