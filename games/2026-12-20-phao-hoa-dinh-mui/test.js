"use strict";
// Kiểm thử luật chơi Pháo Hoa Đinh Mùi: node test.js
const assert = require("node:assert/strict");
const L = require("./game.js");
const { PICTURES } = require("./art.js");

// Tranh: đủ 5 bức, mỗi bức 16×16, mọi ký tự đều có màu trong bảng.
assert.equal(PICTURES.length, 5);
for (const p of PICTURES) {
  assert.equal(p.rows.length, 16, p.name);
  for (const row of p.rows) {
    assert.equal(row.length, 16, p.name + ": " + row);
    for (const ch of row) assert.ok(ch === "." || p.palette[ch], p.name + " thiếu màu " + ch);
  }
}

// Đường bắn của từng rãnh: đi đúng cạnh, đúng chiều, đủ n ô.
{
  const n = 4;
  assert.deepEqual(L.lineFor(n, 0), [0, 4, 8, 12]);        // trên, cột 0, bắn xuống
  assert.deepEqual(L.lineFor(n, 3), [3, 7, 11, 15]);
  assert.deepEqual(L.lineFor(n, 4), [3, 2, 1, 0]);         // phải, hàng 0, bắn sang trái
  assert.deepEqual(L.lineFor(n, 8), [15, 11, 7, 3]);       // dưới, cột 3, bắn lên
  assert.deepEqual(L.lineFor(n, 11), [12, 8, 4, 0]);       // dưới, cột 0
  assert.deepEqual(L.lineFor(n, 12), [12, 13, 14, 15]);    // trái, hàng 3, bắn sang phải
  assert.deepEqual(L.lineFor(n, 15), [0, 1, 2, 3]);        // trái, hàng 0
  const grid = [-1, -1, 2, -1, 1, 0, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1];
  assert.equal(L.targetFor(grid, n, 0), 4);  // ô (0,0) trống, gặp ô (1,0)
  assert.equal(L.targetFor(grid, n, 2), 2);
  assert.equal(L.targetFor(grid, n, 3), -1);
  assert.deepEqual([...L.exposed(grid, n)].sort((a, b) => a - b), [2, 4, 5]);
}

// Sinh màn: mỗi màu có đủ ô, tổng đạn từng màu đúng bằng số ô, ống không quá nhỏ.
for (let lv = 0; lv < L.LEVELS.length + 1; lv++) {
  for (let seed = 1; seed <= 60; seed++) {
    const s = L.newLevel(lv, seed * 31 + lv);
    const spec = L.levelSpec(lv);
    assert.equal(s.grid.length, spec.n * spec.n);
    const ammo = L.ammoByColor(s);
    for (let c = 0; c < spec.c; c++) {
      assert.ok(L.remaining(s, c) >= spec.n, "màu " + c + " quá ít ô");
      assert.equal(ammo[c], L.remaining(s, c), "đạn màu " + c + " lệch số ô");
    }
    const all = s.stacks.flat();
    assert.ok(all.every(t => t.ammo >= 1 && t.color >= 0 && t.color < spec.c));
    assert.equal(new Set(all.map(t => t.id)).size, all.length, "id ống trùng");
    // Ống trên cùng ít nhất một chồng phải bắn được ngay.
    assert.ok(s.stacks.some(st => st.length && L.exposedOf(s.grid, s.n, st[0].color) > 0), "không ống nào bắn được lúc đầu");
  }
}

// Cùng hạt giống thì cùng màn.
assert.deepEqual(L.newLevel(3, 42), L.newLevel(3, 42));

// Bắn: ống đi một vòng, chỉ bắn ô cùng màu ở đầu đường, đạn giảm, điểm tăng theo chuỗi.
function tiny() {
  return {
    level: 0, n: 2, c: 2, grid: [0, 1, 1, 1],
    stacks: [[{ id: 1, color: 0, ammo: 1, fuse: L.FUSE }], [{ id: 2, color: 1, ammo: 3, fuse: L.FUSE }], []],
    stalls: new Array(L.STALLS).fill(null), rail: [], hearts: L.HEARTS, over: false, won: false, score: 0, nextId: 2, lost: null
  };
}
{
  const s = tiny();
  assert.ok(L.launch(s, { stack: 0 }));
  assert.equal(s.rail[0].pos, 0);
  let ev = L.step(s); // sang rãnh 1: cạnh trên, cột 1, gặp ô màu 1 nên không bắn
  assert.equal(ev.length, 0);
  // Ống đứng chờ ở cổng (rãnh -1) bước vào rãnh 0 và bắn ô 0.
  const s2 = tiny();
  s2.rail.push({ id: 9, color: 0, ammo: 1, fuse: 2, pos: -1, hits: 0 });
  s2.stacks[0] = [];
  ev = L.step(s2);
  assert.equal(ev[0].type, "hit");
  assert.equal(ev[0].cell, 0);
  assert.equal(s2.grid[0], -1);
  assert.equal(ev[1].type, "empty", "hết đạn thì ống biến mất");
  assert.equal(s2.rail.length, 0);
  assert.equal(s2.score, L.pointsFor(1));
}
{
  // Ống màu 1 bắn chuỗi ba ô trong một vòng, điểm chuỗi tăng dần.
  const s = tiny();
  s.stacks[0] = [];
  L.launch(s, { stack: 1 });
  s.rail[0].pos = -1;
  const hits = [];
  for (let i = 0; i < 10; i++) for (const e of L.step(s)) if (e.type === "hit") hits.push(e);
  assert.equal(hits.length, 3);
  assert.deepEqual(hits.map(h => h.combo), [1, 2, 3]);
  assert.ok(L.pointsFor(3) > L.pointsFor(1));
}
{
  // Còn viên sau vòng đầu: về sạp, ngòi giảm 1.
  const s = tiny();
  s.grid = [1, 1, 1, 0];
  s.stacks = [[], [], []];
  s.rail.push({ id: 7, color: 0, ammo: 2, fuse: 2, pos: 7, hits: 0 });
  let ev = L.step(s);
  assert.equal(ev[0].type, "park");
  assert.equal(s.stalls[0].fuse, 1);
  assert.equal(s.hearts, L.HEARTS);
  // Bắn lại từ sạp, chạy hết vòng thứ hai mà vẫn còn viên: xịt, mất một mạng, ống về đáy chồng.
  assert.ok(L.launch(s, { stall: 0 }));
  s.rail[0].pos = 7;
  ev = L.step(s);
  assert.equal(ev[0].type, "dud");
  assert.equal(ev[0].reason, "fuse");
  assert.equal(s.hearts, L.HEARTS - 1);
  assert.equal(s.rail.length, 0);
  const back = s.stacks.flat().find(t => t.id === 7);
  assert.ok(back && back.fuse === L.FUSE && back.ammo === 2, "ống xịt quay về chồng với ngòi mới");
  assert.deepEqual(L.ammoByColor(s), [2, 0]);
}
{
  // Hết sạp: xịt dù còn ngòi. Mất mạng cuối cùng thì thua và không bắn được nữa.
  const s = tiny();
  s.grid = [1, 1, 1, 0];
  s.stacks = [[], [], []];
  s.hearts = 1;
  s.stalls = [1, 2, 3, 4, 5].map(id => ({ id: 100 + id, color: 1, ammo: 1, fuse: 1 }));
  s.rail.push({ id: 7, color: 0, ammo: 2, fuse: 2, pos: 7, hits: 0 });
  const ev = L.step(s);
  assert.equal(ev[0].type, "dud");
  assert.equal(ev[0].reason, "full");
  assert.equal(ev[1].type, "lose");
  assert.ok(s.over);
  assert.deepEqual(s.lost, { color: 0, ammo: 2, reason: "full" });
  assert.equal(L.launch(s, { stall: 0 }), false, "thua rồi không bắn được nữa");
}
{
  // Dây đèn chỉ giữ tối đa RAIL_MAX ống, ống sau xếp hàng chờ ở cổng.
  const s = L.newLevel(0, 7);
  let launched = 0;
  for (let i = 0; i < 10; i++) {
    const st = s.stacks.findIndex(x => x.length);
    if (st >= 0 && L.launch(s, { stack: st })) launched++;
  }
  assert.equal(launched, L.RAIL_MAX);
  assert.deepEqual(s.rail.map(t => t.pos), [0, -2, -4]);
}
{
  // Bóc hết giấy là thắng, có thưởng theo số sạp trống.
  const s = tiny();
  s.grid = [0, -1, -1, -1];
  s.stacks = [[], [], []];
  s.rail.push({ id: 3, color: 0, ammo: 1, fuse: 2, pos: -1, hits: 0 });
  const ev = L.step(s);
  const win = ev.find(e => e.type === "win");
  assert.ok(win && s.won);
  assert.equal(win.emptyStalls, L.STALLS);
  assert.equal(win.bonus, 100 + 50 * L.STALLS);
}
{
  // Số sạp giảm dần theo bức, mạng truyền sang bức sau.
  assert.equal(L.newLevel(0, 1).stalls.length, 5);
  assert.ok(L.newLevel(L.LEVELS.length - 1, 1).stalls.length < 5);
  assert.equal(L.newLevel(2, 1, 2).hearts, 2);
}

// Người chơi máy tham lam: chọn ống trúng nhiều nhất, ưu tiên ống bắn hết được.
// Bức đầu phải luôn thắng, các bức sau khó dần.
function greedy(level, seed) {
  const s = L.newLevel(level, seed);
  for (let guard = 0; guard < 30000 && !s.over && !s.won; guard++) {
    if (!L.railFull(s)) {
      let best = null, bv = 0;
      const consider = (t, from, stall) => {
        const v = Math.min(t.ammo, L.exposedOf(s.grid, s.n, t.color));
        const score = v > 0 ? v + (stall ? 0.5 : 0) + (v >= t.ammo ? 3 : 0) : 0;
        if (score > bv) { bv = score; best = from; }
      };
      s.stacks.forEach((st, i) => { if (st.length) consider(st[0], { stack: i }, false); });
      s.stalls.forEach((t, i) => { if (t) consider(t, { stall: i }, true); });
      if (!best && !s.rail.length) { const i = s.stacks.findIndex(st => st.length); best = i >= 0 ? { stack: i } : { stall: s.stalls.findIndex(Boolean) }; }
      if (best) L.launch(s, best);
    }
    L.step(s);
  }
  return s.won;
}
const rates = [];
for (let lv = 0; lv < L.LEVELS.length; lv++) {
  let w = 0;
  const N = 100;
  for (let i = 1; i <= N; i++) if (greedy(lv, 1000 + i * 17)) w++;
  rates.push(w / N);
}
assert.equal(rates[0], 1, "bức 1 phải luôn thắng được");
assert.ok(rates[1] >= 0.98 && rates[2] >= 0.95, "bức 2–3 gần như luôn thắng được");
assert.ok(rates[rates.length - 1] < rates[0], "bức cuối phải khó hơn bức đầu");
assert.ok(rates[rates.length - 1] >= 0.3, "bức khó nhất vẫn phải thắng được");
console.log("Tỉ lệ thắng của người chơi tham lam theo bức:", rates.map(r => Math.round(r * 100) + "%").join(" "));
console.log("Tất cả kiểm thử đều qua.");
