"use strict";
// Thùng Xe 5 Giờ: luật chơi thuần, không đụng tới DOM, để test bằng Node.
(function (root) {
  const ITEMS = 6;               // mỗi chuyến luôn sáu món
  const START_CLOCK = 60;        // giây tới 17:00 lúc vào ca (1 giây thật = 1 phút trong game)
  const MAX_CLOCK = 120;
  const HINT_COST = 8;           // gợi ý tốn 8 giây đồng hồ
  const NAMES = {
    hot: ["Phở bò", "Bánh mì nóng", "Xôi gà", "Cơm tấm", "Bánh bao", "Bắp luộc", "Hủ tiếu", "Lẩu mang về", "Bánh cuốn", "Cháo sườn"],
    cold: ["Chè đá", "Trà sữa", "Kem dừa", "Sữa chua", "Nước mía", "Rau câu", "Cá ướp đá", "Trà tắc", "Sinh tố", "Yaourt đá"],
    heavy: ["Bao gạo", "Thùng nước suối", "Két nước ngọt", "Thùng sữa", "Bao cám"],
    plain: ["Khăn giấy", "Hoa tươi", "Bịch trái cây", "Hộp bánh", "Túi rau", "Thùng giấy", "Ly nhựa", "Hộp quà", "Báo chiều", "Chậu cây", "Bó nhang", "Đèn lồng"],
  };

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

  // Độ khó theo số chuyến: thùng to dần, ít chỗ thừa dần, món to dần, thêm luật mới.
  function level(n) {
    let L;
    if (n <= 2) L = { cols: 4, rows: 4, blocked: 1, slack: n === 1 ? 4 : 3, min: 1, max: 3, hot: 1, cold: 1, heavy: 0, door: 1 };
    else if (n <= 4) L = { cols: 4, rows: 5, blocked: 2, slack: 3, min: 1, max: 4, hot: 1, cold: 1, heavy: 0, door: 1 };
    else if (n === 5) L = { cols: 5, rows: 5, blocked: 2, slack: 4, min: 2, max: 4, hot: 2, cold: 1, heavy: 0, door: 1 };
    else if (n <= 8) L = { cols: 5, rows: 5, blocked: 2, slack: n <= 6 ? 3 : 2, min: 2, max: 4, hot: 2, cold: 1, heavy: 1, door: 1 };
    else if (n <= 11) L = { cols: 5, rows: 5, blocked: 2, slack: n <= 10 ? 2 : 1, min: 2, max: 5, hot: 2, cold: 2, heavy: 1, door: 1 };
    else L = { cols: 5, rows: 6, blocked: 3, slack: n < 16 ? 3 : 2, min: 3, max: 5, hot: 2, cold: 2, heavy: 1, door: 2 };
    // Chuyến khó phải có vài cách xếp, để không thành câu đố chỉ một đáp án khi đồng hồ đang chạy.
    L.minSol = n >= 9 ? 3 : 1;
    L.n = n;
    // Thêm giờ khi giao xong, giảm dần về 0 ở chuyến 31: chơi giỏi mấy rồi cũng tới 5 giờ.
    L.timeBonus = Math.max(0, Math.round((18 - 0.6 * (n - 1)) * 10) / 10);
    return L;
  }

  function rotate(shape, r) {
    let t = shape.map((p) => [p[0], p[1]]);
    for (let i = 0; i < (r % 4 + 4) % 4; i++) t = t.map(([x, y]) => [-y, x]);
    const mx = Math.min(...t.map((p) => p[0])), my = Math.min(...t.map((p) => p[1]));
    return t.map((p) => [p[0] - mx, p[1] - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  }
  function dims(shape) {
    return { w: 1 + Math.max(...shape.map((p) => p[0])), h: 1 + Math.max(...shape.map((p) => p[1])) };
  }

  function shuffle(a, rand) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function randomSizes(k, total, min, max, rand) {
    const s = new Array(k).fill(min);
    let left = total - k * min;
    if (left < 0) return null;
    while (left > 0) {
      const open = [];
      for (let i = 0; i < k; i++) if (s[i] < max) open.push(i);
      if (!open.length) return null;
      s[open[Math.floor(rand() * open.length)]]++;
      left--;
    }
    return s;
  }

  function neighbors(i, cols, rows) {
    const x = i % cols, y = Math.floor(i / cols), out = [];
    if (x > 0) out.push(i - 1);
    if (x < cols - 1) out.push(i + 1);
    if (y > 0) out.push(i - cols);
    if (y < rows - 1) out.push(i + cols);
    return out;
  }

  // Sinh một chuyến bằng cách chia thùng thành các món trước, rồi mới gắn nhãn
  // theo chính cách chia đó, nên chuyến nào cũng có ít nhất một lời giải.
  function generate(n, rand) {
    // Nếu cách chia quá chật mãi không ra, nới thêm một ô thừa rồi thử lại.
    for (let extra = 0; extra < 4; extra++) {
      const pz = tryGenerate(n, rand, extra);
      if (pz) return pz;
    }
    throw new Error("không sinh được chuyến " + n);
  }

  function tryGenerate(n, rand, extra) {
    const L = level(n);
    L.slack += extra;
    const { cols, rows } = L, total = cols * rows;
    for (let attempt = 0; attempt < 400; attempt++) {
      const inner = [];
      for (let i = cols; i < total - cols; i++) inner.push(i); // kiện gửi sẵn không nằm ở hàng cửa hay hàng cabin
      const blocked = shuffle(inner, rand).slice(0, L.blocked).sort((a, b) => a - b);
      const isBlocked = new Array(total).fill(false);
      for (const b of blocked) isBlocked[b] = true;
      const freeCells = [];
      for (let i = 0; i < total; i++) if (!isBlocked[i]) freeCells.push(i);
      const sizes = randomSizes(ITEMS, freeCells.length - L.slack, L.min, L.max, rand);
      if (!sizes) continue;
      const owner = new Array(total).fill(-1);
      const pieces = [];
      const seeds = shuffle(freeCells.slice(), rand).slice(0, ITEMS);
      seeds.forEach((c, k) => { owner[c] = k; pieces.push([c]); });
      let ok = true;
      for (let guard = 0; guard < 200; guard++) {
        const growing = [];
        for (let k = 0; k < ITEMS; k++) if (pieces[k].length < sizes[k]) growing.push(k);
        if (!growing.length) break;
        let progress = false;
        for (const k of shuffle(growing, rand)) {
          const cand = [];
          for (const c of pieces[k]) for (const nb of neighbors(c, cols, rows)) if (!isBlocked[nb] && owner[nb] < 0) cand.push(nb);
          if (!cand.length) continue;
          const c = cand[Math.floor(rand() * cand.length)];
          owner[c] = k; pieces[k].push(c); progress = true;
        }
        if (!progress) { ok = false; break; }
      }
      if (!ok || pieces.some((p, k) => p.length !== sizes[k])) continue;

      // Gắn nhãn theo lời giải đã có.
      const touchesRow = (p, row) => p.some((c) => Math.floor(c / cols) === row);
      const doorCand = shuffle(pieces.map((p, k) => k).filter((k) => touchesRow(pieces[k], rows - 1)), rand);
      if (doorCand.length < L.door) continue;
      const doors = doorCand.slice(0, L.door);
      let heavy = -1;
      if (L.heavy) {
        const hc = pieces.map((p, k) => k).filter((k) => !doors.includes(k) && touchesRow(pieces[k], 0));
        if (!hc.length) continue;
        heavy = hc[Math.floor(rand() * hc.length)];
      }
      const adj = pieces.map(() => new Set());
      for (let i = 0; i < total; i++) {
        if (owner[i] < 0) continue;
        for (const nb of neighbors(i, cols, rows)) if (owner[nb] >= 0 && owner[nb] !== owner[i]) adj[owner[i]].add(owner[nb]);
      }
      const pool = pieces.map((p, k) => k).filter((k) => k !== heavy);
      let temps = null;
      for (let t = 0; t < 80 && !temps; t++) {
        const pick = shuffle(pool.slice(), rand);
        const hot = pick.slice(0, L.hot), cold = pick.slice(L.hot, L.hot + L.cold);
        if (hot.some((h) => cold.some((c) => adj[h].has(c)))) continue;
        // Cho luật nóng lạnh có nghĩa: ít nhất một cặp nóng lạnh nằm gần nhau (cách một món).
        const near = hot.some((h) => cold.some((c) => [...adj[h]].some((m) => adj[m].has(c))));
        if (!near && t < 60) continue;
        temps = { hot, cold };
      }
      if (!temps) continue;

      const used = new Set();
      const pickName = (list) => {
        const free = list.filter((x) => !used.has(x));
        const nm = free[Math.floor(rand() * free.length)];
        used.add(nm);
        return nm;
      };
      const items = [], solution = {};
      const order = shuffle(pieces.map((p, k) => k), rand);
      order.forEach((k, id) => {
        const p = pieces[k];
        const xs = p.map((c) => c % cols), ys = p.map((c) => Math.floor(c / cols));
        const mx = Math.min(...xs), my = Math.min(...ys);
        const base = p.map((c) => [c % cols - mx, Math.floor(c / cols) - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
        const temp = temps.hot.includes(k) ? "hot" : temps.cold.includes(k) ? "cold" : null;
        const isHeavy = k === heavy;
        const door = doors.includes(k) ? doors.indexOf(k) + 1 : 0;
        const presented = Math.floor(rand() * 4);
        const shape = rotate(base, presented);
        // Xoay thêm solRot lần (theo chiều kim đồng hồ) để về đúng hình trong lời giải.
        let solRot = 0;
        for (let r = 0; r < 4; r++) if (JSON.stringify(rotate(shape, r)) === JSON.stringify(base)) { solRot = r; break; }
        const name = pickName(temp ? NAMES[temp] : isHeavy ? NAMES.heavy : NAMES.plain);
        items.push({ id, shape, size: p.length, temp, heavy: isHeavy, door, name });
        solution[id] = { rot: solRot, x: mx, y: my, cells: p.slice().sort((a, b) => a - b) };
      });
      if (L.minSol > 1 && attempt < 300 && solve({ cols, rows, blocked, items }, {}, null, L.minSol) < L.minSol) continue;
      const puzzle = { n, cols, rows, blocked, items, solution, rules: { heavy: !!L.heavy, door: L.door, hot: L.hot, cold: L.cold }, timeBonus: L.timeBonus };
      puzzle.par = Math.round(6 + items.reduce((a, it) => a + it.size, 0) * 0.5);
      return puzzle;
    }
    return null;
  }

  // Các ô mà món chiếm nếu đặt góc trên trái (x, y) với số lần xoay rot. Trả về null nếu lòi ra ngoài.
  function cellsOf(pz, item, rot, x, y) {
    const out = [];
    for (const [dx, dy] of rotate(item.shape, rot)) {
      const cx = x + dx, cy = y + dy;
      if (cx < 0 || cy < 0 || cx >= pz.cols || cy >= pz.rows) return null;
      out.push(cy * pz.cols + cx);
    }
    return out;
  }

  function touching(pz, a, b) {
    for (const i of a) for (const j of b) {
      const ax = i % pz.cols, ay = Math.floor(i / pz.cols), bx = j % pz.cols, by = Math.floor(j / pz.cols);
      if (Math.abs(ax - bx) + Math.abs(ay - by) === 1) return true;
    }
    return false;
  }

  // Kiểm tra một cách đặt theo luật. placed: { id: { cells } }.
  function check(pz, placed, id, rot, x, y) {
    const item = pz.items[id];
    const cells = cellsOf(pz, item, rot, x, y);
    if (!cells) return { ok: false, reason: "bounds" };
    if (cells.some((c) => pz.blocked.includes(c))) return { ok: false, reason: "blocked", cells };
    for (const k in placed) {
      if (Number(k) === id) continue;
      if (cells.some((c) => placed[k].cells.includes(c))) return { ok: false, reason: "overlap", cells, other: Number(k) };
    }
    if (item.temp) {
      for (const k in placed) {
        const o = pz.items[k];
        if (Number(k) === id || !o.temp || o.temp === item.temp) continue;
        if (touching(pz, cells, placed[k].cells)) return { ok: false, reason: "temp", cells, other: Number(k) };
      }
    }
    if (item.door && !cells.some((c) => Math.floor(c / pz.cols) === pz.rows - 1)) return { ok: false, reason: "door", cells };
    if (item.heavy && !cells.some((c) => c < pz.cols)) return { ok: false, reason: "heavy", cells };
    return { ok: true, cells };
  }

  // Tìm một cách xếp đủ sáu món, giữ nguyên các món đã đặt. prefer: cách đặt nên thử trước.
  // countCap: đếm số cách xếp (dừng ở countCap) thay vì trả về một cách.
  function solve(pz, fixed, prefer, countCap) {
    fixed = fixed || {};
    const bit = (cells) => cells.reduce((m, c) => m | (1 << c), 0);
    const nbit = (cells) => {
      let m = 0;
      for (const c of cells) for (const nb of neighbors(c, pz.cols, pz.rows)) m |= 1 << nb;
      return m;
    };
    let used = bit(pz.blocked), hotM = 0, coldM = 0, hotN = 0;
    const res = {};
    for (const k in fixed) {
      const it = pz.items[k], m = bit(fixed[k].cells);
      if (used & m) return countCap ? 0 : null;
      used |= m;
      if (it.temp === "hot") { hotM |= m; hotN |= nbit(fixed[k].cells); }
      if (it.temp === "cold") coldM |= m;
      res[k] = fixed[k];
    }
    if (hotN & coldM) return countCap ? 0 : null;
    const todo = pz.items.filter((it) => !fixed[it.id]);
    const opts = {};
    for (const it of todo) {
      const list = [], seen = new Set();
      for (let r = 0; r < 4; r++) {
        const d = dims(rotate(it.shape, r));
        for (let y = 0; y <= pz.rows - d.h; y++) for (let x = 0; x <= pz.cols - d.w; x++) {
          const cells = cellsOf(pz, it, r, x, y);
          const key = cells.slice().sort((a, b) => a - b).join(",");
          if (seen.has(key)) continue;
          seen.add(key);
          if (cells.some((c) => pz.blocked.includes(c))) continue;
          if (it.door && !cells.some((c) => Math.floor(c / pz.cols) === pz.rows - 1)) continue;
          if (it.heavy && !cells.some((c) => c < pz.cols)) continue;
          list.push({ rot: r, x, y, cells, m: bit(cells), n: nbit(cells) });
        }
      }
      const pf = prefer && prefer[it.id];
      if (pf) { const pm = bit(pf.cells); list.sort((a, b) => (b.m === pm) - (a.m === pm)); }
      opts[it.id] = list;
    }
    todo.sort((a, b) => opts[a.id].length - opts[b.id].length);
    let nodes = 0, found = 0;
    function go(k) {
      if (k === todo.length) { found++; return !countCap || found >= countCap; }
      if (++nodes > 200000) return false;
      const it = todo[k];
      for (const o of opts[it.id]) {
        if (used & o.m) continue;
        if (it.temp === "hot" && (o.n & coldM)) continue;
        if (it.temp === "cold" && (o.n & hotM)) continue;
        used |= o.m;
        if (it.temp === "hot") hotM |= o.m;
        if (it.temp === "cold") coldM |= o.m;
        res[it.id] = { rot: o.rot, x: o.x, y: o.y, cells: o.cells };
        if (go(k + 1)) return true;
        used &= ~o.m;
        if (it.temp === "hot") hotM &= ~o.m;
        if (it.temp === "cold") coldM &= ~o.m;
        delete res[it.id];
      }
      return false;
    }
    const done = go(0);
    if (countCap) return found;
    return done ? res : null;
  }
  function countSolutions(pz, cap) { return solve(pz, {}, null, cap); }

  // ---------- Một ca giao hàng ----------
  function newGame(opts) {
    opts = opts || {};
    const seed = opts.seed == null ? (Date.now() & 0xffffffff) : opts.seed;
    const s = {
      rand: rng(seed), mode: opts.mode === "zen" ? "zen" : "timed",
      trip: 0, score: 0, clock: START_CLOCK, combo: 0, bestCombo: 0,
      trips: 0, stars: 0, threeStars: 0, hintsUsed: 0,
      pz: null, placed: {}, rot: {}, lifts: 0, hints: 0, tripTime: 0,
      phase: "play", over: false, events: [], last: null,
    };
    nextTrip(s);
    return s;
  }

  function nextTrip(s) {
    if (s.over) return;
    s.trip += 1;
    s.pz = generate(s.trip, s.rand);
    s.placed = {}; s.rot = {}; s.lifts = 0; s.hints = 0; s.tripTime = 0; s.last = null;
    for (const it of s.pz.items) s.rot[it.id] = 0;
    s.phase = "play";
    const prev = s.trip > 1 ? level(s.trip - 1) : null, L = level(s.trip);
    const news = [];
    if (prev && !prev.heavy && L.heavy) news.push("heavy");
    if (prev && prev.door < L.door) news.push("door2");
    if (prev && (prev.cols !== L.cols || prev.rows !== L.rows)) news.push("bigger");
    s.events.push({ kind: "trip-start", trip: s.trip, news });
  }

  function update(s, dt) {
    if (s.over || s.phase !== "play") return;
    s.tripTime += dt;
    if (s.mode === "timed") {
      s.clock -= dt;
      if (s.clock <= 0) end(s);
    }
  }

  function end(s) {
    if (s.over) return;
    s.clock = Math.max(0, s.clock);
    s.over = true;
    s.phase = "over";
    s.events.push({ kind: "over", score: s.score, trips: s.trips });
  }

  function rotateHeld(s, id, dir) {
    if (s.over || s.phase !== "play" || !s.pz.items[id] || s.placed[id]) return false;
    s.rot[id] = ((s.rot[id] + (dir || 1)) % 4 + 4) % 4;
    s.events.push({ kind: "rotate", id });
    return true;
  }

  function place(s, id, x, y, rot) {
    if (s.over || s.phase !== "play" || !s.pz.items[id] || s.placed[id]) return { ok: false, reason: "busy" };
    if (rot != null) s.rot[id] = ((rot % 4) + 4) % 4;
    const r = check(s.pz, s.placed, id, s.rot[id], x, y);
    if (!r.ok) { s.events.push({ kind: "refuse", id, reason: r.reason, other: r.other, cells: r.cells }); return r; }
    s.placed[id] = { rot: s.rot[id], x, y, cells: r.cells };
    s.last = id;
    s.events.push({ kind: "place", id, cells: r.cells });
    if (Object.keys(s.placed).length === s.pz.items.length) finishTrip(s);
    return r;
  }

  function lift(s, id) {
    if (s.over || s.phase !== "play" || !s.placed[id]) return false;
    s.rot[id] = s.placed[id].rot;
    delete s.placed[id];
    s.lifts += 1;
    s.events.push({ kind: "lift", id });
    return true;
  }

  function undo(s) {
    const ids = Object.keys(s.placed);
    if (!ids.length) return false;
    const id = s.last != null && s.placed[s.last] ? s.last : Number(ids[ids.length - 1]);
    s.last = null;
    return lift(s, id) ? id : false;
  }

  function scoreTrip(s) {
    const pz = s.pz;
    const tidy = s.lifts === 0 && s.hints === 0;
    const fast = s.tripTime <= pz.par && s.hints === 0;
    const stars = 1 + (tidy ? 1 : 0) + (fast ? 1 : 0);
    const base = 100 + 15 * (s.trip - 1);
    const speed = s.hints ? 0 : Math.max(0, Math.round((pz.par - s.tripTime) * 5));
    const tidyBonus = tidy ? 50 : 0;
    const combo = tidy ? s.combo + 1 : 0;
    const mult = 1 + 0.25 * Math.min(4, combo);
    const points = Math.round((base + speed + tidyBonus) * mult);
    const time = s.mode === "timed" && pz.timeBonus > 0 ? pz.timeBonus + (tidy ? 2 : 0) : 0;
    return { stars, base, speed, tidyBonus, combo, mult, points, time, tidy, fast };
  }

  function finishTrip(s) {
    const r = scoreTrip(s);
    s.combo = r.combo;
    s.bestCombo = Math.max(s.bestCombo, s.combo);
    s.score += r.points;
    s.trips += 1;
    s.stars += r.stars;
    if (r.stars === 3) s.threeStars += 1;
    if (s.mode === "timed") s.clock = Math.min(MAX_CLOCK, s.clock + r.time);
    s.phase = "done";
    s.events.push(Object.assign({ kind: "trip", trip: s.trip, tripTime: s.tripTime }, r));
  }

  // Gợi ý: chỉ chỗ cho một món, hoặc chỉ món nên nhấc ra nếu cách xếp hiện tại hết đường.
  function hint(s) {
    if (s.over || s.phase !== "play") return null;
    s.hints += 1;
    s.hintsUsed += 1;
    if (s.mode === "timed") { s.clock -= HINT_COST; if (s.clock <= 0) { end(s); return null; } }
    const sol = solve(s.pz, s.placed);
    let h;
    if (sol) {
      const free = s.pz.items.filter((it) => !s.placed[it.id]);
      const it = free.sort((a, b) => b.size - a.size)[0];
      const p = sol[it.id];
      h = { type: "put", id: it.id, rot: p.rot, x: p.x, y: p.y, cells: p.cells };
    } else {
      const full = solve(s.pz, {}, s.placed) || s.pz.solution;
      const key = (cells) => cells.slice().sort((a, b) => a - b).join();
      const ids = Object.keys(s.placed).map(Number);
      const wrong = ids.find((k) => key(full[k].cells) !== key(s.placed[k].cells));
      h = { type: "lift", id: wrong == null ? ids[0] : wrong };
    }
    s.events.push(Object.assign({}, h, { kind: "hint" }));
    return h;
  }

  const api = { ITEMS, START_CLOCK, MAX_CLOCK, HINT_COST, NAMES, rng, level, rotate, dims, generate, cellsOf, check, solve, countSolutions,
    newGame, nextTrip, update, end, rotateHeld, place, lift, undo, hint, scoreTrip };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.ThungXe = api;
})(typeof window !== "undefined" ? window : globalThis);
