"use strict";
// In Tem Tết: luật chơi thuần, không đụng tới DOM, để test bằng Node.
// Mỗi ô đếm số lớp mực: 0 trắng, 1 đỏ, 2 vàng, 3 trở lên là lem.
(function (root) {
  // Thư viện khuôn: toạ độ [hàng, cột], hướng cố định (không xoay).
  // tier càng cao càng to hoặc khó đọc, mở dần theo số tờ.
  const SHAPES = [
    { id: "doi", name: "khuôn đôi ngang", tier: 0, cells: [[0, 0], [0, 1]] },
    { id: "cot", name: "khuôn đôi dọc", tier: 0, cells: [[0, 0], [1, 0]] },
    { id: "goc", name: "khuôn góc", tier: 0, cells: [[0, 0], [1, 0], [1, 1]] },
    { id: "phao", name: "khuôn pháo ngang", tier: 0, cells: [[0, 0], [0, 1], [0, 2]] },
    { id: "cau", name: "khuôn câu đối dọc", tier: 1, cells: [[0, 0], [1, 0], [2, 0]] },
    { id: "lixi", name: "khuôn lì xì vuông", tier: 1, cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
    { id: "mai", name: "khuôn hoa mai", tier: 1, cells: [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]] },
    { id: "cheo", name: "khuôn chéo", tier: 1, cells: [[0, 0], [1, 1]] },
    { id: "mainha", name: "khuôn mái nhà", tier: 2, cells: [[0, 1], [1, 0], [1, 1], [1, 2]] },
    { id: "lan", name: "khuôn đèn lồng", tier: 2, cells: [[0, 1], [1, 0], [1, 2], [2, 1]] },
    { id: "moc", name: "khuôn móc", tier: 2, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
    { id: "ran", name: "khuôn rồng nhỏ", tier: 2, cells: [[0, 1], [0, 2], [1, 0], [1, 1]] },
    { id: "cong", name: "khuôn cổng", tier: 3, cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2]] },
    { id: "sao", name: "khuôn sao", tier: 3, cells: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]] },
    { id: "dai", name: "khuôn dải bốn", tier: 3, cells: [[0, 0], [0, 1], [0, 2], [0, 3]] },
    { id: "bac", name: "khuôn bậc thang", tier: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]] },
  ].map((s) => {
    let h = 0, w = 0;
    for (const [r, c] of s.cells) { h = Math.max(h, r + 1); w = Math.max(w, c + 1); }
    return Object.assign(s, { h, w, ar: Math.floor((h - 1) / 2), ac: Math.floor((w - 1) / 2) });
  });

  const MOTIFS = ["Mai Vàng", "Đào Hồng", "Bánh Chưng", "Câu Đối", "Lì Xì", "Cá Chép", "Pháo Đỏ",
    "Chữ Phúc", "Chữ Lộc", "Chữ Thọ", "Đèn Lồng", "Mứt Tết", "Mâm Ngũ Quả", "Con Dê", "Hoa Cúc"];

  const START_CLOCK = 45;     // giây đầu ca (chế độ Ca in)
  const LIFT_PENALTY = 3;     // in đè quá mẫu thì khuôn bị nhấc ra, trừ giây
  const HINT_PENALTY = 6;
  const TRANSITION = 0.85;    // giây đổi tờ, đồng hồ đứng

  function rng(seed) {
    let a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Độ khó theo số tờ đã in xong (n bắt đầu từ 0), không theo thời gian.
  function params(n) {
    const K = [1, 2, 2, 3, 3, 3, 4, 4, 4, 4, 5];
    return {
      N: n < 2 ? 4 : n < 8 ? 5 : 6,
      k: n < K.length ? K[n] : 5,
      decoys: n < 4 ? 0 : n < 10 ? 1 : 2,
      minGold: n < 1 ? 0 : n < 3 ? 1 : Math.min(6, 1 + Math.floor(n / 3)),
      tier: n < 3 ? 0 : n < 6 ? 1 : n < 10 ? 2 : 3,
      // Giờ thưởng giảm dần, để chơi giỏi mấy rồi cũng hết ca.
      decay: Math.max(0.45, 1 - 0.03 * n),
    };
  }

  function cellsAt(shape, r0, c0, N) {
    return shape.cells.map(([r, c]) => (r0 + r) * N + (c0 + c));
  }

  // Ô người chơi chạm → góc trên trái của khuôn, khuôn luôn nằm trọn trong tờ.
  function placeFor(shape, r, c, N) {
    const r0 = Math.max(0, Math.min(N - shape.h, r - shape.ar));
    const c0 = Math.max(0, Math.min(N - shape.w, c - shape.ac));
    return { r0, c0 };
  }

  function printOf(N, tray, placed) {
    const out = new Array(N * N).fill(0);
    for (const p of placed) for (const i of cellsAt(SHAPES[tray[p.ti]], p.r0, p.c0, N)) out[i]++;
    return out;
  }

  // Tìm cách hoàn thành tờ từ các khuôn còn lại. Mực chỉ cộng thêm, nên
  // ô đầu tiên còn thiếu bắt buộc phải có một khuôn phủ lên nó.
  function solve(N, target, tray, used, print, budget) {
    let left = budget || 200000;
    const pr = print.slice();
    const busyTi = used.slice();
    function rec() {
      if (--left < 0) return null;
      let i = -1;
      for (let j = 0; j < pr.length; j++) if (pr[j] < target[j]) { i = j; break; }
      if (i < 0) return [];
      const r = Math.floor(i / N), c = i % N;
      const tried = new Set();
      for (let ti = 0; ti < tray.length; ti++) {
        if (busyTi[ti] || tried.has(tray[ti])) continue;
        tried.add(tray[ti]);
        const sh = SHAPES[tray[ti]];
        for (const [dr, dc] of sh.cells) {
          const r0 = r - dr, c0 = c - dc;
          if (r0 < 0 || c0 < 0 || r0 + sh.h > N || c0 + sh.w > N) continue;
          const cells = cellsAt(sh, r0, c0, N);
          if (cells.some((q) => pr[q] + 1 > target[q])) continue;
          for (const q of cells) pr[q]++;
          busyTi[ti] = true;
          const rest = rec();
          busyTi[ti] = false;
          for (const q of cells) pr[q]--;
          if (rest) return [{ ti, r0, c0 }].concat(rest);
        }
      }
      return null;
    }
    return rec();
  }

  function shuffle(a, rand) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // Sinh một tờ bằng cách đóng khuôn thật, nên luôn có lời giải.
  function generate(n, rand) {
    const pr = params(n);
    const N = pr.N;
    const name = "Tem " + MOTIFS[n % MOTIFS.length];
    const pool = SHAPES.map((s, i) => i).filter((i) => SHAPES[i].tier <= pr.tier);
    // Khuôn mới mở ở tier này được ưu tiên để người chơi gặp ngay.
    const fresh = pool.filter((i) => SHAPES[i].tier === pr.tier);
    for (let attempt = 0; attempt < 800; attempt++) {
      const relax = attempt > 500;
      const ids = [];
      for (let j = 0; j < pr.k; j++) {
        const src = j === 0 && rand() < 0.7 ? fresh : pool;
        ids.push(src[Math.floor(rand() * src.length)]);
      }
      const placed = ids.map((id) => {
        const sh = SHAPES[id];
        return { id, r0: Math.floor(rand() * (N - sh.h + 1)), c0: Math.floor(rand() * (N - sh.w + 1)) };
      });
      const target = new Array(N * N).fill(0);
      for (const p of placed) for (const q of cellsAt(SHAPES[p.id], p.r0, p.c0, N)) target[q]++;
      if (target.some((v) => v > 2)) continue;
      const gold = target.filter((v) => v === 2).length;
      if (gold < (relax ? Math.min(1, pr.minGold) : pr.minGold)) continue;
      if (gold > Math.ceil(N * N * 0.3)) continue;
      // Mỗi khuôn phải góp ít nhất một ô đỏ riêng, để tờ đọc được.
      if (!relax && pr.k > 1 && placed.some((p) => cellsAt(SHAPES[p.id], p.r0, p.c0, N).every((q) => target[q] === 2))) continue;
      // Khuôn thừa: khác hình mọi khuôn cần dùng.
      const others = shuffle(pool.filter((i) => ids.indexOf(i) < 0), rand);
      const tray = shuffle(ids.concat(others.slice(0, pr.decoys)), rand);
      const taken = new Set();
      const solution = placed.map((p) => {
        const ti = tray.findIndex((id, k) => id === p.id && !taken.has(k));
        taken.add(ti);
        return { ti, r0: p.r0, c0: p.c0 };
      });
      return { n, N, target, tray, solution, gold, ink: target.filter((v) => v > 0).length, k: pr.k, name };
    }
    // Rất hiếm khi tới đây: một khuôn đơn, luôn hợp lệ.
    const id = pool[0];
    const target = new Array(N * N).fill(0);
    for (const q of cellsAt(SHAPES[id], 0, 0, N)) target[q] = 1;
    return { n, N, target, tray: [id], solution: [{ ti: 0, r0: 0, c0: 0 }], gold: 0, ink: SHAPES[id].cells.length, k: 1, name };
  }

  function newGame(opts) {
    opts = opts || {};
    const seed = opts.seed == null ? (Date.now() & 0xffffffff) : opts.seed;
    const s = {
      mode: opts.mode === "free" ? "free" : "timed",
      rand: rng(seed), n: 0, sheet: null, placed: [], used: [], print: [],
      clock: START_CLOCK, started: false, over: false, trans: 0, next: null,
      clean: true, sheetTime: 0, score: 0, sheets: 0, cleanSheets: 0,
      streak: 0, bestStreak: 0, lifts: 0, hints: 0, undos: 0, stamps: 0,
      events: [],
    };
    setSheet(s, generate(0, s.rand));
    return s;
  }

  function setSheet(s, sheet) {
    s.sheet = sheet;
    s.placed = [];
    s.used = sheet.tray.map(() => false);
    s.print = new Array(sheet.N * sheet.N).fill(0);
    s.clean = true;
    s.sheetTime = 0;
  }

  function matched(s) {
    let m = 0;
    for (let i = 0; i < s.print.length; i++) if (s.print[i] === s.sheet.target[i]) m++;
    return m;
  }
  function isDone(s) { return matched(s) === s.print.length; }
  function busy(s) { return s.over || s.trans > 0; }

  function startClock(s) {
    if (!s.started) { s.started = true; s.events.push({ kind: "start" }); }
  }

  function penalize(s, sec) {
    if (s.mode !== "timed") return;
    s.clock = Math.max(0, s.clock - sec);
    if (s.clock <= 0) endGame(s);
  }

  function endGame(s) {
    if (s.over) return;
    s.over = true;
    s.events.push({ kind: "over" });
  }

  function breakStreak(s) { s.clean = false; s.streak = 0; }

  // Đóng khuôn ở khay ti, góc trên trái (r0, c0).
  function stamp(s, ti, r0, c0) {
    if (busy(s)) return null;
    const sh = s.sheet;
    if (ti < 0 || ti >= sh.tray.length || s.used[ti]) return null;
    const shape = SHAPES[sh.tray[ti]];
    if (r0 < 0 || c0 < 0 || r0 + shape.h > sh.N || c0 + shape.w > sh.N) return null;
    startClock(s);
    const cells = cellsAt(shape, r0, c0, sh.N);
    const bad = cells.filter((q) => s.print[q] + 1 > sh.target[q]);
    if (bad.length) {
      // Mực đè quá mẫu: khuôn bị nhấc ra, tờ không còn "in sạch".
      const lem = bad.some((q) => s.print[q] + 1 >= 3);
      const blank = bad.some((q) => sh.target[q] === 0);
      s.lifts += 1;
      breakStreak(s);
      const ev = { kind: "smudge", ti, r0, c0, cells, bad, lem, blank,
        layers: cells.map((q) => s.print[q] + 1), penalty: s.mode === "timed" ? LIFT_PENALTY : 0 };
      s.events.push(ev);
      penalize(s, LIFT_PENALTY);
      return ev;
    }
    const before = matched(s);
    for (const q of cells) s.print[q]++;
    s.used[ti] = true;
    s.placed.push({ ti, r0, c0 });
    s.stamps += 1;
    const after = matched(s);
    const ev = { kind: "stamp", ti, r0, c0, cells, gain: after - before, matched: after, total: s.print.length,
      layers: cells.map((q) => s.print[q]) };
    s.events.push(ev);
    if (after === s.print.length) win(s);
    return ev;
  }

  function win(s) {
    const sh = s.sheet;
    s.sheets += 1;
    if (s.clean) { s.streak += 1; s.cleanSheets += 1; } else s.streak = 0;
    s.bestStreak = Math.max(s.bestStreak, s.streak);
    const mult = s.clean ? Math.min(5, Math.max(1, s.streak)) : 1;
    const base = 10 * sh.k + 5 * sh.gold;
    const par = 2 + 3 * sh.k;
    const speed = s.mode === "timed" ? Math.max(0, Math.round((par - s.sheetTime) * 2)) : 0;
    const points = base * mult + speed;
    s.score += points;
    let bonus = 0;
    if (s.mode === "timed") {
      bonus = Math.round((4 + 2.5 * sh.k) * params(sh.n).decay * 10) / 10;
      s.clock += bonus;
    }
    s.trans = TRANSITION;
    s.n += 1;
    s.next = generate(s.n, s.rand);
    s.events.push({ kind: "win", points, base, mult, speed, bonus, clean: s.clean, streak: s.streak,
      sheets: s.sheets, time: s.sheetTime, name: sh.name });
  }

  // Gỡ khuôn vừa đóng, hoặc khuôn của khay ti nếu có.
  function undo(s, ti) {
    if (busy(s) || !s.placed.length) return null;
    let k = s.placed.length - 1;
    if (ti != null) { k = s.placed.findIndex((p) => p.ti === ti); if (k < 0) return null; }
    const p = s.placed.splice(k, 1)[0];
    const cells = cellsAt(SHAPES[s.sheet.tray[p.ti]], p.r0, p.c0, s.sheet.N);
    for (const q of cells) s.print[q]--;
    s.used[p.ti] = false;
    s.undos += 1;
    breakStreak(s);
    const ev = { kind: "undo", ti: p.ti, r0: p.r0, c0: p.c0, cells };
    s.events.push(ev);
    return ev;
  }

  // Gỡ hết khuôn trên tờ.
  function clear(s) {
    if (busy(s) || !s.placed.length) return null;
    const placed = s.placed;
    s.placed = [];
    s.used = s.sheet.tray.map(() => false);
    s.print = new Array(s.print.length).fill(0);
    s.undos += placed.length;
    breakStreak(s);
    const ev = { kind: "clear", placed };
    s.events.push(ev);
    return ev;
  }

  // Gợi ý: đặt khuôn nào ở đâu, hoặc gỡ khuôn nào nếu đã vào ngõ cụt.
  function hint(s) {
    if (busy(s)) return null;
    const sh = s.sheet;
    startClock(s);
    let ev;
    const way = solve(sh.N, sh.target, sh.tray, s.used, s.print);
    if (way && way.length) ev = { kind: "hint", place: way[0] };
    else {
      let k = -1;
      for (let j = s.placed.length - 1; j >= 0 && k < 0; j--) {
        const rest = s.placed.filter((_, q) => q !== j);
        const used = sh.tray.map((_, ti) => rest.some((p) => p.ti === ti));
        if (solve(sh.N, sh.target, sh.tray, used, printOf(sh.N, sh.tray, rest))) k = j;
      }
      if (k < 0 && s.placed.length) k = s.placed.length - 1;
      ev = { kind: "hint", remove: k >= 0 ? s.placed[k].ti : -1 };
    }
    s.hints += 1;
    breakStreak(s);
    ev.penalty = s.mode === "timed" ? HINT_PENALTY : 0;
    s.events.push(ev);
    penalize(s, HINT_PENALTY);
    return ev;
  }

  function update(s, dt) {
    if (s.over) return;
    if (s.trans > 0) {
      s.trans -= dt;
      if (s.trans <= 0) {
        s.trans = 0;
        setSheet(s, s.next);
        s.next = null;
        s.events.push({ kind: "sheet", n: s.n, name: s.sheet.name });
      }
      return;
    }
    if (!s.started) return;
    s.sheetTime += dt;
    if (s.mode === "timed") {
      s.clock -= dt;
      if (s.clock <= 0) { s.clock = 0; endGame(s); }
    }
  }

  // Người chơi tự nghỉ (dùng cho chế độ thong thả).
  function quit(s) { endGame(s); }

  const api = { SHAPES, MOTIFS, START_CLOCK, LIFT_PENALTY, HINT_PENALTY, TRANSITION,
    rng, params, cellsAt, placeFor, printOf, solve, generate, newGame, stamp, undo, clear, hint,
    update, quit, matched, isDone };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.InTem = api;
})(typeof window !== "undefined" ? window : globalThis);
