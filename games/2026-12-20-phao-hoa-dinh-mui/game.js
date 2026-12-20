"use strict";
// Luật chơi Pháo Hoa Đinh Mùi: hàm thuần, không đụng tới DOM, để node test.js kiểm được.
(function (root) {
  const COLORS = [
    { name: "đỏ", fill: "#E4572E", dark: "#9c3318", glyph: "circle" },
    { name: "vàng", fill: "#F2C14E", dark: "#a97b12", glyph: "star" },
    { name: "xanh lá", fill: "#2BB37A", dark: "#17704b", glyph: "tri" },
    { name: "xanh trời", fill: "#4CB1F0", dark: "#1f6d9e", glyph: "diamond" },
    { name: "tím", fill: "#C77DDA", dark: "#7d3d91", glyph: "plus" }
  ];
  // Kích cỡ bức tranh và số màu tăng dần. Từ bức 6 trở đi giữ 12×12, 5 màu, ống pháo to dần tới bức 8.
  const LEVELS = [
    { n: 8, c: 3, chunks: [4, 5, 6], stalls: 5 },
    { n: 9, c: 3, chunks: [4, 5, 6, 7], stalls: 5 },
    { n: 10, c: 4, chunks: [4, 5, 6, 8], stalls: 5 },
    { n: 10, c: 4, chunks: [5, 6, 8, 10], stalls: 4 },
    { n: 11, c: 5, chunks: [5, 6, 8, 10], stalls: 4 },
    { n: 12, c: 5, chunks: [5, 7, 9, 12], stalls: 4 },
    { n: 12, c: 5, chunks: [6, 8, 10, 12], stalls: 4 },
    { n: 12, c: 5, chunks: [6, 9, 12, 15], stalls: 3 },
    { n: 12, c: 5, chunks: [8, 12, 16], stalls: 3 }
  ];
  const STALLS = 5; // số sạp nhiều nhất; bức khó có ít sạp hơn
  const RAIL_MAX = 3;
  const STACKS = 3;
  const FUSE = 2;   // mỗi ống chỉ được chạy tối đa 2 vòng dây đèn
  const HEARTS = 3; // số lần pháo xịt được phép trong cả lượt chơi

  function levelSpec(i) { return LEVELS[Math.min(i, LEVELS.length - 1)]; }

  // Bộ sinh số ngẫu nhiên có hạt giống (mulberry32), để mỗi ván tái lập được khi kiểm thử.
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Phủ giấy màu thành từng mảng liền nhau, mỗi màu đủ nhiều ô.
  function makeCovers(n, c, rand) {
    for (let attempt = 0; attempt < 50; attempt++) {
      const grid = new Array(n * n).fill(-1);
      const queue = [];
      const seeds = c * 2 + Math.floor(n / 4);
      for (let k = 0; k < seeds; k++) {
        let i;
        do { i = Math.floor(rand() * n * n); } while (grid[i] !== -1);
        grid[i] = k % c;
        queue.push(i);
      }
      const size = new Array(c).fill(0);
      grid.forEach(v => { if (v >= 0) size[v]++; });
      while (queue.length) {
        // Ưu tiên mở rộng màu đang ít ô để các màu cân đối hơn.
        let qi = Math.floor(rand() * queue.length);
        for (let tries = 0; tries < 2; tries++) {
          const alt = Math.floor(rand() * queue.length);
          if (size[grid[queue[alt]]] < size[grid[queue[qi]]]) qi = alt;
        }
        const i = queue[qi];
        queue[qi] = queue[queue.length - 1];
        queue.pop();
        const r = Math.floor(i / n), col = i % n;
        const nb = [];
        if (r > 0) nb.push(i - n);
        if (r < n - 1) nb.push(i + n);
        if (col > 0) nb.push(i - 1);
        if (col < n - 1) nb.push(i + 1);
        for (const j of nb) if (grid[j] === -1) { grid[j] = grid[i]; size[grid[i]]++; queue.push(j); }
      }
      const counts = new Array(c).fill(0);
      grid.forEach(v => counts[v]++);
      if (counts.every(k => k >= n)) return grid;
    }
    // Phương án dự phòng: sọc chéo, luôn đủ màu.
    return Array.from({ length: n * n }, (_, i) => (Math.floor(i / n) + i % n) % c);
  }

  // Chia ô thành ống pháo bằng cách bóc thử bức tranh từ ngoài vào trong:
  // mỗi ống lấy các ô cùng màu đang lộ ra, nên thứ tự trên chồng luôn có đường thắng.
  function makeTubes(n, grid, c, chunks, rand) {
    const g = grid.slice();
    let left = g.length, id = 0;
    const order = [];
    while (left > 0) {
      const exp = [...exposed(g, n)];
      const counts = new Array(c).fill(0);
      exp.forEach(i => counts[g[i]]++);
      let pick = rand() * exp.length, color = 0;
      for (; color < c; color++) { pick -= counts[color]; if (pick < 0) break; }
      color = Math.min(color, c - 1);
      while (counts[color] === 0) color = (color + 1) % c;
      const size = chunks[Math.floor(rand() * chunks.length)];
      let ammo = 0;
      while (ammo < size) {
        let hit = -1;
        for (const i of exposed(g, n)) if (g[i] === color) { hit = i; break; }
        if (hit < 0) break;
        g[hit] = -1; ammo++; left--;
      }
      const prev = order.length ? order[order.length - 1] : null;
      if (ammo < 3 && prev && prev.color === color) prev.ammo += ammo;
      else order.push({ id: ++id, color, ammo, fuse: FUSE });
    }
    const stacks = Array.from({ length: STACKS }, () => []);
    // Trộn nhẹ trong cửa sổ 3 ống để các chồng không lặp một nhịp cố định.
    for (let i = 0; i + 1 < order.length; i++) {
      if (rand() < 0.3) { const j = Math.min(order.length - 1, i + 1 + Math.floor(rand() * 2)); [order[i], order[j]] = [order[j], order[i]]; }
    }
    order.forEach((t, i) => stacks[i % STACKS].push(t));
    return { stacks, nextId: id };
  }

  function newLevel(levelIndex, seed, hearts) {
    const spec = levelSpec(levelIndex);
    const rand = rng(seed);
    const grid = makeCovers(spec.n, spec.c, rand);
    const { stacks, nextId } = makeTubes(spec.n, grid, spec.c, spec.chunks, rand);
    return {
      level: levelIndex, n: spec.n, c: spec.c, grid, stacks,
      stalls: new Array(spec.stalls).fill(null), rail: [],
      hearts: hearts === undefined ? HEARTS : hearts, over: false, won: false, score: 0, nextId, lost: null
    };
  }

  // Ô rãnh s (0 tới 4n-1, đi theo chiều kim đồng hồ từ góc trên trái) bắn thẳng vào trong.
  // Trả về chỉ số ô đầu tiên còn giấy trên đường bắn, hoặc -1.
  function lineFor(n, s) {
    const side = Math.floor(s / n), k = s % n, cells = [];
    for (let d = 0; d < n; d++) {
      if (side === 0) cells.push(d * n + k);                      // cạnh trên, bắn xuống
      else if (side === 1) cells.push(k * n + (n - 1 - d));       // cạnh phải, bắn sang trái
      else if (side === 2) cells.push((n - 1 - d) * n + (n - 1 - k)); // cạnh dưới, bắn lên
      else cells.push((n - 1 - k) * n + d);                       // cạnh trái, bắn sang phải
    }
    return cells;
  }

  function targetFor(grid, n, s) {
    for (const i of lineFor(n, s)) if (grid[i] !== -1) return i;
    return -1;
  }

  // Các ô đang lộ ra ngoài (có rãnh bắn tới được).
  function exposed(grid, n) {
    const set = new Set();
    for (let s = 0; s < 4 * n; s++) { const t = targetFor(grid, n, s); if (t >= 0) set.add(t); }
    return set;
  }

  function exposedOf(grid, n, color) {
    let k = 0;
    for (const i of exposed(grid, n)) if (color < 0 || grid[i] === color) k++;
    return k;
  }

  function railFull(state) { return state.rail.length >= RAIL_MAX; }

  // Đưa ống pháo lên dây đèn. from = { stack: i } hoặc { stall: i }.
  function launch(state, from) {
    if (state.over || state.won || railFull(state)) return false;
    let tube;
    if (from.stack !== undefined) {
      const st = state.stacks[from.stack];
      if (!st || !st.length) return false;
      tube = st.shift();
    } else {
      tube = state.stalls[from.stall];
      if (!tube) return false;
      state.stalls[from.stall] = null;
    }
    const minPos = state.rail.reduce((m, t) => Math.min(m, t.pos - 2), 0);
    tube.pos = Math.min(0, minPos);
    tube.hits = 0;
    state.rail.push(tube);
    return true;
  }

  function pointsFor(combo) { return 10 + 5 * Math.min(combo - 1, 10); }

  function remaining(state, color) {
    let k = 0;
    for (const v of state.grid) if (v === color) k++;
    return k;
  }

  // Một nhịp: mọi ống trên dây tiến một rãnh, bắn nếu ô đầu đường cùng màu.
  function step(state) {
    const ev = [];
    if (state.over || state.won) return ev;
    const n = state.n, lap = 4 * n;
    for (const tube of state.rail.slice()) {
      tube.pos++;
      if (tube.pos >= lap) {
        remove(state.rail, tube);
        if (tube.ammo <= 0) continue;
        delete tube.pos;
        tube.fuse--;
        const free = state.stalls.indexOf(null);
        if (tube.fuse > 0 && free >= 0) {
          state.stalls[free] = tube;
          ev.push({ type: "park", tube, stall: free });
          continue;
        }
        // Pháo xịt: hết ngòi hoặc không còn sạp. Mất một mạng, số viên còn lại quay về đáy chồng.
        const reason = tube.fuse <= 0 ? "fuse" : "full";
        state.hearts--;
        tube.fuse = FUSE;
        let target = 0;
        state.stacks.forEach((st, i) => { if (st.length < state.stacks[target].length) target = i; });
        state.stacks[target].push(tube);
        ev.push({ type: "dud", tube, reason, stack: target, hearts: state.hearts });
        if (state.hearts <= 0) {
          state.over = true;
          state.lost = { color: tube.color, ammo: tube.ammo, reason };
          ev.push({ type: "lose", tube, reason });
          return ev;
        }
        continue;
      }
      if (tube.pos < 0) continue;
      const t = targetFor(state.grid, n, tube.pos);
      if (t >= 0 && tube.ammo > 0 && (tube.color < 0 || state.grid[t] === tube.color)) {
        const color = state.grid[t];
        state.grid[t] = -1;
        tube.ammo--;
        tube.hits++;
        const points = pointsFor(tube.hits);
        state.score += points;
        ev.push({ type: "hit", tube, cell: t, slot: tube.pos, color, combo: tube.hits, points });
        if (tube.ammo === 0) { remove(state.rail, tube); ev.push({ type: "empty", tube, slot: tube.pos }); }
      }
    }
    // Phòng hờ: màu nào đã hết ô thì ống cùng màu tự tắt.
    for (let color = 0; color < state.c; color++) {
      if (remaining(state, color) > 0) continue;
      for (const t of state.rail.filter(t => t.color === color)) { remove(state.rail, t); ev.push({ type: "fizzle", tube: t }); }
      state.stalls.forEach((t, i) => { if (t && t.color === color) { state.stalls[i] = null; ev.push({ type: "fizzle", tube: t, stall: i }); } });
      state.stacks.forEach(st => {
        for (const t of st.filter(t => t.color === color)) { remove(st, t); ev.push({ type: "fizzle", tube: t }); }
      });
    }
    if (state.grid.every(v => v === -1)) {
      state.won = true;
      const emptyStalls = state.stalls.filter(t => !t).length;
      const bonus = 100 * (state.level + 1) + 50 * emptyStalls;
      state.score += bonus;
      ev.push({ type: "win", bonus, emptyStalls });
    }
    return ev;
  }

  function remove(arr, x) { const i = arr.indexOf(x); if (i >= 0) arr.splice(i, 1); }

  // Tổng số đạn mỗi màu (trên dây, sạp, chồng).
  function ammoByColor(state) {
    const out = new Array(state.c).fill(0);
    const add = t => { if (t && t.color >= 0) out[t.color] += t.ammo; };
    state.rail.forEach(add);
    state.stalls.forEach(add);
    state.stacks.forEach(st => st.forEach(add));
    return out;
  }

  const api = {
    COLORS, LEVELS, STALLS, RAIL_MAX, STACKS, FUSE, HEARTS, levelSpec, rng, makeCovers, makeTubes, newLevel,
    lineFor, targetFor, exposed, exposedOf, launch, step, pointsFor, remaining, ammoByColor, railFull
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PhaoLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
