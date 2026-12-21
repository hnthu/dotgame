"use strict";
// Kiểm thử luật chơi In Tem Tết: node test.js
const assert = require("node:assert/strict");
const G = require("./game.js");

const DT = 1 / 30;
const zeros = (n) => new Array(n).fill(0);
function step(s, sec) { for (let t = 0; t < sec; t += DT) { G.update(s, DT); if (s.over) break; } }

// Khuôn: toạ độ chuẩn hoá, không trùng ô, điểm neo nằm trong khung.
for (const sh of G.SHAPES) {
  assert.equal(Math.min(...sh.cells.map((c) => c[0])), 0, sh.id);
  assert.equal(Math.min(...sh.cells.map((c) => c[1])), 0, sh.id);
  assert.equal(new Set(sh.cells.map((c) => c.join())).size, sh.cells.length, sh.id);
  assert.ok(sh.ar < sh.h && sh.ac < sh.w);
}
assert.equal(new Set(G.SHAPES.map((s) => s.cells.map((c) => c.join()).sort().join("|"))).size, G.SHAPES.length, "không có hai khuôn cùng hình");

// Chạm sát mép thì khuôn vẫn nằm trọn trong tờ.
{
  const sh = G.SHAPES.find((x) => x.id === "mai");
  assert.deepEqual(G.placeFor(sh, 0, 0, 5), { r0: 0, c0: 0 });
  assert.deepEqual(G.placeFor(sh, 4, 4, 5), { r0: 2, c0: 2 });
  assert.deepEqual(G.placeFor(sh, 2, 2, 5), { r0: 1, c0: 1 });
}

// Độ khó tăng dần, không giảm.
{
  let prev = G.params(0);
  for (let n = 1; n < 60; n++) {
    const p = G.params(n);
    for (const k of ["N", "k", "decoys", "minGold", "tier"]) assert.ok(p[k] >= prev[k], k + " không giảm ở tờ " + n);
    assert.ok(p.decay <= prev.decay && p.decay > 0);
    prev = p;
  }
  assert.ok(G.params(20).k > G.params(0).k && G.params(20).N > G.params(0).N && G.params(20).decoys > 0);
}

// Tờ sinh ra luôn giải được, không có ô quá hai lớp, khuôn thừa khác hình khuôn cần dùng.
{
  let checked = 0, maxMs = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const rand = G.rng(seed);
    for (let n = 0; n < 30; n++) {
      const sh = G.generate(n, rand);
      const p = G.params(n);
      assert.equal(sh.N, p.N);
      assert.equal(sh.target.length, sh.N * sh.N);
      assert.ok(sh.target.every((v) => v >= 0 && v <= 2), "mẫu không có lem");
      assert.ok(sh.target.some((v) => v > 0));
      assert.deepEqual(G.printOf(sh.N, sh.tray, sh.solution), sh.target, "lời giải gốc in ra đúng mẫu");
      assert.equal(sh.solution.length, sh.k);
      assert.equal(new Set(sh.solution.map((x) => x.ti)).size, sh.k, "mỗi khuôn dùng một lần");
      assert.equal(sh.tray.length, p.k + p.decoys);
      const need = new Set(sh.solution.map((x) => sh.tray[x.ti]));
      const decoys = sh.tray.filter((_, ti) => !sh.solution.some((x) => x.ti === ti));
      for (const d of decoys) assert.ok(!need.has(d), "khuôn thừa khác hình");
      if (n >= 1) assert.ok(sh.gold >= 1, "từ tờ 2 luôn có ô vàng");
      const t0 = Date.now();
      const way = G.solve(sh.N, sh.target, sh.tray, sh.tray.map(() => false), zeros(sh.N * sh.N));
      maxMs = Math.max(maxMs, Date.now() - t0);
      assert.ok(way, "bộ giải tìm được đường");
      assert.deepEqual(G.printOf(sh.N, sh.tray, way), sh.target);
      checked++;
    }
  }
  assert.ok(maxMs < 200, "bộ giải đủ nhanh cho nút gợi ý: " + maxMs + "ms");
  console.log("Sinh tờ: " + checked + " tờ đều giải được, bộ giải chậm nhất " + maxMs + "ms");
}

// Tạo ván có tờ cố định để thử từng luật.
function fixed(mode) {
  const s = G.newGame({ seed: 5, mode });
  const ids = (name) => G.SHAPES.findIndex((x) => x.id === name);
  // Tờ 4×4: khuôn đôi ngang ở (0,0) và khuôn đôi dọc ở (0,1) → ô (0,1) vàng.
  const target = zeros(16);
  target[0] = 1; target[1] = 2; target[5] = 1;
  s.sheet = { n: 0, N: 4, target, tray: [ids("doi"), ids("cot"), ids("lixi")], solution: [{ ti: 0, r0: 0, c0: 0 }, { ti: 1, r0: 0, c0: 1 }],
    gold: 1, ink: 3, k: 2, name: "Tem thử" };
  s.used = [false, false, false];
  s.print = zeros(16);
  return s;
}

// Đồng hồ chỉ chạy từ lần đóng khuôn đầu tiên.
{
  const s = G.newGame({ seed: 1 });
  step(s, 30);
  assert.equal(s.over, false);
  assert.equal(s.clock, G.START_CLOCK, "chưa đóng khuôn thì đồng hồ đứng");
}

// Đóng khuôn đúng, đè quá mẫu, lem, gỡ, in lại.
{
  const s = fixed();
  let ev = G.stamp(s, 0, 0, 0);
  assert.equal(ev.kind, "stamp"); assert.ok(s.started);
  assert.deepEqual(s.print.slice(0, 2), [1, 1]);
  assert.equal(ev.gain, 1, "ô (0,0) khớp, ô (0,1) còn thiếu một lớp");
  assert.equal(G.stamp(s, 0, 1, 1), null, "khuôn đã dùng thì không đóng lại");
  assert.equal(G.stamp(s, 2, 3, 3), null, "khuôn không được thò ra ngoài tờ");
  // Khuôn vuông phủ ô trắng → thừa mực, bị nhấc ra.
  const clock = s.clock;
  ev = G.stamp(s, 2, 2, 2);
  assert.equal(ev.kind, "smudge"); assert.ok(ev.blank); assert.equal(ev.lem, false);
  assert.equal(s.used[2], false, "khuôn bị nhấc ra thì vẫn còn trong khay");
  assert.deepEqual(s.print.slice(10, 12), [0, 0], "mực không ở lại trên tờ");
  assert.equal(s.clock, clock - G.LIFT_PENALTY);
  assert.equal(s.clean, false); assert.equal(s.lifts, 1);
  // Đóng khuôn đôi dọc chồng lên ô (0,1) → vàng.
  ev = G.stamp(s, 1, 0, 1);
  assert.equal(ev.kind, "stamp");
  assert.equal(s.print[1], 2);
  assert.ok(G.isDone(s));
  const w = s.events.find((e) => e.kind === "win");
  assert.ok(w, "khớp hết thì xong tờ");
  assert.equal(w.clean, false); assert.equal(w.mult, 1);
  assert.ok(w.bonus > 0, "ca in được cộng giờ");
  assert.equal(s.sheets, 1);
  assert.equal(G.stamp(s, 2, 0, 0), null, "đang đổi tờ thì không đóng");
  step(s, G.TRANSITION + 0.1);
  assert.ok(s.events.some((e) => e.kind === "sheet"));
  assert.equal(s.sheet.n, 1); assert.ok(s.print.every((v) => v === 0)); assert.ok(s.clean);
}
{
  // Lem: chồng lớp thứ ba lên ô đã vàng.
  const s = fixed();
  const ids = (name) => G.SHAPES.findIndex((x) => x.id === name);
  s.sheet.tray.push(ids("cheo")); s.used.push(false);
  s.sheet.target[6] = 1; // cho khuôn chéo (0,1)-(1,2) chỉ lỗi ở ô vàng
  G.stamp(s, 0, 0, 0); G.stamp(s, 1, 0, 1);
  const ev = G.stamp(s, 3, 0, 1);
  assert.equal(ev.kind, "smudge"); assert.ok(ev.lem, "ba lớp là lem"); assert.equal(ev.blank, false);
  assert.deepEqual(ev.bad, [1]);
}
{
  // Gỡ và in lại.
  const s = fixed();
  G.stamp(s, 0, 0, 0);
  let ev = G.undo(s);
  assert.equal(ev.kind, "undo"); assert.equal(s.used[0], false); assert.ok(s.print.every((v) => v === 0));
  assert.equal(s.clean, false, "đã gỡ thì không còn tờ sạch");
  assert.equal(G.undo(s), null);
  G.stamp(s, 0, 0, 0); G.stamp(s, 2 - 1, 0, 1);
  // đã xong, đổi tờ rồi thử in lại
  step(s, 1);
  const s2 = fixed();
  G.stamp(s2, 0, 0, 0);
  assert.equal(G.undo(s2, 1), null, "gỡ khuôn chưa đóng thì không có gì");
  ev = G.clear(s2);
  assert.equal(ev.kind, "clear"); assert.ok(s2.print.every((v) => v === 0)); assert.ok(s2.used.every((u) => !u));
}

// Tờ sạch liên tiếp nhân điểm, tối đa ×5; gỡ hay gợi ý là đứt chuỗi.
{
  const s = G.newGame({ seed: 9, mode: "free" });
  const mults = [];
  for (let k = 0; k < 7; k++) {
    for (const p of s.sheet.solution) G.stamp(s, p.ti, p.r0, p.c0);
    const w = s.events.find((e) => e.kind === "win");
    assert.ok(w); mults.push(w.mult); assert.equal(w.speed, 0, "thong thả không có điểm nhanh"); assert.equal(w.bonus, 0);
    s.events.length = 0;
    step(s, 1);
  }
  assert.deepEqual(mults, [1, 2, 3, 4, 5, 5, 5]);
  assert.equal(s.bestStreak, 7);
  G.hint(s);
  assert.equal(s.streak, 0);
  assert.equal(s.clock, G.START_CLOCK, "thong thả không trừ giờ");
  step(s, 500);
  assert.equal(s.over, false, "thong thả không bao giờ hết giờ");
  G.quit(s);
  assert.ok(s.over);
}

// Gợi ý đặt khuôn dẫn tới lời giải; gợi ý gỡ khi đã vào ngõ cụt.
{
  for (let seed = 1; seed <= 25; seed++) {
    const s = G.newGame({ seed, mode: "free" });
    for (let n = 0; n < 12; n++) {
      let guard = 0;
      while (!s.trans && guard++ < 20) {
        const ev = G.hint(s);
        assert.ok(ev.place, "tờ chưa đặt sai thì gợi ý chỗ đặt");
        const r = G.stamp(s, ev.place.ti, ev.place.r0, ev.place.c0);
        assert.equal(r.kind, "stamp");
      }
      assert.ok(s.trans > 0, "theo gợi ý thì xong tờ");
      step(s, 1);
    }
  }
  // Ngõ cụt: tìm tờ mà đặt một khuôn đúng mực nhưng sai chỗ thì không còn đường.
  let found = 0;
  for (let seed = 1; seed <= 200 && found < 5; seed++) {
    const rand = G.rng(seed);
    const sheet = G.generate(9, rand);
    const s = G.newGame({ seed, mode: "free" });
    s.sheet = sheet; s.used = sheet.tray.map(() => false); s.print = zeros(sheet.N * sheet.N);
    outer: for (let ti = 0; ti < sheet.tray.length; ti++) {
      const sh = G.SHAPES[sheet.tray[ti]];
      for (let r0 = 0; r0 + sh.h <= sheet.N; r0++) for (let c0 = 0; c0 + sh.w <= sheet.N; c0++) {
        const cells = G.cellsAt(sh, r0, c0, sheet.N);
        if (cells.some((q) => sheet.target[q] < 1)) continue;
        const used = sheet.tray.map((_, k) => k === ti);
        const pr = zeros(sheet.N * sheet.N); for (const q of cells) pr[q]++;
        if (G.solve(sheet.N, sheet.target, sheet.tray, used, pr)) continue;
        G.stamp(s, ti, r0, c0);
        const ev = G.hint(s);
        assert.equal(ev.remove, ti, "gợi ý gỡ đúng khuôn gây ngõ cụt");
        G.undo(s, ev.remove);
        assert.ok(G.hint(s).place, "gỡ xong thì có đường");
        found++;
        break outer;
      }
    }
  }
  assert.ok(found >= 3, "có thử được ngõ cụt");
}

// ---------- Người chơi máy ----------
function playBot(seed, kind, maxSec) {
  const s = G.newGame({ seed, mode: "timed" });
  const r = G.rng(seed * 7 + 3);
  let t = 0, wait = 0, plan = null;
  const firstK = s.sheet.k;
  while (!s.over && t < maxSec) {
    G.update(s, DT); t += DT;
    s.events.length = 0;
    if (s.trans) { plan = null; continue; }
    wait -= DT;
    if (wait > 0) continue;
    const sh = s.sheet;
    if (kind === "idle") {
      if (!s.started) G.stamp(s, 0, 0, 0) || G.hint(s);
      wait = 1e9;
    } else if (kind === "random") {
      const ti = Math.floor(r() * sh.tray.length);
      if (s.used[ti]) { G.undo(s, ti); } else {
        const shp = G.SHAPES[sh.tray[ti]];
        const p = G.placeFor(shp, Math.floor(r() * sh.N), Math.floor(r() * sh.N), sh.N);
        G.stamp(s, ti, p.r0, p.c0);
      }
      wait = 0.5;
    } else {
      // Chơi khá: suy nghĩ lâu hơn khi khay nhiều khuôn, tờ rộng, đôi lúc đặt nhầm.
      const think = (kind === "good" ? 0.9 : 1.6) + (kind === "good" ? 0.2 : 0.35) * sh.tray.length + 0.03 * sh.N * sh.N;
      const errRate = kind === "good" ? 0.06 : 0.15;
      plan = G.solve(sh.N, sh.target, sh.tray, s.used, s.print);
      if (!plan) { G.undo(s); wait = think * 0.5; continue; }
      const p = plan[0];
      if (r() < errRate) {
        const shp = G.SHAPES[sh.tray[p.ti]];
        const q = G.placeFor(shp, Math.floor(r() * sh.N), Math.floor(r() * sh.N), sh.N);
        G.stamp(s, p.ti, q.r0, q.c0);
      } else G.stamp(s, p.ti, p.r0, p.c0);
      wait = think;
    }
  }
  return { s, t, firstK, lastK: s.sheet.k, N: s.sheet.N };
}

{
  const idle = playBot(1, "idle", 600);
  assert.ok(idle.s.over, "đóng một khuôn rồi bỏ đó thì hết ca");
  assert.ok(idle.t > 40 && idle.t < 50, "hết ca sau khoảng 45 giây, đang là " + idle.t.toFixed(1));

  const rnd = [1, 2, 3, 4, 5, 6].map((sd) => playBot(sd, "random", 900));
  for (const x of rnd) assert.ok(x.s.over, "bấm bừa thì hết ca");
  const rndT = rnd.reduce((a, x) => a + x.t, 0) / rnd.length;
  const rndSheets = rnd.reduce((a, x) => a + x.s.sheets, 0) / rnd.length;
  assert.ok(rndT < 60, "bấm bừa hết ca nhanh, trung bình " + rndT.toFixed(1) + " giây");
  assert.ok(rndSheets < 4, "bấm bừa in được ít tờ, trung bình " + rndSheets.toFixed(1));

  const fair = [1, 2, 3, 4, 5, 6].map((sd) => playBot(sd, "fair", 3600));
  const good = [1, 2, 3, 4, 5, 6].map((sd) => playBot(sd, "good", 3600));
  for (const x of fair.concat(good)) {
    assert.ok(x.s.over, "chơi khá rồi cũng hết ca");
    assert.ok(x.lastK > x.firstK && x.N > 4, "tờ cuối khó hơn tờ đầu");
  }
  const avg = (arr, f) => arr.reduce((a, x) => a + f(x), 0) / arr.length;
  const fT = avg(fair, (x) => x.t), fS = avg(fair, (x) => x.s.sheets);
  const gT = avg(good, (x) => x.t), gS = avg(good, (x) => x.s.sheets), gScore = avg(good, (x) => x.s.score);
  assert.ok(fS > rndSheets + 3, "chơi vừa in nhiều hơn bấm bừa");
  assert.ok(gS > fS, "chơi giỏi in nhiều hơn chơi vừa");
  assert.ok(fT > 60 && fT < 600, "chơi vừa kéo dài 1–10 phút, đang là " + fT.toFixed(0) + " giây");
  assert.ok(gT < 1200, "chơi giỏi cũng hết ca trong 20 phút, đang là " + gT.toFixed(0) + " giây");
  console.log("Người chơi máy: bấm bừa " + rndT.toFixed(0) + " giây / " + rndSheets.toFixed(1) + " tờ; chơi vừa " + fT.toFixed(0) +
    " giây / " + fS.toFixed(1) + " tờ; chơi giỏi " + gT.toFixed(0) + " giây / " + gS.toFixed(1) + " tờ, " + gScore.toFixed(0) + " điểm.");
}

console.log("Luật chơi: mọi kiểm thử đều qua.");
