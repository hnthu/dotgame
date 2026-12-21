"use strict";
// Hẻm Lên Đèn: luật chơi thuần, không đụng tới DOM, để test bằng Node.
(function (root) {
  const WALL = 0, PATH = 1, OPEN = 2, LAMP = 3, WIN = 4;
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // lên, phải, xuống, trái
  const DIR_NAMES = ["lên", "phải", "xuống", "trái"];
  const COLS = 5;
  const REACH = 3;          // tia rọi tối đa 3 ô
  const MAX_LAMPS = 9;      // phím 1–9
  const MAX_LIVES = 3;
  const MAX_BATTERY = 100;
  const DRAIN = 2.2;        // % pin mỗi giây cho mỗi đèn đang bật
  const READY = 2;          // giây bé đứng đợi ở đầu hẻm (trừ hẻm đầu tiên)
  const HOME_T = 1.6;       // giây chuyển sang hẻm kế
  const WAKE_DECAY = 0.6;   // giây để vòng thức tụt từ đầy về 0 khi hết rọi
  const LOW = 25;
  const POINTS = { step: 5, home: 50, quiet: 50, steady: 50 };
  const PICKUP = 15, PERFECT_REFILL = 5;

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

  // Độ khó theo số hẻm đã đi (n bắt đầu từ 0), không theo thời gian.
  function params(n) {
    return {
      rows: 7 + Math.min(3, Math.floor(n / 3)),
      step: Math.max(0.42, 0.95 - n * 0.045),      // giây mỗi bước
      hes: Math.max(0.7, 1.4 - n * 0.05),          // giây bé đứng sợ trước khi vấp
      wake: Math.max(0.55, 1.0 - n * 0.03),        // giây rọi liên tục thì hàng xóm thức
      windows: n === 0 ? 0 : Math.min(7, 1 + Math.floor((n - 1) * 0.6)),
      turn: Math.min(0.95, 0.75 + n * 0.02),       // khả năng hẻm rẽ ngang
      open: 0.14,
      refill: Math.max(4, 32 - n * 3),             // pin nạp khi về tới nhà
      pickup: n >= 2 && n % 3 === 2,
    };
  }

  function ray(lv, k, d) {
    const [dx, dy] = DIRS[d];
    let x = k % lv.cols, y = Math.floor(k / lv.cols);
    const out = [];
    for (let i = 0; i < REACH; i++) {
      x += dx; y += dy;
      if (x < 0 || y < 0 || x >= lv.cols || y >= lv.rows) break;
      const j = y * lv.cols + x, t = lv.grid[j];
      if (t === WALL || t === LAMP) break;
      out.push(j);
      if (t === WIN) break;
    }
    return out;
  }

  function hasWin(lv, cells) { return cells.some((c) => lv.grid[c] === WIN); }

  // Tính lại tia của mọi đèn và các hướng dùng được (tia có rọi trúng lối đi).
  function index(lv) {
    lv.rays = lv.lamps.map((k) => DIRS.map((_, d) => ray(lv, k, d)));
    // Đầu hẻm và cửa nhà luôn sáng sẵn, nên tia chỉ rọi hai ô đó không tính là dùng được.
    const ends = new Set([lv.path[0], lv.path[lv.path.length - 1]]);
    lv.useful = lv.rays.map((rs) => rs.map((r, d) => (r.some((c) => lv.grid[c] === PATH && !ends.has(c)) ? d : -1)).filter((d) => d >= 0));
    lv.windows = [];
    for (let i = 0; i < lv.grid.length; i++) if (lv.grid[i] === WIN) lv.windows.push(i);
    return lv;
  }

  // Ô lối đi nào có ít nhất một tia an toàn (không chạm cửa sổ) rọi tới.
  function safeCover(lv) {
    const cov = new Set();
    lv.rays.forEach((rs, i) => lv.useful[i].forEach((d) => {
      if (!hasWin(lv, rs[d])) for (const c of rs[d]) if (lv.grid[c] === PATH) cov.add(c);
    }));
    return cov;
  }
  function inner(lv) { return lv.path.slice(1, -1); } // đầu hẻm có đèn đường, nhà có đèn chờ

  function shuffle(a, rand) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function tryGenerate(rand, n) {
    const p = params(n), cols = COLS, rows = p.rows;
    const grid = new Array(cols * rows).fill(WALL);
    // Lối đi: từ hàng dưới cùng lên hàng trên cùng, rẽ ngang cách hàng để không tự chạm.
    let c = Math.floor(rand() * cols);
    const path = [];
    let lastLat = true, lats = 0;
    for (let r = rows - 1; r >= 0; r--) {
      path.push(r * cols + c);
      if (r >= 1 && r <= rows - 2 && !lastLat && rand() < p.turn) {
        let c2;
        do { c2 = Math.floor(rand() * cols); } while (c2 === c);
        const st = c2 > c ? 1 : -1;
        while (c !== c2) { c += st; path.push(r * cols + c); }
        lastLat = true; lats++;
      } else lastLat = false;
    }
    if (lats < 2) return null;
    for (const k of path) grid[k] = PATH;
    for (let k = 0; k < grid.length; k++) if (grid[k] === WALL && rand() < p.open) grid[k] = OPEN;
    const lv = { n, cols, rows, grid, path, lamps: [], pickup: -1 };
    index(lv);
    // Đèn: lần lượt che các ô lối chưa có tia an toàn, ưu tiên chỗ rọi được nhiều ô.
    for (let guard = 0; guard < 30; guard++) {
      const cov = safeCover(lv);
      const miss = inner(lv).filter((k) => !cov.has(k));
      if (!miss.length) break;
      if (lv.lamps.length >= MAX_LAMPS) return null;
      const target = miss[0], cands = [];
      for (let d = 0; d < 4; d++) {
        const [dx, dy] = DIRS[d];
        let x = target % cols, y = Math.floor(target / cols);
        for (let dist = 1; dist <= REACH; dist++) {
          x += dx; y += dy;
          if (x < 0 || y < 0 || x >= cols || y >= rows) break;
          const q = y * cols + x, t = grid[q];
          if (t === PATH) continue;
          if (t === LAMP || t === WIN) break;
          // Đèn đặt trên sân trống không được chắn tia của đèn khác.
          if (t === OPEN && lv.rays.some((rs, i) => lv.useful[i].some((dd) => rs[dd].includes(q)))) continue;
          grid[q] = LAMP;
          const r = ray(lv, q, (d + 2) % 4);
          grid[q] = t;
          const gain = r.filter((k) => miss.includes(k)).length;
          cands.push({ q, gain: gain + rand() * 0.9 });
          if (t === WALL) break;
        }
      }
      if (!cands.length) return null;
      cands.sort((a, b) => b.gain - a.gain);
      grid[cands[0].q] = LAMP;
      lv.lamps.push(cands[0].q);
      index(lv);
    }
    const cov0 = safeCover(lv);
    if (inner(lv).some((k) => !cov0.has(k))) return null;
    if (lv.lamps.length < 2) return null;
    // Cửa sổ: đặt ở bức tường cuối một tia có rọi lối, miễn lối vẫn còn tia an toàn.
    const wins = [];
    lv.lamps.forEach((k, i) => lv.useful[i].forEach((d) => {
      const r = lv.rays[i][d];
      if (r.length >= REACH) return;
      const last = r.length ? r[r.length - 1] : k;
      const [dx, dy] = DIRS[d];
      const x = last % cols + dx, y = Math.floor(last / cols) + dy;
      if (x < 0 || y < 0 || x >= cols || y >= rows) return;
      const q = y * cols + x;
      if (grid[q] === WALL && !wins.includes(q)) wins.push(q);
    }));
    shuffle(wins, rand);
    let placed = 0;
    for (const q of wins) {
      if (placed >= p.windows) break;
      grid[q] = WIN;
      index(lv);
      const cov = safeCover(lv);
      if (inner(lv).every((k) => cov.has(k))) placed++;
      else { grid[q] = WALL; index(lv); }
    }
    lv.wantWindows = p.windows;
    lv.placed = placed;
    if (p.pickup) lv.pickup = path[2 + Math.floor(rand() * Math.max(1, path.length - 4))];
    return lv;
  }

  function generate(rand, n) {
    let best = null;
    for (let a = 0; a < 300; a++) {
      const lv = tryGenerate(rand, n);
      if (!lv) continue;
      if (lv.placed >= lv.wantWindows) return lv;
      if (!best || lv.placed > best.placed) best = lv;
      if (a > 60 && best) return best;
    }
    return best;
  }

  // ---------- Trạng thái ván ----------
  function newGame(seed) {
    const s = {
      rand: rng(seed == null ? (Date.now() & 0xffffffff) : seed),
      n: -1, lives: MAX_LIVES, battery: MAX_BATTERY, score: 0, streak: 0, bestStreak: 0,
      alleys: 0, stars: 0, perfect: 0, stumbles: 0, wakes: 0, steps: 0, t: 0,
      over: false, reason: "", lowWarned: false, events: [],
    };
    startAlley(s);
    return s;
  }

  function startAlley(s) {
    s.n += 1;
    s.lv = generate(s.rand, s.n);
    s.p = params(s.n);
    s.dirs = s.lv.lamps.map(() => -1);
    s.gauge = s.lv.windows.map(() => 0);
    s.woken = s.lv.windows.map(() => false);
    s.walker = { i: 0, prog: 0, moving: false, hes: 0, dark: false };
    s.phase = "ready";
    s.readyT = s.n === 0 ? Infinity : READY; // hẻm đầu: bé đợi tới khi ô kế tiếp sáng
    s.alley = { stumbles: 0, wakes: 0 };
    s.pickupTaken = false;
    s.lit = computeLit(s);
    s.events.push({ kind: "alley", n: s.n });
  }

  function lampsOn(s) { return s.dirs.reduce((a, d) => a + (d >= 0 ? 1 : 0), 0); }

  function computeLit(s) {
    const lit = new Array(s.lv.grid.length).fill(0);
    s.dirs.forEach((d, i) => { if (d >= 0) for (const c of s.lv.rays[i][d]) lit[c]++; });
    return lit;
  }

  function isLit(s, cell) {
    const path = s.lv.path;
    return cell === path[0] || cell === path[path.length - 1] || s.lit[cell] > 0;
  }

  function end(s, reason) {
    s.over = true;
    s.reason = reason;
    s.phase = "over";
    s.events.push({ kind: "over", reason });
  }

  function lose(s, ev) {
    s.lives -= 1;
    s.streak = 0;
    ev.lives = s.lives;
    s.events.push(ev);
    if (s.lives <= 0) end(s, ev.kind);
  }

  function update(s, dt) {
    if (s.over) return;
    s.t += dt;
    if (s.phase === "home") {
      s.homeT -= dt;
      if (s.homeT <= 0) startAlley(s);
      return;
    }
    const on = lampsOn(s);
    if (on > 0) {
      s.battery -= DRAIN * on * dt;
      if (s.battery <= 0) {
        s.battery = 0;
        s.dirs.fill(-1);
        s.lit = computeLit(s);
        end(s, "battery");
        return;
      }
    }
    if (s.battery < LOW && !s.lowWarned) { s.lowWarned = true; s.events.push({ kind: "low" }); }
    if (s.battery > LOW + 15) s.lowWarned = false;
    s.lit = computeLit(s);
    // Cửa sổ nhà đang ngủ: rọi liên tục thì vòng thức đầy dần, hết rọi thì tụt lại.
    const wins = s.lv.windows;
    for (let i = 0; i < wins.length; i++) {
      if (s.woken[i]) continue;
      if (s.lit[wins[i]] > 0) {
        const before = s.gauge[i];
        s.gauge[i] += dt / s.p.wake;
        if (before === 0) s.events.push({ kind: "stir", win: i, cell: wins[i] });
        if (s.gauge[i] >= 1) {
          s.gauge[i] = 1;
          s.woken[i] = true;
          s.alley.wakes += 1;
          s.wakes += 1;
          lose(s, { kind: "wake", win: i, cell: wins[i] });
          if (s.over) return;
        }
      } else s.gauge[i] = Math.max(0, s.gauge[i] - dt / WAKE_DECAY);
    }
    if (s.phase === "ready") {
      s.readyT -= dt;
      // Bé chỉ xuất phát khi ô kế tiếp đã sáng, hoặc khi hết giờ đợi (hẻm đầu thì đợi mãi).
      if (isLit(s, s.lv.path[1]) || s.readyT <= 0) { s.phase = "walk"; s.events.push({ kind: "go" }); }
      else return;
    }
    walk(s, dt);
  }

  function walk(s, dt) {
    const w = s.walker, path = s.lv.path;
    if (w.moving) {
      w.prog += dt / s.p.step;
      if (w.prog < 1) return;
      w.i += 1; w.prog = 0; w.moving = false;
      const cell = path[w.i];
      if (!w.dark) { s.score += POINTS.step; s.steps += 1; }
      s.events.push({ kind: "step", cell, i: w.i, dark: w.dark });
      if (cell === s.lv.pickup && !s.pickupTaken) {
        s.pickupTaken = true;
        s.battery = Math.min(MAX_BATTERY, s.battery + PICKUP);
        s.events.push({ kind: "pickup", cell, amount: PICKUP });
      }
      if (w.i >= path.length - 1) arrive(s);
      return;
    }
    const next = path[w.i + 1];
    if (isLit(s, next)) {
      if (w.hes > 0) s.events.push({ kind: "calm" });
      w.moving = true; w.dark = false; w.hes = 0;
      return;
    }
    if (w.hes === 0) s.events.push({ kind: "hesitate", cell: next });
    w.hes += dt / s.p.hes;
    if (w.hes >= 1) {
      w.hes = 0; w.moving = true; w.dark = true;
      s.alley.stumbles += 1; s.stumbles += 1;
      lose(s, { kind: "stumble", cell: next });
    }
  }

  function arrive(s) {
    const a = s.alley;
    const quiet = a.wakes === 0, steady = a.stumbles === 0;
    const stars = 1 + (quiet ? 1 : 0) + (steady ? 1 : 0);
    if (stars === 3) { s.streak += 1; s.perfect += 1; } else s.streak = 0;
    s.bestStreak = Math.max(s.bestStreak, s.streak);
    const mult = stars === 3 ? Math.max(1, Math.min(4, s.streak)) : 1;
    const bonus = (POINTS.home + (quiet ? POINTS.quiet : 0) + (steady ? POINTS.steady : 0)) * mult;
    s.score += bonus;
    s.stars += stars;
    s.alleys += 1;
    const refill = s.p.refill + (stars === 3 ? PERFECT_REFILL : 0);
    s.battery = Math.min(MAX_BATTERY, s.battery + refill);
    let life = false;
    if (stars === 3 && s.streak % 3 === 0 && s.lives < MAX_LIVES) { s.lives += 1; life = true; }
    s.dirs.fill(-1);
    s.lit = computeLit(s);
    s.phase = "home";
    s.homeT = HOME_T;
    s.events.push({ kind: "arrive", stars, bonus, mult, refill, life, streak: s.streak, alleys: s.alleys });
  }

  // ---------- Thao tác ----------
  function setDir(s, i, d) {
    const prev = s.dirs[i];
    s.dirs[i] = d;
    s.lit = computeLit(s);
    const ev = { kind: "turn", lamp: i, dir: d, prev };
    s.events.push(ev);
    return ev;
  }
  function canAct(s, i) { return !s.over && s.phase !== "home" && i >= 0 && i < s.dirs.length; }

  // Chạm: tắt → hướng dùng được thứ nhất → thứ hai … → tắt.
  function turn(s, i) {
    if (!canAct(s, i)) return null;
    const u = s.lv.useful[i];
    if (!u.length) return null;
    const k = u.indexOf(s.dirs[i]);
    const d = k < 0 ? u[0] : (k + 1 < u.length ? u[k + 1] : -1);
    return setDir(s, i, d);
  }

  // Vuốt hoặc phím mũi tên: chọn thẳng hướng; chọn lại hướng đang bật thì tắt.
  function aim(s, i, d) {
    if (!canAct(s, i)) return null;
    if (!s.lv.useful[i].includes(d)) { s.events.push({ kind: "nope", lamp: i, dir: d }); return null; }
    return setDir(s, i, s.dirs[i] === d ? -1 : d);
  }

  function off(s, i) {
    if (!canAct(s, i) || s.dirs[i] < 0) return null;
    return setDir(s, i, -1);
  }

  function skip(s) { if (s.phase === "home") s.homeT = Math.min(s.homeT, 0.15); }

  function lampAt(lv, cell) { return lv.lamps.indexOf(cell); }

  // Tia của đèn i theo hướng d có rọi vào cửa sổ đang ngủ không.
  function unsafe(s, i, d) {
    return s.lv.rays[i][d].some((c) => { const w = s.lv.windows.indexOf(c); return w >= 0 && !s.woken[w]; });
  }

  const api = {
    WALL, PATH, OPEN, LAMP, WIN, DIRS, DIR_NAMES, COLS, REACH, MAX_LAMPS, MAX_LIVES, MAX_BATTERY,
    DRAIN, READY, HOME_T, LOW, POINTS, PICKUP, PERFECT_REFILL,
    rng, params, ray, index, safeCover, generate, newGame, startAlley, update, turn, aim, off, skip,
    lampAt, lampsOn, isLit, unsafe, computeLit,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.HemDen = api;
})(typeof window !== "undefined" ? window : globalThis);
