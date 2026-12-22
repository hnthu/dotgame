"use strict";
// Dê Húc Niêu: luật chơi và vật lý. Không đụng tới trang web, chạy được trong trình duyệt lẫn Node.
// Đơn vị là "ô sân" (sân 360 × 640), thời gian tính bằng giây, bước cố định 1/120 giây.
// Cùng hạt giống và cùng thao tác thì ván chơi giống hệt nhau.
(function (root) {
  const C = {
    W: 360, H: 640, FENCE: 560, BARS: 5, DT: 1 / 120,
    // Con dê: tốc độ húc 900, ma sát e^(-1.6t), chạm tường còn 65%, dưới 200 thì thôi húc và nhảy về.
    GOAT_R: 20, GOAT_V: 900, GOAT_DRAG: 1.6, GOAT_BOUNCE: 0.65, RAM_MIN: 200, HOME_Y: 505, HOP_V: 330,
    // Chỉ một đời văng: niêu bị DÊ húc thì bay, niêu bị NIÊU BAY trúng thì vỡ tại chỗ (hũ thì nứt).
    MAX_GEN: 1,
    // Trúng tim: lệch tâm dưới 22% tổng hai bán kính. Dê không mất đà, niêu bay thẳng, nhanh hơn 25%, xuyên thêm 1 niêu.
    PERFECT: 0.22, PIERCE: 1, PERFECT_V: 1.25,
    // Hơi: 2 lần húc, 1,5 giây hồi một lần, chuỗi 6 trả lại ngay một hơi. BUFFER: thả tay lúc hết hơi thì nhớ 0,7 giây.
    BREATH_MAX: 2, BREATH_T: 1.5, REFUND_CHAIN: 6, BUFFER: 0.7,
    // r: bán kính, hp: số lần chịu đòn, base: điểm gốc, keep: phần đà dê còn lại, fly: tốc độ văng,
    // blast: bán kính nổ hay sóng nước, leak: số nấc rào mất khi lọt.
    POT: {
      nieu: { r: 16, hp: 1, base: 10, keep: 0.75, fly: 560, blast: 0, leak: 1 },
      hu: { r: 21, hp: 2, base: 20, keep: 0.65, fly: 520, blast: 0, leak: 1 },
      giay: { r: 17, hp: 1, base: 30, keep: 0.75, fly: 480, blast: 84, leak: 1 },
      lu: { r: 32, hp: 3, base: 60, keep: 0, fly: 0, blast: 105, leak: 2 },
    },
    ARM_T: 0.55, ARM_T_HU: 0.9, NORMAL_MIX: 0.65,
    HOLD_START: 4,                      // niêu đứng yên chờ cú húc đầu tiên, tối đa 4 giây
    ASSIST_N: 3, ASSIST_DEG: 20,        // ba cú đầu mỗi ván tự xoay vào niêu gần nhất trong góc 20 độ
    CHAIN_T: 0.7, CHAIN_CAP: 12, HEAL_CHAIN: 7,
    BONUS_MIN: 5, BONUS: 10,            // chuỗi từ 5 niêu: lúc chốt chuỗi cộng thêm 10 × n × n
    LEAK_SHOVE: 45, LEAK_SAFE: 0.9,     // một niêu lọt rào thì cả sân bật lùi 45, rồi 0,9 giây không mất thêm nấc
    MERCY_T: 22, MERCY_RAMS: 3,         // đã húc từ 3 lần thì trước giây 22 rào luôn giữ lại 1 nấc
    FRENZY_FIRST: 38, FRENZY_NEXT: 45, FRENZY_T: 5, FRENZY_R: 31, FRENZY_DMG: 3, FRENZY_BREATH: 0.35, FRENZY_SLOW: 0.7,
    // Độ khó: không có trần tốc độ, nên ván nào cũng có hồi kết.
    SPEED0: 40, SPEED_K: 0.4, SPEED_LATE_T: 100, SPEED_LATE_K: 1.4,
    GAP0: 3.0, GAP_K: 0.012, GAP_MIN: 1.5, SIZE0: 3, SIZE_EVERY: 16, SIZE_MAX: 9,
    POT_GAP: 12,
    AWNING_Y: 10, FLY_TOP: 28,          // tâm niêu chưa qua y = 10 thì còn trong mái bạt; niêu bay lên tới 28 thì vỡ, mảnh rơi ra chỗ nhìn thấy
    // Nắng đổi màu: chiều vàng, hoàng hôn, chạng vạng (giây trong ván), mỗi lần chuyển trong 3 giây.
    LIGHT: [45, 90, 130], LIGHT_T: 3,
    // Mưa niêu: một dải ngang 10 đến 12 niêu, báo trước 1,5 giây, trước và sau đều có quãng nghỉ.
    RAIN_FIRST: 75, RAIN_EVERY: 30, RAIN_WARN: 1.5, RAIN_CALM: 2, RAIN_REST: 2.4, RAIN_U: 52, RAIN_ROW: 48,
    // Thao tác và làm chậm lúc ngắm (giây thật), xem aimFrom() và ui.js
    STRIP_Y: 480, DRAG_MIN: 14, FLICK_MIN: 30, FLICK_T: 0.2, FLICK_EASE: 0.12,
    SLOW: 0.45, SLOW_AFTER: 0.12, SLOW_MAX: 0.5, SLOW_REFILL: 0.4, SLOW_EASE: 0.08,
  };

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Dáng cụm niêu, nhân với (2r + POT_GAP). Xếp sao cho lấy n chiếc đầu lúc nào cũng gọn.
  const SHAPES = {
    tri: [[0, 1], [-0.5, 0.13], [0.5, 0.13], [-1, -0.74], [0, -0.74], [1, -0.74], [-0.5, -1.6], [0.5, -1.6], [0, -2.47]],
    row: [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [-0.5, -0.87], [0.5, -0.87], [-1.5, -0.87], [1.5, -0.87]],
    diag: [[0, 0], [0.7, -0.7], [-0.7, 0.7], [1.4, -1.4], [-1.4, 1.4], [1.2, 0.3], [-0.3, -1.2], [0.3, 1.2], [-1.2, -0.3]],
    ring: [[0, 0], [-0.5, -0.87], [0.5, -0.87], [1, 0], [0.5, 0.87], [-0.5, 0.87], [-1, 0], [0, -1.74], [0, 1.74]],
  };

  class Game {
    constructor(seed = 1, c = C) {
      this.c = c;
      this.rand = rng(seed);
      this.t = 0;
      this.pots = [];
      this.id = 0;
      this.goat = { x: c.W / 2, y: c.HOME_Y, vx: 0, vy: 0, state: "home", hit: new Set() };
      this.breath = c.BREATH_MAX; this.bt = 0; this.pending = null;
      this.bars = c.BARS; this.score = 0;
      this.chain = 0; this.chainT = 0; this.inChain = false; this.chains = []; this.maxChain = 0; this.refunded = false;
      this.launches = 0; this.broken = 0; this.perfects = 0; this.hits = 0;
      this.frenzy = 0; this.frenzyGoal = c.FRENZY_FIRST; this.frenzyCount = 0; this.frenzies = 0; this.firstFrenzy = null;
      this.safe = 0; this.shove = 0; this.stuck = false; this.hold = c.HOLD_START; this.over = false;
      this.nCluster = 0; this.ev = [];
      this.light = 0; this.rainAt = c.RAIN_FIRST; this.rainWarned = false; this.rains = 0;
      this.side = this.rand() < 0.5 ? -1 : 1;
      // Cảnh mở màn cố định: tam giác 6 niêu ngay trước mặt dê, cú húc đầu tiên đã vỡ cả dây.
      this.cluster("nieu", "tri", 6, 180, 255);
      this.cluster("nieu", "diag", 3, 90, 90);
      this.cluster("nieu", "tri", 5, 255, -20);
      this.spawnAt = 3.2;
    }

    emit(type, o) { this.ev.push(Object.assign({ type }, o)); }
    // Lấy hết sự kiện đã có (giao diện gọi sau mỗi bước).
    take() { const e = this.ev; this.ev = []; return e; }

    // ---------- Sinh niêu ----------
    add(k, x, y) {
      const P = this.c.POT[k];
      const p = { id: ++this.id, k, x, y, vx: 0, vy: 0, r: P.r, hp: P.hp, armed: 0, dead: false, pend: 0, px: 0, py: 0, last: 0, gen: 0, depth: 0, pierce: 0, seen: null, rain: 0 };
      this.pots.push(p);
      return p;
    }
    cluster(kind, shape, n, cx, cy) {
      const u = 32 + this.c.POT_GAP, o = SHAPES[shape];
      for (let i = 0; i < n; i++) {
        const m = kind === "lu" && i ? 1.35 : 1; // quanh lu phải thưa hơn
        this.add(i === 0 && kind !== "nieu" ? kind : "nieu", cx + o[i][0] * u * m, cy + o[i][1] * u * m);
      }
    }
    speed() {
      const c = this.c;
      return c.SPEED0 + c.SPEED_K * this.t + Math.max(0, this.t - c.SPEED_LATE_T) * c.SPEED_LATE_K;
    }
    // stuck: niêu đã chạm rào trong lúc rào còn được che, cả sân đứng lại chờ chứ không dồn đống lên nhau.
    rollSpeed() { return this.stuck ? 0 : this.speed() * (this.frenzy > 0 ? this.c.FRENZY_SLOW : 1); }
    spawn() {
      const c = this.c, R = this.rand, t = this.t;
      this.nCluster++;
      const n = Math.min(c.SIZE_MAX, c.SIZE0 + Math.floor(t / c.SIZE_EVERY) + (R() < 0.4 ? 1 : 0));
      let kind = "nieu";
      const q = R();
      if (t > 50 && this.nCluster % 5 === 0) kind = "lu";
      else if (t > 14 && q < 0.38) kind = "giay";
      else if (t > 22 && q < 0.75) kind = "hu";
      const shape = kind === "lu" || kind === "giay" ? "ring" : ["tri", "row", "diag", "ring"][(R() * 4) | 0];
      this.side = -this.side;
      const cx = c.W / 2 + this.side * (30 + R() * 75);
      const before = this.pots.length;
      this.cluster(kind, shape, n, cx, -110);
      const old = this.pots.slice(0, before), nw = this.pots.slice(before);
      this.settle(old, nw);
      this.spawnAt = t + Math.max(c.GAP_MIN, c.GAP0 - c.GAP_K * t);
      if (this.spawnAt > this.rainAt - c.RAIN_WARN - c.RAIN_CALM) this.spawnAt = this.rainAt + c.RAIN_REST + c.GAP_MIN; // lặng trước cơn mưa
      if (kind !== "nieu") this.emit("kind", { k: kind });
    }
    // Mưa niêu: hai hàng so le gần kín bề ngang sân, chính giữa có một niêu giấy để ai ngắm khéo thì nổ to.
    rain() {
      const c = this.c, R = this.rand, before = this.pots.length, back = 5 + ((R() * 2) | 0), front = 5 + ((R() * 2) | 0), u = c.RAIN_U + (back + front === 10 ? 10 : 0);
      this.rains++; this.rainAt += c.RAIN_EVERY; this.rainWarned = false;
      const mid = c.W / 2 + (R() - 0.5) * 12, paper = (front / 2) | 0;
      for (const [n, y, row] of [[front, -26, 0], [back, -26 - c.RAIN_ROW, 1]]) for (let i = 0; i < n; i++) {
        const off = front === back ? (row ? 0.25 : -0.25) : 0;
        this.add(!row && i === paper ? "giay" : "nieu", mid + (i - (n - 1) / 2 + off) * u + (R() - 0.5) * 6, y + (R() - 0.5) * 8).rain = this.rains;
      }
      const nw = this.pots.slice(before);
      this.settle(this.pots.slice(0, before), nw);
      this.spawnAt = Math.max(this.spawnAt, this.t + c.RAIN_REST + c.GAP_MIN);
      this.emit("rain", { n: nw.length });
    }
    // Đặt một nhóm niêu mới: nằm gọn trong sân và không chồng lên niêu đã có.
    settle(old, nw) {
      const c = this.c;
      let lo = 1e9, hi = -1e9;
      for (const p of nw) { lo = Math.min(lo, p.x - p.r); hi = Math.max(hi, p.x + p.r); }
      const dx = lo < 8 ? 8 - lo : hi > c.W - 8 ? c.W - 8 - hi : 0;
      for (const p of nw) p.x += dx;
      // Không bao giờ chồng lên cụm trước: đẩy cả cụm mới lên cao cho tới khi thoáng.
      while (nw.some((p) => old.some((o) => Math.hypot(p.x - o.x, p.y - o.y) < p.r + o.r + 6))) for (const p of nw) p.y -= 8;
    }

    // ---------- Húc ----------
    goatR() { return this.frenzy > 0 ? this.c.FRENZY_R : this.c.GOAT_R; }
    live(p) { return !p.dead && p.y > this.c.AWNING_Y; } // còn khuất trong mái bạt thì chưa húc được
    // Tay đỡ ba cú đầu. Gọi trước preview(); launch() tự gọi.
    assist(a) {
      const c = this.c, g = this.goat;
      if (this.launches >= c.ASSIST_N) return a;
      let best = a, bd = (c.ASSIST_DEG * Math.PI) / 180;
      for (const p of this.pots) {
        if (!this.live(p)) continue;
        const b = Math.atan2(p.y - g.y, p.x - g.x), d = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
        if (d < bd) { bd = d; best = b; }
      }
      return best;
    }
    launch(a) { // a: hướng dê chạy (radian, trục y hướng xuống)
      if (this.breath < 1 || this.over) return false;
      const g = this.goat, c = this.c;
      a = this.assist(a);
      this.endChain();
      this.pending = null;
      this.breath--; this.launches++;
      g.vx = Math.cos(a) * c.GOAT_V; g.vy = Math.sin(a) * c.GOAT_V;
      g.state = "ram"; g.hit = new Set();
      this.refunded = false; this.inChain = true;
      this.emit("launch", { x: g.x, y: g.y, a });
      return true;
    }
    // Người chơi thả tay. shot là góc, hoặc { sx, sy, x, y, dragged, kind, held, pot } để tính lại hướng lúc dê thật sự chạy.
    // Còn hơi thì húc ngay; hết hơi thì nhớ BUFFER giây, có hơi là húc.
    request(shot) {
      if (this.over) return "over";
      const a = this.shotAngle(shot);
      if (a === null) return "cancel";
      if (this.launch(a)) return "ram";
      this.pending = { shot, t: this.c.BUFFER };
      this.emit("nobreath", {});
      return "wait";
    }
    shotAngle(s) { return typeof s === "number" ? s : aimFrom(this, s.sx, s.sy, s.x, s.y, s); }

    endChain() {
      if (!this.inChain) return;
      const c = this.c, n = this.chain;
      this.inChain = false;
      this.chains.push(n);
      if (n > this.maxChain) this.maxChain = n;
      this.chain = 0; this.chainT = 0;
      const bonus = n >= c.BONUS_MIN ? c.BONUS * n * n : 0;
      this.score += bonus;
      this.emit("chainend", { n, bonus });
      if (n >= c.HEAL_CHAIN && this.bars < c.BARS && !this.over) { this.bars++; this.emit("heal", { bars: this.bars }); }
    }
    arm(p, dx, dy, k, depth) {
      const c = this.c, P = c.POT[p.k];
      p.vx = dx * P.fly * k; p.vy = dy * P.fly * k;
      p.armed = p.k === "hu" ? c.ARM_T_HU : c.ARM_T;
      p.gen = k; p.depth = depth;
    }
    brk(p) { // vỡ một niêu: điểm gốc × thứ tự trong chuỗi (tối đa ×12)
      if (p.dead) return;
      p.dead = true;
      const c = this.c, P = c.POT[p.k];
      this.broken++; this.chain++; this.chainT = c.CHAIN_T;
      const pts = P.base * Math.min(this.chain, c.CHAIN_CAP);
      this.score += pts;
      this.emit("break", { k: p.k, x: p.x, y: p.y, vx: p.vx, vy: p.vy, n: this.chain, pts });
      if (!this.refunded && this.chain >= c.REFUND_CHAIN && this.breath < c.BREATH_MAX) {
        this.refunded = true; this.breath++; this.emit("refund", {});
      }
      if (this.frenzy <= 0) {
        this.frenzyCount++;
        if (this.frenzyCount >= this.frenzyGoal) {
          this.frenzy = c.FRENZY_T; this.frenzyCount = 0; this.frenzies++; this.frenzyGoal = c.FRENZY_NEXT;
          if (this.firstFrenzy === null) this.firstFrenzy = this.t;
          this.breath = c.BREATH_MAX;
          this.emit("frenzy", { x: this.goat.x, y: this.goat.y });
        }
      }
      if (!P.blast) return;
      for (const q of this.pots) { // niêu giấy nổ, lu trào nước: lan dần theo khoảng cách
        if (q.dead || q === p || q.pend || !this.live(q)) continue;
        const d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d < P.blast + q.r) { q.pend = 0.06 + d / 900; q.px = (q.x - p.x) / (d || 1); q.py = (q.y - p.y) / (d || 1); }
      }
    }
    damage(p, n, dx, dy, k, depth) {
      p.hp -= n;
      if (depth > this.c.MAX_GEN) k = 0;
      if (p.k === "nieu" || p.k === "giay") {
        if (k > 0) { p.hp = 1; this.arm(p, dx, dy, k, depth); } else this.brk(p);
        return;
      }
      if (p.hp <= 0) { this.brk(p); return; }
      this.emit("crack", { k: p.k, x: p.x, y: p.y, hp: p.hp });
      if (p.k === "hu" && k > 0) this.arm(p, dx, dy, k, depth);
    }
    // Dê chạm niêu p thì niêu văng hướng nào, dê còn bao nhiêu đà. Vạch ngắm dùng đúng hàm này.
    hitGoat(p) {
      const c = this.c, g = this.goat, P = c.POT[p.k], v = Math.hypot(g.vx, g.vy);
      let nx = p.x - g.x, ny = p.y - g.y;
      const d = Math.hypot(nx, ny) || 1;
      nx /= d; ny /= d;
      const gx = g.vx / v, gy = g.vy / v;
      let dx = nx * c.NORMAL_MIX + gx * (1 - c.NORMAL_MIX), dy = ny * c.NORMAL_MIX + gy * (1 - c.NORMAL_MIX);
      const m = Math.hypot(dx, dy) || 1;
      dx /= m; dy /= m;
      const perfect = this.frenzy > 0 || Math.abs(nx * gy - ny * gx) < c.PERFECT;
      if (perfect) { dx = gx; dy = gy; }
      return { dx, dy, k: Math.max(0.65, v / c.GOAT_V) * (perfect ? c.PERFECT_V : 1), nx, ny, keep: perfect ? 1 : P.keep, solid: P.keep === 0, perfect };
    }

    // ---------- Một bước vật lý ----------
    step(dt) {
      if (this.over) return;
      const c = this.c, g = this.goat;
      if (!this.launches && (this.hold -= dt) > 0) return;
      this.t += dt;
      if (this.t >= this.spawnAt) this.spawn();
      if (!this.rainWarned && this.t >= this.rainAt - c.RAIN_WARN) { this.rainWarned = true; this.emit("rainwarn", {}); }
      if (this.t >= this.rainAt) this.rain();
      if (this.light < c.LIGHT.length && this.t >= c.LIGHT[this.light]) this.emit("light", { n: ++this.light });
      if (this.breath < c.BREATH_MAX) {
        this.bt += dt;
        if (this.bt >= (this.frenzy > 0 ? c.FRENZY_BREATH : c.BREATH_T)) { this.bt = 0; this.breath++; this.emit("breath", {}); }
      } else this.bt = 0;
      if (this.pending) {
        const a = this.breath >= 1 ? this.shotAngle(this.pending.shot) : null;
        if (a !== null) this.launch(a);
        else if ((this.pending.t -= dt) <= 0) this.pending = null;
      }
      if (this.frenzy > 0 && (this.frenzy -= dt) <= 0) { this.frenzy = 0; this.emit("frenzyend", {}); }
      if (this.safe > 0) this.safe -= dt;
      this.moveGoat(dt);
      this.movePots(dt);
      if (g.state === "ram") this.goatHits();
      this.flyingHits();
      if (this.leaks()) return;
      if (this.pots.some((p) => p.dead)) this.pots = this.pots.filter((p) => !p.dead);
      if (this.inChain && g.state !== "ram") {
        if (this.chainT > 0) this.chainT -= dt;
        if (this.chainT <= 0 && !this.pots.some((p) => p.armed > 0 || p.pend)) this.endChain();
      }
    }
    moveGoat(dt) {
      const c = this.c, g = this.goat;
      if (g.state === "ram") {
        const f = Math.exp(-c.GOAT_DRAG * dt), R = this.goatR(), B = c.GOAT_BOUNCE;
        g.x += g.vx * dt; g.y += g.vy * dt; g.vx *= f; g.vy *= f;
        let wall = "";
        if (g.x < R) { g.x = R; g.vx = Math.abs(g.vx) * B; wall = "l"; }
        if (g.x > c.W - R) { g.x = c.W - R; g.vx = -Math.abs(g.vx) * B; wall = "r"; }
        if (g.y < R) { g.y = R; g.vy = Math.abs(g.vy) * B; wall = "t"; }
        if (g.y > c.FENCE - R) { g.y = c.FENCE - R; g.vy = -Math.abs(g.vy) * B; wall = "b"; }
        if (wall) this.emit("wall", { x: g.x, y: g.y, wall });
        if (Math.hypot(g.vx, g.vy) < c.RAM_MIN) g.state = "hop";
      } else if (g.state === "hop") { // nhảy thẳng về rào, không chạm gì, giữa đường húc tiếp được
        g.y += c.HOP_V * dt;
        if (g.y >= c.HOME_Y) { g.y = c.HOME_Y; g.state = "home"; this.emit("home", {}); }
      }
    }
    movePots(dt) {
      const c = this.c, sp = this.rollSpeed();
      for (const p of this.pots) {
        if (p.dead) continue;
        if (p.pend) {
          p.pend -= dt;
          if (p.pend <= 0) {
            p.pend = 0;
            if (p.k === "hu" || p.k === "lu") this.damage(p, 1, p.px, p.py, 0.8, 1);
            else { this.brk(p); continue; }
          }
        }
        if (p.armed > 0) {
          p.x += p.vx * dt; p.y += p.vy * dt; p.armed -= dt;
          if (p.k === "hu") { // hũ bật tường, bay hết 0,9 giây hoặc ra khỏi sân mới vỡ
            if (p.x < p.r) { p.x = p.r; p.vx = Math.abs(p.vx) * 0.8; }
            if (p.x > c.W - p.r) { p.x = c.W - p.r; p.vx = -Math.abs(p.vx) * 0.8; }
            if (p.y > c.FENCE - p.r) { p.y = c.FENCE - p.r; p.vy = -Math.abs(p.vy) * 0.8; }
            if (p.armed <= 0 || p.y < c.FLY_TOP) this.brk(p);
          } else if (p.armed <= 0 || p.x < p.r || p.x > c.W - p.r || p.y < c.FLY_TOP || p.y > c.FENCE - p.r) this.brk(p);
        } else {
          p.y += sp * dt;
          if (this.shove > 0) p.y -= (c.LEAK_SHOVE * dt) / 0.25;
        }
      }
      if (this.shove > 0) this.shove -= dt;
    }
    goatHits() {
      const c = this.c, g = this.goat;
      for (const p of this.pots) {
        if (!this.live(p) || g.hit.has(p.id)) continue;
        const R = this.goatR() + p.r, dx = p.x - g.x, dy = p.y - g.y;
        if (dx * dx + dy * dy > R * R) continue;
        const h = this.hitGoat(p), fz = this.frenzy > 0;
        if (h.solid) { // lu: dê bật ra, trừ khi đang Dê Hăng
          const vn = g.vx * h.nx + g.vy * h.ny;
          if (vn <= 0) continue;
          this.emit("ram", { k: p.k, x: p.x, y: p.y, perfect: h.perfect, nx: h.nx, ny: h.ny });
          if (h.perfect) this.perfects++;
          this.hits++;
          if (fz) g.hit.add(p.id);
          else { g.vx -= 1.7 * vn * h.nx; g.vy -= 1.7 * vn * h.ny; }
          this.damage(p, fz ? c.FRENZY_DMG : h.perfect ? 2 : 1, h.dx, h.dy, 0, 1);
        } else {
          this.emit("ram", { k: p.k, x: p.x, y: p.y, perfect: h.perfect, nx: h.nx, ny: h.ny });
          g.hit.add(p.id);
          p.pierce = h.perfect ? c.PIERCE : 0;
          if (h.perfect) this.perfects++;
          this.hits++;
          this.damage(p, 1, h.dx, h.dy, h.k, 1);
          const kp = fz ? 1 : h.keep;
          g.vx *= kp; g.vy *= kp;
        }
      }
    }
    flyingHits() { // niêu đang bay chạm niêu đứng
      const c = this.c, N = c.NORMAL_MIX;
      for (const p of this.pots) {
        if (p.dead || p.armed <= 0) continue;
        for (const q of this.pots) {
          if (q === p || !this.live(q) || q.armed > 0 || p.last === q.id || (p.seen && p.seen.has(q.id))) continue;
          const R = p.r + q.r, dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy;
          if (d2 > R * R) continue;
          const d = Math.sqrt(d2) || 1, v = Math.hypot(p.vx, p.vy) || 1;
          const ex = (dx / d) * N + (p.vx / v) * (1 - N), ey = (dy / d) * N + (p.vy / v) * (1 - N), m = Math.hypot(ex, ey) || 1;
          p.last = q.id;
          this.damage(q, 1, ex / m, ey / m, p.gen, p.depth + 1);
          if (p.k === "hu") { const vn = (p.vx * dx + p.vy * dy) / d; p.vx -= (0.5 * vn * dx) / d; p.vy -= (0.5 * vn * dy) / d; }
          else if (p.pierce > 0) { p.pierce--; (p.seen || (p.seen = new Set())).add(q.id); }
          else { this.brk(p); break; }
        }
      }
    }
    leaks() { // trả về true nếu rào đổ hẳn
      const c = this.c;
      this.stuck = false;
      for (const p of this.pots) {
        if (p.dead || p.armed > 0 || p.y <= c.FENCE - p.r) continue;
        if (this.safe > 0) { this.stuck = true; continue; }
        p.dead = true;
        this.bars -= c.POT[p.k].leak;
        if (this.bars < 1 && this.t < c.MERCY_T && this.launches >= c.MERCY_RAMS) this.bars = 1;
        this.bars = Math.max(0, this.bars);
        this.safe = c.LEAK_SAFE; this.shove = 0.25;
        this.emit("leak", { k: p.k, x: p.x, y: p.y, bars: this.bars });
        if (this.bars <= 0) { this.over = true; this.endChain(); this.emit("over", {}); return true; }
      }
      return false;
    }

    // Vạch ngắm thật thà: chạy trước đúng vật lý của dê, niêu cũng lăn theo.
    // Trả về niêu trúng đầu tiên, điểm chạm, hướng niêu sẽ văng và đường chạy.
    preview(a, maxT = 0.8) {
      const c = this.c, g = this.goat, sv = Object.assign({}, g), path = [], sp = this.rollSpeed();
      const R = this.goatR(), f = Math.exp(-c.GOAT_DRAG * c.DT);
      let hit = null, b = 0;
      g.vx = Math.cos(a) * c.GOAT_V; g.vy = Math.sin(a) * c.GOAT_V;
      for (let i = 1; i * c.DT < maxT && !hit; i++) {
        g.x += g.vx * c.DT; g.y += g.vy * c.DT; g.vx *= f; g.vy *= f;
        if (g.x < R || g.x > c.W - R) { g.vx *= -c.GOAT_BOUNCE; g.x = Math.max(R, Math.min(c.W - R, g.x)); b++; }
        if (g.y < R || g.y > c.FENCE - R) { g.vy *= -c.GOAT_BOUNCE; g.y = Math.max(R, Math.min(c.FENCE - R, g.y)); b++; }
        if (b > 1) break;
        if (i % 4 === 0) path.push([g.x, g.y]);
        for (const p of this.pots) {
          if (!this.live(p) || p.armed > 0) continue;
          const py = p.y;
          p.y += sp * i * c.DT;
          const dx = p.x - g.x, dy = p.y - g.y;
          if (dx * dx + dy * dy <= (R + p.r) * (R + p.r)) {
            const h = this.hitGoat(p);
            hit = { p, x: p.x, y: p.y, gx: g.x, gy: g.y, dx: h.dx, dy: h.dy, bounce: b, perfect: h.perfect, t: i * c.DT };
          }
          p.y = py;
          if (hit) break;
        }
      }
      Object.assign(g, sv);
      return { hit, path };
    }
  }

  // Ngón tay → hướng chạy. (sx, sy) là chỗ đặt tay, (x, y) là chỗ tay bây giờ, tính theo ô sân, ngoài canvas cũng được.
  //  - Chạm vào niêu nào là húc niêu đó, kể cả niêu đã xuống sát rào.
  //  - Đặt tay trong sân rồi vuốt nhanh: dê chạy theo hướng VUỐT. Giữ tay quá FLICK_T: dê lao TỚI ngón tay,
  //    hướng xoay êm từ kiểu này sang kiểu kia trong FLICK_EASE giây, thả lúc nào cũng đúng như vạch đang chỉ.
  //  - Đặt tay ở dải dưới, ngoài canvas, hoặc trên mình dê: dê chạy theo hướng tay vuốt.
  //  - Kéo ná: đặt tay ở dải dưới, ngoài canvas, hoặc lúc dê đứng ở rào mà kéo xuống thì đảo ngược hướng.
  //  - Chạm nhẹ vào chỗ trống ở dải dưới: chạy lên, nghiêng về phía vừa chạm.
  // Kiểu chạm (touchKind) chốt lúc đặt tay, để dê chạy qua ngón tay hay về tới rào không làm vạch ngắm lật giữa chừng.
  function touchKind(G, sx, sy) {
    const c = G.c, g = G.goat, edge = sy >= c.STRIP_Y || sx < 0 || sx > c.W;
    return { swipe: edge || Math.hypot(sx - g.x, sy - g.y) < 40, sling: edge || g.y > 460 };
  }
  // Niêu nằm dưới đầu ngón tay (rộng tay thêm 10 ô), hoặc null.
  function potAt(G, x, y) {
    let q = null, bd = 1e9;
    for (const p of G.pots) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (G.live(p) && p.armed <= 0 && d < p.r + 10 && d < bd) { bd = d; q = p; }
    }
    return q;
  }
  // o.dragged: lần chạm này đã từng đi xa DRAG_MIN trở lên; kéo ra rồi đưa tay về chỗ cũ là huỷ (trả về null).
  // o.kind: kết quả touchKind lúc đặt tay. o.held: đã giữ bao nhiêu giây thật. o.pot: số hiệu niêu đã chạm trúng lúc đặt tay.
  function aimFrom(G, sx, sy, x, y, o = {}) {
    const c = G.c, g = G.goat, dx = x - sx, dy = y - sy, m = Math.hypot(dx, dy), kind = o.kind || touchKind(G, sx, sy);
    if (!o.dragged && sy < c.FENCE) { // chạm vào niêu: ngắm đón đầu một chút vì niêu còn lăn trong lúc dê chạy
      const q = (o.pot && G.pots.find((p) => p.id === o.pot && G.live(p) && p.armed <= 0)) || potAt(G, x, y);
      if (q) return Math.atan2(q.y + (G.rollSpeed() * Math.hypot(q.x - g.x, q.y - g.y)) / 720 - g.y, q.x - g.x);
    }
    if (o.dragged && m < c.DRAG_MIN) return null;
    const swipe = kind.sling && dy > 0.3 * m ? Math.atan2(-dy, -dx) : Math.atan2(dy, dx);
    if (kind.swipe) return m < c.DRAG_MIN ? Math.atan2(-260, Math.max(0, Math.min(c.W, sx)) - g.x) : swipe;
    const near = Math.hypot(x - g.x, y - g.y) < 30, to = Math.atan2(y - g.y, x - g.x);
    const u = m < c.FLICK_MIN || o.held === undefined ? 1 : Math.max(0, Math.min(1, (o.held - c.FLICK_T) / c.FLICK_EASE));
    if (u <= 0) return swipe;
    if (near) return null;
    return u >= 1 ? to : swipe + Math.atan2(Math.sin(to - swipe), Math.cos(to - swipe)) * u * u * (3 - 2 * u);
  }

  // Câu chữ màn thua: thách bạn bè, nhận xét theo chuỗi dài nhất, và điều suýt đạt được.
  const fmt = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, "."); // 20000 → 20.000
  function dareLine(G) {
    if (!G.broken) return G.launches ? "Dê tao húc trượt sạch. Mày thử đi." : "Dê tao chưa kịp húc đã khê. Mày thử đi.";
    return G.maxChain >= 4
      ? "Dê tao húc một phát vỡ " + G.maxChain + " niêu. Mày mấy?"
      : "Dê tao húc " + G.broken + " niêu rồi mới chịu nằm. Mày thử đi.";
  }
  function rankLine(n) {
    if (n <= 3) return "Dê còn ngái ngủ. Thử nhắm vào giữa cụm niêu.";
    if (n <= 7) return "Húc có nghề rồi đấy.";
    if (n <= 11) return "Cả sân toàn mảnh sành.";
    return "Xóm này hết niêu kho cá rồi.";
  }
  // best: kỷ lục trước ván này. Điểm nào cũng chẵn chục nên hơn kỷ lục 10 điểm là phá được.
  function nearMiss(G, best = 0) {
    if (best > 0 && G.score <= best && G.score >= 0.7 * best) return "Còn " + fmt(best - G.score + 10) + " điểm nữa là phá kỷ lục.";
    const k = G.frenzyGoal - G.frenzyCount;
    if (G.frenzy > 0 || k > 12) return "";
    return "Còn " + k + " niêu nữa là Dê Hăng" + (G.frenzies ? " thêm lần nữa." : ".");
  }

  const api = { C, Game, rng, SHAPES, aimFrom, touchKind, potAt, fmt, dareLine, rankLine, nearMiss };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.DeHuc = api;
})(typeof window !== "undefined" ? window : globalThis);
