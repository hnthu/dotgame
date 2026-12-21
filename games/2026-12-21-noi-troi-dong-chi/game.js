"use strict";
// Nồi Trôi Đông Chí: luật chơi thuần, không đụng tới DOM, để test bằng Node.
(function (root) {
  const TYPES = [
    { id: "trang", name: "nếp trắng", speed: 1.0 },
    { id: "gac", name: "gấc", speed: 1.12 },
    { id: "ladua", name: "lá dứa", speed: 0.9 },
  ];
  const SLOTS = 6;
  const BOWL_SIZE = 5;
  const MAX_LIVES = 3;
  // Mốc độ chín p (0 → 1). p ≥ 1 là bánh nứt.
  const RISE = 0.2;      // dưới mốc này bánh còn chìm, chưa vớt được
  const RIPE = 0.6;      // từ đây là chín
  const PERFECT = 0.84;  // từ đây là chín tới
  const CRACK = 0.93;    // từ đây hiện vết nứt
  const POINTS = { ripe: 10, perfect: 30 };
  const STIR_PUSH = 0.07, STIR_CAP = 0.985, STIR_COOLDOWN = 0.35;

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

  // Độ khó theo số bát đã bưng, không theo thời gian.
  function params(bowls) {
    // Tới bát 10 thì nhanh dần đều, sau đó vẫn nhanh thêm 3% mỗi bát cho tới sàn 1,3 giây.
    const cook = bowls <= 10 ? 5.2 - bowls * 0.24 : Math.max(1.3, 2.8 * Math.pow(0.97, bowls - 10));
    return {
      cook,                                         // giây để đi từ 0 tới 1 (bánh nếp trắng)
      maxBalls: Math.min(SLOTS, 3 + Math.floor(bowls / 2)),
      interval: Math.max(0.45, 1.3 - bowls * 0.07),
      // Khoảng "chín" an toàn hẹp dần, để chơi chắc mãi cũng không trụ được vô tận.
      ripe: Math.min(0.76, RIPE + bowls * 0.006),
    };
  }

  function stage(b) {
    if (!b) return "empty";
    if (b.p >= 1) return "burst";
    if (b.p < RISE) return "under";
    if (b.p < (b.ripe || RIPE)) return "raw";
    if (b.p < PERFECT) return "ripe";
    return "perfect";
  }

  function newOrder(s) {
    s.customer += 1;
    s.order = Math.floor(s.rand() * TYPES.length);
    s.regular = s.customer % 5 === 0; // khách quen: thưởng thêm nếu đúng món
  }

  function newGame(seed) {
    const s = {
      rand: rng(seed == null ? (Date.now() & 0xffffffff) : seed),
      t: 0, slots: new Array(SLOTS).fill(null), nextId: 1,
      lives: MAX_LIVES, score: 0, bowls: 0, combo: 0, bestCombo: 0,
      scoops: 0, perfects: 0, spoils: 0, perfectBowls: 0,
      bowl: [], customer: 0, order: 0, regular: false,
      spawnTimer: 0, stirCd: 0, over: false, events: [],
    };
    newOrder(s);
    // Viên đầu đã nấu sẵn một lúc để người chơi không phải ngồi chờ.
    spawn(s, 0.36);
    s.spawnTimer = 0.9;
    return s;
  }

  function timeToPerfect(b) { return (PERFECT - b.p) * b.dur; }

  function spawn(s, startP, type) {
    const free = [];
    for (let i = 0; i < SLOTS; i++) if (!s.slots[i]) free.push(i);
    if (!free.length) return -1;
    const slot = free[Math.floor(s.rand() * free.length)];
    if (type == null) type = Math.floor(s.rand() * TYPES.length);
    const pr = params(s.bowls);
    const b = { id: s.nextId++, type, p: startP || 0, dur: pr.cook / TYPES[type].speed, ripe: pr.ripe, wobble: 0 };
    s.slots[slot] = b;
    s.events.push({ kind: "spawn", slot, ball: b });
    return slot;
  }

  // Không cho quá nhiều viên chín tới dồn vào cùng một lúc.
  function crowded(s, type) {
    const dur = params(s.bowls).cook / TYPES[type].speed;
    const t = PERFECT * dur;
    let near = 0;
    for (const b of s.slots) {
      if (!b || b.p >= PERFECT) continue;
      const d = Math.abs(timeToPerfect(b) - t);
      if (d < 0.3) return true;
      if (d < 0.8) near++;
    }
    return near >= 2;
  }

  function count(s) { return s.slots.reduce((n, b) => n + (b ? 1 : 0), 0); }

  function update(s, dt) {
    if (s.over) return;
    s.t += dt;
    s.stirCd = Math.max(0, s.stirCd - dt);
    for (let i = 0; i < SLOTS; i++) {
      const b = s.slots[i];
      if (!b) continue;
      b.p += dt / b.dur;
      b.wobble = Math.max(0, b.wobble - dt);
      if (b.p >= 1) {
        s.slots[i] = null;
        spoil(s, { kind: "burst", slot: i, ball: b });
        if (s.over) return;
      }
    }
    s.spawnTimer -= dt;
    const pr = params(s.bowls);
    if (s.spawnTimer <= 0 && count(s) < pr.maxBalls) {
      // Chọn trước loại bánh để kiểm tra dồn; nếu dồn thì đợi một chút.
      const type = Math.floor(s.rand() * TYPES.length);
      if (count(s) > 0 && crowded(s, type)) {
        s.spawnTimer = 0.15;
      } else {
        spawn(s, 0, type);
        s.spawnTimer = pr.interval * (0.8 + s.rand() * 0.5);
      }
    }
  }

  function spoil(s, ev) {
    s.lives -= 1;
    s.spoils += 1;
    s.combo = 0;
    ev.lives = s.lives;
    s.events.push(ev);
    if (s.lives <= 0) {
      s.over = true;
      s.events.push({ kind: "over" });
    }
  }

  // Vớt viên ở ô slot. Trả về sự kiện, hoặc null nếu không có gì để vớt.
  function scoop(s, slot) {
    if (s.over) return null;
    const b = s.slots[slot];
    const st = stage(b);
    if (st === "empty" || st === "under" || st === "burst") return null;
    s.slots[slot] = null;
    s.scoops += 1;
    if (st === "raw" && s.bowls === 0) {
      // Bát đầu tiên là lúc làm quen: vớt sớm chỉ bị nhắc, bánh vẫn ở trong nồi.
      s.slots[slot] = b;
      s.scoops -= 1;
      b.wobble = 0.5;
      const ev = { kind: "early", slot, ball: b };
      s.events.push(ev);
      return ev;
    }
    if (st === "raw") {
      const ev = { kind: "raw", slot, ball: b };
      spoil(s, ev);
      return ev;
    }
    const perfect = st === "perfect";
    if (perfect) { s.combo += 1; s.perfects += 1; } else s.combo = 0;
    s.bestCombo = Math.max(s.bestCombo, s.combo);
    const mult = perfect ? Math.min(5, s.combo) : 1;
    const match = b.type === s.order;
    const points = POINTS[st] * mult * (match ? 2 : 1);
    s.score += points;
    s.bowl.push({ type: b.type, perfect });
    const ev = { kind: "scoop", slot, ball: b, quality: st, mult, match, points };
    s.events.push(ev);
    if (s.bowl.length >= BOWL_SIZE) serve(s);
    return ev;
  }

  function serve(s) {
    const matches = s.bowl.filter((x) => x.type === s.order).length;
    const allPerfect = s.bowl.every((x) => x.perfect);
    let bonus = 20 + 10 * matches;
    if (s.regular && matches >= 3) bonus += 50;
    let life = false;
    if (allPerfect) {
      bonus += 100;
      s.perfectBowls += 1;
      if (s.lives < MAX_LIVES) { s.lives += 1; life = true; }
    }
    s.score += bonus;
    s.bowls += 1;
    const ev = { kind: "serve", bonus, matches, allPerfect, life, regular: s.regular, order: s.order, bowls: s.bowls };
    s.bowl = [];
    newOrder(s);
    s.events.push(ev);
  }

  // Khuấy nồi: mọi viên chín nhanh thêm một chút nhưng không bao giờ bị khuấy tới nứt.
  function stir(s) {
    if (s.over || s.stirCd > 0) return null;
    s.stirCd = STIR_COOLDOWN;
    for (const b of s.slots) {
      if (!b) continue;
      if (b.p < STIR_CAP) b.p = Math.min(b.p + STIR_PUSH, STIR_CAP);
      b.wobble = 0.5;
    }
    const ev = { kind: "stir" };
    s.events.push(ev);
    return ev;
  }

  // Ngón tay chạm trúng nhiều viên: ưu tiên viên chín nhất mà vớt được.
  function pickSlot(s, slots) {
    let best = -1, bestP = -1;
    for (const i of slots) {
      const b = s.slots[i];
      const st = stage(b);
      if (st === "empty" || st === "under" || st === "burst") continue;
      if (b.p > bestP) { bestP = b.p; best = i; }
    }
    return best;
  }

  const api = { TYPES, SLOTS, BOWL_SIZE, MAX_LIVES, RISE, RIPE, PERFECT, CRACK, POINTS,
    STIR_PUSH, STIR_CAP, params, stage, newGame, update, scoop, stir, pickSlot, count, rng };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NoiTroi = api;
})(typeof window !== "undefined" ? window : globalThis);
