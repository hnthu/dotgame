"use strict";
// Quây vịt: luật chơi thuần, không đụng trang web. Cùng hạt giống + cùng thao tác thì ván giống hệt.
// Đơn vị "ô sân" (dọc 360×480, ngang 620×280), thời gian giây, bước cố định C.DT.
(function (root) {
  const C = {
    DT: 1 / 60,
    PORTRAIT: [360, 480], LANDSCAPE: [620, 280],
    // Chó chạy đúng theo vệt ngón tay, nhanh tối đa DOG_V; đuổi kịp thì tự hãm theo quãng còn lại.
    DOG_V: 640, HEAVY: 16, DOG_V_MIN: 400, DOG_EASE: 9, DOG_MIN: 160, DASH_T: 0.18, DASH_V: 1500, STEP: 6,
    // Vệt chờ dài quá LAG_FREE thì chó rướn, nhanh dần tới LAG_BOOST lần; nhấc tay rồi thì chạy nốt với FINISH_V.
    LAG_FREE: 150, LAG_FULL: 400, LAG_BOOST: 1.35, FINISH_V: 1300,
    KB_V: 400, KB_TURN: 10,             // phím: tốc độ và độ quay (rad/giây)
    // Khép vòng: cắt dây, hoặc mũi dây cách dây cũ CLOSE_R; vòng ngắn hoặc dẹp quá thì chưa tính.
    CLOSE_R: 16, ARC_MIN: 110, AREA_MIN: 1400, ROPE_MAX: 830, FIRST_ROPE: 1900, GRACE: 8,
    GAP_FREE: 120, GAP_FRAC: 0.45, GAP_HOLD: 40, FIRST_GRACE: 22, FIRST_GAP: 240, FIRST_FRAC: 0.75, REEL_V: 900,
    STEP_N: 3, MULT_MAX: 5, BASE: 10, GOLD: 100, NEAR: 50, NEAR_D: 70,
    GOOSE_R: 9, DOG_R: 13, GOOSE_IN: 6, BURY_N: 6, BURY_BASE: 200, BURY_T: 8,
    GOOSE_AT: [8, 20, 42, 85], GOOSE_V: 32, EVADE_D: 66, EVADE_V: 240, EVADE_MAX: 140, GOOSE_VK: 0.15, CHARGE_V: 440, CHARGE_VK: 0.6, CHARGE_OVER: 90, TIRED: 1.1,
    // Theo nhân m của tháp: ANGER = số giây (ở khoảng cách vừa) để ngỗng giận tới mức lao, TELL = báo trước bao lâu.
    // Mặt ngỗng đỏ từ RED; ngưỡng lao ngẫu nhiên RAGE_LO..RAGE_HI; RAGE_CAP chặn để lúc nào cũng kịp thấy đỏ mặt.
    ANGER: [1e9, 1e9, 1.3, 0.9, 0.6, 0.45],
    TELL: [0.9, 0.9, 0.7, 0.5, 0.36, 0.28],
    ANGER_LATE: 0.35, RED: 0.5, RED_T: 0.5, RAGE_CAP: 1.0, RAGE_LO: 0.8, RAGE_HI: 1.2, RAGE_NEAR: 2.2, RAGE_FAR: 0.2, RAGE_D: 200, LATE_T: 120, ANGER_M1_T: 60, ANGER_M1: 7,
    HOP_T: 0.5, HOP_V: 170, SPILL: 12, DIZZY: 0.9, SNAP: 0.45, BUF_MAX: 560,
    DUCK_GAP: 23, SHY_ROPE: 20, SHY_DOG: 40, SHY_V: 55, FLOCK_V: 20, FLOCK_VK: 0.13,
    DUCKS0: 15, DUCKS_K: 0.1, DUCKS_MAX: 28, SPAWN_GAP: 1.3,
    LINE_AT: 20, GOLD_AT: 30, GOLD_EVERY: 20, GOLD_V: 85, ESCORT_AT: 62, ESCORT_EVERY: 24,
    SUN0: 60, SUN_ADD: 1.1, SUN_ADD_MAX: 6, CAP: 150, FINALE: 12, FINALE_X: 2,
  };
  const hyp = Math.hypot, TAU = Math.PI * 2;
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // Khoảng cách điểm p tới đoạn a-b
  function segD(px, py, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
    let u = l ? ((px - a.x) * dx + (py - a.y) * dy) / l : 0; u = u < 0 ? 0 : u > 1 ? 1 : u;
    return hyp(px - a.x - u * dx, py - a.y - u * dy);
  }
  const side = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const cross = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  function area(P) { let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += P[j].x * P[i].y - P[i].x * P[j].y; return Math.abs(s) / 2; }
  function inside(P, x, y) {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].y > y) !== (P[j].y > y) && x < (P[j].x - P[i].x) * (y - P[i].y) / (P[j].y - P[i].y) + P[i].x) c = !c;
    return c;
  }
  function edgeD(P, x, y) { let d = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) d = Math.min(d, segD(x, y, P[j], P[i])); return d; }
  // Vòng do điểm cuối của P vừa khép với phần dây trước nó; trả về đa giác hoặc null
  function closeLoop(P, C) {
    const n = P.length; if (n < 5) return null;
    const a = P[n - 2], b = P[n - 1]; let arc = hyp(b.x - a.x, b.y - a.y), hit = -1, best = C.CLOSE_R;
    for (let j = n - 3; j >= 0; j--) {
      arc += hyp(P[j + 1].x - P[j].x, P[j + 1].y - P[j].y);
      if (arc < C.ARC_MIN || Math.abs(P[j].x - b.x) + Math.abs(P[j].y - b.y) > 60) continue;
      if (cross(P[j], P[j + 1], a, b)) { hit = j; break; }
      const d = segD(b.x, b.y, P[j], P[j + 1]); if (d <= best) { best = d; hit = j; }
    }
    if (hit < 0) return null;
    const L = P.slice(hit + 1); return area(L) >= C.AREA_MIN ? L : null;
  }

  class Game {
    constructor(o = {}) {
      this.C = Object.assign({}, C, o.cfg); const c = this.C;
      this.W = o.W || c.PORTRAIT[0]; this.H = o.H || c.PORTRAIT[1];
      this.R = rng(o.seed == null ? 1 : o.seed);
      this.t = 0; this.end = c.SUN0; this.over = false; this.finale = false; this.score = 0; this.ev = [];
      this.dog = { x: this.W * 0.5, y: this.H * 0.8, a: 0 };
      this.state = "idle"; this.timer = 0; this.finger = null; this.want = null; this.q = []; this.rope = []; this.ropeLen = 0; this.buf = null;
      this.tower = 0; this.base = 0; this.m = 0; this.stat = { loops: 0, empty: 0, busts: 0, snaps: 0, banks: 0, near: 0, nudge: 0, bury: 0, ducks: 0, bestBank: 0, bestM: 0, bestLoop: 0, bustM: [], bankM: [] };
      this.bestLoop = null; this.flocks = []; this.ducks = []; this.geese = []; this.spawnT = 0;
      this.goldT = c.GOLD_AT; this.escT = c.ESCORT_AT; this.kb = null; this.id = 0; this.started = false;
      // Cảnh mở màn: đúng 5 con đứng túm giữa sân, và một bầy 5 con nữa ở góc trên.
      this.flock(5, this.W * 0.5, this.H * 0.45, true); this.flock(5, this.W * 0.8, this.H * 0.16); this.flock(5, this.W * 0.2, this.H * 0.2);
    }
    // ---------- vịt ----------
    flock(n, x, y, still, line) {
      const f = { x, y, tx: x, ty: y, still: !!still, line: !!line, a: this.R() * TAU, id: ++this.id, wait: 0 }; this.flocks.push(f);
      for (let i = 0; i < n; i++) this.ducks.push(this.duck(f, i, x, y));
      return f;
    }
    duck(f, i, x, y) {
      const a = i * 2.4, r = i ? this.C.DUCK_GAP * 0.62 * Math.sqrt(i + 0.4) : 0;
      return { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: 0, vy: 0, f, i, ox: Math.cos(a) * r, oy: Math.sin(a) * r, gold: false, kick: 0, id: ++this.id };
    }
    spawn() {
      const c = this.C, t = this.t, R = this.R, W = this.W, H = this.H;
      const e = Math.floor(R() * 3); // không vào từ mép dưới, chỗ bàn tay
      const x = e === 0 ? -24 : e === 1 ? W + 24 : 40 + R() * (W - 80), y = e === 2 ? -24 : 40 + R() * (H * 0.75 - 40);
      let n = t < 20 ? 5 : t < 60 ? 5 + Math.floor(R() * 3) : 5 + Math.floor(R() * 5);
      const line = !this.finale && t >= c.LINE_AT && R() < 0.3; if (line) n = 6;
      if (this.finale) n = 8 + Math.floor(R() * 3);
      const f = this.flock(n, x, y, false, line);
      if (!this.finale && t >= c.ESCORT_AT && t >= this.escT) { // bầy 8 con có ngỗng đi giữa
        const g = this.geese.find(g => g.s === "patrol"); if (g) { this.escT = t + c.ESCORT_EVERY; for (let i = n; i < 8; i++) this.ducks.push(this.duck(f, i, x, y)); f.line = false; g.esc = f; g.escT = 9; this.ev.push({ k: "escort" }); }
      }
      return f;
    }
    goldDuck() {
      const l = this.R() < 0.5, y = 60 + this.R() * (this.H - 160), f = { x: l ? -20 : this.W + 20, y, tx: l ? this.W + 60 : -60, ty: 60 + this.R() * (this.H - 160), id: ++this.id, gold: true, wait: 0 };
      this.flocks.push(f); const d = this.duck(f, 0, f.x, f.y); d.gold = true; this.ducks.push(d); this.ev.push({ k: "gold" });
    }
    stepDucks(dt) {
      const c = this.C, W = this.W, H = this.H, R = this.R, v = c.FLOCK_V + c.FLOCK_VK * this.t;
      const cnt = new Map(); for (const d of this.ducks) cnt.set(d.f, (cnt.get(d.f) || 0) + 1);
      this.flocks = this.flocks.filter(f => cnt.has(f));
      for (const f of this.flocks) {
        if (f.still) { if (this.t > 5) f.still = false; continue; }
        const n = cnt.get(f);
        if (n <= 2 && !f.gold) { // vịt lẻ tự nhập bầy gần nhất
          let b = null, bd = 1e9; for (const g of this.flocks) if (g !== f && !g.gold && cnt.get(g) > 2) { const q = hyp(g.x - f.x, g.y - f.y); if (q < bd) { bd = q; b = g; } }
          if (b) { let k = cnt.get(b); for (const d of this.ducks) if (d.f === f) { const z = this.duck(b, k++, 0, 0); d.f = b; d.i = z.i; d.ox = z.ox; d.oy = z.oy; } continue; }
        }
        const dx = f.tx - f.x, dy = f.ty - f.y, l = hyp(dx, dy), s = f.gold ? c.GOLD_V : v;
        if (l < 8) { if (f.gold) { this.ducks = this.ducks.filter(d => d.f !== f); continue; } f.wait -= dt; if (f.wait <= 0) { f.tx = 45 + R() * (W - 90); f.ty = 45 + R() * (H - 100); f.wait = R() * 1.5; } }
        else { f.a = Math.atan2(dy, dx); f.x += dx / l * s * dt; f.y += dy / l * s * dt; }
      }
      const rope = this.rope, live = this.roped();
      for (const d of this.ducks) {
        const f = d.f; let tx = f.x + d.ox, ty = f.y + d.oy;
        if (f.line) { const k = d.i * 20; tx = f.x - Math.cos(f.a) * k; ty = f.y - Math.sin(f.a) * k; }
        let ax = tx - d.x, ay = ty - d.y, l = hyp(ax, ay), s = Math.min(l * 2.5, (f.gold ? c.GOLD_V : v) + 26);
        let vx = l > 1 ? ax / l * s : 0, vy = l > 1 ? ay / l * s : 0;
        if (live) { // nép khỏi dây và chó: khoanh vòng là lùa
          for (let i = 1; i < rope.length; i++) { const p = rope[i], ex = d.x - p.x, ey = d.y - p.y; if (ex * ex + ey * ey >= c.SHY_ROPE * c.SHY_ROPE) continue; const q = hyp(ex, ey); if (q > 0.1) { const w = (1 - q / c.SHY_ROPE) * c.SHY_V; vx += (d.x - p.x) / q * w; vy += (d.y - p.y) / q * w; } }
          const q = hyp(d.x - this.dog.x, d.y - this.dog.y); if (q < c.SHY_DOG && q > 0.1) { vx += (d.x - this.dog.x) / q * c.SHY_V; vy += (d.y - this.dog.y) / q * c.SHY_V; }
          const z = hyp(vx, vy), mx = f.gold ? 130 : 95; if (z > mx) { vx *= mx / z; vy *= mx / z; }
        }
        if (d.kick > 0) { d.kick -= dt; d.x += d.kx * dt; d.y += d.ky * dt; } else { d.vx += (vx - d.vx) * Math.min(1, dt * 7); d.vy += (vy - d.vy) * Math.min(1, dt * 7); d.x += d.vx * dt; d.y += d.vy * dt; }
        if (d.in) { d.x = Math.max(14, Math.min(W - 14, d.x)); d.y = Math.max(14, Math.min(H - 14, d.y)); } else d.in = !f.gold && d.x > 14 && d.x < W - 14 && d.y > 14 && d.y < H - 14;
      }
      for (let i = 0; i < this.ducks.length; i++) for (let j = i + 1; j < this.ducks.length; j++) { // không chồng lên nhau
        const a = this.ducks[i], b = this.ducks[j], dx = b.x - a.x, dy = b.y - a.y, q = dx * dx + dy * dy; if (q < 324 && q > 0.01) { const l = Math.sqrt(q), p = (18 - l) * 0.25; a.x -= dx / l * p; a.y -= dy / l * p; b.x += dx / l * p; b.y += dy / l * p; }
      }
      this.spawnT -= dt; const want = Math.min(c.DUCKS_MAX, c.DUCKS0 + c.DUCKS_K * this.t) + (this.finale ? 3 : 0);
      if (this.spawnT <= 0 && this.ducks.length < want - 2) { this.spawn(); this.spawnT = c.SPAWN_GAP; }
      if (this.t >= this.goldT && !this.finale) { this.goldT += c.GOLD_EVERY; this.goldDuck(); }
    }
    // ---------- ngỗng ----------
    roped() { return this.state === "run" || this.state === "finish" || this.state === "reel"; }
    ropeNear(x, y) { const e = this.dog; let d = (x - e.x) ** 2 + (y - e.y) ** 2, p = e; for (const r of this.rope) { const q = (x - r.x) ** 2 + (y - r.y) ** 2; if (q < d) { d = q; p = r; } } return { d: Math.sqrt(d), p }; }
    near(d) { const c = this.C; return Math.max(c.RAGE_FAR, c.RAGE_NEAR - (c.RAGE_NEAR - c.RAGE_FAR) * d / c.RAGE_D); }
    rageRate(d) { return Math.min(this.C.RAGE_CAP, this.near(d) / this.iv()); }
    iv() { const c = this.C, M = this.m; return (M === 1 && this.t > c.ANGER_M1_T ? c.ANGER_M1 : c.ANGER[M]) * (1 - c.ANGER_LATE * Math.min(1, this.t / c.LATE_T)); }
    stepGeese(dt) {
      const c = this.C, W = this.W, H = this.H, R = this.R, live = this.roped();
      const want = c.GOOSE_AT.filter(s => this.t >= s).length;
      while (this.geese.length < want) { const l = this.dog.x > W / 2; this.geese.push({ x: l ? -22 : W + 22, y: 50 + R() * (H - 160), tx: W / 2, ty: H / 2, s: "patrol", time: 0, a: 0, rage: 0, rageAt: 1, id: ++this.id }); this.ev.push({ k: "goose", n: this.geese.length }); }
      // Mỗi con một cơn giận riêng, chỉ tăng khi tháp có nhân và dây đang thả (vẽ bằng màu mặt): đứng gần dây thì giận nhanh, xa thì chậm. Gom vịt về là nguôi.
      // Nhấc tay rồi thì không con nào giận thêm hay báo thêm: chỉ con đã báo từ trước mới còn lao tới.
      if (live && this.m >= 1) {
        const M = this.m; if (this.state === "run")
        for (const g of this.geese) {
          if (g.s !== "patrol" || !g.in) continue; const z = this.ropeNear(g.x, g.y), was = g.rage; g.rage += dt * this.rageRate(z.d); if (was < c.RED && g.rage >= c.RED) g.redT = this.t;
          if (g.rage < g.rageAt) continue;
          g.rage = 0; g.rageAt = c.RAGE_LO + R() * (c.RAGE_HI - c.RAGE_LO); g.s = "tell"; g.time = g.tell = c.TELL[M]; g.px = z.p.x; g.py = z.p.y; g.a = Math.atan2(z.p.y - g.y, z.p.x - g.x); g.run = z.d + c.CHARGE_OVER; g.esc = null; g.near = false; g.seq = ++this.id; g.t0 = this.t; this.ev.push({ k: "tell", g });
        }
      } else if (!live) for (const g of this.geese) g.rage = Math.max(0, g.rage - dt * 2);
      for (const g of this.geese) {
        g.time -= dt;
        if (g.s === "gone") { if (g.time <= 0) { g.s = "patrol"; g.x = this.dog.x > W / 2 ? -22 : W + 22; g.y = 50 + R() * (H - 160); } continue; }
        if (g.s === "tell") { if (!live) { g.s = "patrol"; continue; } if (g.time <= 0) { g.s = "charge"; this.ev.push({ k: "charge", g }); } }
        else if (g.s === "charge") { const v = (c.CHARGE_V + c.CHARGE_VK * this.t) * dt; g.x += Math.cos(g.a) * v; g.y += Math.sin(g.a) * v; g.run -= v; if (g.run <= 0 || g.x < 8 || g.x > W - 8 || g.y < 8 || g.y > H - 8) { g.s = "tired"; g.time = c.TIRED; } }
        else if (g.s === "tired") { if (g.time <= 0) g.s = "patrol"; }
        else if (g.hop > 0) { g.hop -= dt; g.x = Math.max(12, Math.min(W - 12, g.x + g.hx * dt)); g.y = Math.max(12, Math.min(H - 12, g.y + g.hy * dt)); g.tx = g.x + g.hx * 0.4; g.ty = g.y + g.hy * 0.4; }
        else { // đi rình: chậm, tự né dây. Ngỗng không bao giờ tự đi vào dây nếu chưa báo.
          if (g.esc) { g.escT -= dt; if (g.escT <= 0 || !this.flocks.includes(g.esc)) g.esc = null; else { g.tx = g.esc.x; g.ty = g.esc.y; } }
          let dx = g.tx - g.x, dy = g.ty - g.y, l = hyp(dx, dy); if (l < 12 && !g.esc) { g.tx = 30 + R() * (W - 60); g.ty = 30 + R() * (H - 60); }
          const v = c.GOOSE_V + c.GOOSE_VK * this.t; let vx = l > 1 ? dx / l * v : 0, vy = l > 1 ? dy / l * v : 0;
          if (live) { const z = this.ropeNear(g.x, g.y); if (z.d < c.EVADE_D && z.d > 0.1) { const w = (1 - z.d / c.EVADE_D) * c.EVADE_V; vx += (g.x - z.p.x) / z.d * w; vy += (g.y - z.p.y) / z.d * w; } }
          const s = hyp(vx, vy); if (s > c.EVADE_MAX) { vx *= c.EVADE_MAX / s; vy *= c.EVADE_MAX / s; }
          g.x += vx * dt; g.y += vy * dt; if (s > 2) g.a = Math.atan2(vy, vx);
          if (g.x > 12 && g.x < W - 12) g.in = true; if (g.in) g.x = Math.max(12, Math.min(W - 12, g.x)); g.y = Math.max(12, Math.min(H - 12, g.y));
        }
      }
    }
    // ---------- thao tác ----------
    clamp(x, y) { return { x: Math.max(6, Math.min(this.W - 6, x)), y: Math.max(6, Math.min(this.H - 6, y)) }; }
    down(x, y) {
      if (this.over) return; this.started = true; const p = this.clamp(x, y); this.finger = p;
      if (this.state === "idle" && !this.buf) this.begin([p]); else this.buf = { q: [p], up: false }; // đang bận hay đang choáng thì ghi lại, lát chạy bù
    }
    move(x, y) {
      if (!this.finger) return; const p = this.clamp(x, y); this.finger = p;
      const q = this.buf ? this.buf.q : (this.state === "dash" || this.state === "run") ? this.q : null; if (!q) return;
      const l = q.length ? q[q.length - 1] : this.state === "dash" ? this.dashTo : this.dog, d = hyp(p.x - l.x, p.y - l.y); if (d < 3) return;
      const k = Math.ceil(d / this.C.STEP); for (let i = 1; i <= k; i++) q.push({ x: l.x + (p.x - l.x) * i / k, y: l.y + (p.y - l.y) * i / k });
    }
    up() { if (!this.finger) return; this.finger = null; if (this.buf) this.buf.up = true; else this.release(); }
    begin(q) {
      this.want = null; this.long = false;
      this.q = q.slice(1); this.rope = []; this.ropeLen = 0; this.state = "dash"; this.dashTo = q[0];
      const d = hyp(q[0].x - this.dog.x, q[0].y - this.dog.y); this.dashV = Math.max(this.C.DASH_V, d / this.C.DASH_T);
    }
    // Vẽ liên tục suốt lúc choáng thì chỉ giữ khúc cuối, để chó khỏi chạy theo mãi không kịp. Nét đã nhấc tay thì giữ đủ.
    trim() {
      const b = this.buf; if (!b || b.up) return; let l = 0, i = b.q.length - 1; while (i > 0 && (l += hyp(b.q[i].x - b.q[i - 1].x, b.q[i].y - b.q[i - 1].y)) < this.C.BUF_MAX) i--; b.q.splice(0, i);
    }
    // Nhấc tay: vệt còn lại khép được vòng thì chạy nốt; hở ít thì tự nối; còn lại thì gom về ngay.
    release() {
      if (this.state !== "run" && this.state !== "dash") return; const c = this.C;
      const P = this.rope.slice(); if (this.state === "dash") P.push(this.dashTo);
      let last = -1, want = null, S = P.slice();
      for (let i = 0; i < this.q.length; i++) { S.push(this.q[i]); const L = closeLoop(S, c); if (L) { last = i; want = L; S = [this.q[i]]; } }
      if (last >= 0) { this.q.length = last + 1; this.want = want; this.state2("finish"); return; }
      const F = P.concat(this.q), n = F.length;
      if (n > 4) {
        const e = F[n - 1]; let arc = 0, b = -1, bd = 1e9;
        for (let j = n - 2; j >= 0; j--) { arc += hyp(F[j + 1].x - F[j].x, F[j + 1].y - F[j].y); if (arc < c.ARC_MIN) continue; const d = hyp(F[j].x - e.x, F[j].y - e.y), lim = this.base ? c.GAP_HOLD : this.stat.ducks ? Math.min(c.GAP_FREE, c.GAP_FRAC * arc) : Math.min(c.FIRST_GAP, c.FIRST_FRAC * arc); if (d <= lim && d < bd) { bd = d; b = j; } }
        if (b >= 0) {
          const L = F.slice(b); if (area(L) >= c.AREA_MIN && this.inLoop(L).length) { const k = Math.ceil(bd / c.STEP) + 1; for (let i = 1; i <= k; i++) this.q.push({ x: e.x + (F[b].x - e.x) * i / k, y: e.y + (F[b].y - e.y) * i / k }); this.want = L; this.state2("finish"); return; }
        }
      }
      if (this.state === "dash") { this.q = []; this.state2("finish"); return; }
      this.q = []; this.state = "reel";
    }
    state2(s) { if (this.state === "dash") this.dashNext = s; else this.state = s; }
    key(dx, dy, rope) { this.kb = { dx, dy, rope }; if (dx || dy || rope) this.started = true; }
    stepKeys(dt) {
      const k = this.kb, c = this.C; if (!k) return;
      if (k.rope && this.state === "idle") { this.state = "run"; this.q = []; this.rope = [{ x: this.dog.x, y: this.dog.y }]; this.ropeLen = 0; this.long = false; this.kbRun = true; }
      if (!k.rope && this.kbRun && this.state === "run") { this.kbRun = false; this.release(); }
      if ((k.dx || k.dy) && (this.state === "idle" || (this.state === "run" && this.kbRun))) {
        const V = Math.min(c.KB_V, this.dogV()), w = Math.atan2(k.dy, k.dx); let e = w - this.dog.a; e = Math.atan2(Math.sin(e), Math.cos(e)); const T = c.KB_TURN * dt; this.dog.a += Math.max(-T, Math.min(T, e));
        const p = this.clamp(this.dog.x + Math.cos(this.dog.a) * V * dt, this.dog.y + Math.sin(this.dog.a) * V * dt);
        if (this.state === "idle") { this.dog.x = p.x; this.dog.y = p.y; } else { this.q = []; this.advance(p); }
      }
    }
    // ---------- chó và dây ----------
    dogV() { return Math.max(this.C.DOG_V_MIN, this.C.DOG_V - this.C.HEAVY * this.tower); } // cõng càng nhiều chạy càng chậm
    rush(left) { const c = this.C; return 1 + (c.LAG_BOOST - 1) * Math.max(0, Math.min(1, (left - c.LAG_FREE) / (c.LAG_FULL - c.LAG_FREE))); }
    ropeMax() { return this.stat.ducks ? this.C.ROPE_MAX : this.C.FIRST_ROPE; } // chưa bắt được con nào thì dây dài thả cửa: khoanh hết cả sân cũng được
    stepDog(dt) {
      const c = this.C, d = this.dog;
      if (this.state === "dizzy") { this.timer -= dt; if (this.timer <= 0) { this.state = "idle"; this.kbRun = false; this.trim(); } return; }
      if (this.state === "idle") { if (this.buf) { const b = this.buf; this.buf = null; this.begin(b.q); if (b.up) this.release(); } return; }
      if (this.state === "dash") { const p = this.dashTo, l = hyp(p.x - d.x, p.y - d.y), s = this.dashV * dt; if (l <= s) { d.x = p.x; d.y = p.y; this.rope = [{ x: p.x, y: p.y }]; this.ropeLen = 0; this.state = this.dashNext || "run"; this.dashNext = null; } else { d.a = Math.atan2(p.y - d.y, p.x - d.x); d.x += Math.cos(d.a) * s; d.y += Math.sin(d.a) * s; } return; }
      if (this.state === "reel") {
        let s = c.REEL_V * dt; while (this.rope.length > 1 && s > 0) { const a = this.rope[0], b = this.rope[1], l = hyp(b.x - a.x, b.y - a.y); s -= l; this.rope.shift(); }
        if (this.rope.length <= 1) this.bank(); return;
      }
      if (this.kbRun && this.state === "run") return;
      let left = 0, x = d.x, y = d.y; for (const p of this.q) { left += hyp(p.x - x, p.y - y); x = p.x; y = p.y; } this.lag = left;
      let s = (this.state === "finish" ? c.FINISH_V : Math.min(this.dogV() * this.rush(left), Math.max(c.DOG_MIN, left * c.DOG_EASE))) * dt;
      while (this.q.length && s > 0 && (this.state === "run" || this.state === "finish")) {
        const p = this.q[0], l = hyp(p.x - d.x, p.y - d.y);
        if (l <= s) { this.q.shift(); s -= l; if (l > 0.01) { d.a = Math.atan2(p.y - d.y, p.x - d.x); this.advance(p); } }
        else { d.a = Math.atan2(p.y - d.y, p.x - d.x); this.advance({ x: d.x + (p.x - d.x) / l * s, y: d.y + (p.y - d.y) / l * s }); s = 0; }
      }
      if (this.state === "finish" && !this.q.length) { const L = this.want; this.want = null; if (L && this.ropeLen >= c.ARC_MIN * 0.7) this.closed(L); if (this.state === "finish") this.state = "reel"; } // vòng đã thấy lúc nhấc tay thì phải được
    }
    advance(p) {
      const c = this.C, d = this.dog, r = this.rope, l = r[r.length - 1]; d.x = p.x; d.y = p.y;
      const s = l ? hyp(p.x - l.x, p.y - l.y) : 9; if (l && s < 3) return; r.push({ x: p.x, y: p.y }); this.ropeLen += l ? s : 0;
      const L = closeLoop(r, c); if (L) { this.closed(L); return; }
      const M = this.ropeMax(); if (this.ropeLen > M && !this.long && this.state === "run") { this.long = true; this.ev.push({ k: "long" }); }
      while (this.ropeLen > M) { this.ropeLen -= hyp(r[1].x - r[0].x, r[1].y - r[0].y); r.shift(); }
    }
    inLoop(L) { return this.ducks.filter(d => inside(L, d.x, d.y) || edgeD(L, d.x, d.y) < (this.stat.ducks ? this.C.GRACE : this.C.FIRST_GRACE)); }
    gooseIn(L) { return this.geese.filter(g => g.s !== "gone" && inside(L, g.x, g.y) && edgeD(L, g.x, g.y) > this.C.GOOSE_IN); }
    // Ngỗng mặt còn trắng: đụng dây thì nhảy né ra ngoài và đỏ mặt, chưa đứt. Ngỗng đỏ mặt mới cắn đứt dây.
    calm(g) { return g.s === "patrol" && g.rage < this.C.RED; }
    // Chưa cắn: mặt còn trắng, hoặc mới đỏ chưa tới RED_T giây, hoặc tay đã nhấc mà nó chưa kịp báo.
    harmless(g) { const up = this.state === "finish" || this.state === "reel"; return this.calm(g) || ((g.s === "patrol" || g.s === "tell") && this.t - (g.redT == null ? -9 : g.redT) < this.C.RED_T) || (up && g.s === "patrol"); }
    nudge(g) {
      const z = this.ropeNear(g.x, g.y); let dx = g.x - this.dog.x, dy = g.y - this.dog.y, l = hyp(dx, dy); if (z.d > 1) { dx = g.x - z.p.x; dy = g.y - z.p.y; l = z.d; } if (l < 0.1) { dx = 1; dy = 0; l = 1; }
      if (this.state === "run") { if (this.calm(g)) g.redT = this.t; g.rage = Math.max(g.rage, this.C.RED + 0.05); } g.s = "patrol"; g.hop = this.C.HOP_T; g.hx = dx / l * this.C.HOP_V; g.hy = dy / l * this.C.HOP_V; g.esc = null; this.stat.nudge++; this.ev.push({ k: "nudge", g });
    }
    // UI gọi mỗi khung hình: nếu khép ngay bây giờ thì được mấy con, có ngỗng không
    preview() {
      const P = this.rope.concat(this.q), n = P.length; if (!this.roped() || n < 5) return null; const e = P[n - 1]; let arc = 0, b = -1, bd = 1e9;
      for (let j = n - 2; j >= 0; j--) { arc += hyp(P[j + 1].x - P[j].x, P[j + 1].y - P[j].y); if (arc < this.C.ARC_MIN) continue; const d = hyp(P[j].x - e.x, P[j].y - e.y); if (d < bd) { bd = d; b = j; } }
      if (b < 0 || bd > 0.6 * arc) return null; const L = P.slice(b); return area(L) < this.C.AREA_MIN ? null : { L, from: P[b], to: e, gap: bd, n: this.inLoop(L).length, goose: this.gooseIn(L).length };
    }
    nearMiss() { // vừa kịp: ngỗng đang lao còn cách chỗ nhắm dưới NEAR_D
      let k = 0; for (const g of this.geese) if (g.s === "charge" && !g.near && hyp(g.px - g.x, g.py - g.y) < this.C.NEAR_D) { g.near = true; k++; }
      if (k) { this.base += this.C.NEAR * k; this.stat.near += k; this.ev.push({ k: "near", n: k }); }
    }
    closed(L) {
      const c = this.C, D = this.inLoop(L), n = D.length, G = this.gooseIn(L), last = this.rope[this.rope.length - 1];
      const red = G.find(g => !this.harmless(g) && g.s !== "tired" && !(g.hop > 0)); if (n < c.BURY_N) { if (red) return this.bust("inside", red); for (const g of G.splice(0)) this.nudge(g); }
      this.rope = [{ x: last.x, y: last.y }]; this.ropeLen = 0; this.stat.loops++;
      if (!n) { this.stat.empty++; this.ev.push({ k: "empty", L }); return; }
      let b = c.BASE * n * (n + 1) / 2 + c.GOLD * D.filter(d => d.gold).length;
      for (const g of G) { b += c.BURY_BASE; g.s = "gone"; g.time = c.BURY_T; g.in = false; g.esc = null; this.stat.bury++; }
      this.base += b; this.tower += n; this.nearMiss(); if (n >= c.STEP_N && this.m < c.MULT_MAX) this.m++;
      this.long = false; this.stat.ducks += n; if (n > this.stat.bestLoop) { this.stat.bestLoop = n; this.bestLoop = { L, D: D.map(d => ({ x: d.x, y: d.y, gold: d.gold })) }; }
      const S = new Set(D); this.ducks = this.ducks.filter(d => !S.has(d)); this.ev.push({ k: "loop", L, n, b, m: this.m, goose: G.length, D });
    }
    bank(late) {
      this.rope = []; this.state = "idle"; this.kbRun = false; for (const g of this.geese) if (g.s === "patrol") g.rage = 0; if (!this.base) return; if (!late) this.nearMiss();
      const m = late ? 1 : Math.max(1, this.m), v = this.base * m * (this.finale ? this.C.FINALE_X : 1); this.score += v; this.stat.banks++; this.stat.bankM.push(m);
      this.stat.bestBank = Math.max(this.stat.bestBank, v); this.stat.bestM = Math.max(this.stat.bestM, m);
      const add = this.finale || late ? 0 : Math.min(this.C.SUN_ADD_MAX, this.C.SUN_ADD * (m - 1)); this.end = Math.min(this.C.CAP, this.end + add);
      this.ev.push({ k: "bank", v, m, n: this.tower, add, late: !!late && this.m > 1 }); this.base = 0; this.tower = 0; this.m = 0;
    }
    bust(why, g) {
      const c = this.C, n = this.tower, big = this.base > 0; this.stat[big ? "busts" : "snaps"]++; if (big) this.stat.bustM.push(Math.max(1, this.m));
      this.ev.push({ k: "bust", why, g, n, m: this.m, lost: this.base * Math.max(1, this.m), rope: this.rope });
      let f = null; for (let i = 0; i < Math.min(n, c.SPILL); i++) { if (i % 6 === 0) f = this.flock(0, 50 + this.R() * (this.W - 100), 50 + this.R() * (this.H - 120)); const d = this.duck(f, i % 6, this.dog.x, this.dog.y), a = this.R() * TAU, v = 140 + this.R() * 160; d.x = this.dog.x; d.y = this.dog.y; d.in = true; d.kick = 0.45; d.kx = Math.cos(a) * v; d.ky = Math.sin(a) * v; this.ducks.push(d); }
      if (g) { g.s = "tired"; g.time = c.TIRED; } this.base = 0; this.tower = 0; this.m = 0; for (const g of this.geese) g.rage = 0; this.rope = []; this.q = []; this.want = null; this.buf = this.buf || (this.finger ? { q: [this.finger], up: false } : null); this.dashNext = null; this.state = "dizzy"; this.timer = big ? c.DIZZY : c.SNAP;
    }
    step(dt = this.C.DT) {
      if (this.over) return; const c = this.C;
      if (!this.started) return; // ván đứng chờ cú chạm đầu tiên
      this.t += dt; if (!this.finale && this.end - this.t <= c.FINALE) { this.finale = true; this.end = this.t + c.FINALE; this.spawnT = 0; this.ev.push({ k: "finale" }); }
      this.stepKeys(dt); this.stepDog(dt); this.stepDucks(dt); this.stepGeese(dt);
      if (this.roped()) for (const g of this.geese) {
        if (g.s === "gone" || g.s === "tired" || g.hop > 0) continue; const r = this.rope; let hit = hyp(g.x - this.dog.x, g.y - this.dog.y) < c.DOG_R;
        for (let i = 1; !hit && i < r.length; i++) hit = Math.abs(g.x - r[i].x) < 24 && Math.abs(g.y - r[i].y) < 24 && segD(g.x, g.y, r[i - 1], r[i]) < c.GOOSE_R;
        if (hit && this.harmless(g)) { this.nudge(g); continue; }
        if (hit) { this.bust(g.s === "charge" ? "charge" : "red", g); break; }
      }
      if (this.t >= this.end) { if (this.base) this.bank(this.state !== "finish" && this.state !== "reel"); // đã nhấc tay trước lúc trời tối thì vẫn trả đủ nhân
        this.over = true; this.ev.push({ k: "over" }); }
    }
  }
  const api = { C, Game, rng, segD, area, inside, edgeD, closeLoop };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.QuayVit = api;
})(typeof window !== "undefined" ? window : globalThis);
