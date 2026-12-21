"use strict";
// Kiểm thử luật chơi Bến Đò Chợ Nổi: node test.js
const assert = require("node:assert/strict");
const G = require("./game.js");

const DT = 1 / 60;
function step(s, sec) { for (let t = 0; t < sec; t += DT) { G.update(s, DT); if (s.over) break; } }
function clear(s) { s.banks[0].fill(null); s.banks[1].fill(null); s.cargo = []; s.events.length = 0; s.spawnTimer = 999; }
function put(s, side, slot, o) {
  const it = Object.assign({ id: 500 + side * 10 + slot, kind: 0, size: 1, side, slot, ret: false, makesReturn: false,
    born: s.t, deadline: s.t + 20, life: 20, onBoat: false, reserved: false, bornArrival: -9 }, o || {});
  s.banks[side][slot] = it;
  return it;
}
function setLimit(s, n) {
  // Đặt pha nước sao cho giới hạn chở đúng bằng n (giữ ở đó bằng cách không cho thời gian trôi nhiều).
  for (let ph = 0; ph < 6.3; ph += 0.01) { s.tide = ph; if (G.limit(s) === n) return; }
  throw new Error("không đặt được mực nước " + n);
}
function cross(s) { const ev = G.depart(s); assert.equal(ev.kind, "depart"); step(s, s.boat.dur + 0.05); return ev; }

// Mực nước: bốn vùng theo đúng thứ tự, nước cạn hẳn chỉ có từ con nước 4.
{
  assert.equal(G.limitAt(0.9, false), 3);
  assert.equal(G.limitAt(0.6, false), 2);
  assert.equal(G.limitAt(0.2, false), 1);
  assert.equal(G.limitAt(0.02, false), 1, "chưa tới con nước 4 thì không cạn hẳn");
  assert.equal(G.limitAt(0.02, true), 0);
  assert.ok(!G.params(2).dry && G.params(3).dry);
  const s = G.newGame(1);
  assert.equal(G.limit(s), 2, "mở màn ở mức nước lưng");
  assert.ok(G.rising(s), "mở màn nước đang lên");
  // nước đi hết một chu kỳ thì quay về
  const h0 = G.tideHeight(s); clear(s); step(s, G.params(0).period);
  assert.ok(Math.abs(G.tideHeight(s) - h0) < 0.02);
  // dự báo chờ nước
  setLimit(s, 1);
  const w = G.waitFor(s, 3);
  assert.ok(w > 0 && w < G.params(0).period);
  step(s, w + 0.06);
  assert.equal(G.limit(s), 3, "dự báo đúng lúc nước lên 3");
}

// Ván mới: một đơn rau ở bến có đò, có dấu chở về, hạn rộng.
{
  const s = G.newGame(2);
  assert.equal(s.lives, 3); assert.equal(s.side, 0);
  const first = s.banks[0].filter(Boolean);
  assert.equal(first.length, 1); assert.ok(first[0].makesReturn); assert.ok(first[0].life >= 25);
  assert.equal(s.banks[1].filter(Boolean).length, 0);
}

// Xếp lên đò, dỡ xuống, hết chỗ, quá tải theo nước, mắc cạn.
{
  const s = G.newGame(3); clear(s);
  const a = put(s, 0, 0), b = put(s, 0, 1, { size: 2 }), c = put(s, 0, 2);
  assert.equal(G.tap(s, 0, 0).kind, "load");
  assert.equal(G.tap(s, 0, 1).kind, "load");
  assert.equal(G.load(s), 3);
  assert.equal(G.tap(s, 0, 2).kind, "full", "đò 3 ô đã đầy");
  assert.ok(!c.onBoat);
  assert.equal(G.tap(s, 0, 0).kind, "unload", "chạm lại chỗ cũ để dỡ xuống");
  assert.ok(!a.onBoat); assert.equal(G.load(s), 2);
  assert.equal(G.unloadSeat(s, 0).kind, "unload");
  assert.ok(!b.onBoat); assert.equal(G.load(s), 0);
  G.tap(s, 0, 1); G.tap(s, 0, 0);
  setLimit(s, 2);
  const h = G.depart(s);
  assert.equal(h.kind, "heavy"); assert.equal(h.lim, 2); assert.ok(!s.boat.moving, "quá tải thì đò không đi");
  s.level = 3; s.tide = -Math.PI / 2; // nước cạn hẳn
  assert.equal(G.limit(s), 0);
  assert.equal(G.depart(s).kind, "stuck");
  G.tap(s, 0, 0);                     // dỡ bớt cũng không đi được khi cạn hẳn
  assert.equal(G.depart(s).kind, "stuck");
  s.level = 0; setLimit(s, 2);
  assert.equal(G.depart(s).kind, "depart");
  assert.ok(s.boat.moving);
  assert.equal(s.banks[0][1], null, "hàng rời bến thì chỗ dưới bến trống");
  assert.equal(G.tap(s, 0, 0), null, "không chạm được bờ vừa rời");
  assert.equal(G.depart(s), null, "đang chạy thì không bấm đi lần nữa");
}

// Giao hàng, điểm, đơn chở về, Hai chiều, đò đầy, chuỗi.
{
  const s = G.newGame(4); clear(s); setLimit(s, 3);
  put(s, 0, 0, { makesReturn: true, deadline: s.t + 40, life: 40 });
  put(s, 0, 1, { size: 2, deadline: s.t + 40, life: 40 });
  G.tap(s, 0, 0); G.tap(s, 0, 1);
  cross(s); s.tide = Math.PI / 2; // giữ nước lớn
  assert.equal(s.side, 1);
  const arr = s.events.find((e) => e.kind === "arrive");
  assert.ok(arr); assert.ok(arr.full); assert.equal(arr.mult, 1); assert.equal(s.chain, 1);
  // 1 ô + sớm = 15, 2 ô + sớm = 25, đò đầy +15
  assert.equal(arr.total, 15 + 25 + G.FULL_BOAT);
  assert.equal(s.score, arr.total);
  assert.equal(s.delivered, 2);
  const ret = s.banks[1].find((x) => x && x.ret);
  assert.ok(ret, "giao xong đơn có dấu ↩ thì bờ bên kia hiện đơn chở về");
  assert.ok(s.events.some((e) => e.kind === "return"));
  s.events.length = 0;
  G.tap(s, 1, ret.slot);
  cross(s); s.tide = Math.PI / 2;
  const arr2 = s.events.find((e) => e.kind === "arrive");
  const d = arr2.items[0];
  assert.ok(d.two, "chở về ngay chuyến sau là Hai chiều");
  assert.equal(arr2.mult, 2, "chuyến có hàng thứ hai: chuỗi ×2");
  assert.equal(d.points, (G.POINT * 2 + G.EARLY) * 2 + G.TWO_WAY);
  assert.equal(s.twoWays, 1); assert.equal(s.returnsDone, 1);
  // chuyến trống thì mất chuỗi
  s.events.length = 0;
  cross(s);
  assert.equal(s.chain, 0); assert.equal(s.emptyTrips, 1);
  const e3 = s.events.find((e) => e.kind === "arrive");
  assert.ok(e3.empty); assert.equal(e3.total, 0);
}

// Chở về trễ một chuyến thì vẫn ×2 nhưng không Hai chiều; chuỗi tối đa ×5.
{
  const s = G.newGame(5); clear(s); setLimit(s, 3);
  put(s, 0, 0, { makesReturn: true, deadline: 999, life: 999 });
  G.tap(s, 0, 0); cross(s);
  cross(s); // về bến Chợ, đò trống
  cross(s); // sang Cồn lần nữa
  const ret = s.banks[1].find((x) => x && x.ret);
  s.events.length = 0;
  G.tap(s, 1, ret.slot); cross(s);
  const d = s.events.find((e) => e.kind === "arrive").items[0];
  assert.ok(!d.two);
  s.chain = 9; s.events.length = 0;
  put(s, 0, 3, { deadline: 999, life: 999 }); s.tide = Math.PI / 2;
  G.tap(s, 0, 3); cross(s);
  assert.equal(s.events.find((e) => e.kind === "arrive").mult, 5);
}

// Hẹn đón: chạm hàng bờ bên kia, đò cập là tự xếp lên nếu còn chỗ.
{
  const s = G.newGame(6); clear(s); setLimit(s, 3);
  const far = put(s, 1, 2, { deadline: 999, life: 999 });
  const far2 = put(s, 1, 3, { size: 2, deadline: 999, life: 999 });
  const far3 = put(s, 1, 4, { deadline: 999, life: 999 });
  assert.equal(G.tap(s, 1, 2).kind, "reserve");
  assert.equal(G.tap(s, 1, 2).kind, "unreserve");
  G.tap(s, 1, 2);
  G.depart(s);
  assert.equal(G.tap(s, 1, 3).kind, "reserve", "đang chạy vẫn hẹn được bờ sắp tới");
  G.tap(s, 1, 4);
  step(s, s.boat.dur + 0.05);
  assert.ok(far.onBoat && far2.onBoat, "hai món hẹn đầu tự lên đò");
  assert.ok(!far3.onBoat && !far3.reserved, "món hẹn thứ ba không còn chỗ thì bỏ hẹn");
  assert.equal(G.load(s), 3);
}

// Hết hạn: mất nón, đứt chuỗi; hàng đang trên đò chạy thì không trễ; hết 3 nón là thua.
{
  const s = G.newGame(7); clear(s); setLimit(s, 3);
  s.chain = 3;
  put(s, 1, 0, { deadline: s.t + 0.5, life: 10 });
  step(s, 0.6);
  assert.equal(s.lives, 2); assert.equal(s.chain, 0); assert.equal(s.late, 1);
  assert.ok(s.events.some((e) => e.kind === "late"));
  // trên đò lúc đậu vẫn tính hạn
  const onb = put(s, 0, 0, { deadline: s.t + 0.3, life: 10 });
  G.tap(s, 0, 0); assert.ok(onb.onBoat);
  step(s, 0.4);
  assert.equal(s.lives, 1); assert.equal(G.load(s), 0, "hàng trễ trên đò đậu bị bỏ xuống");
  // nhưng đã rời bến thì kịp
  put(s, 0, 1, { deadline: s.t + 0.3, life: 10 });
  G.tap(s, 0, 1); G.depart(s);
  step(s, s.boat.dur + 0.05);
  assert.equal(s.lives, 1, "hàng trên đò đang chạy không trễ");
  assert.equal(s.delivered, 1);
  put(s, 0, 2, { deadline: s.t + 0.1, life: 10 });
  step(s, 0.2);
  assert.ok(s.over); assert.equal(s.lives, 0);
  assert.equal(s.events.at(-1).kind, "over");
  assert.equal(G.tap(s, 0, 0), null); assert.equal(G.depart(s), null);
}

// Lên con nước: 8 đơn một con nước, cứ hai con nước trả một nón (tối đa 3).
{
  const s = G.newGame(8); clear(s); s.lives = 1; setLimit(s, 3);
  let lv = [];
  for (let k = 0; k < 16; k++) {
    put(s, s.side, 0, { deadline: 999, life: 999 });
    G.tap(s, s.side, 0); s.tide = Math.PI / 2;
    cross(s);
    lv = lv.concat(s.events.filter((e) => e.kind === "level")); s.events.length = 0;
  }
  assert.equal(s.level, 2); assert.equal(lv.length, 2);
  assert.ok(!lv[0].life && lv[1].life); assert.equal(s.lives, 2);
}

// Đơn chở về đợi chỗ khi bờ đầy.
{
  const s = G.newGame(9); clear(s); setLimit(s, 3);
  for (let i = 0; i < 5; i++) put(s, 1, i, { deadline: 999, life: 999, id: 700 + i });
  put(s, 0, 0, { makesReturn: true, deadline: 999, life: 999 });
  G.tap(s, 0, 0); cross(s);
  assert.equal(s.pendingReturns.length, 1);
  G.tap(s, 1, 4); G.depart(s);
  step(s, 0.05);
  assert.equal(s.pendingReturns.length, 0, "có chỗ trống thì đơn chở về hiện ra");
  assert.ok(s.banks[1][4].ret);
}

// Độ khó tăng theo con nước, có sàn, và hạn tối thiểu luôn đủ để đò quay về đón.
{
  let prev = G.params(0);
  for (let l = 1; l < 40; l++) {
    const p = G.params(l);
    assert.ok(p.period <= prev.period && p.interval <= prev.interval && p.life <= prev.life);
    assert.ok(p.retChance >= prev.retChance && p.bigChance >= prev.bigChance);
    prev = p;
  }
  for (let l = 0; l < 40; l++) {
    const p = G.params(l);
    const worst = 2 * (G.CROSS + G.CROSS_PER * G.BOAT_CAP) + p.period * 0.5;
    assert.ok(p.life >= worst + 3 - 1e-9, "con nước " + l + ": hạn đủ cho đò quay về và đợi nước");
  }
  assert.ok(G.params(0).interval > 3 && G.params(40).interval >= 1.2);
  assert.ok(G.params(0).bigChance === 0 && G.params(1).bigChance > 0, "thùng 2 ô từ con nước 2");
  // sinh đơn không bao giờ quá 5 chỗ mỗi bờ, và mọi đơn đều có hạn ≥ sàn
  for (let seed = 1; seed <= 20; seed++) {
    const s = G.newGame(seed); s.lives = 99999; s.level = seed % 12;
    for (let t = 0; t < 120; t += DT) {
      G.update(s, DT);
      for (const e of s.events) if (e.kind === "spawn") assert.ok(e.item.life >= G.params(s.level).floor * 0.9 - 1e-9);
      s.events.length = 0;
      assert.ok(s.banks[0].length === G.SLOTS && s.banks[1].length === G.SLOTS);
    }
  }
}

// Người chơi máy.
function bot(seed, o) {
  const s = G.newGame(seed), r = G.rng(seed * 13 + 7);
  let next = 0;
  while (!s.over && s.t < 900) {
    G.update(s, DT); s.events.length = 0;
    if (s.t < next) continue;
    next = s.t + o.rt * (0.7 + r() * 0.6);
    if (o.random) {
      if (r() < 0.25) G.depart(s); else G.tap(s, r() < 0.5 ? 0 : 1, Math.floor(r() * G.SLOTS));
      continue;
    }
    if (s.boat.moving) {
      if (o.reserve) {
        const dest = s.boat.to;
        const used = s.banks[dest].filter((x) => x && x.reserved).reduce((n, x) => n + x.size, 0);
        const c = s.banks[dest].filter((x) => x && !x.reserved).sort((a, b) => a.deadline - b.deadline).find((x) => used + x.size <= G.BOAT_CAP);
        if (c) G.tap(s, dest, c.slot);
      }
      continue;
    }
    const lim = G.limit(s), ld = G.load(s);
    if (ld > lim && lim > 0) { G.unloadSeat(s, s.cargo.length - 1); continue; }
    const cand = s.banks[s.side].filter((x) => x && !x.onBoat).sort((a, b) => a.deadline - b.deadline);
    let cap = lim;
    if (o.wait && lim < 3 && cand.length) {
      const w = G.waitFor(s, 3), slack = cand[0].deadline - s.t;
      const other = s.banks[1 - s.side].filter((x) => x && !x.onBoat).map((x) => x.deadline - s.t);
      if (w < 1.6 && slack > w + 2 && (other.length ? Math.min(...other) : 99) > w + 4) cap = 3;
    }
    const c = cand.find((x) => ld + x.size <= cap && ld + x.size <= G.BOAT_CAP);
    if (c) { G.tap(s, s.side, c.slot); continue; }
    if (lim === 0 || ld > lim) continue;
    if (ld > 0 && cap > lim && cand.some((x) => ld + x.size <= G.BOAT_CAP)) continue; // đợi nước lên chở thêm
    if (ld > 0) { G.depart(s); continue; }
    if (!cand.length && s.banks[1 - s.side].some((x) => x && !x.onBoat)) G.depart(s);
  }
  return s;
}
{
  const idle = G.newGame(11);
  step(idle, 120);
  assert.ok(idle.over && idle.t < 60, "không làm gì thì thua trong 1 phút (" + idle.t.toFixed(0) + " giây)");
  let randT = 0, avgT = 0, avgD = 0, goodT = 0, goodS = 0, avgS = 0, maxLevel = 0;
  const N = 16;
  for (let k = 1; k <= N; k++) {
    const r = bot(k, { random: true, rt: 0.3 });
    randT += r.t;
    const a = bot(k, { rt: 0.45 });
    avgT += a.t; avgD += a.delivered; avgS += a.score; maxLevel = Math.max(maxLevel, a.level);
    const g = bot(k, { rt: 0.3, reserve: true, wait: true });
    goodT += g.t; goodS += g.score;
  }
  randT /= N; avgT /= N; avgD /= N; goodT /= N; goodS /= N; avgS /= N;
  assert.ok(randT < 80, "bấm bừa thua nhanh, trung bình " + randT.toFixed(0) + " giây");
  assert.ok(avgT > 60 && avgT < 240, "người chơi trung bình chơi " + avgT.toFixed(0) + " giây");
  assert.ok(avgD >= 25, "người chơi trung bình giao " + avgD.toFixed(0) + " đơn");
  assert.ok(maxLevel >= 4, "người chơi trung bình gặp được nước cạn hẳn");
  assert.ok(goodS > avgS, "biết hẹn đón và đợi nước thì điểm cao hơn");
  // Gần như hoàn hảo (phản xạ 0,05 giây) cũng không trụ vô tận.
  for (let k = 1; k <= 4; k++) {
    const p = bot(k, { rt: 0.05, reserve: true, wait: true });
    assert.ok(p.over && p.t < 600, "người chơi máy cực giỏi rồi cũng tan chợ (" + p.t.toFixed(0) + " giây)");
  }
  console.log("Người chơi máy: không làm gì " + idle.t.toFixed(0) + " giây, bấm bừa " + randT.toFixed(0) + " giây, trung bình " +
    avgT.toFixed(0) + " giây và " + avgD.toFixed(0) + " đơn (" + avgS.toFixed(0) + " điểm), biết hẹn đón và đợi nước " +
    goodT.toFixed(0) + " giây (" + goodS.toFixed(0) + " điểm).");
}

console.log("Bến Đò Chợ Nổi: mọi kiểm thử luật chơi đều qua.");
