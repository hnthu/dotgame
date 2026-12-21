"use strict";
// Kiểm thử luật chơi Thùng Xe 5 Giờ: node test.js
const assert = require("node:assert/strict");
const G = require("./game.js");

const DT = 1 / 30;
const key = (cells) => cells.slice().sort((a, b) => a - b).join(",");
function step(s, sec) { for (let t = 0; t < sec - 1e-9; t += DT) { G.update(s, DT); if (s.over) break; } }

// Xoay: bốn lần xoay về hình cũ, kích thước đổi chiều.
{
  const L = [[0, 0], [0, 1], [0, 2], [1, 2]];
  assert.deepEqual(G.rotate(L, 4), G.rotate(L, 0));
  assert.deepEqual(G.dims(G.rotate(L, 1)), { w: 3, h: 2 });
  assert.deepEqual(G.rotate([[0, 0], [1, 0]], 1), [[0, 0], [0, 1]]);
}

// Độ khó tăng dần theo chuyến: thùng không nhỏ lại, ít chỗ thừa dần, giờ thưởng giảm về 0.
{
  let prev = G.level(1);
  for (let n = 2; n <= 40; n++) {
    const L = G.level(n);
    assert.ok(L.cols * L.rows >= prev.cols * prev.rows, "thùng không nhỏ lại ở chuyến " + n);
    assert.ok(L.timeBonus <= prev.timeBonus, "giờ thưởng không tăng ở chuyến " + n);
    assert.ok(L.hot + L.cold >= prev.hot + prev.cold && L.heavy >= prev.heavy && L.door >= prev.door);
    prev = L;
  }
  const fill = (n) => { const L = G.level(n); return (L.cols * L.rows - L.blocked - L.slack) / (L.cols * L.rows - L.blocked); };
  assert.ok(fill(1) < fill(4) && fill(4) < fill(11), "thùng chật dần");
  assert.equal(G.level(1).heavy, 0); assert.equal(G.level(6).heavy, 1); assert.equal(G.level(12).door, 2);
  assert.equal(G.level(31).timeBonus, 0, "từ chuyến 31 không còn thêm giờ");
}

// Mọi chuyến sinh ra đều giải được và lời giải đi kèm đúng luật.
let genMs = 0, genCount = 0;
for (let seed = 1; seed <= 30; seed++) {
  const r = G.rng(seed);
  for (let n = 1; n <= 24; n++) {
    const t0 = Date.now();
    const pz = G.generate(n, r);
    genMs = Math.max(genMs, Date.now() - t0); genCount++;
    assert.equal(pz.items.length, G.ITEMS, "luôn sáu món");
    assert.equal(new Set(pz.items.map((i) => i.name)).size, G.ITEMS, "tên món không trùng");
    assert.equal(pz.items.filter((i) => i.temp === "hot").length, pz.rules.hot);
    assert.equal(pz.items.filter((i) => i.temp === "cold").length, pz.rules.cold);
    assert.equal(pz.items.filter((i) => i.door).length, pz.rules.door);
    assert.equal(pz.items.filter((i) => i.heavy).length, pz.rules.heavy ? 1 : 0);
    assert.ok(pz.items.every((i) => !(i.heavy && i.temp)), "đồ nặng không nóng lạnh");
    const placed = {};
    for (const it of pz.items) {
      const p = pz.solution[it.id];
      const c = G.check(pz, placed, it.id, p.rot, p.x, p.y);
      assert.ok(c.ok, "lời giải chuyến " + n + " sai: " + c.reason);
      assert.equal(key(c.cells), key(p.cells));
      placed[it.id] = { cells: c.cells };
    }
    const all = Object.values(placed).flatMap((p) => p.cells);
    assert.equal(all.length, new Set(all).size);
    assert.ok(all.every((c) => !pz.blocked.includes(c)));
    const sol = G.solve(pz);
    assert.ok(sol, "bộ giải tìm được lời giải chuyến " + n);
  }
}
assert.ok(genMs < 300, "sinh chuyến nhanh, chậm nhất " + genMs + " ms");

// Từng luật khi đặt món.
{
  const pz = {
    cols: 4, rows: 4, blocked: [5],
    items: [
      { id: 0, shape: [[0, 0], [1, 0]], temp: "hot", door: 0, heavy: false, name: "Phở bò", size: 2 },
      { id: 1, shape: [[0, 0]], temp: "cold", door: 0, heavy: false, name: "Chè đá", size: 1 },
      { id: 2, shape: [[0, 0]], temp: null, door: 1, heavy: false, name: "Hộp bánh", size: 1 },
      { id: 3, shape: [[0, 0]], temp: null, door: 0, heavy: true, name: "Bao gạo", size: 1 },
    ],
  };
  const placed = { 0: { cells: [0, 1] } };
  assert.equal(G.check(pz, placed, 1, 0, 2, 0).reason, "temp", "lạnh kề nóng bên cạnh");
  assert.equal(G.check(pz, placed, 1, 0, 0, 1).reason, "temp", "lạnh kề nóng phía dưới");
  assert.ok(G.check(pz, placed, 1, 0, 3, 0).ok, "cách một ô thì được");
  assert.ok(G.check(pz, placed, 1, 0, 2, 1).ok, "chéo góc không tính là kề");
  assert.equal(G.check(pz, placed, 1, 0, 1, 1).reason, "blocked");
  assert.equal(G.check(pz, placed, 1, 0, 1, 0).reason, "overlap");
  assert.equal(G.check(pz, placed, 0, 0, 3, 3).reason, "bounds");
  assert.equal(G.check(pz, placed, 2, 0, 3, 2).reason, "door");
  assert.ok(G.check(pz, placed, 2, 0, 3, 3).ok);
  assert.equal(G.check(pz, placed, 3, 0, 3, 1).reason, "heavy");
  assert.ok(G.check(pz, placed, 3, 0, 3, 0).ok);
}

function playSolution(s, secPerItem, liftOnce) {
  const pz = s.pz;
  let lifted = false;
  for (const it of pz.items) {
    step(s, secPerItem);
    if (s.over) return;
    const p = pz.solution[it.id];
    if (liftOnce && !lifted) {
      assert.ok(G.place(s, it.id, p.x, p.y, p.rot).ok);
      assert.ok(G.lift(s, it.id)); lifted = true;
    }
    const r = G.place(s, it.id, p.x, p.y, p.rot);
    assert.ok(r.ok, "đặt theo lời giải: " + r.reason);
  }
}

// Một chuyến gọn và nhanh được ba sao, thêm giờ và cộng chuỗi; nhấc lại thì mất sao gọn và đứt chuỗi.
{
  const s = G.newGame({ seed: 7 });
  assert.equal(s.trip, 1); assert.equal(s.clock, G.START_CLOCK);
  playSolution(s, 0.5);
  const ev = s.events.find((e) => e.kind === "trip");
  assert.ok(ev, "đủ sáu món là xong chuyến");
  assert.equal(ev.stars, 3); assert.equal(ev.combo, 1); assert.equal(s.phase, "done");
  assert.ok(s.clock > G.START_CLOCK - 3 + G.level(1).timeBonus, "được thêm giờ");
  const c0 = s.clock; step(s, 2); assert.equal(s.clock, c0, "đồng hồ dừng lúc xe chạy");
  assert.equal(G.place(s, 0, 0, 0).ok, false, "không đặt được khi xe đang chạy");
  s.events.length = 0;
  G.nextTrip(s); assert.equal(s.trip, 2); assert.equal(Object.keys(s.placed).length, 0);
  playSolution(s, 0.4);
  const ev2 = s.events.find((e) => e.kind === "trip");
  assert.equal(ev2.combo, 2); assert.equal(ev2.mult, 1.5);
  s.events.length = 0; G.nextTrip(s);
  playSolution(s, 0.4, true);
  const ev3 = s.events.find((e) => e.kind === "trip");
  assert.equal(ev3.tidy, false); assert.ok(ev3.stars <= 2); assert.equal(s.combo, 0, "nhấc lại thì đứt chuỗi gọn");
  assert.ok(ev2.points > ev.points, "chuyến sau đáng điểm hơn");
  // Chậm hơn chuẩn thì mất sao nhanh.
  s.events.length = 0; G.nextTrip(s);
  playSolution(s, s.pz.par / 4);
  assert.equal(s.events.find((e) => e.kind === "trip").fast, false);
}

// Hoàn tác nhấc món vừa đặt; đặt sai bị từ chối mà không đổi gì.
{
  const s = G.newGame({ seed: 8 });
  const it = s.pz.items[0], p = s.pz.solution[0];
  assert.ok(G.place(s, 0, p.x, p.y, p.rot).ok);
  const bad = G.place(s, 1, p.x, p.y, 0);
  assert.equal(bad.ok, false); assert.equal(Object.keys(s.placed).length, 1);
  assert.ok(s.events.some((e) => e.kind === "refuse"));
  assert.equal(G.undo(s), 0); assert.equal(Object.keys(s.placed).length, 0); assert.equal(s.lifts, 1);
  assert.equal(G.undo(s), false);
  assert.ok(G.rotateHeld(s, it.id)); assert.equal(s.rot[0], (p.rot + 1) % 4);
}

// Gợi ý: luôn dẫn tới đích, tốn giờ, và chỉ món cần nhấc khi hết đường.
{
  const s = G.newGame({ seed: 9 });
  const before = s.clock;
  for (let k = 0; k < 6 && s.phase === "play"; k++) {
    const h = G.hint(s);
    assert.equal(h.type, "put");
    assert.ok(G.place(s, h.id, h.x, h.y, h.rot).ok, "gợi ý đặt được");
  }
  assert.equal(s.phase, "done");
  const ev = s.events.find((e) => e.kind === "trip");
  assert.equal(ev.stars, 1, "dùng gợi ý thì chỉ một sao"); assert.equal(ev.speed, 0);
  assert.ok(s.clock < before + G.level(1).timeBonus - 6 * G.HINT_COST + 1);
  // Tạo thế kẹt: đặt một món vào chỗ không còn lời giải.
  let found = false;
  for (let seed = 1; seed < 40 && !found; seed++) {
    const t = G.newGame({ seed, mode: "zen" });
    for (let n = 0; n < 10 && !found; n++) { t.events.length = 0; G.nextTrip(t); }
    const pz = t.pz;
    for (const it of pz.items) {
      for (let r = 0; r < 4 && !found; r++) for (let y = 0; y < pz.rows && !found; y++) for (let x = 0; x < pz.cols && !found; x++) {
        const c = G.check(pz, {}, it.id, r, x, y);
        if (!c.ok) continue;
        if (G.solve(pz, { [it.id]: { cells: c.cells } })) continue;
        G.place(t, it.id, x, y, r);
        const h = G.hint(t);
        assert.equal(h.type, "lift"); assert.equal(h.id, it.id, "chỉ đúng món đặt sai");
        found = true;
      }
      if (found) break;
    }
  }
  assert.ok(found, "có thế kẹt để thử gợi ý nhấc món");
}

// Thong thả: đồng hồ không chạy, không cộng giờ; chạy giờ: hết giờ là hết ca.
{
  const z = G.newGame({ seed: 3, mode: "zen" });
  step(z, 200); assert.equal(z.over, false); assert.equal(z.clock, G.START_CLOCK);
  const t = G.newGame({ seed: 3 });
  step(t, G.START_CLOCK + 1);
  assert.ok(t.over); assert.ok(t.events.some((e) => e.kind === "over"));
  assert.equal(G.place(t, 0, 0, 0).ok, false, "hết ca thì không đặt được");
}

// Người chơi máy.
// Chơi khá: mỗi món mất một khoảng nghĩ tăng theo độ khó, đôi khi nhấc lại, kẹt quá thì xin gợi ý.
function bot(seed, base, grow, opts) {
  opts = opts || {};
  const s = G.newGame({ seed });
  const r = G.rng(seed * 13 + 1);
  while (!s.over && s.trip < (opts.cap || 80)) {
    const pz = s.pz;
    if (opts.idle) { step(s, 1); continue; }
    if (opts.random) {
      step(s, 0.3);
      const it = pz.items[Math.floor(r() * 6)];
      G.place(s, it.id, Math.floor(r() * pz.cols), Math.floor(r() * pz.rows), Math.floor(r() * 4));
      if (r() < 0.2) G.undo(s);
    } else {
      const think = base + grow * Math.min(pz.n, 25) * (0.7 + r() * 0.6);
      if (think > 6 && r() < 0.5) { const h = G.hint(s); if (h && h.type === "put") G.place(s, h.id, h.x, h.y, h.rot); }
      for (const it of pz.items) {
        if (s.placed[it.id] || s.over) continue;
        step(s, think);
        if (s.over) break;
        if (r() < opts.slip) { const p0 = pz.solution[it.id]; if (G.place(s, it.id, p0.x, p0.y, p0.rot).ok) { G.lift(s, it.id); step(s, 1); } }
        const p = (G.solve(pz, s.placed) || pz.solution)[it.id];
        G.place(s, it.id, p.x, p.y, p.rot);
      }
    }
    if (s.phase === "done") { s.events.length = 0; G.nextTrip(s); }
    s.events.length = 0;
  }
  return s;
}
{
  const idle = bot(1, 0, 0, { idle: true });
  assert.ok(idle.over && idle.trips === 0, "không làm gì thì hết ca mà chưa giao chuyến nào");
  let rnd = 0, rndOver = 0;
  for (let k = 1; k <= 10; k++) { const b = bot(k, 0, 0, { random: true }); rnd += b.trips; rndOver += b.over ? 1 : 0; }
  assert.equal(rndOver, 10, "bấm bừa thì hết ca");
  assert.ok(rnd / 10 < 2, "bấm bừa giao rất ít chuyến (" + (rnd / 10).toFixed(1) + ")");
  let avgTrips = 0, avgScore = 0;
  for (let k = 1; k <= 12; k++) { const b = bot(k, 1.2, 0.18, { slip: 0.08 }); assert.ok(b.over); avgTrips += b.trips; avgScore += b.score; }
  avgTrips /= 12; avgScore /= 12;
  assert.ok(avgTrips >= 6 && avgTrips <= 20, "chơi khá giao " + avgTrips.toFixed(1) + " chuyến");
  const pro = bot(5, 0.6, 0.08, { slip: 0.02 });
  assert.ok(pro.over, "chơi giỏi mấy rồi cũng tới 5 giờ");
  assert.ok(pro.trips > avgTrips, "chơi giỏi giao nhiều chuyến hơn");
  // Máy đặt mỗi món trong 0,3 giây, nhanh hơn người thật nhiều, vẫn phải hết ca vì giờ thưởng về 0.
  const flash = bot(6, 0.3, 0, { slip: 0, cap: 1000 });
  assert.ok(flash.over, "kể cả đặt cực nhanh cũng hết ca (" + flash.trips + " chuyến)");
  let bound = G.START_CLOCK; for (let n = 1; n <= 40; n++) bound += G.level(n).timeBonus ? G.level(n).timeBonus + 2 : 0;
  assert.ok(flash.trips * 1.8 <= bound + 1, "ca có giới hạn thời gian tối đa " + Math.round(bound) + " giây");
  console.log("Người chơi máy: bấm bừa " + (rnd / 10).toFixed(1) + " chuyến, chơi khá " + avgTrips.toFixed(1) + " chuyến (" + Math.round(avgScore) + " điểm), giỏi " + pro.trips + " chuyến, cực nhanh " + flash.trips + " chuyến.");
}

console.log("Sinh " + genCount + " chuyến, chậm nhất " + genMs + " ms. Thùng Xe 5 Giờ: mọi kiểm thử luật chơi đều qua.");
