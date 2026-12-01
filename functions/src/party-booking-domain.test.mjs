import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_PARTY_SIZE, companionDisplayName, maxPartySizeFor, normalizeCompanionNames, normalizePartySize, partySlots,
} from "../lib/party-booking-domain.js";

const seats = (rows) => new Map(rows);

test("kişi sayısı: eski istemci 1, sınır 3", () => {
  assert.equal(normalizePartySize(undefined), 1);
  assert.equal(normalizePartySize("x"), 1);
  assert.equal(normalizePartySize(0), 1);
  assert.equal(normalizePartySize(2), 2);
  assert.equal(normalizePartySize(2.9), 2);
  assert.equal(normalizePartySize(9), MAX_PARTY_SIZE);
});

test("arkadaş adları kırpılır, eksikler boş kalır, görünen ad üretilir", () => {
  assert.deepEqual(normalizeCompanionNames(["  Ali  Can ", 5, "fazla"], 3), ["Ali Can", ""]);
  assert.deepEqual(normalizeCompanionNames(undefined, 1), []);
  assert.equal(companionDisplayName("Ayşe Yılmaz", "", 0), "Ayşe Yılmaz · 2. kişi");
  assert.equal(companionDisplayName("Ayşe Yılmaz", "Zeynep", 1), "Zeynep");
});

test("en fazla grup: anahtar kapalıysa ya da tek koltuk varsa 1", () => {
  assert.equal(maxPartySizeFor(false, [3, 3]), 1);
  assert.equal(maxPartySizeFor(true, [1]), 1);
  assert.equal(maxPartySizeFor(true, [1, 1]), 2);
  assert.equal(maxPartySizeFor(true, [2]), 2);
  assert.equal(maxPartySizeFor(true, [1, 1, 1, 1]), 3);
});

test("grup saatleri: iki usta aynı saatte boşsa 2 kişi sığar, biri doluysa sığmaz", () => {
  const a = seats([[100, 1], [200, 1]]);
  const b = seats([[100, 1]]);
  const primary = [{ staffId: "a", seats: a, load: 0 }, { staffId: "b", seats: b, load: 1 }];
  const pool = [{ staffId: "a", seats: a }, { staffId: "b", seats: b }];
  assert.deepEqual(partySlots(primary, pool, 2), [{ startAtMillis: 100, staffId: "a" }]);
  assert.deepEqual(partySlots(primary, pool, 3), []);
  assert.deepEqual(partySlots(primary, pool, 1).map((row) => row.startAtMillis), [100, 200]);
});

test("grup saatleri: kapasitesi 2 olan tek uzman iki kişiyi alır", () => {
  const a = seats([[100, 2], [200, 1]]);
  assert.deepEqual(partySlots([{ staffId: "a", seats: a, load: 0 }], [{ staffId: "a", seats: a }], 2), [{ startAtMillis: 100, staffId: "a" }]);
});

test("grup saatleri: seçili uzman ana kişiyi alır, arkadaş başka uzmana gider", () => {
  const a = seats([[100, 1]]);
  const b = seats([[100, 1]]);
  assert.deepEqual(partySlots([{ staffId: "a", seats: a, load: 5 }], [{ staffId: "a", seats: a }, { staffId: "b", seats: b }], 2), [{ startAtMillis: 100, staffId: "a" }]);
  assert.deepEqual(partySlots([{ staffId: "a", seats: a, load: 5 }], [{ staffId: "a", seats: a }], 2), []);
});

test("grup saatleri: grubu sığdıran uzmanlardan en az yüklüsü ana kişiye", () => {
  const a = seats([[100, 1]]);
  const b = seats([[100, 1]]);
  const c = seats([[100, 1]]);
  const pool = [{ staffId: "a", seats: a }, { staffId: "b", seats: b }, { staffId: "c", seats: c }];
  const primary = [{ staffId: "a", seats: a, load: 3 }, { staffId: "b", seats: b, load: 1 }, { staffId: "c", seats: c, load: 2 }];
  assert.deepEqual(partySlots(primary, pool, 3), [{ startAtMillis: 100, staffId: "b" }]);
});
