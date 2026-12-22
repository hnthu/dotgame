"use strict";
// Rồng Rắn Lên Mây: luật chơi thuần, không đụng tới DOM, để test bằng Node.
// Toạ độ "thế giới" tính bằng điểm ảnh logic; sân rộng hẹp tuỳ màn hình (cạnh ngắn khoảng 360).
(function (root) {
  const KID_R = 17;          // bán kính một bé
  const GAP = 30;            // khoảng cách hai bé liền nhau dọc vệt đường
  const BOWL_R = 14;         // bán kính bát
  const EAT_D = KID_R + BOWL_R;
  const DOC_R = 18;          // bán kính thầy thuốc
  const GRAB_D = 32;         // thầy chạm bé cuối trong khoảng này là bắt
  const BLOCK_D = 30;        // đầu rồng cách đường lao chừng này là chặn
  const SPEED0 = 120, SPEED_MAX = 175;
  const TURN = 270 * Math.PI / 180; // tốc độ quay tối đa, rad/giây
  const PROWL = 0.72;        // thầy đi rình bằng chừng này lần tốc độ đầu rồng
  const AVOID_R = 90;        // lúc đi rình thầy né vòng tròn quanh đầu rồng
  const LUNGE_LEN = 180;     // quãng lao
  const LUNGE_MULT = 2.2;    // tốc độ lao so với tốc độ đầu rồng
  const LUNGE_RANGE = 130;   // bé cuối trong tầm này thì thầy mới khom người
  const PROWL_D = 100;       // lúc rình, thầy giữ cách bé cuối chừng này
  const BOWL_CAP = 16;       // bát bảo đảm không quá 16, số to phải tự gộp lên
  const BOWL_CAP0 = 8;       // trước lần lên mây đầu tiên bát bảo đảm chỉ tới 8, để lên mây đến muộn hơn
  const STUN = 1.5;          // bị chặn thì choáng chừng này giây
  const CARRY = 1.2;         // bắt được thì lôi bé đi chừng này giây
  const FIRST_LUNGE = 15;    // 15 giây đầu thầy chỉ đi rình
  const HINT_T = 12;         // hai dòng hướng dẫn hiện 12 giây đầu
  const FIRST_TELE = 1.4;    // lần khom người đầu tiên báo trước lâu hơn để người mới kịp nhìn
  const EDGE = 40, TOP = 64, BOWL_AWAY = 70; // bát không mọc sát mép, sát đầu rồng hay sát thầy
  const BOWL_GAP = 48;       // hai bát không mọc chồng nhau
  const MAX_BOWLS = 4;
  const GOAL0 = 128;         // bé đầu đạt mốc này thì "Lên mây!"
  const CLOUD_REST = 1.5;    // nhịp nghỉ sau khi lên mây
  const CLOUD_MULT = 5;      // điểm lên mây = mốc × 5
  const MULT_MAX = 8;        // nhân điểm: mỗi bát gộp được thì +1 bậc, tối đa ×8; bé chen hàng hay bị xin thì về ×1
  const LONE_JOIN = 2;       // chỉ còn bé đầu thì 2 giây sau có bé út số 2 chạy vào nắm áo
  const MAX_KHAN = 3;
  const MAX_TAKE = 3;        // mỗi lần bắt lấy tối đa 3 bé cuối
  const KHUC = ["khúc đuôi", "khúc giữa", "khúc đầu"];
  const BOWL_KINDS = ["chè", "cháo", "phở", "lẩu", "bánh đúc", "khoai"];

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

  // ---------- Đường khó theo thời gian chơi (giây) ----------
  // Tốc độ cả sân: +3% mỗi 10 giây, sau 120 giây là +6% mỗi 10 giây, trần 175.
  function speedAt(t) {
    const m = 1 + 0.003 * Math.min(t, 120) + 0.006 * Math.max(0, t - 120);
    return Math.min(SPEED_MAX, SPEED0 * m);
  }
  // Thầy khom người báo trước 1,0 giây tới giây 60, rút dần còn 0,7 giây ở giây 120.
  function teleTime(t) { return t < 60 ? 1.0 : Math.max(0.7, 1.0 - 0.3 * (t - 60) / 60); }
  // Hồi chiêu giữa hai lần vồ: 4 giây, rút dần còn 2 giây ở giây 120.
  function cooldownAt(t) { return t <= FIRST_LUNGE ? 4 : Math.max(2, 4 - 2 * (t - FIRST_LUNGE) / (120 - FIRST_LUNGE)); }
  // Bát nóng được 8 giây, sau giây 60 chỉ còn 5 giây.
  function bowlLife(t) { return t < 60 ? 8 : 5; }
  function bowlTarget(t) { return t < 40 ? 3 : 4; }
  function levelAt(t) { return 1 + Math.floor(t / 30); }

  // ---------- Chèn bé và gộp dây chuyền (hàm thuần) ----------
  // chain: mảng giá trị từ đầu tới đuôi, giảm dần. Bé mới v chạy lên đứng ngay sau bé cuối cùng có số ≥ v
  // (tức là sau bé đầu tiên ≥ v khi đếm ngược từ đuôi), rồi hai bé liền nhau cùng số gộp lên phía đầu.
  function insertCore(kids, v, make) {
    let at = 0;
    while (at < kids.length && kids[at].v >= v) at++;
    const added = make(v);
    kids.splice(at, 0, added);
    const merges = [];
    let i = at;
    while (i > 0 && kids[i - 1].v === kids[i].v) {
      const gone = kids.splice(i, 1)[0];
      kids[i - 1].v *= 2;
      i--;
      merges.push({ value: kids[i].v, index: i, depth: merges.length + 1, kid: kids[i], gone });
    }
    return { at, merges, depth: merges.length, final: i, added };
  }
  function insertKid(chain, v) {
    const kids = chain.map((x) => ({ v: x }));
    const r = insertCore(kids, v, (x) => ({ v: x }));
    return { chain: kids.map((k) => k.v), at: r.at, depth: r.depth, merges: r.merges.map((m) => m.value), index: r.final };
  }

  // ---------- Hình học ----------
  function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
  function distToSeg(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    let u = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0;
    u = Math.max(0, Math.min(1, u));
    return Math.hypot(px - (ax + dx * u), py - (ay + dy * u));
  }
  function wrapAng(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // ---------- Ván mới ----------
  function newGame(seed, w, h) {
    const W = w || 360, H = h || 580;
    const s = {
      rnd: rng(seed == null ? (Date.now() & 0x7fffffff) : seed),
      w: W, h: H, t: 0, score: 0, over: false, reason: "", khan: 0,
      head: { x: W / 2, y: H * 0.62, ang: -Math.PI / 2 },
      steer: null, trail: [], kids: [], nextId: 1,
      bowls: [], goal: GOAL0, rest: 0,
      streak: 0, lone: 0, best: 4,
      // Màn dọc thầy đứng dưới mái; màn ngang thầy đứng góc dưới trái, để khỏi đứng lên hai dòng hướng dẫn.
      doc: { x: W > H ? W * 0.15 : W * 0.5, y: W > H ? H * 0.75 : H * 0.18, state: "prowl", timer: 0, cd: 2,
        dx: 0, dy: 1, sx: 0, sy: 0, ex: 0, ey: 0, went: 0, orbit: 0 },
      stats: { eaten: 0, merges: 0, blocks: 0, grabs: 0, clouds: 0, lost: 0, deepest: 0, lunges: 0, stray: 0, joins: 0, maxMult: 1 },
    };
    // Dải vệt thẳng phía sau đầu để đoàn có chỗ đứng ngay từ đầu.
    for (let i = 12; i >= 0; i--) s.trail.push({ x: s.head.x, y: s.head.y + i * GAP });
    s.kids.push(mkKid(s, 4), mkKid(s, 2)); // đầu 4, đuôi 2: miếng ăn đầu tiên đã gộp được ngay
    placeKids(s);
    fillBowls(s, []);
    return s;
  }
  function mkKid(s, v) { return { id: s.nextId++, v, x: s.head.x, y: s.head.y }; }
  function values(s) { return s.kids.map((k) => k.v); }
  function tail(s) { return s.kids[s.kids.length - 1]; }
  function tailValue(s) { return tail(s).v; }

  // Đổi cỡ sân (xoay máy, đổi cỡ cửa sổ): kéo mọi thứ vào trong sân mới.
  function setField(s, w, h) {
    s.w = w; s.h = h;
    s.head.x = clamp(s.head.x, KID_R, w - KID_R); s.head.y = clamp(s.head.y, KID_R, h - KID_R);
    s.doc.x = clamp(s.doc.x, DOC_R, w - DOC_R); s.doc.y = clamp(s.doc.y, DOC_R, h - DOC_R);
    for (const p of s.trail) { p.x = clamp(p.x, KID_R, w - KID_R); p.y = clamp(p.y, KID_R, h - KID_R); }
    for (const b of s.bowls) { b.x = clamp(b.x, EDGE, Math.max(EDGE, w - EDGE)); b.y = clamp(b.y, TOP, Math.max(TOP, h - EDGE)); }
    placeKids(s);
  }

  // Hướng muốn đi (radian) hoặc null để đi thẳng.
  function setSteer(s, ang) { s.steer = ang == null || !Number.isFinite(ang) ? null : ang; }

  // Đặt các bé dọc vệt đường, bé thứ i cách đầu i × GAP.
  function placeKids(s) {
    const tr = s.trail;
    let seg = tr.length - 1, acc = 0;
    let px = s.head.x, py = s.head.y;
    for (let i = 0; i < s.kids.length; i++) {
      const want = i * GAP;
      while (seg >= 0) {
        const q = tr[seg];
        const L = dist(px, py, q.x, q.y);
        if (acc + L >= want) {
          const u = L ? (want - acc) / L : 0;
          s.kids[i].x = px + (q.x - px) * u;
          s.kids[i].y = py + (q.y - py) * u;
          break;
        }
        acc += L; px = q.x; py = q.y; seg--;
      }
      if (seg < 0) { // vệt chưa đủ dài: nối thẳng theo hướng cuối của vệt
        const a = tr[0], b = tr[1] || s.head;
        let dx = a.x - b.x, dy = a.y - b.y; const L = Math.hypot(dx, dy) || 1;
        dx /= L; dy /= L;
        const extra = want - acc;
        s.kids[i].x = clamp(px + dx * extra, KID_R, s.w - KID_R);
        s.kids[i].y = clamp(py + dy * extra, KID_R, s.h - KID_R);
      }
    }
  }

  function trimTrail(s) {
    const keep = GAP * (Math.max(s.kids.length, 10) + 2) + 20;
    let acc = 0;
    for (let i = s.trail.length - 1; i > 0; i--) {
      acc += dist(s.trail[i].x, s.trail[i].y, s.trail[i - 1].x, s.trail[i - 1].y);
      if (acc > keep) { s.trail.splice(0, i - 1); return; }
    }
  }

  // ---------- Bát nóng ----------
  function okSpot(s, x, y) {
    if (x < EDGE || y < TOP || x > s.w - EDGE || y > s.h - EDGE) return false;
    // Mấy giây đầu còn hai dòng hướng dẫn: không đặt bát dưới chữ (đáy sân khi màn dọc, dưới mái khi màn ngang).
    if (s.t < HINT_T && (s.w > s.h ? y < TOP + 60 : y > s.h - 100)) return false;
    if (dist(x, y, s.head.x, s.head.y) < BOWL_AWAY) return false;
    if (dist(x, y, s.doc.x, s.doc.y) < BOWL_AWAY) return false;
    for (const b of s.bowls) if (!b.gone && dist(x, y, b.x, b.y) < BOWL_GAP) return false;
    return true;
  }
  function spawnBowl(s, v, ev) {
    let x = 0, y = 0, ok = false;
    for (let k = 0; k < 80 && !ok; k++) {
      x = EDGE + s.rnd() * Math.max(1, s.w - 2 * EDGE);
      y = TOP + s.rnd() * Math.max(1, s.h - TOP - EDGE);
      ok = okSpot(s, x, y);
    }
    if (!ok) { // sân quá chật: bỏ điều kiện cách bát khác, vẫn giữ mép, đầu và thầy
      for (let k = 0; k < 200 && !ok; k++) {
        x = EDGE + s.rnd() * Math.max(1, s.w - 2 * EDGE);
        y = TOP + s.rnd() * Math.max(1, s.h - TOP - EDGE);
        ok = x >= EDGE && y >= TOP && x <= s.w - EDGE && y <= s.h - EDGE &&
          dist(x, y, s.head.x, s.head.y) >= BOWL_AWAY && dist(x, y, s.doc.x, s.doc.y) >= BOWL_AWAY;
      }
      if (!ok) return null;
    }
    const life = bowlLife(s.t);
    const b = { id: s.nextId++, x, y, v, life, max: life, kind: Math.floor(s.rnd() * BOWL_KINDS.length), age: 0 };
    s.bowls.push(b);
    if (ev) ev.push({ type: "bowl", bowl: b });
    return b;
  }
  function randomValue(s) { const r = s.rnd(); return r < 0.6 ? 2 : r < 0.9 ? 4 : 8; }
  // Giá trị bát còn thiếu để đủ bảo đảm: một bát bằng số đuôi, một bát bằng số bé áp chót.
  function bowlCap(s) { return s.goal <= GOAL0 ? BOWL_CAP0 : BOWL_CAP; }
  function neededValues(s) {
    const n = s.kids.length, need = [], cap = bowlCap(s);
    const want = [Math.min(cap, s.kids[n - 1].v)];
    if (n >= 2) want.push(Math.min(cap, s.kids[n - 2].v));
    for (const v of want) if (!need.includes(v) && !s.bowls.some((b) => b.v === v && b.life > 0.95)) need.push(v);
    return need;
  }
  function fillBowls(s, ev) {
    const need = neededValues(s);
    // Sân đã đủ 4 bát mà chưa có bát khớp: bát cũ nhất không khớp nguội nhanh (nháy rồi tan) để nhường chỗ.
    if (need.length && s.bowls.length >= MAX_BOWLS) {
      const n = s.kids.length;
      const cap = bowlCap(s);
      const keep = new Set([Math.min(cap, s.kids[n - 1].v), n > 1 ? Math.min(cap, s.kids[n - 2].v) : -1]);
      const cand = s.bowls.filter((b) => !keep.has(b.v) && b.life > 0.9).sort((a, b) => a.life - b.life);
      for (let i = 0; i < Math.min(need.length, cand.length); i++) cand[i].life = 0.9;
    }
    for (const v of need) if (s.bowls.length < MAX_BOWLS) spawnBowl(s, v, ev);
    while (s.bowls.length < bowlTarget(s.t)) { if (!spawnBowl(s, randomValue(s), ev)) break; }
  }

  // ---------- Thầy thuốc ----------
  function lungePath(s) {
    const d = s.doc;
    if (d.state === "tele") return { x1: d.x, y1: d.y, x2: d.x + d.dx * LUNGE_LEN, y2: d.y + d.dy * LUNGE_LEN, locked: false };
    if (d.state === "lunge") return { x1: d.x, y1: d.y, x2: d.ex, y2: d.ey, locked: true };
    return null;
  }
  // Ngắm vào chỗ bé cuối sắp tới (đón đầu một nửa quãng đường).
  function aimDoc(s) {
    const d = s.doc, k = tail(s), sp = speedAt(s.t);
    let vx = 0, vy = 0;
    if (s.kids.length >= 2) {
      const f = s.kids[s.kids.length - 2];
      const L = dist(k.x, k.y, f.x, f.y) || 1;
      vx = (f.x - k.x) / L * sp; vy = (f.y - k.y) / L * sp;
    } else { vx = Math.cos(s.head.ang) * sp; vy = Math.sin(s.head.ang) * sp; }
    const far = dist(d.x, d.y, k.x, k.y);
    const lead = 0.5 * ((d.state === "tele" ? d.timer : 0) + far / (sp * LUNGE_MULT));
    let tx = k.x + vx * lead - d.x, ty = k.y + vy * lead - d.y;
    const L = Math.hypot(tx, ty) || 1;
    d.dx = tx / L; d.dy = ty / L;
  }
  function moveToward(d, tx, ty, step) {
    const L = dist(d.x, d.y, tx, ty);
    if (L <= step || L === 0) { d.x = tx; d.y = ty; return; }
    d.x += (tx - d.x) / L * step; d.y += (ty - d.y) / L * step;
  }
  function keepIn(s, d) {
    const x = clamp(d.x, DOC_R, s.w - DOC_R), y = clamp(d.y, DOC_R, s.h - DOC_R);
    const hit = x !== d.x || y !== d.y;
    d.x = x; d.y = y;
    return hit;
  }
  function avoidHead(s, d) {
    const L = dist(d.x, d.y, s.head.x, s.head.y);
    if (L < AVOID_R) {
      const ux = L ? (d.x - s.head.x) / L : 1, uy = L ? (d.y - s.head.y) / L : 0;
      d.x = s.head.x + ux * AVOID_R; d.y = s.head.y + uy * AVOID_R;
    }
  }

  function updateDoc(s, dt, ev) {
    const d = s.doc, sp = speedAt(s.t), k = tail(s);
    d.cd -= dt;
    if (d.state === "prowl") {
      // Rình ở phía sau đuôi, xa đầu rồng, lượn vòng chậm cho đỡ đứng im.
      d.orbit += dt * 0.6;
      let ax = k.x - s.head.x, ay = k.y - s.head.y;
      if (s.kids.length < 2 || Math.hypot(ax, ay) < 1) { ax = -Math.cos(s.head.ang); ay = -Math.sin(s.head.ang); }
      const L = Math.hypot(ax, ay) || 1;
      const ang = Math.atan2(ay / L, ax / L) + Math.sin(d.orbit) * 0.9;
      const tx = clamp(k.x + Math.cos(ang) * PROWL_D, DOC_R, s.w - DOC_R), ty = clamp(k.y + Math.sin(ang) * PROWL_D, DOC_R, s.h - DOC_R);
      moveToward(d, tx, ty, sp * PROWL * dt);
      avoidHead(s, d);
      keepIn(s, d);
      // Chỉ còn bé đầu thì không có đuôi để xin: thầy chỉ đi rình.
      if (s.kids.length >= 2 && s.t >= FIRST_LUNGE && d.cd <= 0 && s.rest <= 0 && dist(d.x, d.y, k.x, k.y) <= LUNGE_RANGE) {
        d.state = "tele"; d.timer = s.stats.lunges === 0 ? FIRST_TELE : teleTime(s.t); d.teleMax = d.timer; d.went = 0;
        aimDoc(s);
        s.stats.lunges++;
        ev.push({ type: "tele", time: d.timer, first: s.stats.lunges === 1 });
      }
    } else if (d.state === "tele") {
      d.timer -= dt;
      aimDoc(s);
      if (d.timer <= 0) {
        d.state = "lunge"; d.went = 0;
        d.sx = d.x; d.sy = d.y; d.ex = d.x + d.dx * LUNGE_LEN; d.ey = d.y + d.dy * LUNGE_LEN;
        ev.push({ type: "lunge" });
      }
    } else if (d.state === "lunge") {
      const step = Math.min(sp * LUNGE_MULT * dt, LUNGE_LEN - d.went);
      d.x += d.dx * step; d.y += d.dy * step; d.went += step;
      const wall = keepIn(s, d);
      // Chặn: đầu rồng nằm trên đường lao còn lại, chắn trước bé cuối (khi đoàn có hơn một bé).
      if (blocked(s)) {
        const pts = 50 * levelAt(s.t) * mult(s);
        s.score += pts; s.stats.blocks++;
        d.state = "stun"; d.timer = STUN; d.cd = cooldownAt(s.t);
        ev.push({ type: "block", points: pts, x: d.x, y: d.y });
        return;
      }
      if (dist(d.x, d.y, k.x, k.y) <= GRAB_D) { grab(s, ev); return; }
      if (d.went >= LUNGE_LEN - 1e-6 || wall) { d.state = "recover"; d.timer = 0.5; d.cd = cooldownAt(s.t); ev.push({ type: "miss" }); }
    } else if (d.state === "stun") {
      d.timer -= dt;
      if (d.timer > STUN - 0.3) { const back = sp * 1.2 * dt; d.x -= d.dx * back; d.y -= d.dy * back; keepIn(s, d); }
      if (d.timer <= 0) { d.state = "prowl"; d.cd = Math.max(d.cd, 0.6); }
    } else if (d.state === "carry") {
      d.timer -= dt;
      let ax = d.x - s.head.x, ay = d.y - s.head.y; const L = Math.hypot(ax, ay) || 1;
      d.x += ax / L * sp * PROWL * dt; d.y += ay / L * sp * PROWL * dt; keepIn(s, d);
      if (d.timer <= 0) d.state = "prowl";
    } else if (d.state === "recover") {
      d.timer -= dt;
      if (d.timer <= 0) d.state = "prowl";
    }
  }

  // Đoạn đường lao còn phải đi trước khi chạm bé cuối: từ chỗ thầy đứng tới chỗ cách bé cuối một thân bé.
  function blockSeg(s) {
    const d = s.doc, k = tail(s);
    const left = Math.max(0, LUNGE_LEN - d.went);
    const along = clamp((k.x - d.x) * d.dx + (k.y - d.y) * d.dy - KID_R - GAP, 0, left);
    return { x1: d.x, y1: d.y, x2: d.x + d.dx * along, y2: d.y + d.dy * along };
  }
  function blocked(s) {
    if (s.kids.length < 2 || s.doc.state !== "lunge") return false;
    const g = blockSeg(s);
    return distToSeg(s.head.x, s.head.y, g.x1, g.y1, g.x2, g.y2) <= BLOCK_D;
  }

  function grab(s, ev) {
    const d = s.doc;
    const n = s.kids.length;
    const take = n > 1 ? Math.min(MAX_TAKE, n - 1) : 0;
    const taken = take ? s.kids.splice(n - take, take) : [];
    const khuc = KHUC[Math.min(s.khan, KHUC.length - 1)];
    s.khan++;
    s.stats.grabs++;
    s.stats.lost += taken.length;
    s.streak = 0;
    d.state = "carry"; d.timer = CARRY; d.cd = cooldownAt(s.t) + CARRY;
    trimTrail(s);
    ev.push({ type: "grab", taken, khan: s.khan, khuc, x: d.x, y: d.y });
    if (s.khan >= MAX_KHAN) {
      s.over = true;
      s.reason = "Thầy thuốc đã xin đủ khúc đuôi, khúc giữa và khúc đầu";
      ev.push({ type: "over", reason: s.reason });
    } else {
      fillBowls(s, ev);
    }
  }

  // ---------- Ăn bát, gộp, lên mây ----------
  // Nhân điểm hiện tại: ×1 tới ×8.
  function mult(s) { return 1 + Math.min(MULT_MAX - 1, s.streak); }
  function matches(s, v) { return s.kids.some((k) => k.v === v); }
  function eat(s, b, ev) {
    b.gone = true;
    s.stats.eaten++;
    // Bát cùng số với một bé thì gộp và nhân điểm lên một bậc cho lần sau (tối đa ×8).
    // Điểm của lần này tính theo nhân đang có; gộp xong mới lên bậc cho lần sau.
    // Bát nhỏ hơn ĐUÔI thì bé mới nối đuôi, giữ nhân. Bát lớn hơn ĐUÔI mà lạc số là chen hàng: nhân về ×1.
    const hit = matches(s, b.v), m0 = mult(s), cut = !hit && b.v > tailValue(s);
    if (hit) s.streak++; else if (cut) { s.streak = 0; s.stats.stray++; }
    s.stats.maxMult = Math.max(s.stats.maxMult, mult(s));
    const r = insertCore(s.kids, b.v, (v) => mkKid(s, v));
    const newKid = s.kids[r.final];
    // Điểm mỗi tầng gộp = số mới × số tầng × nhân điểm.
    const pts = r.merges.map((m) => m.value * m.depth * m0);
    const total = pts.reduce((x, y) => x + y, 0);
    ev.push({ type: "eat", bowl: b, v: b.v, kid: newKid, added: r.added, merged: r.depth > 0, depth: r.depth, points: total, mult: m0, cut, lost: cut && m0 > 1, next: mult(s) });
    r.merges.forEach((m, i) => {
      s.score += pts[i];
      s.stats.merges++;
      s.stats.deepest = Math.max(s.stats.deepest, m.depth);
      s.best = Math.max(s.best, m.value);
      ev.push({ type: "merge", value: m.value, depth: m.depth, points: pts[i], mult: m0, kid: m.kid, goneId: m.gone.id });
    });
    s.best = Math.max(s.best, b.v);
    placeKids(s);
    // Lên mây: bé đầu đạt mốc thì bay lên trời, cả sân nghỉ một nhịp.
    if (s.kids[0].v >= s.goal) {
      const up = s.kids.shift();
      const pts = s.goal * CLOUD_MULT * m0;
      s.score += pts;
      s.stats.clouds++;
      const goal = s.goal;
      s.goal *= 2;
      if (!s.kids.length) s.kids.push(mkKid(s, 2)); // còn mỗi bé vừa bay thì có bé út chạy vào làm đầu
      s.rest = CLOUD_REST;
      const d = s.doc;
      if (d.state === "tele" || d.state === "lunge" || d.state === "recover") { d.state = "stun"; d.timer = CLOUD_REST; }
      d.cd = Math.max(d.cd, CLOUD_REST + 0.5);
      placeKids(s);
      ev.push({ type: "cloud", kid: up, goal, next: s.goal, points: pts });
    }
  }

  // ---------- Một bước ----------
  // Thứ tự mỗi khung hình: di chuyển → ăn → chèn và gộp → va chạm thầy thuốc. Tối đa một lần bắt mỗi khung.
  function update(s, dt) {
    const ev = [];
    if (s.over) return ev;
    s.t += dt;
    s.rest = Math.max(0, s.rest - dt);
    const sp = speedAt(s.t), h = s.head;
    // 1. Lái: quay về hướng muốn với tốc độ góc có giới hạn, rồi chạy tới.
    if (s.steer != null) {
      const diff = wrapAng(s.steer - h.ang), lim = TURN * dt;
      h.ang = wrapAng(h.ang + clamp(diff, -lim, lim));
    }
    h.x += Math.cos(h.ang) * sp * dt;
    h.y += Math.sin(h.ang) * sp * dt;
    h.x = clamp(h.x, KID_R, s.w - KID_R); // chạm tường thì trượt dọc tường
    h.y = clamp(h.y, KID_R, s.h - KID_R);
    const last = s.trail[s.trail.length - 1];
    if (dist(last.x, last.y, h.x, h.y) >= 2) s.trail.push({ x: h.x, y: h.y });
    trimTrail(s);
    placeKids(s);
    // 2–3. Ăn bát, chèn bé, gộp dây chuyền, lên mây.
    for (const b of s.bowls) if (!b.gone && dist(h.x, h.y, b.x, b.y) <= EAT_D) eat(s, b, ev);
    // Bát nguội dần rồi tan.
    for (const b of s.bowls) {
      if (b.gone) continue;
      b.age += dt; b.life -= dt;
      if (b.life <= 0) { b.gone = true; ev.push({ type: "cool", bowl: b }); }
    }
    s.bowls = s.bowls.filter((b) => !b.gone);
    fillBowls(s, ev);
    // Chỉ còn bé đầu: 2 giây sau có bé út số 2 chạy vào nắm áo, rồng rắn lại có đuôi.
    if (s.kids.length === 1) {
      s.lone += dt;
      if (s.lone >= LONE_JOIN) {
        s.lone = 0;
        const r = insertCore(s.kids, 2, (v) => mkKid(s, v));
        r.added.x = clamp(s.head.x - Math.cos(s.head.ang) * 80, KID_R, s.w - KID_R);
        r.added.y = clamp(s.head.y - Math.sin(s.head.ang) * 80, KID_R, s.h - KID_R);
        const from = { x: r.added.x, y: r.added.y };
        placeKids(s);
        s.stats.joins++;
        ev.push({ type: "join", kid: r.added, from });
      }
    } else s.lone = 0;
    // 4. Thầy thuốc.
    updateDoc(s, dt, ev);
    return ev;
  }

  const api = { KID_R, GAP, BOWL_R, EAT_D, DOC_R, GRAB_D, BLOCK_D, SPEED0, SPEED_MAX, TURN, LUNGE_LEN, LUNGE_MULT, LUNGE_RANGE,
    STUN, FIRST_LUNGE, FIRST_TELE, HINT_T, PROWL_D, BOWL_CAP, BOWL_CAP0, bowlCap, blocked, blockSeg, EDGE, TOP, BOWL_AWAY, MAX_BOWLS, GOAL0, CLOUD_REST, CLOUD_MULT, MULT_MAX, LONE_JOIN, mult, matches, MAX_KHAN, MAX_TAKE, KHUC, BOWL_KINDS, AVOID_R,
    rng, speedAt, teleTime, cooldownAt, bowlLife, bowlTarget, levelAt, insertKid, distToSeg, newGame, setField, setSteer, update,
    lungePath, values, tailValue, placeKids, neededValues };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.RongRan = api;
})(typeof window !== "undefined" ? window : globalThis);
