"use strict";
// Kiểm thử luật chơi Tung Cốc Trà Gừng: node test.js
const assert = require("node:assert/strict");
const G = require("./game.js");

const DT = 1 / 60;
function run(s, sec) { const ev = []; for (let t = 0; t < sec; t += DT) ev.push(...G.update(s, DT)); return ev; }
// Giữ tay đến đúng lực p rồi thả, trả về cốc vừa tung.
function throwAt(s, p) {
  G.startHold(s);
  while (s.power < p - 1e-9 && s.power < 1) G.update(s, Math.min(DT, (p - s.power) * G.FILL + 1e-9));
  return G.release(s);
}
function landAll(s) { const ev = []; while (s.cups.length) ev.push(...G.update(s, DT)); return ev; }
function only(s, spot, stack) {
  s.customers.length = 0;
  const c = { id: 999 + spot, spot, x: G.SPOTS[spot], stack: stack || 1, warmth: 1, state: "sit", age: 0, leave: 0 };
  s.customers.push(c);
  s.nextSpawn = 1e9;
  return c;
}

// 1. Lực tăng đều, đứng ở 100%, không chạy ngược.
{
  const s = G.newGame(1);
  G.startHold(s);
  G.update(s, G.FILL / 2);
  assert.ok(Math.abs(s.power - 0.5) < 1e-9, "nửa thời gian thì nửa lực");
  G.update(s, G.FILL * 3);
  assert.equal(s.power, 1, "lực đứng ở 100%");
  assert.equal(G.startHold(s), false, "đang giữ thì không giữ lần nữa");
}

// 2. Điểm rơi là hàm tuyến tính của lực, gió đẩy đúng 12 đơn vị mỗi nấc.
{
  assert.equal(G.landX(0, 0), G.X0);
  assert.equal(G.landX(1, 0), G.X0 + G.REACH);
  assert.equal(G.landX(0.5, 2) - G.landX(0.5, 0), 2 * G.WIND_PX);
  for (const x of G.SPOTS) for (const w of [-3, 0, 2]) assert.ok(Math.abs(G.landX(G.powerFor(x, w), w) - x) < 1e-9);
  const far = G.SPOTS[G.SPOTS.length - 1];
  assert.ok(G.powerFor(far, -3) <= 1, "ghế xa nhất vẫn tới được khi gió ngược mạnh nhất");
  assert.ok(G.powerFor(G.SPOTS[0], 3) >= 0, "ghế gần nhất vẫn tới được khi gió xuôi mạnh nhất");
}

// 3. Đúng tâm là Chuẩn, lệch vừa là đứng, lệch nữa là nghiêng, xa là hụt hoặc quá đà.
{
  const cases = [
    [0, "perfect"], [G.PERFECT - 0.01, "perfect"], [G.PERFECT + 1, "upright"], [G.UPRIGHT - 0.01, "upright"],
    [-G.UPRIGHT + 0.01, "upright"], [G.UPRIGHT + 1, "Nghiêng!"], [-(G.SEAT_HALF - 0.01), "Nghiêng!"],
    [-(G.SEAT_HALF + 2), "Hụt!"], [G.SEAT_HALF + 2, "Quá đà!"],
  ];
  for (const [dx, want] of cases) {
    const s = G.newGame(2);
    const c = only(s, 2);
    const cup = throwAt(s, G.powerFor(c.x + dx, 0));
    assert.ok(Math.abs(cup.dx - dx) < 1e-3, "lệch tâm đúng như tính");
    const ev = landAll(s);
    if (want === "perfect" || want === "upright") {
      const l = ev.find((e) => e.type === "land");
      assert.ok(l, "dx " + dx + " phải đứng");
      assert.equal(l.perfect, want === "perfect", "dx " + dx);
      assert.equal(s.lives, 3);
      assert.equal(c.state, "happy");
    } else {
      const sp = ev.find((e) => e.type === "spill");
      assert.ok(sp, "dx " + dx + " phải đổ");
      assert.equal(sp.reason, want);
      assert.equal(s.lives, 2);
      assert.ok(s.lastLoss.length > 0);
    }
  }
}

// 3b. Ghế chồng cao thì khoảng đứng hẹp hơn; cú đổ làm hiện lại điểm rơi cho cú sau.
{
  assert.deepEqual([1, 2, 3].map(G.uprightFor), [G.UPRIGHT, G.UPRIGHT - G.STACK_TIGHTEN, G.UPRIGHT - 2 * G.STACK_TIGHTEN]);
  const s = G.newGame(9);
  const c = only(s, 2, 3);
  const dx = G.uprightFor(3) + 1;
  throwAt(s, G.powerFor(c.x + dx, 0));
  const ev = landAll(s);
  assert.equal(ev.find((e) => e.type === "spill").reason, "Nghiêng!", "ghế 3 tầng: lệch vừa phải đã đổ");
  assert.equal(s.hintNext, true);
  throwAt(s, 0.3);
  assert.equal(s.hintNext, false);
  const s2 = G.newGame(9);
  const c2 = only(s2, 2, 1);
  throwAt(s2, G.powerFor(c2.x + dx, 0));
  assert.ok(landAll(s2).some((e) => e.type === "land"), "ghế 1 tầng: cùng độ lệch vẫn đứng");
}

// 4. Điểm: ghế xa nhiều hơn, ghế chồng cộng thêm, Chuẩn x2 và chuỗi tới x4, cứu kịp +10.
{
  const near = G.basePoints({ x: G.SPOTS[0], stack: 1 });
  const far = G.basePoints({ x: G.SPOTS[5], stack: 1 });
  assert.equal(near, 10); assert.equal(far, 30);
  assert.equal(G.basePoints({ x: G.SPOTS[0], stack: 3 }), 20);
  const s = G.newGame(3);
  const mults = [];
  for (let i = 0; i < 6; i++) {
    const c = only(s, 0);
    throwAt(s, G.powerFor(c.x, 0));
    const l = landAll(s).find((e) => e.type === "land");
    mults.push(l.mult);
    assert.equal(l.points, 10 * 2 * l.mult);
  }
  assert.deepEqual(mults, [1, 2, 3, 4, 4, 4]);
  assert.equal(s.bestStreak, 6);
  // cốc đứng nhưng không Chuẩn thì mất chuỗi
  let c = only(s, 0);
  throwAt(s, G.powerFor(c.x + G.UPRIGHT - 1, 0));
  assert.equal(landAll(s).find((e) => e.type === "land").perfect, false);
  assert.equal(s.streak, 0);
  // cứu kịp
  c = only(s, 1); c.warmth = 0.2;
  throwAt(s, G.powerFor(c.x, 0));
  const l = landAll(s).find((e) => e.type === "land");
  assert.equal(l.saved, true);
  assert.equal(l.points, G.basePoints(c) * 2 + 10);
}

// 5. 5 cú Chuẩn liền trả một lượt, không quá 3.
{
  const s = G.newGame(4);
  s.lives = 1;
  let hearts = 0;
  for (let i = 0; i < 10; i++) {
    const c = only(s, 3);
    throwAt(s, G.powerFor(c.x, 0));
    hearts += landAll(s).filter((e) => e.type === "heart").length;
  }
  assert.equal(hearts, 2);
  assert.equal(s.lives, 3);
  for (let i = 0; i < 5; i++) { const c = only(s, 3); throwAt(s, G.powerFor(c.x, 0)); landAll(s); }
  assert.equal(s.lives, 3, "không vượt quá 3 lượt");
}

// 6. Khách lạnh dần, cóng thì bỏ về và mất lượt; hết 3 lượt là thua.
{
  const s = G.newGame(5);
  const ev = run(s, 30);
  assert.ok(ev.some((e) => e.type === "cold"), "không làm gì thì khách bỏ về");
  assert.ok(s.over, "không làm gì thì thua trong 30 giây");
  assert.ok(ev.some((e) => e.type === "over"));
  assert.equal(s.lives, 0);
  const before = s.t;
  run(s, 2);
  assert.equal(s.t, before, "thua rồi thì đứng yên");
  assert.equal(G.startHold(s), false);
}

// 7. Cốc tới chỗ khách đã có cốc: không được gì, không mất gì.
{
  const s = G.newGame(6);
  const c = only(s, 2);
  throwAt(s, G.powerFor(c.x, 0)); landAll(s);
  const score = s.score;
  c.leave = 10;
  throwAt(s, G.powerFor(c.x, 0));
  const ev = landAll(s);
  assert.ok(ev.some((e) => e.type === "extra"));
  assert.equal(s.score, score); assert.equal(s.lives, 3);
  // khách bỏ đi lúc cốc đang bay: cũng không mất lượt
  const d = only(s, 4);
  throwAt(s, G.powerFor(d.x, 0));
  d.state = "gone";
  const ev2 = landAll(s);
  assert.ok(ev2.some((e) => e.type === "extra" && e.customer === null));
  assert.equal(s.lives, 3);
}

// 8. Độ khó tăng dần và có sàn.
{
  const a = G.params(0), b = G.params(70), c = G.params(600);
  assert.ok(a.maxCustomers < b.maxCustomers);
  assert.ok(a.chill > b.chill && b.chill > c.chill);
  assert.equal(c.chill, 5);
  assert.equal(a.windMax, 0); assert.equal(G.params(50).windMax, 2); assert.equal(G.params(100).windMax, 3);
  assert.equal(a.stack2, 0); assert.ok(G.params(40).stack2 > 0); assert.ok(G.params(80).stack3 > 0);
  assert.ok(c.spawnDelay >= 0.5);
}

// 9. Gió bắt đầu ở giây 45, đổi mỗi 20 giây, không bao giờ bằng 0 hay lặp lại.
{
  const s = G.newGame(7);
  let winds = [];
  for (let t = 0; t < 200; t += DT) {
    for (const c of s.customers) c.warmth = 1; // giữ khách ấm để ván không kết thúc
    for (const e of G.update(s, DT)) if (e.type === "wind") winds.push([Math.round(s.t), e.wind]);
  }
  assert.ok(winds.length >= 7);
  assert.ok(winds[0][0] >= 45 && winds[0][0] <= 46);
  for (let i = 1; i < winds.length; i++) {
    assert.notEqual(winds[i][1], 0);
    assert.notEqual(winds[i][1], winds[i - 1][1]);
    assert.ok(Math.abs(winds[i][1]) <= 3);
  }
  // khách mới không bao giờ ngồi trùng chỗ
  const spots = s.customers.map((c) => c.spot);
  assert.equal(new Set(spots).size, spots.length);
  assert.ok(s.customers.filter((c) => c.state === "sit").length <= 4);
}

// 10. Người chơi máy: tay càng chắc trụ càng lâu, nhưng ai rồi cũng dọn quán.
function gauss(r) { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function bot(seed, sdMs, gapMs, mode) {
  const s = G.newGame(seed), r = G.rng(seed * 7 + 1);
  let wait = 0.4, want = null;
  while (!s.over && s.t < 900) {
    if (!s.holding) {
      wait -= DT;
      if (wait <= 0) {
        if (mode === "random") { want = r(); G.startHold(s); }
        else {
          const busy = new Set(s.cups.map((c) => c.targetId));
          const opts = G.sitting(s).filter((c) => !busy.has(c.id)).sort((a, b) => a.warmth - b.warmth);
          if (opts.length) { want = G.powerFor(opts[0].x, s.wind) + gauss(r) * sdMs / 1000 / G.FILL; G.startHold(s); }
        }
      }
    } else if (s.power >= want) { G.release(s); wait = gapMs / 1000; }
    G.update(s, DT);
  }
  return s;
}
function avg(list, f) { return list.reduce((a, x) => a + f(x), 0) / list.length; }
{
  const seeds = Array.from({ length: 16 }, (_, i) => i + 11);
  const rnd = seeds.map((i) => bot(i, 0, 300, "random"));
  const weak = seeds.map((i) => bot(i, 80, 350));
  const mid = seeds.map((i) => bot(i, 45, 250));
  const good = seeds.map((i) => bot(i, 25, 150));
  const t = (l) => avg(l, (s) => s.t), sc = (l) => avg(l, (s) => s.score);
  console.log("Người chơi máy (giây sống / điểm): bấm bừa " + t(rnd).toFixed(0) + "/" + sc(rnd).toFixed(0) +
    ", tay run " + t(weak).toFixed(0) + "/" + sc(weak).toFixed(0) + ", trung bình " + t(mid).toFixed(0) + "/" + sc(mid).toFixed(0) +
    ", giỏi " + t(good).toFixed(0) + "/" + sc(good).toFixed(0));
  assert.ok(t(rnd) < 20, "bấm bừa thua nhanh");
  assert.ok(t(weak) < t(mid) && t(mid) < t(good), "tay càng chắc trụ càng lâu");
  assert.ok(sc(mid) < sc(good));
  assert.ok(t(mid) > 45 && t(mid) < 180, "người chơi trung bình chơi khoảng 1–3 phút");
  assert.ok(good.every((s) => s.over && s.t < 600), "chơi giỏi rồi cũng dọn quán");
  assert.ok(avg(good, (s) => s.stats.spills) >= 1, "người giỏi thua vì tay, không chỉ vì không kịp phục vụ");
}

console.log("Tung Cốc Trà Gừng: mọi kiểm thử luật chơi đều qua.");
