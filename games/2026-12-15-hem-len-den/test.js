"use strict";
// Kiểm thử luật chơi Hẻm Lên Đèn: node test.js
const assert = require("node:assert/strict");
const G = require("./game.js");

const DT = 1 / 60;
function step(s, sec) { for (let t = 0; t < sec; t += DT) { G.update(s, DT); if (s.over) break; } }

// Một hẻm dựng tay 5×4 để kiểm tra tia, cửa sổ và bước đi.
//   hàng 0:  W  W  P  W  N      (P ô 2 là nhà, N là cửa sổ)
//   hàng 1:  W  L  P  P  O      (L đèn ở ô 6)
//   hàng 2:  W  W  W  P  L2     (L2 đèn ở ô 14)
//   hàng 3:  W  W  W  P  W      (ô 18 đầu hẻm)
function handMade() {
  const { WALL: W, PATH: P, OPEN: O, LAMP: L, WIN: N } = G;
  const lv = {
    n: 0, cols: 5, rows: 4, pickup: -1,
    grid: [W, W, P, W, N, W, L, P, P, O, W, W, W, P, L, W, W, W, P, W],
    path: [18, 13, 8, 7, 2], lamps: [6, 14],
  };
  return G.index(lv);
}
function withLevel(lv) {
  const s = G.newGame(1);
  s.lv = lv; s.dirs = lv.lamps.map(() => -1); s.gauge = lv.windows.map(() => 0); s.woken = lv.windows.map(() => false);
  s.walker = { i: 0, prog: 0, moving: false, hes: 0, dark: false };
  s.phase = "walk"; s.alley = { stumbles: 0, wakes: 0 }; s.lit = G.computeLit(s); s.events.length = 0;
  return s;
}

// Tia: tối đa 3 ô, dừng trước tường, rọi trúng cửa sổ rồi dừng, ra mép thì dừng.
{
  const lv = handMade();
  assert.deepEqual(G.ray(lv, 6, 1), [7, 8, 9], "đèn ô 6 rọi phải 3 ô");
  assert.deepEqual(G.ray(lv, 6, 0), [], "rọi lên vào tường thì không sáng ô nào");
  assert.deepEqual(G.ray(lv, 14, 3), [13], "đèn ô 14 rọi trái một ô lối rồi gặp tường");
  assert.deepEqual(G.ray(lv, 14, 0), [9, 4], "rọi lên qua sân trống tới cửa sổ");
  assert.deepEqual(G.ray(lv, 9, 0), [4], "cửa sổ bị rọi và chặn tia");
  assert.deepEqual(G.ray(lv, 2, 0), [], "ra mép thì dừng");
  assert.deepEqual(lv.useful[0], [1], "đèn ô 6 chỉ có hướng phải rọi trúng lối");
  assert.deepEqual(lv.windows, [4]);
  // Tia chỉ rọi đầu hẻm (luôn sáng sẵn) thì không tính là hướng dùng được.
  const v = handMade(); v.grid[19] = G.LAMP; v.lamps.push(19); G.index(v);
  assert.deepEqual(G.ray(v, 19, 3), [18]);
  assert.deepEqual(v.useful[2], []);
}

// Chạm xoay: tắt → các hướng dùng được → tắt. Vuốt chọn thẳng hướng, vuốt lại thì tắt.
{
  const lv = handMade(); lv.useful[0] = [1, 2];
  const s = withLevel(lv);
  assert.equal(G.turn(s, 0).dir, 1);
  assert.equal(G.turn(s, 0).dir, 2);
  assert.equal(G.turn(s, 0).dir, -1);
  assert.equal(G.aim(s, 0, 1).dir, 1);
  assert.equal(G.aim(s, 0, 1).dir, -1, "vuốt lại hướng đang bật thì tắt");
  assert.equal(G.aim(s, 0, 0), null, "hướng không rọi lối thì bỏ qua");
  assert.equal(s.events.at(-1).kind, "nope");
  assert.equal(G.turn(s, 5), null, "không có đèn số 6");
  assert.equal(G.off(s, 0), null, "đèn đang tắt");
}

// Bước đi: ô kế sáng thì bé bước và được điểm; ô kế tối thì bé sợ, đầy vòng sợ thì vấp, mất lượt.
{
  const s = withLevel(handMade());
  const p = s.p;
  step(s, 0.1);
  assert.equal(s.walker.i, 0, "ô 13 tối nên bé đứng lại");
  assert.ok(s.walker.hes > 0 && s.events.some((e) => e.kind === "hesitate"));
  step(s, p.hes - 0.05);
  assert.equal(s.lives, 2, "vấp vì tối, mất một lượt");
  assert.equal(s.alley.stumbles, 1);
  while (s.walker.i < 1) G.update(s, DT);
  assert.equal(s.score, 0, "bước vào ô tối không có điểm");
  // Đang sợ mà kịp bật đèn thì bé đi tiếp, không mất lượt.
  step(s, p.hes * 0.5);
  assert.ok(!s.walker.moving && s.walker.hes > 0);
  G.aim(s, 0, 1);
  step(s, 0.05);
  assert.ok(s.walker.moving && s.lives === 2, "kịp rọi thì bé hết sợ");
  step(s, p.step);
  assert.equal(s.walker.i, 2); assert.equal(s.score, G.POINTS.step);
}

// Cửa sổ: rọi liên tục quá ngưỡng thì hàng xóm thức (mất lượt, chỉ một lần); rọi chốc lát rồi tắt thì không sao.
{
  const lv = handMade();
  // thêm đèn ở ô 9 (sân trống) rọi lên trúng cửa sổ, để thử
  lv.grid[9] = G.LAMP; lv.lamps.push(9); G.index(lv); lv.useful[2] = [0];
  const s = withLevel(lv); s.phase = "ready"; s.readyT = Infinity;
  s.p = Object.assign({}, s.p, { hes: 1e9 }); // để bé đứng yên, chỉ thử cửa sổ
  G.aim(s, 2, 0);
  assert.ok(G.unsafe(s, 2, 0));
  step(s, s.p.wake * 0.5);
  G.off(s, 2);
  step(s, 1);
  assert.equal(s.gauge[0], 0, "hết rọi thì vòng thức tụt về 0");
  assert.equal(s.lives, 3);
  G.aim(s, 2, 0);
  step(s, s.p.wake + 0.05);
  assert.equal(s.lives, 2); assert.ok(s.woken[0]); assert.equal(s.alley.wakes, 1);
  step(s, 3);
  assert.equal(s.wakes, 1, "đã thức rồi thì không phạt thêm");
  assert.ok(!G.unsafe(s, 2, 0), "cửa sổ đã thức thì không còn nguy");
}

// Pin: đèn bật thì hao theo số đèn × thời gian; hết pin là hết đêm; đèn tắt thì không hao.
{
  const s = withLevel(handMade()); s.phase = "ready"; s.readyT = Infinity;
  const b0 = s.battery;
  step(s, 2);
  assert.equal(s.battery, b0, "không bật đèn thì không hao pin");
  s.phase = "ready"; G.aim(s, 0, 1); G.aim(s, 1, 3);
  s.walker.i = 0; s.walker.moving = false;
  G.update(s, 1);
  assert.ok(Math.abs(b0 - s.battery - 2 * G.DRAIN) < 1e-6, "hai đèn hao gấp đôi");
  s.battery = 0.5;
  G.update(s, 1);
  assert.ok(s.over); assert.equal(s.reason, "battery"); assert.equal(G.lampsOn(s), 0);
}

// Về tới nhà: tính sao, điểm, chuỗi ba sao, nạp pin, thêm lượt sau 3 hẻm ba sao; đèn tự tắt.
{
  const s = G.newGame(5);
  s.lives = 2; s.battery = 50;
  for (let k = 1; k <= 3; k++) {
    s.walker.i = s.lv.path.length - 2; s.walker.moving = true; s.walker.prog = 0.999; s.phase = "walk";
    s.events.length = 0;
    G.update(s, 0.05);
    const ev = s.events.find((e) => e.kind === "arrive");
    assert.ok(ev, "về tới nhà");
    assert.equal(ev.stars, 3); assert.equal(ev.mult, k); assert.equal(ev.bonus, 150 * k);
    assert.equal(s.phase, "home"); assert.equal(G.lampsOn(s), 0);
    if (k === 3) { assert.ok(ev.life); assert.equal(s.lives, 3); }
    G.skip(s); step(s, 0.3);
    assert.equal(s.phase, "ready"); assert.equal(s.n, k, "sang hẻm kế");
  }
  assert.ok(s.battery <= G.MAX_BATTERY);
  // Hẻm có vấp: hai sao, đứt chuỗi.
  s.alley.stumbles = 1;
  s.walker.i = s.lv.path.length - 2; s.walker.moving = true; s.walker.prog = 0.999; s.phase = "walk"; s.events.length = 0;
  G.update(s, 0.05);
  const ev = s.events.find((e) => e.kind === "arrive");
  assert.equal(ev.stars, 2); assert.equal(s.streak, 0); assert.equal(ev.bonus, 100);
}

// Cục pin trên lối: bước qua thì nạp thêm, chỉ một lần.
{
  const lv = handMade(); lv.pickup = 13;
  const s = withLevel(lv); s.battery = 40;
  // không bật đèn nào: bé vấp qua ô 13 tối nhưng vẫn nhặt được pin
  step(s, s.p.hes + s.p.step + 0.1);
  assert.ok(s.events.some((e) => e.kind === "pickup"));
  assert.equal(s.battery, 40 + G.PICKUP);
  step(s, 3);
  assert.equal(s.events.filter((e) => e.kind === "pickup").length, 1);
}

// Hẻm sinh tự động: lối liền mạch từ đáy lên đỉnh, không tự chạm, mọi ô có tia an toàn,
// đèn không quá 9, hẻm đầu không có cửa sổ, càng về sau càng nhiều cửa sổ.
{
  const winsAt = {};
  for (let n = 0; n < 24; n++) {
    const r = G.rng(1000 + n);
    winsAt[n] = 0;
    for (let k = 0; k < 25; k++) {
      const lv = G.generate(r, n);
      assert.ok(lv, "luôn sinh được hẻm");
      const { cols, rows, path } = lv;
      assert.equal(rows, G.params(n).rows);
      assert.equal(Math.floor(path[0] / cols), rows - 1, "đầu hẻm ở hàng dưới cùng");
      assert.equal(Math.floor(path.at(-1) / cols), 0, "nhà ở hàng trên cùng");
      const idx = new Map(path.map((c, i) => [c, i]));
      for (let i = 0; i < path.length; i++) {
        const a = path[i];
        assert.equal(lv.grid[a], G.PATH);
        for (const [dx, dy] of G.DIRS) {
          const x = a % cols + dx, y = Math.floor(a / cols) + dy;
          if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
          const j = idx.get(y * cols + x);
          if (j != null) assert.equal(Math.abs(j - i), 1, "lối không tự chạm");
        }
        if (i) { const b = path[i - 1]; assert.equal(Math.abs(a % cols - b % cols) + Math.abs(Math.floor(a / cols) - Math.floor(b / cols)), 1, "lối liền mạch"); }
      }
      const cov = G.safeCover(lv);
      for (const c of path.slice(1, -1)) assert.ok(cov.has(c), "hẻm " + n + ": ô " + c + " không có tia an toàn");
      assert.ok(lv.lamps.length >= 2 && lv.lamps.length <= G.MAX_LAMPS);
      lv.useful.forEach((u) => assert.ok(u.length >= 1, "đèn nào cũng rọi được lối"));
      if (n === 0) assert.equal(lv.windows.length, 0);
      winsAt[n] += lv.windows.length;
    }
  }
  assert.ok(winsAt[12] > winsAt[2] && winsAt[20] > winsAt[4], "cửa sổ nhiều dần");
}

// Độ khó tăng theo số hẻm và có sàn.
{
  let prev = G.params(0);
  for (let n = 1; n < 80; n++) {
    const p = G.params(n);
    assert.ok(p.step <= prev.step && p.hes <= prev.hes && p.wake <= prev.wake && p.refill <= prev.refill && p.rows >= prev.rows && p.windows >= prev.windows);
    prev = p;
  }
  const z = G.params(200);
  assert.ok(z.step >= 0.42 && z.hes >= 0.7 && z.wake >= 0.55 && z.refill >= 4 && z.rows <= 10);
}

// Người chơi máy.
function plan(s, look) {
  const lv = s.lv, w = s.walker, need = [];
  for (let k = 1; k <= look; k++) { const i = w.i + k; if (i < lv.path.length - 1) need.push(lv.path[i]); }
  const want = lv.lamps.map(() => -1);
  const covered = (c) => want.some((d, i) => d >= 0 && lv.rays[i][d].includes(c));
  for (const c of need) {
    if (covered(c)) continue;
    let best = null, bs = -1;
    lv.lamps.forEach((_, i) => {
      if (want[i] >= 0) return;
      for (const d of lv.useful[i]) {
        const r = lv.rays[i][d];
        if (!r.includes(c) || G.unsafe(s, i, d)) continue;
        const sc = r.filter((x) => need.includes(x)).length + (s.dirs[i] === d ? 0.5 : 0);
        if (sc > bs) { bs = sc; best = [i, d]; }
      }
    });
    if (best) want[best[0]] = best[1];
  }
  return want;
}
function bot(seed, o) {
  const s = G.newGame(seed), r = G.rng(seed * 31 + 7);
  let next = 0;
  while (!s.over && s.t < 900) {
    G.update(s, DT); s.events.length = 0;
    if (s.t < next) continue;
    next = s.t + o.rt * (0.7 + 0.6 * r());
    if (o.random) { G.turn(s, Math.floor(r() * s.dirs.length)); s.events.length = 0; continue; }
    if (o.waste) {
      s.lv.lamps.forEach((_, i) => { if (s.dirs[i] < 0) { const d = s.lv.useful[i].find((d) => !G.unsafe(s, i, d)); if (d != null) G.aim(s, i, d); } });
      s.events.length = 0; continue;
    }
    const want = plan(s, o.look || 2);
    // Mỗi lần phản xạ chỉ một thao tác: bật hoặc đổi đèn cần cho ô kế trước, rồi mới tắt đèn thừa.
    let act = -1;
    want.forEach((d, i) => { if (act < 0 && d >= 0 && s.dirs[i] !== d) act = i; });
    if (act < 0) want.forEach((d, i) => { if (act < 0 && d < 0 && s.dirs[i] >= 0) act = i; });
    if (act >= 0) {
      const d = want[act];
      if (o.tap) G.turn(s, act); else if (d < 0) G.off(s, act); else G.aim(s, act, d);
    }
    s.events.length = 0;
  }
  return s;
}
{
  const idle = G.newGame(9);
  step(idle, 30);
  assert.ok(!idle.over && idle.phase === "ready", "hẻm đầu: không bật đèn thì bé đứng đợi, không mất gì");
  // Bật một đèn không rọi ô kế tiếp: bé vẫn đứng đợi, không bị vấp oan.
  const lv0 = idle.lv, first = lv0.path[1];
  const wrong = lv0.lamps.findIndex((_, i) => lv0.useful[i].length && !lv0.useful[i].some((d) => lv0.rays[i][d].includes(first)));
  if (wrong >= 0) { G.turn(idle, wrong); step(idle, 3); assert.equal(idle.phase, "ready"); assert.equal(idle.lives, 3); G.off(idle, wrong); }
  const right = lv0.lamps.findIndex((_, i) => lv0.useful[i].some((d) => lv0.rays[i][d].includes(first)));
  const rd = lv0.useful[right].find((d) => lv0.rays[right][d].includes(first));
  G.aim(idle, right, rd); step(idle, 0.05);
  assert.equal(idle.phase, "walk", "ô kế sáng thì bé đi");
  G.off(idle, right); idle.walker = { i: 0, prog: 0, moving: false, hes: 0, dark: false }; idle.phase = "ready";
  idle.readyT = 0; // giả như đã qua hẻm đầu
  step(idle, 60);
  assert.ok(idle.over && idle.reason === "stumble" && idle.t < 45, "không làm gì thì vấp 3 lần, thua sớm");
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const N = 16, rand = [], waste = [], avg = [], good = [], pro = [];
  for (let k = 1; k <= N; k++) {
    rand.push(bot(k, { random: true, rt: 0.4 }));
    waste.push(bot(k, { waste: true, rt: 0.3 }));
    avg.push(bot(k, { rt: 0.5, tap: true }));
    good.push(bot(k, { rt: 0.3 }));
    pro.push(bot(k, { rt: 0.02 }));
  }
  const T = (a) => mean(a.map((s) => s.t)), A = (a) => mean(a.map((s) => s.alleys));
  assert.ok(T(rand) < 40 && A(rand) < 1.5, "bấm bừa thua nhanh: " + T(rand).toFixed(1) + " giây");
  assert.ok(T(waste) < 40 && waste.filter((s) => s.reason === "battery").length >= N * 0.75, "bật hết đèn thì cạn pin nhanh: " + waste.map((s) => s.reason[0]).join(""));
  assert.ok(T(avg) > 45 && T(avg) < 240 && A(avg) >= 3, "người chơi trung bình chơi " + T(avg).toFixed(0) + " giây, " + A(avg).toFixed(1) + " hẻm");
  assert.ok(A(good) > A(avg) && mean(good.map((s) => s.score)) > mean(avg.map((s) => s.score)), "chơi khéo đi xa hơn và điểm cao hơn");
  // Phản xạ gần như tức thì: không bao giờ vấp hay đánh thức ai (hẻm nào cũng giải được),
  // nhưng pin nạp ít dần nên đêm vẫn kết thúc.
  for (const s of pro) {
    assert.equal(s.stumbles + s.wakes, 0, "hẻm luôn có cách đi trọn ba sao");
    assert.ok(s.over && s.reason === "battery" && s.t < 600, "chơi hoàn hảo cũng hết pin sau " + s.t.toFixed(0) + " giây");
  }
  console.log("Người chơi máy: bấm bừa " + T(rand).toFixed(1) + " giây; bật hết đèn " + T(waste).toFixed(1) + " giây; trung bình "
    + T(avg).toFixed(0) + " giây, " + A(avg).toFixed(1) + " hẻm; khéo " + T(good).toFixed(0) + " giây, " + A(good).toFixed(1)
    + " hẻm; gần hoàn hảo " + T(pro).toFixed(0) + " giây, " + A(pro).toFixed(1) + " hẻm.");
}

console.log("Hẻm Lên Đèn: mọi kiểm thử luật chơi đều qua.");
