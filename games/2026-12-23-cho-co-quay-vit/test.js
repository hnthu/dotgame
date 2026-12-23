"use strict";
// Kiểm thử luật chơi và độ khó: node test.js. Thêm chữ "bang" để in bảng điểm máy chơi, "ky" để thử bừa đủ 300 ván.
const assert = require("node:assert/strict");
const K = require("./game.js"), { C, Game } = K;
const TAU = Math.PI * 2, hyp = Math.hypot, DT = C.DT, t0 = Date.now(), mode = process.argv[2] || "";

// Sân trống: đã bấm chơi, không vịt, không ngỗng, không sinh thêm gì.
function field(o = {}) {
  const g = new Game(Object.assign({ seed: 3 }, o.game, { cfg: Object.assign({ GOOSE_AT: [], GOLD_AT: 1e9, ESCORT_AT: 1e9 }, o.cfg) }));
  g.ducks = []; g.flocks = []; g.started = true; g.spawnT = 1e9; g.stat.ducks = o.first ? 0 : 1; if (o.t) { g.t = o.t; g.end = o.t + 60; } return g;
}
function put(g, n, x, y, r = 8) { const f = { x, y, tx: x, ty: y, still: true, a: 0, id: ++g.id, wait: 0, gold: false }; g.flocks.push(f); const L = []; for (let i = 0; i < n; i++) { const d = g.duck(f, i, x, y), a = i * 2.4, q = n > 1 ? r * Math.sqrt(i / n) * 2 : 0; d.x = x + Math.cos(a) * q; d.y = y + Math.sin(a) * q; d.ox = d.x - x; d.oy = d.y - y; d.in = true; g.ducks.push(d); L.push(d); } return L; }
function goose(g, x, y, o) { const q = Object.assign({ x, y, tx: x, ty: y, s: "patrol", time: 0, a: 0, rage: 0, rageAt: 1, in: true, id: ++g.id }, o); g.geese.push(q); return q; }
const run = (g, s, f) => { for (let i = 0; i < s * 60; i++) { if (f && f(g)) return true; g.step(); } return false; };
const evs = (g, k) => g.ev.filter((e) => e.k === k);
// Vẽ một vòng tròn bằng ngón tay, tốc độ v; không nhấc tay.
function circle(g, x, y, r, o = {}) { const v = o.v || 600, tot = o.tot || TAU * 1.04, a0 = o.a0 || 0, pt = (a) => [x + Math.cos(a0 + a) * r, y + Math.sin(a0 + a) * r]; if (!g.finger) g.down(...pt(0)); else g.move(...pt(0)); const n0 = g.stat.loops; for (let a = 0; a < tot; a += v / 60 / r) { g.move(...pt(a)); g.step(); if (o.stop && g.stat.loops > n0) return; } if (o.wait !== 0) run(g, 1.5, () => g.stat.loops > n0 || !g.q.length); }

// ---------- 1. Dây: chó chạy đúng vệt ngón tay ----------
for (const v of [300, 600, 900, 1500, 2500]) {
  let sum = 0, n = 0; for (let s = 1; s <= 12; s++) { const g = field({ game: { seed: s } }); put(g, 1, 180, 216); g.down(240, 216); for (let t = 0; t < 6.6; t += v / 60 / 60) { g.move(180 + Math.cos(t) * 60, 216 + Math.sin(t) * 60); g.step(); } g.up(); run(g, 1.5); const e = g.ev.find((q) => q.k === "loop"); if (e) { n++; sum += K.area(e.L) / (Math.PI * 3600); } }
  assert.equal(n, 12, "tay " + v + " px/giây: vòng nào cũng khép"); assert.ok(sum / n >= 0.9, "vòng rộng ít nhất 90% nét vẽ, được " + sum / n);
}
{ const g = field(); assert.equal(g.dogV(), 640); g.tower = 10; assert.equal(g.dogV(), 480, "cõng 10 con thì chậm lại"); g.tower = 40; assert.equal(g.dogV(), C.DOG_V_MIN, "nhưng không chậm quá mức sàn"); }
{ const g = field(); g.down(60, 60); let t = 0; while (g.state === "dash" && t < 1) { g.step(); t += DT; } assert.ok(t <= 0.2, "bấm là chó lao tới trong 0,18 giây: " + t); assert.equal(g.state, "run"); }
{ const g = field(); g.down(20, 20); run(g, 0.3); for (let i = 0; i < 400; i++) { g.move(20 + (i * 7) % 320, 20 + Math.floor(i / 46) * 42 + i % 3); g.step(); } assert.ok(g.ropeLen <= C.ROPE_MAX + 8, "dây chỉ giữ khúc cuối"); assert.equal(evs(g, "long").length, 1, "dây hết cỡ thì báo cho người chơi, mỗi nét một lần"); }
{ // tay nhanh đều, lưng nặng: chó rướn theo, không để vệt chờ dài mãi
  for (const n of [0, 8, 15]) { const g = field(); g.down(240, 216); run(g, 0.25); g.tower = n; let far = 0; for (let a = 0; a < 40; a += 850 / 60 / 60) { g.move(180 + Math.cos(a) * 60, 216 + Math.sin(a) * 60); g.step(); far = Math.max(far, g.lag); if (g.ropeLen > 200) { g.rope = [g.rope.at(-1)]; g.ropeLen = 0; } if (n < 15 && a > 20) break; if (a > 7.5) break; } assert.ok(far < (n < 9 ? 230 : 420), "cõng " + n + " con, tay 850: vệt chờ xa nhất " + far.toFixed(0)); }
  const g = field(); g.tower = 15; assert.ok(g.dogV() * g.rush(9999) < 640 && g.dogV() * g.rush(9999) > 500, "rướn hết sức vẫn chậm hơn lúc lưng trống"); assert.equal(g.rush(100), 1);
}
// vòng quá nhỏ hoặc quá dẹp thì chưa tính
{ const g = field(); put(g, 1, 180, 216); circle(g, 180, 216, 13, { tot: TAU * 1.5 }); assert.equal(g.stat.loops, 0, "vòng tí hon không tính"); }
{ const g = field(); g.down(100, 200); run(g, 0.3); for (let i = 0; i < 40; i++) { g.move(100 + i * 4, 200); g.step(); } for (let i = 40; i > 0; i--) { g.move(100 + i * 4, 204); g.step(); } run(g, 0.5); assert.equal(g.stat.loops, 0, "kéo đi kéo về một đường không phải vòng"); }

// ---------- 2. Tháp, bậc nhân, tiền cược ----------
{
  const g = field(); let base = 0; const sizes = [5, 2, 3, 4, 3, 6, 3], steps = [1, 1, 2, 3, 4, 5, 5];
  sizes.forEach((n, i) => { put(g, n, 180, 216); circle(g, 180, 216, 46, { stop: true }); base += 10 * n * (n + 1) / 2; assert.equal(g.base, base, "vòng " + n + " con cộng 10×n(n+1)/2"); assert.equal(g.m, steps[i], "từ 3 con mới lên bậc, tối đa ×5"); });
  const n = g.tower; g.up(); run(g, 1.5, () => evs(g, "bank").length); const b = evs(g, "bank")[0]; assert.equal(b.v, base * 5); assert.equal(b.n, n); assert.equal(g.score, base * 5); assert.equal(g.base + g.tower + g.m, 0); assert.ok(Math.abs(g.end - C.SUN0 - 4.4) < 1e-9, "gom ×5 thêm 4,4 giây");
}
{ const pay = (S) => { const g = field(); for (const n of S) { put(g, n, 180, 216); circle(g, 180, 216, 46, { stop: true }); } g.up(); run(g, 1.5, () => g.score); return g.score; }; assert.equal(pay([3, 3, 7]), pay([7, 3, 3]), "thứ tự vòng to vòng nhỏ không đổi số điểm"); }
{ const g = field(); circle(g, 180, 216, 46, { stop: true }); assert.equal(g.stat.empty, 1); assert.equal(g.state, "run", "vòng rỗng không mất gì, nét vẽ chạy tiếp"); assert.equal(evs(g, "empty").length, 1); }
{ const g = field(); put(g, 1, 180, 216)[0].gold = true; circle(g, 180, 216, 46, { stop: true }); assert.equal(g.base, 110, "vịt vàng thêm 100"); }

// ---------- 3. Nhấc tay ----------
{ const g = field(); put(g, 5, 180, 216); g.down(240, 216); for (let a = 0; a < TAU * 1.05; a += 0.7) g.move(180 + Math.cos(a) * 60, 216 + Math.sin(a) * 60); g.move(238, 222); g.up(); assert.equal(g.stat.loops, 0); run(g, 2, () => g.score); assert.equal(g.score, 150, "nhấc tay lúc chó chưa chạy tới: vòng đã vẽ vẫn được tính"); }
{ const g = field({ first: true }); put(g, 5, 180, 216); circle(g, 180, 216, 56, { tot: TAU - 1.8, wait: 0 }); g.up(); run(g, 2, () => g.score); assert.equal(g.score, 150, "mẻ đầu tiên hở nhiều vẫn được nối giùm"); }
{ const g = field(); put(g, 5, 180, 216); circle(g, 180, 216, 56, { tot: Math.PI, wait: 0 }); g.up(); run(g, 2); assert.equal(g.score, 0, "các mẻ sau vẽ nửa vòng thì không nối"); assert.equal(g.state, "idle"); assert.equal(g.stat.busts, 0); }
{ const g = field(); put(g, 4, 180, 216); circle(g, 180, 216, 46, { stop: true }); g.up(); g.up(); g.up(); run(g, 1.5); assert.equal(evs(g, "bank").length, 1, "nhấc nhiều lần chỉ gom một lần"); assert.equal(g.score, 100); }
{ const g = field(); g.down(100, 100); g.up(); run(g, 0.6); assert.equal(g.state, "idle"); assert.ok(hyp(g.dog.x - 100, g.dog.y - 100) < 1, "chạm suông thì chó chạy tới"); assert.equal(g.stat.busts + g.stat.snaps, 0); }
{ const g = field(); put(g, 4, 180, 216); circle(g, 180, 216, 46, { stop: true }); circle(g, 80, 80, 40, { tot: 2, wait: 0 }); g.up(); g.down(300, 400); run(g, 2); assert.equal(g.score, 100); assert.equal(g.state, "run", "bấm lúc dây đang thu: nét mới chờ tới lượt"); assert.ok(hyp(g.dog.x - 300, g.dog.y - 400) < 2); }
{ // nhấc tay là chạy nốt thật nhanh, dù lưng nặng và vệt chờ còn dài
  const g = field(); put(g, 3, 180, 216); g.down(240, 216); run(g, 0.25); g.base = 1000; g.tower = 15; g.m = 3; for (let a = 0; a < TAU * 2; a += 0.12) g.move(180 + Math.cos(a) * 60, 216 + Math.sin(a) * 60); g.up(); let t = 0; while (!g.score && t < 3) { g.step(); t += DT; } assert.ok(t < 0.8, "hai vòng còn nợ, cõng 15 con: từ lúc nhấc tay tới lúc gom " + t.toFixed(2) + " giây"); assert.ok(g.score > 1000 * 3); }
{ // đang choáng mà vẽ: nét được ghi lại, dậy là chạy bù
  for (const held of [true, false]) { const g = field(); put(g, 4, 180, 216); g.down(60, 60); run(g, 0.3); g.base = 10; g.tower = 1; g.bust("red", null); assert.equal(g.state, "dizzy"); if (held) g.move(232, 216); else { g.up(); run(g, 0.05); g.down(232, 216); } for (let a = 0; a < TAU * 1.05; a += 0.25) { g.move(180 + Math.cos(a) * 52, 216 + Math.sin(a) * 52); g.step(); } if (!held) g.up(); g.ducks.length = 4; assert.equal(g.state, "dizzy"); run(g, 1.6, () => g.stat.loops); assert.equal(g.stat.loops, 1, (held ? "còn giữ tay" : "nhấc rồi vẽ lại") + ": vòng vẽ lúc choáng không bị vứt"); assert.ok(g.tower >= 3); if (!held) { run(g, 1); assert.equal(g.stat.banks, 1, "nét đã nhấc thì gom luôn"); } }
  const g = field(); g.down(60, 60); run(g, 0.3); g.base = 10; g.tower = 1; g.bust("red", null); for (let i = 0; i < 48; i++) { g.move(60 + (i * 40) % 240, 60 + i * 8); g.step(); } run(g, 0.2); assert.ok(g.q.length * C.STEP <= C.BUF_MAX + 60, "quẹt suốt lúc choáng thì chỉ giữ khúc cuối, chó không chạy theo mãi");
}

// ---------- 4. Ngỗng: chỉ mặt đỏ mới cắn đứt dây ----------
const roped = (o = {}) => { const g = field(o); g.down(60, 240); run(g, 0.3); for (let x = 60; x <= 300; x += 6) { g.move(x, 240); g.step(); } run(g, 0.5); return g; };
const stake = (g, m = 2) => { g.base = 300; g.tower = 9; g.m = m; };
{ const g = roped(); stake(g); const q = goose(g, 180, 246); g.step(); assert.equal(g.stat.busts, 0, "ngỗng mặt trắng đụng dây không đứt"); assert.equal(g.stat.nudge, 1); assert.ok(q.rage >= C.RED && q.hop > 0, "nó nhảy né ra rồi đỏ mặt"); run(g, 0.45); assert.equal(g.stat.busts, 0); assert.ok(Math.abs(q.y - 240) > 50); }
{ // vừa đỏ mặt thì chưa cắn: người chơi có nửa giây để thấy
  const g = roped(); stake(g); const q = goose(g, 180, 240, { rage: C.RED - 0.001, rageAt: 9 }); g.stepGeese(DT); assert.ok(q.rage >= C.RED && q.redT === g.t); g.step(); assert.equal(g.stat.busts, 0, "mới đỏ mặt đụng dây: chỉ nhảy né"); assert.equal(g.stat.nudge, 1);
  const h = roped(); stake(h); goose(h, 180, 240, { rage: 0.6, redT: h.t - C.RED_T - 0.01 }); h.step(); assert.equal(h.stat.busts, 1, "đỏ quá nửa giây thì cắn"); }
{ const g = roped(); stake(g); goose(g, 180, 240, { rage: 0.6 }); g.step(); assert.equal(g.stat.busts, 1, "ngỗng đỏ mặt đụng dây là đứt"); const e = evs(g, "bust")[0]; assert.equal(e.lost, 600); assert.equal(g.base + g.tower + g.m, 0); assert.equal(g.state, "dizzy"); assert.equal(g.ducks.length, 9, "vịt văng lại ruộng"); const end = g.end; run(g, C.DIZZY - 0.05); assert.equal(g.state, "dizzy"); run(g, 0.1); assert.notEqual(g.state, "dizzy", "choáng 0,9 giây rồi dậy"); assert.equal(g.end, end, "không phạt giờ"); }
{ const g = roped(); g.tower = 30; g.base = 1; g.m = 3; goose(g, 180, 240, { rage: 0.6 }); g.step(); assert.equal(g.ducks.length, C.SPILL, "nhiều nhất 12 con quay lại"); }
{ const g = roped(); goose(g, 180, 240, { rage: 0.6 }); g.step(); assert.equal(g.stat.busts, 0); assert.equal(g.stat.snaps, 1); assert.ok(g.timer <= C.SNAP, "lưng trống thì chỉ khựng 0,45 giây"); }
{ const g = roped(); stake(g); goose(g, 180, 240, { s: "tired", time: 1, rage: 0 }); g.step(); assert.equal(g.stat.busts, 0, "ngỗng đang mệt thì vô hại"); }
{ // giận chỉ tăng khi thả dây và tháp từ ×2
  const g = roped(); g.base = 100; g.tower = 4; g.m = 1; const q = goose(g, 180, 60, { rageAt: 9 }); run(g, 1); assert.equal(Math.round(q.rage * 1000), 0, "×1 trước giây 60 thì hiền"); g.m = 3; run(g, 1); assert.ok(q.rage > 0.1, "×3 thì giận dần"); const r = q.rage; g.up(); run(g, 1.2); assert.ok(q.rage < r * 0.01, "gom xong là nguôi"); assert.equal(g.stat.banks, 1);
  const w = (d, m, t) => { const h = field({ t }); h.m = m; return h.rageRate(d); }; assert.ok(w(10, 2) > w(150, 2) && w(150, 4) > w(150, 2) && w(150, 2, 120) > w(150, 2)); assert.ok(w(0, 5, 120) <= C.RAGE_CAP, "không bao giờ giận quá nhanh");
}
{ // báo trước, vạch cố định, lao thẳng, mệt
  for (const m of [2, 3, 4, 5]) { const g = roped(); stake(g, m); const q = goose(g, 180, 90, { rage: 0.99, rageAt: 1 }); assert.ok(run(g, 1, () => q.s === "tell")); assert.equal(q.tell, C.TELL[m]); const px = q.px, py = q.py; let t = 0; while (q.s === "tell") { g.step(); t += DT; } assert.ok(Math.abs(t - C.TELL[m]) < 0.04, "×" + m + " báo trước " + t); assert.equal(q.s, "charge"); assert.deepEqual([q.px, q.py], [px, py], "điểm nhắm không đổi"); assert.ok(run(g, 1, () => g.stat.busts), "ngồi yên thì đứt dây"); }
  const g = roped(); stake(g); const q = goose(g, 180, 90, { rage: 0.99, rageAt: 1 }); run(g, 1, () => q.s === "charge"); g.up(); run(g, 1.5); assert.equal(g.stat.busts, 0, "nhấc tay kịp thì thoát"); assert.ok(g.score >= 600);
}
{ // nhấc tay rồi: không con nào đỏ thêm, báo thêm hay cắn, trừ con đã báo từ trước
  const long = (g) => { for (let a = 0; a < TAU * 2.2; a += 0.12) g.move(180 + Math.cos(a) * 70, 240 + Math.sin(a) * 70); };
  { const g = roped(); stake(g, 5); put(g, 3, 180, 240); long(g); goose(g, 180, 160, { rage: 0.49 }); goose(g, 250, 240, { rage: 0.99 }); goose(g, 182, 240, { rage: 0.9 }); goose(g, 110, 240, { rage: 0.1 }); g.up(); assert.equal(g.state, "finish"); const n = g.geese.map((q) => q.rage >= C.RED); assert.ok(!run(g, 2, () => { g.geese.forEach((q, i) => { if (q.s !== "patrol" || (q.rage >= C.RED && !n[i])) assert.fail("ngỗng đổi ý sau khi nhấc tay"); }); return g.stat.busts || g.score; }) || g.score > 0); assert.equal(g.stat.busts, 0, "bốn con ngỗng quanh dây, nhấc tay là về chuồng"); }
  { const g = roped(); stake(g, 5); long(g); goose(g, 180, 120, { s: "tell", time: 0.05, tell: 0.28, px: 180, py: 170, a: Math.PI / 2, run: 200 }); g.up(); g.state = "finish"; g.C = Object.assign({}, g.C, { FINISH_V: 60 }); run(g, 1, () => g.stat.busts); assert.equal(g.stat.busts, 1, "con đã báo trước lúc nhấc tay thì vẫn lao tới"); }
}
{ const g = roped(); stake(g); goose(g, 180, 240 - 60, { s: "charge", a: Math.PI / 2, px: 180, py: 240, run: 200 }); g.up(); g.rope.length = 1; g.step(); assert.equal(evs(g, "near").length, 1, "gom lúc ngỗng còn cách chưa tới 70: sát nút"); assert.equal(g.score, 350 * 2); }
{ // vùi ngỗng
  const g = field(); put(g, 6, 180, 216); const q = goose(g, 180, 216, { rage: 0.9 }); q.hop = 9; q.hx = q.hy = 0; circle(g, 180, 216, 54, { stop: true }); assert.equal(g.stat.bury, 1); assert.equal(q.s, "gone"); assert.equal(g.base, 210 + C.BURY_BASE, "đủ 6 con là vùi được ngỗng"); run(g, C.BURY_T + 0.1); assert.notEqual(q.s, "gone", "8 giây sau nó quay lại");
  const h = field(); stake(h); put(h, 4, 180, 216); goose(h, 180, 216, { rage: 3, rageAt: 99 }); circle(h, 180, 216, 54, { stop: true }); run(h, 0.3); assert.equal(h.stat.busts, 1, "quây ngỗng đỏ với ít hơn 6 con là đứt"); assert.equal(evs(h, "bust")[0].why, "inside");
}

// ---------- 5. Giờ và mặt trời ----------
{ const g = field(); run(g, 47.9); assert.equal(g.finale, false); run(g, 0.2); assert.equal(g.finale, true); assert.ok(Math.abs(g.end - g.t - C.FINALE) < 0.1, "chiều về đúng 12 giây"); g.base = 100; g.tower = 4; g.m = 3; const end = g.end; g.bank(); assert.equal(g.score, 600, "chiều về nhân đôi"); assert.equal(g.end, end, "và không thêm giờ nữa"); g.base = 100; g.tower = 4; g.m = 4; run(g, 20); assert.ok(g.over); assert.equal(g.score, 800, "về không kịp thì tháp tính ×1, vẫn nhân đôi"); assert.equal(evs(g, "finale").length, 1); const s = g.score; run(g, 1); g.down(9, 9); assert.equal(g.score, s, "hết giờ là đứng yên"); }
{ const g = field(); g.end = 149; g.base = 10; g.tower = 1; g.m = 5; g.bank(); assert.equal(g.end, C.CAP, "không ván nào quá 150 giây"); }
for (const lifted of [false, true]) { const g = field(); run(g, 48.2); g.down(100, 100); run(g, 0.3); for (let i = 0; i < 90; i++) g.move(100 + (i * 3) % 200, 100 + i * 3); g.base = 100; g.tower = 4; g.m = 4; g.end = g.t + DT * 1.5; if (lifted) g.up(); run(g, 0.2); assert.ok(g.over); assert.equal(g.score, 100 * 2 * (lifted ? 4 : 1), lifted ? "nhấc tay trước lúc tắt nắng thì trả đủ nhân" : "còn giữ tay thì chỉ ×1"); assert.equal(evs(g, "bank").at(-1).late, !lifted); }
{ const g = new Game({ seed: 4 }); run(g, 2); assert.equal(g.t, 0, "chưa chạm thì ván chưa chạy"); assert.equal(g.ducks.length, 15); g.down(10, 10); g.up(); const at = {}; run(g, 150, () => { for (const e of g.ev.splice(0)) if (!(e.k in at)) at[e.k] = g.t; const n = g.geese.length; if (n && !at["g" + n]) at["g" + n] = g.t; for (const f of g.flocks) assert.ok(f.gold || f.y < g.H * 0.76 || g.t > 1, "bầy mới không vào từ mép dưới"); return g.over; }); assert.ok(Math.abs(at.g1 - 8) < 0.1 && Math.abs(at.g2 - 20) < 0.1, "ngỗng 1 ở giây 8, ngỗng 2 ở giây 20"); assert.ok(Math.abs(at.gold - 30) < 0.1, "vịt vàng từ giây 30"); }

// ---------- 6. Mẻ đầu tiên của người vụng ----------
for (const land of [false, true]) {
  const N = 250, R = K.rng(99), G = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(TAU * R()), [W, H] = land ? C.LANDSCAPE : C.PORTRAIT; let ok = 0;
  for (let i = 0; i < N; i++) { const g = new Game({ seed: i + 1, W, H }), cx = W / 2 + G() * 16, cy = H * 0.45 + G() * 16, r = 52 + R() * 45, v = 250 + R() * 1200, p1 = R() * TAU, p2 = R() * TAU, a0 = R() * TAU, dir = R() < 0.5 ? 1 : -1, tot = TAU - 1.9 * R() * R() + 0.4 * R(); const P = (t) => { const q = r * (1 + 0.14 * Math.sin(2 * t + p1) + 0.1 * Math.sin(3 * t + p2)); return [cx + Math.cos(a0 + dir * t) * q, cy + Math.sin(a0 + dir * t) * q]; }; g.down(...P(0)); for (let a = 0; a < tot; ) { a += v / 60 / r; g.move(...P(Math.min(a, tot))); g.step(); } g.up(); run(g, 2, () => g.score); if (g.stat.ducks >= 3) ok++; }
  assert.ok(ok / N >= 0.95, "người vụng bắt được từ 3 con ở nét đầu: " + ok + "/" + N);
}

{ // khoanh hết cả cảnh mở màn, chỗ nào cũng phải ra vịt; vòng to như thế về sau thì hết dây và có báo
  for (const land of [false, true]) for (const k of [0.62, 0.75, 0.88, 1]) for (const v of [500, 900, 1600]) {
    const [W, H] = land ? C.LANDSCAPE : C.PORTRAIT, g = new Game({ seed: 11, W, H }), rx = (W / 2 - 8) * k, ry = (H / 2 - 8) * k, P = (a) => [W / 2 + Math.cos(a) * rx, H / 2 + Math.sin(a) * ry], sp = v / 60 / Math.max(rx, ry); g.down(...P(1.6)); for (let a = 0; a < TAU * 1.03; a += sp) { g.move(...P(1.6 + a)); g.step(); } run(g, 1.2, () => g.stat.loops); g.up(); run(g, 1.5, () => g.score); assert.ok(g.stat.ducks >= 5, "vòng quanh cả sân cỡ " + k + ", tay " + v + (land ? ", ngang" : "") + ": " + g.stat.ducks + " con");
  }
  const g = field(); g.down(345, 216); for (let a = 0; a < TAU * 1.2; a += 0.05) { g.move(180 + Math.cos(a) * 165, 216 + Math.sin(a) * 165); g.step(); } assert.equal(g.stat.loops, 0); assert.equal(evs(g, "long").length, 1, "từ mẻ sau, vòng quá to thì được nhắc");
}

// ---------- 7. Phá bừa: không lỗi số, luôn kết thúc ----------
{
  const N = mode === "ky" ? 150 : 14; let longest = 0; for (const land of [0, 1]) for (let s = 1; s <= N; s++) {
    const R = K.rng(s * 31), [W, H] = land ? C.LANDSCAPE : C.PORTRAIT, g = new Game({ seed: s, W, H }); let n = 0;
    while (!g.over && n++ < 10000) { const r = R(); if (r < 0.04) g.down(R() * W * 1.2 - 30, R() * H * 1.2 - 30); else if (r < 0.5) g.move((g.finger ? g.finger.x : 0) + (R() - 0.5) * 300, (g.finger ? g.finger.y : 0) + (R() - 0.5) * 300); else if (r < 0.54) g.up(); else if (r < 0.56) g.key(Math.round(R() * 2 - 1), Math.round(R() * 2 - 1), R() < 0.7); g.step(); if (n % 8 === 0) g.preview();
      if (!(Number.isFinite(g.score) && g.dog.x >= 5.9 && g.dog.x <= W - 5.9 && g.dog.y >= 5.9 && g.dog.y <= H - 5.9)) assert.fail("chó ra ngoài sân"); if (g.ropeLen > g.ropeMax() + (g.stat.loops < 2 ? 1900 : 1) || g.m > 5 || g.ducks.length > 60 || (!g.base && g.tower)) assert.fail("số vượt trần"); for (const d of g.ducks) if (!Number.isFinite(d.x + d.y)) assert.fail("vịt mất toạ độ"); }
    assert.ok(g.over && g.t <= 150.05, "ván phải kết thúc trong 150 giây"); longest = Math.max(longest, g.t);
  } console.log("Phá bừa " + N * 2 + " ván, dài nhất " + longest.toFixed(1) + " giây.");
}

// ---------- 8. Người chơi máy: đọc mặt ngỗng phải hơn làm liều và hơn ăn non ----------
const gauss = R => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(TAU * R());
// policy: stop=k lặp cố định; react: thấy ngỗng báo thì nhấc (xác suất); adapt: cân được/mất; tiny: vòng nhỏ nuôi nhân trước
const SKILL = {
  newbie: { v: 430, wob: 0.17, aim: 14, rt: 0.42, look: 4, think: 1.0, react: 0.45, stop: [1, 1, 1, 2, 2, 3], over: 0.0, overSd: 0.5, fear: 10 },
  average: { v: 620, wob: 0.09, aim: 8, rt: 0.3, look: 12, think: 0.5, react: 0.8, stop: [2, 2, 3, 3, 4], over: 0.25, overSd: 0.25, fear: 22 },
  good: { v: 820, wob: 0.05, aim: 4, rt: 0.23, look: 26, think: 0.3, react: 0.95, adapt: 1, th: [9, 9, 9, 0.3, 0.15, 0], over: 0.25, overSd: 0.15, fear: 28 },
};
class Bot { // p.fast: tay vẽ một tốc độ, không chờ chó
  constructor(g, p, seed) { this.g = p.fast ? new Proxy(g, { get(t, k) { if (k === "dogV") return () => 1e6; const q = t[k]; return typeof q === "function" ? q.bind(t) : q; }, set(t, k, x) { t[k] = x; return true; } }) : g; this.p = p; this.R = K.rng(seed * 7919 + 13); this.s = "wait"; this.tm = 0.3; this.f = { x: g.W / 2, y: g.H * 0.75 }; this.seen = null; this.k = 0; this.lastM = 0; this.lag = []; }
  pickStop() { const s = this.p.stop; return Array.isArray(s) ? s[Math.floor(this.R() * s.length)] : s; }
  target() {
    const g = this.g, p = this.p, R = this.R; let best = null, bv = 0; const ds = g.ducks.filter(d => d.x > 12 && d.x < g.W - 12 && d.y > 12 && d.y < g.H - 12); if (!ds.length) return null;
    const tiny = p.tiny && g.m < p.tiny;
    for (let i = 0; i < p.look; i++) {
      const d = ds[Math.floor(R() * ds.length)]; let near = ds.filter(e => hyp(e.x - d.x, e.y - d.y) < 60); if (tiny) near = near.sort((a, b) => hyp(a.x - d.x, a.y - d.y) - hyp(b.x - d.x, b.y - d.y)).slice(0, 3); if (p.solo) near = [d];
      let cx = 0, cy = 0, vx = 0, vy = 0; for (const e of near) { cx += e.x; cy += e.y; vx += e.vx; vy += e.vy; } const m = near.length; cx /= m; cy /= m; vx /= m; vy /= m;
      let r = 0; for (const e of near) r = Math.max(r, hyp(e.x - cx, e.y - cy)); r = Math.max(p.solo || tiny ? 23 : 34, Math.min(p.rmax || 95, r + (tiny || p.solo ? 10 : 17)));
      const go = hyp(this.f.x - cx, this.f.y - cy) / Math.min(p.v, g.dogV()), T = go + r * TAU / Math.min(p.v, g.dogV()); cx += vx * T * 0.6; cy += vy * T * 0.6;
      cx = Math.max(r * 0.8, Math.min(g.W - r * 0.8, cx)); cy = Math.max(r * 0.8, Math.min(g.H - r * 0.8, cy));
      const n = ds.filter(e => hyp(e.x + e.vx * T * .6 - cx, e.y + e.vy * T * .6 - cy) < r).length; if (!n) continue;
      let val = n * (n + 1) / 2 * (n >= 3 ? 1.6 : 0.6), bad = false;
      for (const o of g.geese) { if (o.s === "gone") continue; const q = hyp(o.x - cx, o.y - cy); if (g.calm(o) && o.rage + 0.6 * g.rageRate(60) < g.C.RED) { if (q < r - 14 && n >= 6 && p.adapt) val += 12; continue; } if (q < r - 14 && n >= 7 && p.adapt) { val += 20; continue; } if (q < r + p.fear || K.segD(o.x, o.y, this.f, { x: cx, y: cy }) < p.fear * 0.8) bad = true; }
      if (bad) val *= p.fear > 15 ? 0.02 : 0.4; if (p.adapt && g.base) val *= 1 - this.risk(T, { cx, cy, r }); const v = val / (T + 0.35); if (v > bv) { bv = v; best = { cx, cy, r, n, T, v }; }
    }
    return best;
  }
  risk(T, tg) { // đọc màu mặt từng con ngỗng và khoảng cách tới chỗ định vẽ; biết theo kinh nghiệm báo trước dài hay ngắn
    const g = this.g, c = g.C, M = g.m; if (!M) return 0; let ok = 1;
    for (const o of g.geese) { if (o.s !== "patrol") continue; const d = Math.max(0, Math.min(hyp(o.x - this.f.x, o.y - this.f.y), Math.abs(hyp(o.x - tg.cx, o.y - tg.cy) - tg.r))), hi = o.rage + T * g.rageRate(d), lo = Math.max(c.RAGE_LO, o.rage); if (hi > lo) ok *= 1 - Math.min(1, (hi - lo) / Math.max(0.05, c.RAGE_HI - lo)); }
    const esc = Math.max(0, Math.min(1, (c.TELL[M] - this.p.rt) / 0.5)); return (1 - ok) * (1 - 0.75 * esc);
  }
  quit(T, tg) { if (this.p.th) { const h = this.p.th[Math.min(5, this.g.m)]; return h <= 0 || this.risk(T, tg) > h; } const g = this.g, S = g.base, m = Math.max(1, g.m), s = 5 * tg.n * (tg.n + 1), nm = tg.n >= 3 ? g.m + 1 : m, P = Math.min(0.95, this.risk(T, tg)), win = (S + s) * nm - S * m; return P * this.p.adapt > win / (win + S * m); }
  lift(d) { this.g.up(); this.s = "wait"; this.tm = d == null ? this.p.think * (0.7 + 0.6 * this.R()) + 0.12 : d; this.seen = null; }
  start(tg, down) {
    const p = this.p, R = this.R; this.tg = tg; tg.cx += gauss(R) * p.aim; tg.cy += gauss(R) * p.aim; const a = Math.atan2(this.f.y - tg.cy, this.f.x - tg.cx);
    this.a0 = down ? R() * TAU : a; this.dir = R() < 0.5 ? 1 : -1; this.th = 0; this.ph = R() * TAU; this.ph2 = R() * TAU; this.tot = TAU + p.over + gauss(R) * p.overSd; if (!p.adapt && !p.over && R() < 0.5) this.tot = Math.min(this.tot, TAU - 0.1);
    this.s = "go"; const q = this.pt(0); if (down) { this.f = q; this.g.down(q.x, q.y); this.s = "loop"; }
  }
  pt(th) { const t = this.tg, r = t.r * (1 + this.p.wob * Math.sin(2 * th + this.ph) + this.p.wob * 0.6 * Math.sin(3 * th + this.ph2)), a = this.a0 + this.dir * th; return { x: t.cx + Math.cos(a) * r, y: t.cy + Math.sin(a) * r }; }
  step(dt) {
    const g = this.g, p = this.p, R = this.R; if (g.over) return; this.lag.push(g.state === "run" ? g.lag || 0 : 0);
    if (g.state === "dizzy") { if (this.s !== "wait") { g.up(); } this.s = "wait"; this.tm = Math.max(this.tm, 0.25); this.k = 0; }
    if (this.s === "wait") { this.tm -= dt; if (this.tm > 0 || (g.state !== "idle")) return; const tg = this.target(); if (!tg) { this.tm = 0.2; return; } this.k = this.pickStop && p.stop ? this.pickStop() : 99; this.start(tg, true); return; }
    // thấy ngỗng báo, sau thời gian phản xạ
    const c = g.geese.find(o => (o.s === "tell" || o.s === "charge") && o.t0 != null && g.t - o.t0 >= p.rt);
    if (c && this.seen !== c.seq && g.base > 0) {
      this.seen = c.seq; if (R() < p.react) {
        const hit = (c.s === "tell" ? c.time : 0) + hyp(c.px - c.x, c.py - c.y) / 440, need = this.s === "loop" ? (this.tot - this.th) * this.tg.r / Math.min(g.dogV(), p.v) + (g.lag || 0) / g.dogV() : 9;
        if (need + 0.08 < hit && !p.coward) { /* kịp khép vòng: cố nốt */ } else { this.lift(); return; }
      }
    }
    if (this.s === "decide") {
      this.tm -= dt; if (this.tm > 0) return;
      if (g.m >= this.k || (g.end - g.t < 1.2 && g.finale)) { this.lift(); return; }
      const tg = this.target(); if (!tg) { if (g.base) this.lift(); return; }
      if (p.adapt && g.base) { if (this.quit(tg.T + 0.2, tg)) { this.lift(); return; } }
      this.start(tg, false); return;
    }
    if (p.adapt && g.base && this.tg && (this.s === "go" || this.s === "loop") && (this.wt = (this.wt || 0) - dt) <= 0) { // liếc lại giữa chừng: ngỗng đỏ mặt thì cân lại
      this.wt = 0.18; const tg = this.tg, sp = Math.min(p.v, g.dogV()), T = ((this.tot - this.th) * tg.r + (this.s === "go" ? hyp(this.f.x - tg.cx, this.f.y - tg.cy) : 0) + (g.lag || 0)) / sp + 0.05; if (this.quit(T, tg)) { this.lift(); return; }
    }
    const v = p.v * (0.85 + 0.3 * R()) * dt;
    if (this.s === "go") { const q = this.pt(0), l = hyp(q.x - this.f.x, q.y - this.f.y); if (l <= v) { this.f = q; this.s = "loop"; } else { this.f.x += (q.x - this.f.x) / l * v; this.f.y += (q.y - this.f.y) / l * v; } g.move(this.f.x, this.f.y); return; }
    if (this.s === "loop") { this.th += v / this.tg.r; const q = this.pt(this.th); this.f = { x: q.x, y: q.y }; g.move(q.x, q.y); if (this.th >= this.tot) { if (this.k <= Math.max(1, g.m + 1) && p.eager !== 0) { this.lift(); return; } this.s = "decide"; this.tm = Math.max((g.lag || 0) / g.dogV(), p.think * (0.5 + 0.5 * R())); } }
  }
}
// Bàn phím: chỉ 8 hướng, giữ cách để thả dây; mỗi 0.09 giây mới đổi phím một lần
class KeyBot extends Bot {
  start(tg, down) { super.start(tg, false); this.f = { x: this.g.dog.x, y: this.g.dog.y }; this.a0 = Math.atan2(this.f.y - tg.cy, this.f.x - tg.cx); if (down) { this.space = false; } this.s = "go"; this.kt = 0; this.tot += 0.5; this.age = 0; }
  lift(d) { this.space = false; this.s = "wait"; this.tm = d == null ? this.p.think + 0.2 : d; this.g.key(0, 0, false); }
  step(dt) {
    const g = this.g, p = this.p; if (g.over) return; this.f = { x: g.dog.x, y: g.dog.y }; this.lag.push(0);
    if (g.state === "dizzy") { this.s = "wait"; this.space = false; this.tm = Math.max(this.tm, 0.3); g.key(0, 0, false); }
    if (this.s === "wait") { this.tm -= dt; if (this.tm > 0 || g.state !== "idle") return; const t = this.target(); if (!t) return; this.k = this.pickStop(); this.start(t, true); }
    const c = g.geese.find(o => (o.s === "tell" || o.s === "charge") && o.t0 != null && g.t - o.t0 >= p.rt);
    if (c && this.seen !== c.seq && g.base > 0) { this.seen = c.seq; if (this.R() < p.react) { this.lift(); return; } }
    const tg = this.tg, n0 = g.stat.loops; if (this.n0 == null) this.n0 = n0; this.age += dt;
    if (n0 > this.n0 || this.age > 4) { this.n0 = n0; if (g.m >= this.k || this.age > 4) { this.lift(); return; } const t = this.target(); if (!t) { this.lift(); return; } this.start(t, false); return; }
    if ((this.kt -= dt) > 0) return; this.kt = 0.09;
    const a = Math.atan2(this.f.y - tg.cy, this.f.x - tg.cx), d = hyp(this.f.x - tg.cx, this.f.y - tg.cy), R0 = Math.max(tg.r, 46); if (d < R0 + 14) this.space = true;
    const na = a + this.dir * 0.75, qx = tg.cx + Math.cos(na) * R0, qy = tg.cy + Math.sin(na) * R0, w = d > R0 * 1.6 ? Math.atan2(tg.cy + Math.sin(a) * R0 - this.f.y, tg.cx + Math.cos(a) * R0 - this.f.x) : Math.atan2(qy - this.f.y, qx - this.f.x), o = Math.round(w / (Math.PI / 4)) * Math.PI / 4;
    g.key(Math.round(Math.cos(o)), Math.round(Math.sin(o)), this.space || g.m > 0 || g.base > 0);
  }
}
function play(p, seed, o = {}) {
  const [W, H] = o.land ? C.LANDSCAPE : C.PORTRAIT, g = new Game({ seed, W, H }), P = typeof p === "string" ? SKILL[p] : p, b = o.keys ? new KeyBot(g, P, seed) : new Bot(g, P, seed); let n = 0, was = false, up = false, warned = new Set(); g.unfair = 0; // unfair: đứt dây sau khi nhấc tay bởi con chưa báo trước
  while (!g.over && n++ < 12000) { b.step(DT); const d = !!g.finger; if (was && !d) { up = true; warned = new Set(g.geese.filter((o) => o.s === "tell" || o.s === "charge")); } if (d) up = false; was = d; g.step(); for (const e of g.ev) if (e.k === "bust" && e.n && up && !o.keys && !warned.has(e.g)) g.unfair++; g.ev.length = 0; } return g;
}
const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1], avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const quick = (p, v) => Object.assign({}, SKILL[p], { v, fast: 1 }), fixed = (k, react) => Object.assign({}, SKILL.good, { adapt: 0, th: null, stop: k, react });
{ const a = play("good", 5), b = play("good", 5); assert.deepEqual([a.score, a.t, a.stat], [b.score, b.t, b.stat], "cùng hạt giống, cùng thao tác thì ván y hệt"); }
if (mode === "bang") {
  const N = +process.argv[3] || 60; console.log("Máy chơi".padEnd(30) + "điểm   giây  vòng  vịt/vòng  nhân tb/cao  đứt/phút");
  const row = (name, p, o) => { const G = []; for (let i = 1; i <= N; i++) G.push(play(p, i, o)); console.log(name.padEnd(28), String(med(G.map((g) => g.score))).padStart(6), String(Math.round(med(G.map((g) => g.t)))).padStart(5), String(Math.round(avg(G.map((g) => g.stat.loops)))).padStart(5), avg(G.map((g) => g.stat.ducks / Math.max(1, g.stat.loops - g.stat.empty))).toFixed(1).padStart(8), (avg(G.map((g) => avg(g.stat.bankM.length ? g.stat.bankM : [0]))).toFixed(1) + " / " + med(G.map((g) => g.stat.bestM))).padStart(12), avg(G.map((g) => g.stat.busts / g.t * 60)).toFixed(1).padStart(9)); };
  row("người mới", "newbie"); row("trung bình", "average"); row("giỏi, đọc mặt ngỗng", "good"); for (const k of [1, 2, 3, 4, 5]) row("giỏi, luôn gom ở ×" + k + ", không nhìn", fixed(k, 0)); row("trung bình, tay 850 không chờ chó", quick("average", 850)); row("giỏi, tay 1100 không chờ chó", quick("good", 1100)); row("người mới, màn ngang", "newbie", { land: 1 }); row("giỏi, màn ngang", "good", { land: 1 }); row("người mới, bàn phím", "newbie", { keys: 1 }); row("trung bình, bàn phím", "average", { keys: 1 });
} else {
  const N = 9, many = (p, o) => { const G = []; for (let i = 1; i <= N; i++) G.push(play(p, i, o)); return { s: med(G.map((g) => g.score)), t: med(G.map((g) => g.t)), b: avg(G.map((g) => g.stat.busts)), a: G.reduce((n, g) => n + g.unfair, 0) }; };
  const good = many("good"), ave = many("average"), h = [0, 1, 3, 4, 5].map((k) => k && many(fixed(k, 0))), nb = many("newbie"), kb = many("newbie", { keys: 1 }), q1 = many(quick("average", 850)), q2 = many(quick("good", 1100));
  assert.ok(h.slice(2).every((x) => good.s > x.s), "đọc mặt ngỗng phải hơn mọi kiểu giữ cứng ×3, ×4, ×5: " + good.s + " so với " + h.slice(2).map((x) => x.s)); assert.ok(h.slice(2).every((x) => x.s > h[1].s * 3), "ăn non thì thua xa: " + h[1].s); assert.equal(h[1].b, 0, "gom ngay thì không bao giờ đứt"); assert.ok(good.s > nb.s * 3, "giỏi hơn người mới ít nhất 3 lần"); assert.ok(nb.s > 9000 && kb.s > 9000, "người mới, tay hay phím đều chơi được"); assert.ok(nb.t >= 60 && nb.t <= 78 && good.t <= 150);
  assert.ok(q1.s > ave.s * 0.7 && q2.s > good.s * 0.7, "tay nhanh không chờ chó vẫn không sập: " + [q1.s, ave.s, q2.s, good.s]); for (const x of [ave, good, q1, q2]) assert.equal(x.a, 0, "không ai bị cắn sau khi nhấc tay nếu lúc nhấc chưa con nào báo");
  console.log("Điểm giữa " + N + " ván: giỏi " + good.s + ", trung bình " + ave.s + ", tay nhanh " + q1.s + " và " + q2.s + ", luôn ×3, ×4, ×5 " + h.slice(2).map((x) => x.s).join(" ") + ", gom ngay " + h[1].s + ", người mới " + nb.s + ", người mới bấm phím " + kb.s + ".");
}
console.log("Luật chơi: đạt hết, " + ((Date.now() - t0) / 1000).toFixed(1) + " giây.");
