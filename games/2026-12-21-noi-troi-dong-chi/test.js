"use strict";
// Kiểm thử luật chơi Nồi Trôi Đông Chí: node test.js
const assert = require("node:assert/strict");
const G = require("./game.js");

const DT = 1 / 60;
function step(s, sec) { for (let t = 0; t < sec; t += DT) { G.update(s, DT); if (s.over) break; } }
function put(s, slot, p, type) { s.slots[slot] = { id: 900 + slot, type: type || 0, p, dur: 5, wobble: 0 }; }
function clear(s) { s.slots.fill(null); s.events.length = 0; s.spawnTimer = 99; }

// Mốc độ chín theo đúng thứ tự.
assert.ok(0 < G.RISE && G.RISE < G.RIPE && G.RIPE < G.PERFECT && G.PERFECT < G.CRACK && G.CRACK < 1);
assert.equal(G.stage(null), "empty");
assert.equal(G.stage({ p: 0.1 }), "under");
assert.equal(G.stage({ p: 0.4 }), "raw");
assert.equal(G.stage({ p: 0.7 }), "ripe");
assert.equal(G.stage({ p: 0.9 }), "perfect");
assert.equal(G.stage({ p: 1 }), "burst");

// Ván mới: đủ lượt, có sẵn một viên đã nấu một lúc để khỏi chờ.
{
  const s = G.newGame(1);
  assert.equal(s.lives, 3);
  assert.equal(G.count(s), 1);
  const b = s.slots.find(Boolean);
  assert.ok(b.p > G.RISE, "viên đầu đã nổi");
  const wait = (G.RIPE - b.p) * b.dur;
  assert.ok(wait < 2.5, "viên đầu chín trong vòng 2,5 giây, đang là " + wait.toFixed(2));
}

// Vớt: chìm thì không vớt được, sống thì mất lượt, chín 10, chín tới 30 và cộng chuỗi.
{
  const s = G.newGame(2); clear(s); s.order = 1;
  // Bát đầu tiên: vớt sớm chỉ bị nhắc, không mất lượt, bánh vẫn trong nồi.
  put(s, 1, 0.4); let ev = G.scoop(s, 1);
  assert.equal(ev.kind, "early"); assert.equal(s.lives, 3); assert.ok(s.slots[1]); assert.equal(s.scoops, 0);
  s.bowls = 1;
  put(s, 0, 0.1); assert.equal(G.scoop(s, 0), null); assert.ok(s.slots[0], "viên chìm vẫn còn");
  put(s, 1, 0.4); ev = G.scoop(s, 1);
  assert.equal(ev.kind, "raw"); assert.equal(s.lives, 2); assert.equal(s.combo, 0);
  put(s, 2, 0.7); ev = G.scoop(s, 2);
  assert.equal(ev.quality, "ripe"); assert.equal(ev.points, 10);
  put(s, 3, 0.9); ev = G.scoop(s, 3);
  assert.equal(ev.quality, "perfect"); assert.equal(ev.points, 30); assert.equal(s.combo, 1);
  put(s, 4, 0.9); ev = G.scoop(s, 4);
  assert.equal(ev.mult, 2); assert.equal(ev.points, 60);
  put(s, 5, 0.9, 1); ev = G.scoop(s, 5);
  assert.ok(ev.match); assert.equal(ev.points, 30 * 3 * 2, "chuỗi x3, đúng món x2");
  put(s, 0, 0.7); G.scoop(s, 0);
  assert.equal(s.combo, 0, "vớt chín thường thì đứt chuỗi");
  assert.equal(G.scoop(s, 0), null, "ô trống");
}

// Chuỗi tối đa x5.
{
  const s = G.newGame(3); clear(s); s.order = 2;
  let ev;
  for (let k = 0; k < 8; k++) { put(s, 0, 0.9, 0); ev = G.scoop(s, 0); }
  assert.equal(ev.mult, 5);
}

// Bánh để quá thì nứt, mất lượt; hết 3 lượt là thua.
{
  const s = G.newGame(4); clear(s); s.bowls = 1;
  put(s, 0, 0.99); put(s, 1, 0.995); put(s, 2, 0.999);
  G.update(s, 0.1);
  assert.equal(s.lives, 0); assert.ok(s.over);
  assert.equal(s.events.filter((e) => e.kind === "burst").length, 3);
  assert.equal(s.events.at(-1).kind, "over");
  assert.equal(G.scoop(s, 3), null);
}

// Bưng bát: đủ 5 viên, thưởng theo số viên đúng món; bát toàn chín tới trả lại một lượt.
{
  const s = G.newGame(5); clear(s); s.lives = 2; s.order = 0;
  for (let k = 0; k < 5; k++) { put(s, 0, 0.9, 0); G.scoop(s, 0); }
  const sv = s.events.find((e) => e.kind === "serve");
  assert.ok(sv); assert.equal(sv.matches, 5); assert.ok(sv.allPerfect); assert.ok(sv.life);
  assert.equal(s.lives, 3); assert.equal(s.bowls, 1); assert.equal(s.bowl.length, 0);
  assert.equal(sv.bonus, 20 + 50 + 100);
  s.events.length = 0;
  for (let k = 0; k < 5; k++) { put(s, 0, k ? 0.9 : 0.7, 0); G.scoop(s, 0); }
  const sv2 = s.events.find((e) => e.kind === "serve");
  assert.ok(!sv2.allPerfect); assert.ok(!sv2.life); assert.equal(s.lives, 3, "không quá 3 lượt");
}

// Khách quen (mỗi khách thứ 5) thưởng thêm 50 nếu ít nhất 3 viên đúng món.
{
  const s = G.newGame(6); clear(s);
  while (!s.regular) { for (let k = 0; k < 5; k++) { put(s, 0, 0.7, 0); G.scoop(s, 0); } }
  assert.equal(s.customer % 5, 0);
  s.events.length = 0; const want = s.order;
  for (let k = 0; k < 5; k++) { put(s, 0, 0.7, want); G.scoop(s, 0); }
  const sv = s.events.find((e) => e.kind === "serve");
  assert.ok(sv.regular); assert.equal(sv.bonus, 20 + 50 + 50);
}

// Khuấy: cả nồi chín nhanh hơn nhưng không bao giờ khuấy tới nứt, có thời gian chờ.
{
  const s = G.newGame(7); clear(s);
  put(s, 0, 0.5); put(s, 1, 0.97); put(s, 2, 0.99);
  assert.ok(G.stir(s));
  assert.ok(Math.abs(s.slots[0].p - (0.5 + G.STIR_PUSH)) < 1e-9);
  assert.equal(s.slots[1].p, G.STIR_CAP);
  assert.equal(s.slots[2].p, 0.99, "viên đã quá mốc thì để yên");
  assert.equal(G.stir(s), null, "đang chờ thì không khuấy được");
  G.update(s, 0.01); // viên 0.99 chưa nứt ngay
  step(s, 0.4);
  assert.ok(s.lives < 3, "viên để lâu vẫn nứt");
}

// Chạm trúng nhiều viên: chọn viên chín nhất vớt được, bỏ qua viên chìm.
{
  const s = G.newGame(8); clear(s);
  put(s, 0, 0.15); put(s, 1, 0.7); put(s, 2, 0.88);
  assert.equal(G.pickSlot(s, [0, 1, 2]), 2);
  assert.equal(G.pickSlot(s, [0]), -1);
  assert.equal(G.pickSlot(s, [3, 4]), -1);
}

// Độ khó tăng theo số bát và luôn có sàn.
{
  let prev = G.params(0);
  for (let b = 1; b < 80; b++) {
    const p = G.params(b);
    assert.ok(p.cook <= prev.cook && p.interval <= prev.interval && p.maxBalls >= prev.maxBalls);
    prev = p;
  }
  assert.ok(G.params(80).cook >= 1.3 && G.params(80).maxBalls <= G.SLOTS);
  assert.ok(G.params(0).cook > 5 && G.params(0).maxBalls === 3);
  // Khoảng chín an toàn hẹp dần nhưng luôn trước mốc chín tới.
  assert.equal(G.params(0).ripe, G.RIPE);
  assert.ok(G.params(30).ripe > G.params(5).ripe && G.params(200).ripe < G.PERFECT);
  const s = G.newGame(10); clear(s);
  s.slots[0] = { id: 1, type: 0, p: 0.7, dur: 5, ripe: 0.75, wobble: 0 };
  assert.equal(G.stage(s.slots[0]), "raw", "viên sinh ở mức khó cao dùng mốc chín của nó");
}

// Không bao giờ có quá 2 viên cùng vào lúc chín tới trong 0,8 giây,
// và không có 2 viên chín tới cách nhau dưới 0,3 giây vào lúc sinh.
for (let seed = 1; seed <= 30; seed++) {
  const s = G.newGame(seed);
  s.lives = 99999;
  s.bowls = seed; // thử nhiều mức khó
  const enter = [];
  const seen = new Set();
  for (let t = 0; t < 60; t += DT) {
    G.update(s, DT);
    for (let i = 0; i < G.SLOTS; i++) {
      const b = s.slots[i];
      if (b && b.p >= G.PERFECT && !seen.has(b.id)) { seen.add(b.id); enter.push(s.t); }
    }
    s.events.length = 0;
  }
  enter.sort((a, b) => a - b);
  for (let i = 2; i < enter.length; i++) {
    assert.ok(enter[i] - enter[i - 2] >= 0.8 - 2 * DT - 1e-9, "seed " + seed + ": 3 viên chín tới dồn trong 0,8 giây");
  }
}

// Người chơi máy: không làm gì thì thua sớm; bấm bừa thì thua nhanh;
// người chơi phản xạ trung bình chơi được khoảng 1–3 phút và bưng nhiều bát.
function bot(seed, opts) {
  const s = G.newGame(seed), r = G.rng(seed * 7 + 3);
  let pending = null, lastTap = -9;
  while (!s.over && s.t < 600) {
    G.update(s, DT); s.events.length = 0;
    if (opts.random) {
      if (r() < 0.05) { const i = Math.floor(r() * G.SLOTS); if (s.slots[i]) G.scoop(s, i); else G.stir(s); }
      s.events.length = 0; continue;
    }
    if (pending && s.t >= pending.at) { G.scoop(s, pending.slot); s.events.length = 0; lastTap = s.t; pending = null; continue; }
    if (pending || s.t - lastTap < opts.gap) continue;
    let best = -1, bp = -1;
    for (let i = 0; i < G.SLOTS; i++) {
      const b = s.slots[i]; if (!b) continue; const st = G.stage(b);
      const want = opts.safeOnly ? (st === "ripe" || st === "perfect") : (st === "perfect" || (st === "ripe" && b.p > 0.8));
      if (want && b.p > bp) { bp = b.p; best = i; }
    }
    if (best >= 0) pending = { slot: best, at: s.t + Math.max(0.08, opts.rt + (r() - 0.5) * 2 * opts.jit) };
  }
  return s;
}
{
  const idle = G.newGame(9);
  step(idle, 60);
  assert.ok(idle.over && idle.t < 20, "không làm gì thì thua trong 20 giây");
  let randT = 0, avgT = 0, avgBowls = 0;
  for (let k = 1; k <= 20; k++) {
    randT += bot(k, { random: true }).t;
    const a = bot(k, { gap: 0.3, rt: 0.25, jit: 0.12 });
    avgT += a.t; avgBowls += a.bowls;
  }
  randT /= 20; avgT /= 20; avgBowls /= 20;
  assert.ok(randT < 60, "bấm bừa thua nhanh, trung bình " + randT.toFixed(1) + " giây");
  assert.ok(avgT > 50 && avgT < 200, "người chơi trung bình chơi " + avgT.toFixed(0) + " giây");
  assert.ok(avgBowls >= 8, "người chơi trung bình bưng " + avgBowls.toFixed(1) + " bát");
  const pro = bot(3, { gap: 0.22, rt: 0.2, jit: 0.08 });
  const safe = bot(4, { gap: 0.3, rt: 0.35, jit: 0.1, safeOnly: true });
  assert.ok(safe.over && safe.t < 300, "chỉ vớt lúc vừa chín cũng không trụ vô tận (" + safe.t.toFixed(0) + " giây)");
  assert.ok(pro.over, "người chơi giỏi rồi cũng phải dọn hàng");
  console.log("Người chơi máy: bấm bừa " + randT.toFixed(1) + " giây, trung bình " + avgT.toFixed(0) + " giây và " + avgBowls.toFixed(1) + " bát, giỏi " + pro.t.toFixed(0) + " giây và " + pro.bowls + " bát.");
}

console.log("Nồi Trôi Đông Chí: mọi kiểm thử luật chơi đều qua.");
