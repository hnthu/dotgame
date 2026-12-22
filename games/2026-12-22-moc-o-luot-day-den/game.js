"use strict";
// Móc Ô Lướt Dây Đèn: luật chơi và vật lý thuần, không đụng tới DOM, để test bằng Node.
// Thế giới đo bằng đơn vị: khung dọc 360 × 640, 40 đơn vị = 1 mét, trục y hướng xuống.
// Game và bộ sinh màn dùng chung slideStep/flyStep, nên điều bộ sinh kiểm tra cũng là điều
// người chơi gặp.
(function (root) {
  const C = {
    G: 1200,            // trọng lực, đơn vị/giây²
    DRAG: 0.08,         // ma sát trên dây thường (mỗi giây)
    DRAG_ICE: 0,        // dây đóng băng: không ma sát
    VMIN: 300,          // sàn tốc độ trên dây: không bao giờ trượt lùi hay kẹt ở đáy dây
    VMAX: 800,          // trần tốc độ trên dây và lúc buông
    BOOST: 90,          // cú hất khi buông tay: nguồn năng lượng để tốc độ tăng dần
    PERFECT_KICK: 1.07, // buông trong vùng Bay Đẹp thì nhanh thêm 7%
    // Vùng Bay Đẹp theo tham số t của dây. Bản đầu là 0,85 tới 0,98, sát cột: chơi thử thấy nhắm giữa
    // vùng vàng mà muộn hai khung hình là đâm cột. Nay vùng kết thúc ở 0,90, chừa 8% dây làm khoảng đệm.
    // Vùng sớm hơn thì cú hất đến thường hơn, nên cú hất giảm từ 10% xuống 7% để tốc độ không leo thang.
    ZONE0: 0.80, ZONE1: 0.90,
    BONK_T: 0.98,       // giữ tới đây là đâm cột
    GRAB_MAX_T: 0.90,   // không móc vào đoạn cuối dây
    GRAB_KEEP: 0.80,    // giữ lại 80% tốc độ bay khi móc vào dây (0,95 thì chạm trần 800 sau 25 m, xem README)
    DT: 1 / 120,        // bước vật lý cố định
    FRAME: 1 / 60,      // giao diện lấy thao tác mỗi khung hình 60 Hz
    DEATH_Y: 600,       // mặt phố: rơi quá đây là thua
    FRAY_T: 0.9,        // dây sờn đứt sau chừng này giây bám
    UNIT_PER_M: 40,
    MULT_MAX: 5,
    BAY_DEP_PTS: 2,     // mỗi lần Bay Đẹp được 2 × hệ số nhân (5 thì điểm thưởng gấp 3 lần số mét)
    ASSIST_WIRES: 1, FIRST_RUN_ASSIST_WIRES: 3, // số dây đầu ván có tay đỡ (xem assistWindow)
    ANCHOR_MIN: 200, ANCHOR_MAX: 440,
    START_T: 0.1,       // bé treo sẵn ở đây khi bắt đầu ván
    CHECK_T: 0.15,      // bộ sinh kiểm tra từ điểm móc này
    SEGS: 24,           // số đoạn thẳng xấp xỉ dây để tìm điểm gần nhất
    AHEAD: 1400,        // luôn có dây sinh sẵn tới chừng này phía trước
    BEHIND: 400,        // bỏ dây ở xa phía sau
    BONK_VX: -60,
    TUTORIAL_M: 60, FIRST_RUN_TUTORIAL_M: 150,
    // Dây dự phòng: thử lần lượt, lấy dây đầu tiên qua kiểm tra. Dây đầu là của bản phản biện,
    // ba dây sau gần hơn để còn đỡ được khi bé tới nhanh (đo ở test.js mục 10).
    FALLBACKS: [{ gap: 60, dy: 30, L: 220, sag: 55 }, { gap: 45, dy: 30, L: 220, sag: 70 }, { gap: 30, dy: 30, L: 220, sag: 55 }, { gap: 30, dy: 0, L: 220, sag: 70 }],
    TRIES: 12,
    VMID: 550,          // tốc độ giữa để kiểm tra
    NEED_MID_CAP: 0.15, // ở tốc độ giữa đòi cửa sổ tối đa 0,15 giây (đo bằng mã thật, xem README)
    NEED_FAST: 0.06,    // ở tốc độ trần đòi ít nhất 0,06 giây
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
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, u) => a + (b - a) * u;

  // ---------- Dây: parabol giữa hai đầu neo ----------
  function makeWire(id, x0, y0, x1, y1, sag, type) {
    const w = { id, x0, y0, x1, y1, sag, L: x1 - x0, type: type || "plain", dead: false, snapped: false, easy: false, first: false };
    const pts = new Float64Array((C.SEGS + 1) * 2);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i <= C.SEGS; i++) {
      const x = x0 + (w.L * i) / C.SEGS, y = wireY(w, x);
      pts[i * 2] = x; pts[i * 2 + 1] = y;
      if (y < lo) lo = y;
      if (y > hi) hi = y;
    }
    // điểm thấp nhất thật của parabol (có thể nằm giữa hai điểm mẫu)
    const ts = 0.5 + (y1 - y0) / (8 * sag || 1);
    if (ts > 0 && ts < 1) hi = Math.max(hi, wireY(w, x0 + ts * w.L));
    w.pts = pts; w.topY = lo; w.lowY = hi;
    return w;
  }
  function wireT(w, x) { return (x - w.x0) / w.L; }
  function wireY(w, x) {
    const t = (x - w.x0) / w.L;
    return w.y0 + (w.y1 - w.y0) * t + 4 * w.sag * t * (1 - t);
  }
  function wireSlope(w, x) {
    const t = (x - w.x0) / w.L;
    return (w.y1 - w.y0) / w.L + (4 * w.sag * (1 - 2 * t)) / w.L;
  }
  function dragOf(w) { return w.type === "icy" ? C.DRAG_ICE : C.DRAG; }

  // Một bước trượt: st = { x, v }. Xuống dốc nhanh lên, lên dốc chậm lại, có sàn và trần.
  function slideStep(w, st, dt) {
    const sl = wireSlope(w, st.x), n = Math.sqrt(1 + sl * sl);
    const a = (C.G * sl) / n - dragOf(w) * st.v;
    st.v = clamp(st.v + a * dt, C.VMIN, C.VMAX);
    st.x += (st.v / n) * dt;
    return st;
  }
  // Một bước bay: p = { x, y, vx, vy }. Không cản không khí, không gió.
  function flyStep(p, dt) {
    p.vy += C.G * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    return p;
  }
  function inZone(t) { return t >= C.ZONE0 && t < C.ZONE1; }
  // Vận tốc lúc buông ở điểm x với tốc độ trên dây v.
  function releaseVel(w, x, v, kick) {
    const sl = wireSlope(w, x), n = Math.sqrt(1 + sl * sl);
    let sp = v + C.BOOST;
    if (kick && inZone(wireT(w, x))) sp *= C.PERFECT_KICK;
    sp = Math.min(C.VMAX, sp);
    return { vx: sp / n, vy: (sp * sl) / n };
  }

  // Điểm gần nhất trên dây: tìm đoạn gần nhất trong 24 đoạn rồi tinh chỉnh t trên đường cong.
  function nearestOnWire(w, px, py) {
    const P = w.pts;
    let bi = 0, bu = 0, bd = Infinity;
    for (let i = 0; i < C.SEGS; i++) {
      const ax = P[i * 2], ay = P[i * 2 + 1], bx = P[i * 2 + 2], by = P[i * 2 + 3];
      const dx = bx - ax, dy = by - ay;
      let u = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy);
      u = u < 0 ? 0 : u > 1 ? 1 : u;
      const qx = ax + dx * u - px, qy = ay + dy * u - py, d = qx * qx + qy * qy;
      if (d < bd) { bd = d; bi = i; bu = u; }
    }
    // tinh chỉnh bằng tìm kiếm tam phân quanh đoạn tốt nhất
    let lo = Math.max(0, (bi - 0.5) / C.SEGS), hi = Math.min(1, (bi + 1.5) / C.SEGS);
    const dist2 = (t) => { const x = w.x0 + t * w.L, y = wireY(w, x); return (x - px) * (x - px) + (y - py) * (y - py); };
    for (let k = 0; k < 18; k++) {
      const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
      if (dist2(m1) < dist2(m2)) hi = m2; else lo = m1;
    }
    let t = (lo + hi) / 2;
    const tSeg = (bi + bu) / C.SEGS;
    if (dist2(tSeg) < dist2(t)) t = tSeg;
    const x = w.x0 + t * w.L, y = wireY(w, x);
    return { t, x, y, d: Math.sqrt(dist2(t)) };
  }

  function grabR(d) { return lerp(52, 40, clamp(d / 1000, 0, 1)); }
  function needWindow(d) { return Math.max(0.10, 0.22 - 0.0001 * d); }

  // Thử một dây: trong tầm móc và không ở đoạn cuối dây thì trả về điểm móc.
  function tryGrab(w, px, py, R) {
    if (w.dead || w.x1 < px - R || w.x0 > px + R) return null;
    if (py < w.topY - R || py > w.lowY + R) return null;
    const n = nearestOnWire(w, px, py);
    if (n.d > R || n.t > C.GRAB_MAX_T) return null;
    n.w = w;
    return n;
  }

  // Từ điểm x trên dây w với tốc độ v, buông ngay thì có móc được dây next không?
  function fliesTo(w, x, v, next, R, kick) {
    const vel = releaseVel(w, x, v, kick);
    const p = { x, y: wireY(w, x), vx: vel.vx, vy: vel.vy };
    const xFar = next.x1 + R, yLow = next.lowY + R, xNear = next.x0 - R;
    for (let k = 0; k < 600; k++) {
      flyStep(p, C.DT);
      if (p.y > C.DEATH_Y || p.x > xFar) return false;
      if (p.vy > 0 && p.y > yLow) return false;   // đã ở dưới cả dây và đang rơi
      if (p.vx <= 0 && p.x < xNear) return false;
      if (p.x >= xNear) {
        if (p.y < next.topY - R || p.y > next.lowY + R) continue;
        const n = nearestOnWire(next, p.x, p.y);
        if (n.d <= R) return n.t <= C.GRAB_MAX_T;
      }
    }
    return false;
  }

  // Quét các thời điểm buông (mỗi khung hình 1/60 giây) từ điểm t0 với tốc độ v0.
  // Trả về đoạn liên tục dài nhất các lần buông vẫn móc được dây next.
  // o.R: tầm móc, o.maxHold: chỉ tính lần buông trước chừng này giây (dây sờn),
  // o.real: tính cả cú hất Bay Đẹp như trong game, o.need: dừng sớm khi đủ dài.
  function scanRelease(w, next, v0, t0, o) {
    o = o || {};
    const R = o.R == null ? grabR(0) : o.R;
    const maxHold = o.maxHold == null ? Infinity : o.maxHold;
    const st = { x: w.x0 + t0 * w.L, v: clamp(v0, C.VMIN, C.VMAX) };
    const xEnd = w.x0 + C.BONK_T * w.L;
    const per = Math.round(C.FRAME / C.DT);
    let k = 0, run = 0, runA = 0, best = 0, a = -1, b = -1;
    const oks = o.keep ? [] : null;
    while (st.x < xEnd && k * C.FRAME <= maxHold + 1e-9) {
      const ok = fliesTo(w, st.x, st.v, next, R, !!o.real);
      if (oks) oks.push({ ok, t: wireT(w, st.x), zone: inZone(wireT(w, st.x)) });
      if (ok) {
        if (run === 0) runA = k;
        run++;
        if (run > best) { best = run; a = runA; b = k; }
        if (o.need != null && best * C.FRAME >= o.need - 1e-9) break;
      } else run = 0;
      for (let i = 0; i < per && st.x < xEnd; i++) slideStep(w, st, C.DT);
      k++;
    }
    return { len: best * C.FRAME, a, b, frames: k, samples: oks };
  }
  function releaseWindow(w, next, vEntry, tGrab, o) { return scanRelease(w, next, vEntry, tGrab, o).len; }

  // Tay đỡ ở mấy dây đầu ván: mô phỏng trước đúng từng bước trượt từ trạng thái hiện tại,
  // tìm đoạn x mà buông ở đó vẫn tới dây sau (có cú hất Bay Đẹp như trong game).
  // Buông trước đoạn đó thì bé chưa buông (đỡ người mới chạm nhẹ rồi nhấc tay ngay),
  // giữ quá đoạn đó thì bé tự buông ở điểm cuối cùng còn tới (đỡ người giữ tới đâm cột).
  function assistWindow(s) {
    const w = s.cur, next = nextWire(s, w);
    if (!next) return null;
    const R = curR(s), st = { x: s.x, v: s.v }, xEnd = w.x0 + C.BONK_T * w.L;
    const xs = [];
    let a = -1, b = -1;
    for (let k = 0; k < 2000 && st.x < xEnd; k++) {
      xs.push(st.x);
      if (fliesTo(w, st.x, st.v, next, R, true)) { if (a < 0) a = k; b = k; } else if (a >= 0) break;
      slideStep(w, st, C.DT);
    }
    if (a < 0) return null;
    return { wireId: w.id, xa: xs[a], xm: xs[(a + b) >> 1], xb: xs[b], waited: false };
  }

  // Cặp dây có đạt chuẩn của bộ sinh không (mục 6 bản phản biện).
  function pairOK(prev, next, need, d) {
    const R = grabR(d);
    const maxHold = prev.type === "fray" ? C.FRAY_T - 0.1 : undefined;
    const o = { R, maxHold };
    return scanRelease(prev, next, C.VMIN, C.CHECK_T, Object.assign({ need }, o)).len >= need - 1e-9 &&
      scanRelease(prev, next, C.VMID, C.CHECK_T, Object.assign({ need: Math.min(need, C.NEED_MID_CAP) }, o)).len >= Math.min(need, C.NEED_MID_CAP) - 1e-9 &&
      scanRelease(prev, next, C.VMAX, C.CHECK_T, Object.assign({ need: C.NEED_FAST }, o)).len >= C.NEED_FAST - 1e-9;
  }

  // ---------- Độ khó theo quãng đường (mét) ----------
  const ROWS = [
    { gap: [50, 80], dy: [10, 40], L: [220, 220], sag: [55, 55], tilt: 0 },     // 0–60 m: làm quen
    { gap: [60, 120], dy: [-20, 60], L: [190, 240], sag: [45, 70], tilt: 0 },   // 60–300 m
    { gap: [80, 160], dy: [-40, 90], L: [180, 240], sag: [45, 75], tilt: 30 },  // 300–800 m
    { gap: [90, 190], dy: [-50, 110], L: [170, 230], sag: [40, 80], tilt: 30 }, // 800 m trở lên
  ];
  const KEYS = [[0, 0], [60, 0], [180, 1], [550, 2], [1000, 3]]; // [mét, hàng] nối mượt giữa các mốc
  function params(d) {
    let i = 0;
    while (i < KEYS.length - 1 && d >= KEYS[i + 1][0]) i++;
    const A = KEYS[i], B = KEYS[Math.min(i + 1, KEYS.length - 1)];
    const u = B[0] > A[0] ? clamp((d - A[0]) / (B[0] - A[0]), 0, 1) : 0;
    const ra = ROWS[A[1]], rb = ROWS[B[1]];
    const rng2 = (k) => [lerp(ra[k][0], rb[k][0], u), lerp(ra[k][1], rb[k][1], u)];
    return {
      gap: rng2("gap"), dy: rng2("dy"), L: rng2("L"), sag: rng2("sag"),
      tilt: lerp(ra.tilt, rb.tilt, u),
      icy: d < 250 ? 0 : lerp(0.15, 0.30, clamp((d - 250) / 750, 0, 1)),
      fray: d < 450 ? 0 : lerp(0.10, 0.25, clamp((d - 450) / 750, 0, 1)),
      grabR: grabR(d), need: needWindow(d), tutorial: d < C.TUTORIAL_M,
    };
  }

  function metresAt(s, x) { return Math.max(0, (x - s.startX) / C.UNIT_PER_M); }

  // Lần thử thứ i thu hẹp khoảng đề xuất dần về phía dễ (khe hẹp, dây sau thấp hơn một chút),
  // nên ít khi phải dùng dây dự phòng mà màn vẫn đa dạng.
  function proposal(s, prev, P, type, i) {
    const r = s.gen.rnd;
    const e = clamp((i || 0) / (C.TRIES - 1), 0, 1);
    const pick = (a) => lerp(a[0], a[1], r());
    const gap = lerp(P.gap[0], lerp(P.gap[1], P.gap[0], e), r());
    const dyLo = lerp(P.dy[0], Math.max(P.dy[0], Math.min(P.dy[1], 20)), e);
    const dyHi = lerp(P.dy[1], Math.max(dyLo, Math.min(P.dy[1], 45)), e);
    const L = pick(P.L), sag = pick(P.sag);
    const y0 = clamp(prev.y1 + lerp(dyLo, dyHi, r()), C.ANCHOR_MIN, C.ANCHOR_MAX);
    const y1 = clamp(y0 + (r() * 2 - 1) * P.tilt * (1 - e), C.ANCHOR_MIN, C.ANCHOR_MAX);
    const x0 = prev.x1 + gap;
    return makeWire(s.gen.nextId, x0, y0, x0 + L, y1, sag, type);
  }
  function fallbackWire(s, prev, easy) {
    let w = null;
    for (const F of C.FALLBACKS) {
      const x0 = prev.x1 + F.gap, y0 = clamp(prev.y1 + F.dy, C.ANCHOR_MIN, C.ANCHOR_MAX);
      w = makeWire(s.gen.nextId, x0, y0, x0 + F.L, y0, F.sag, "plain");
      const d = metresAt(s, w.x1);
      w.need = easy ? needWindow(0) : needWindow(d);
      if (pairOK(prev, w, w.need, d)) return w;
    }
    return w;
  }

  // Sinh dây kế tiếp sau dây cuối, luôn qua được kiểm tra cửa sổ buông tay.
  function genNext(s) {
    const g = s.gen, prev = s.wires[s.wires.length - 1];
    const d = metresAt(s, prev.x1);
    const P = params(d);
    let type = "plain";
    const r = g.rnd();
    if (!(g.lastHazard && d < 800)) {
      if (r < P.icy) type = "icy";
      else if (r < P.icy + P.fray) type = "fray";
    }
    const first = (type === "icy" && !g.seenIcy) || (type === "fray" && !g.seenFray);
    let chosen = null;
    for (let i = 0; i < C.TRIES && !chosen; i++) {
      const cand = proposal(s, prev, P, type, i);
      const dd = metresAt(s, cand.x1);
      const need = first || prev.first ? needWindow(0) : needWindow(dd);
      if (pairOK(prev, cand, need, dd)) { chosen = cand; chosen.need = need; }
    }
    if (!chosen) {
      chosen = fallbackWire(s, prev, prev.first);
      chosen.fallback = true;
      g.fallbacks++;
      type = "plain";
    }
    if (type === "icy" && !g.seenIcy) { g.seenIcy = true; chosen.first = true; }
    if (type === "fray" && !g.seenFray) { g.seenFray = true; chosen.first = true; }
    chosen.easy = chosen.first || prev.first;
    g.lastHazard = type !== "plain";
    g.nextId++;
    s.wires.push(chosen);
    return chosen;
  }

  function ensureWires(s) {
    while (s.wires[s.wires.length - 1].x1 < s.x + C.AHEAD) genNext(s);
    while (s.wires.length > 4 && s.wires[0].x1 < s.x - C.BEHIND && s.wires[0] !== s.cur) s.wires.shift();
  }

  // ---------- Ván chơi ----------
  function newGame(seed, opts) {
    opts = opts || {};
    const sd = seed == null ? (Date.now() & 0x7fffffff) : seed;
    const w0 = makeWire(0, 20, 230, 240, 230, 55, "plain");
    const x = w0.x0 + C.START_T * w0.L;
    const s = {
      seed: sd, mode: "ready", t: 0, acc: 0,
      wires: [w0], cur: w0, lastWireId: -1,
      x, y: wireY(w0, x), v: C.VMIN, vx: 0, vy: 0, grabT: 0,
      startX: x, maxX: x, metres: 0, bonus: 0, score: 0, mult: 1,
      pending: "start", lastRelease: null, heldInFlight: false, death: null,
      tutorialM: opts.firstRun ? C.FIRST_RUN_TUTORIAL_M : C.TUTORIAL_M, firstRun: !!opts.firstRun,
      assistLeft: opts.firstRun ? C.FIRST_RUN_ASSIST_WIRES : C.ASSIST_WIRES, assist: null,
      stats: { grabs: 0, bayDep: 0, bonks: 0, snaps: 0, bestMult: 1, topSpeed: C.VMIN, releases: 0 },
      gen: { rnd: rng(sd), nextId: 1, lastHazard: false, seenIcy: false, seenFray: false, fallbacks: 0 },
    };
    ensureWires(s);
    return s;
  }

  function speedOf(s) { return s.mode === "fly" ? Math.hypot(s.vx, s.vy) : s.v; }
  function curR(s) { return grabR(s.metres); }
  function nextWire(s, w) { const i = s.wires.indexOf(w || s.cur); return i >= 0 ? s.wires[i + 1] || null : null; }

  // Dây sẽ được móc nếu giơ ô ngay lúc này (gần nhất; bằng nhau thì lấy dây bên phải).
  function findGrab(s, px, py, R) {
    px = px == null ? s.x : px; py = py == null ? s.y : py; R = R == null ? curR(s) : R;
    let best = null;
    for (const w of s.wires) {
      if (w.id === s.lastWireId) continue;
      const g = tryGrab(w, px, py, R);
      if (g && (!best || g.d < best.d - 1e-9 || (Math.abs(g.d - best.d) <= 1e-9 && w.x0 > best.w.x0))) best = g;
    }
    return best;
  }

  function startAssist(s) {
    s.assist = null;
    if (s.assistLeft > 0) { s.assistLeft--; s.assist = assistWindow(s); }
  }
  function release(s, ev, auto) {
    const w = s.cur, t = wireT(w, s.x), zone = !auto && inZone(t);
    const vel = releaseVel(w, s.x, s.v, true);
    s.vx = vel.vx; s.vy = vel.vy;
    s.mode = "fly"; s.lastWireId = w.id; s.pending = zone ? "zone" : "normal";
    s.lastRelease = { t, zone, wireId: w.id, v: s.v, auto: !!auto };
    s.heldInFlight = !!auto;
    s.assist = null;
    s.stats.releases++;
    ev.push({ type: "release", zone, t, speed: Math.hypot(s.vx, s.vy), wire: w, auto: !!auto });
  }
  function bonk(s, ev) {
    const w = s.cur;
    s.vx = C.BONK_VX; s.vy = 0;
    s.mode = "fly"; s.lastWireId = w.id; w.dead = true;
    s.mult = 1; s.pending = "bonk"; s.stats.bonks++;
    ev.push({ type: "bonk", wire: w, x: s.x, y: s.y });
  }
  function snap(s, ev) {
    const w = s.cur, sl = wireSlope(w, s.x), n = Math.sqrt(1 + sl * sl);
    s.vx = s.v / n; s.vy = (s.v * sl) / n;
    s.mode = "fly"; s.lastWireId = w.id; w.dead = true; w.snapped = true;
    s.pending = "snap"; s.stats.snaps++;
    s.lastRelease = { t: wireT(w, s.x), zone: false, wireId: w.id, v: s.v, snap: true };
    ev.push({ type: "snap", wire: w, x: s.x, y: s.y, v: s.v, speed: Math.hypot(s.vx, s.vy) });
  }
  function grab(s, g, ev) {
    const sp = Math.hypot(s.vx, s.vy);
    const w = g.w;
    s.cur = w; s.x = g.x; s.y = g.y; s.mode = "slide"; s.grabT = 0;
    s.v = clamp(Math.max(C.VMIN, sp * C.GRAB_KEEP), C.VMIN, C.VMAX);
    const e = { type: "grab", wire: w, t: g.t, from: s.pending, bayDep: false, points: 0, mult: s.mult, prevMult: s.mult };
    if (s.pending === "zone") {
      e.bayDep = true;
      e.points = C.BAY_DEP_PTS * s.mult;
      s.bonus += e.points;
      s.mult = Math.min(C.MULT_MAX, s.mult + 1);
      s.stats.bayDep++;
      s.stats.bestMult = Math.max(s.stats.bestMult, s.mult);
    } else if (s.pending === "normal") s.mult = 1;
    e.mult = s.mult;
    s.pending = "on";
    s.stats.grabs++;
    ev.push(e);
    startAssist(s);
  }

  function die(s, ev) {
    s.mode = "over";
    const reason = s.pending === "bonk" ? "bonk" : s.pending === "snap" ? "snap" : "fall";
    const next = s.lastRelease ? nextWire(s, s.wires.find((w) => w.id === s.lastRelease.wireId)) : null;
    let where = "under";
    if (next) where = s.x < next.x0 ? "short" : s.x > next.x1 ? "long" : "under";
    s.death = { reason, where, held: s.heldInFlight, release: s.lastRelease };
    s.score = s.metres + s.bonus;
    ev.push({ type: "over", reason, death: s.death });
  }

  function sub(s, holding, ev) {
    s.t += C.DT;
    if (s.mode === "ready") {
      if (!holding) { s.t -= C.DT; return; }
      s.mode = "slide"; s.pending = "on";
      ev.push({ type: "start" });
      startAssist(s);
    }
    if (s.mode === "slide") {
      const w = s.cur, A = s.assist && s.assist.wireId === w.id ? s.assist : null;
      let slide = holding;
      if (!holding) {
        if (A && s.x < A.xm - 1e-9) {
          // tay đỡ: nhấc tay sớm quá thì bé chưa buông, trượt tiếp tới giữa đoạn còn tới được
          slide = true;
          if (!A.waited) { A.waited = true; ev.push({ type: "wait", wire: w }); }
        } else release(s, ev);
      } else if (A && s.x >= A.xb - 1e-9) {
        // tay đỡ: giữ quá điểm cuối còn tới dây sau thì bé tự buông, khỏi đâm cột
        release(s, ev, true);
        slide = false;
      }
      if (slide) {
        slideStep(w, s, C.DT);
        s.y = wireY(w, s.x);
        s.grabT += C.DT;
        if (s.v > s.stats.topSpeed) s.stats.topSpeed = s.v;
        if (w.type === "fray" && s.grabT >= C.FRAY_T) snap(s, ev);
        else if (s.x >= w.x0 + C.BONK_T * w.L) bonk(s, ev);
      }
    } else if (s.mode === "fly") {
      flyStep(s, C.DT);
      if (holding) {
        s.heldInFlight = true;
        const g = findGrab(s);
        if (g) grab(s, g, ev);
      }
      if (s.mode === "fly" && s.y > C.DEATH_Y) { s.y = C.DEATH_Y; die(s, ev); return; }
    }
    if (s.x > s.maxX) s.maxX = s.x;
    s.metres = Math.floor((s.maxX - s.startX) / C.UNIT_PER_M);
    s.score = s.metres + s.bonus;
    ensureWires(s);
  }

  // Giao diện gọi mỗi khung hình: dt thật (đã nhân hệ số chậm nếu có), holding là đang giữ hay không.
  function step(s, dt, holding) {
    const ev = [];
    if (s.mode === "over") return ev;
    s.acc += Math.min(dt, 0.1);
    let n = 0;
    while (s.acc >= C.DT - 1e-9 && n < 12) {
      s.acc -= C.DT; n++;
      sub(s, !!holding, ev);
      if (s.mode === "over") break;
    }
    if (s.acc < 0) s.acc = 0;
    return ev;
  }

  // Quỹ đạo dự đoán nếu nhấc tay ngay bây giờ (vẽ chấm mờ lúc làm quen).
  function previewPath(s, maxPts) {
    if (s.mode !== "slide" && s.mode !== "ready") return null;
    const w = s.cur, vel = releaseVel(w, s.x, s.v, true);
    const p = { x: s.x, y: s.y, vx: vel.vx, vy: vel.vy };
    const pts = [];
    const R = curR(s);
    let hit = null;
    for (let k = 0; k < 240 && pts.length < (maxPts || 40); k++) {
      flyStep(p, C.DT);
      if (k % 3 === 2) pts.push({ x: p.x, y: p.y });
      if (p.y > C.DEATH_Y) break;
      for (const o of s.wires) {
        if (o === w) continue;
        const g = tryGrab(o, p.x, p.y, R);
        if (g) { hit = g; break; }
      }
      if (hit) break;
    }
    return { pts, hit };
  }

  function isTutorial(s) { return s.metres < s.tutorialM; }

  // Đang bay mà chưa giơ ô: trong vòng `secs` giây tới có dây nào vào tầm móc không?
  // Giao diện dùng để làm chậm thời gian và nhắc "Chạm giữ ngay!" ở mấy cú bay đầu ván đầu tiên.
  function catchSoon(s, secs) {
    if (s.mode !== "fly") return null;
    const p = { x: s.x, y: s.y, vx: s.vx, vy: s.vy }, R = curR(s);
    for (let k = 0; k * C.DT <= secs; k++) {
      const g = findGrab(s, p.x, p.y, R);
      if (g) return g;
      flyStep(p, C.DT);
      if (p.y > C.DEATH_Y) break;
    }
    return null;
  }

  // Một mẹo ngắn cho màn thua, theo lý do rơi.
  function tipFor(s) {
    const d = s.death;
    if (!d) return "";
    if (d.reason === "bonk") return "Đừng giữ tới tận cột: nhấc tay ở đoạn đèn vàng gần cuối dây.";
    if (d.reason === "snap") return "Dây sờn chỉ chịu chưa tới một giây: thấy dây nháy đỏ là buông ngay.";
    if (!d.held) return "Đang bay thì chạm giữ lại để giơ ô, dây trong vòng tròn mờ sẽ được móc.";
    if (d.release && d.release.t < 0.6) return "Buông sớm quá: chờ tới đoạn dây hất lên rồi mới nhấc tay.";
    if (d.where === "short") return "Chưa tới dây sau: buông muộn thêm chút nữa để bay xa hơn.";
    if (d.where === "long") return "Bay quá đà: buông sớm hơn một nhịp, hoặc giơ ô sớm hơn.";
    return "Dây sau nằm cao: buông ở đoạn dây hất lên mạnh nhất để bay cao.";
  }
  const REASONS = { fall: "Rơi xuống phố", bonk: "Đâm cột rồi rơi", snap: "Dây đứt, rơi xuống phố" };

  const api = Object.assign({}, C, {
    C, rng, clamp, lerp, makeWire, wireT, wireY, wireSlope, slideStep, flyStep, releaseVel, inZone,
    nearestOnWire, tryGrab, findGrab, fliesTo, scanRelease, releaseWindow, pairOK, grabR, needWindow,
    params, genNext, ensureWires, newGame, step, previewPath, speedOf, curR, nextWire, isTutorial, tipFor, catchSoon, assistWindow,
    metresAt, fallbackWire, REASONS, ROWS,
  });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MocO = api;
})(typeof window !== "undefined" ? window : globalThis);
