"use strict";
// Tung Cốc Trà Gừng: luật chơi thuần, không đụng tới DOM, để test bằng Node.
// Toạ độ "thế giới" rộng 400 đơn vị; giao diện tự co giãn theo màn hình.
(function (root) {
  const WORLD_W = 400;
  const X0 = 60;            // lực 0 thì cốc rơi ở đây
  const REACH = 345;        // lực 100% thì cốc bay thêm chừng này
  const FILL = 1.7;         // giây để lực đầy từ 0 lên 100%, rồi đứng yên
  const SPOTS = [140, 184, 228, 272, 316, 360]; // 6 chỗ đặt ghế, 35%–90% bề ngang
  const SEAT_HALF = 22;     // nửa mặt ghế đẩu
  const UPRIGHT = 18;       // lệch tâm tới đây thì cốc vẫn đứng
  const PERFECT = 6;        // lệch tâm tới đây là "Chuẩn!"
  const WIND_PX = 12;       // mỗi nấc gió đẩy điểm rơi chừng này
  const MAX_LIVES = 3;
  const GUIDE_THROWS = 5;   // số cú đầu có quỹ đạo mờ
  const STACK_TIGHTEN = 3;  // mỗi tầng ghế chồng thêm thì khoảng đứng hẹp lại chừng này
  const MERCY_STREAK = 5;   // 5 cú Chuẩn liền thì được thêm một tim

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

  // Độ khó theo thời gian chơi (giây), không theo điểm.
  function params(playT) {
    return {
      maxCustomers: playT < 20 ? 2 : playT < 60 ? 3 : 4,
      // số giây để một khách lạnh từ ấm hẳn xuống cóng
      chill: Math.max(5, 11 * Math.pow(0.92, Math.floor(playT / 15))),
      spawnDelay: Math.max(0.5, 1.4 - playT * 0.008),
      stack2: playT < 30 ? 0 : 0.3,
      stack3: playT < 75 ? 0 : 0.2,
      windMax: playT < 45 ? 0 : playT < 90 ? 2 : 3,
      // khách đầu ván lạnh chậm hơn để người mới làm quen
      chillScale: playT < 10 ? 0.5 : 1,
    };
  }

  function newGame(seed) {
    const s = {
      rnd: rng(seed == null ? (Date.now() & 0x7fffffff) : seed),
      t: 0, lives: MAX_LIVES, score: 0, over: false,
      holding: false, power: 0, lastPower: null,
      cups: [], customers: [], nextId: 1,
      wind: 0, nextWind: 45, nextSpawn: 2.5,
      streak: 0, bestStreak: 0, lastLoss: "", hintNext: false,
      stats: { thrown: 0, upright: 0, perfect: 0, served: 0, saved: 0, spills: 0, cold: 0 },
    };
    addCustomer(s, 1, 1); // khách đầu ngồi ghế gần thứ hai cho dễ làm quen
    return s;
  }

  function present(s) { return s.customers.filter((c) => c.state !== "gone"); }
  function sitting(s) { return s.customers.filter((c) => c.state === "sit"); }

  function addCustomer(s, spot, stack) {
    const c = { id: s.nextId++, spot, x: SPOTS[spot], stack: stack || 1, warmth: 1, state: "sit", age: 0, leave: 0 };
    s.customers.push(c);
    return c;
  }

  function freeSpots(s) {
    const used = new Set(present(s).map((c) => c.spot));
    return SPOTS.map((_, i) => i).filter((i) => !used.has(i));
  }

  // Lực p → điểm rơi, đã tính gió.
  function landX(p, wind) { return X0 + Math.max(0, Math.min(1, p)) * REACH + (wind || 0) * WIND_PX; }

  // Lực cần để rơi đúng tâm x (dùng cho người chơi máy và để vẽ gợi ý).
  function powerFor(x, wind) { return (x - X0 - (wind || 0) * WIND_PX) / REACH; }

  function startHold(s) {
    if (s.over || s.holding) return false;
    s.holding = true;
    s.power = 0;
    return true;
  }

  function cancelHold(s) { s.holding = false; s.power = 0; }

  // Thả tay: tung cốc. Mục tiêu là khách ngồi gần điểm rơi nhất.
  function release(s) {
    if (!s.holding || s.over) { s.holding = false; return null; }
    s.holding = false;
    const p = s.power;
    s.lastPower = p;
    s.hintNext = false;
    const x = landX(p, s.wind);
    const pool = present(s);
    let target = null, best = Infinity;
    for (const c of pool) { const d = Math.abs(c.x - x); if (d < best) { best = d; target = c; } }
    const tx = target ? target.x : x;
    const dist = Math.max(0, Math.min(1, (x - X0) / REACH));
    const cup = {
      id: s.nextId++, p, x, targetId: target ? target.id : 0, targetX: tx,
      stack: target ? target.stack : 1, dx: x - tx,
      T: 0.55 + 0.2 * dist, age: 0, flips: tx > 236 ? 2 : 1, done: false, guide: s.stats.thrown < GUIDE_THROWS,
    };
    s.stats.thrown++;
    s.cups.push(cup);
    return cup;
  }

  function loseLife(s, reason, ev) {
    s.lives--;
    s.lastLoss = reason;
    s.streak = 0;
    if (s.lives <= 0 && !s.over) {
      s.lives = 0;
      s.over = true;
      s.holding = false;
      ev.push({ type: "over", reason });
    }
  }

  function uprightFor(stack) { return UPRIGHT - ((stack || 1) - 1) * STACK_TIGHTEN; }

  function basePoints(c) {
    return 10 + Math.round((c.x - SPOTS[0]) / (SPOTS[SPOTS.length - 1] - SPOTS[0]) * 20) + (c.stack - 1) * 5;
  }

  function resolve(s, cup, ev) {
    cup.done = true;
    const c = s.customers.find((k) => k.id === cup.targetId);
    const adx = Math.abs(cup.dx);
    if (c && c.state !== "gone" && adx <= uprightFor(c.stack)) {
      if (c.state === "happy") { // khách đã có cốc: không mất gì, không được gì
        ev.push({ type: "extra", cup, customer: c });
        return;
      }
      const perfect = adx <= PERFECT;
      s.stats.upright++;
      let pts = basePoints(c);
      let mult = 1;
      if (perfect) {
        s.stats.perfect++;
        s.streak++;
        s.bestStreak = Math.max(s.bestStreak, s.streak);
        mult = Math.min(4, s.streak);
        pts *= 2;
      } else s.streak = 0;
      pts *= mult;
      const saved = c.warmth < 0.25;
      if (saved) { pts += 10; s.stats.saved++; }
      s.score += pts;
      c.state = "happy";
      c.leave = 1.3;
      c.warmth = 1;
      s.stats.served++;
      ev.push({ type: "land", cup, customer: c, perfect, points: pts, mult, saved, streak: s.streak });
      if (perfect && s.streak > 0 && s.streak % MERCY_STREAK === 0 && s.lives < MAX_LIVES) {
        s.lives++;
        ev.push({ type: "heart" });
      }
      return;
    }
    if (!c || c.state === "gone") { // khách đã đi trong lúc cốc đang bay: không phạt
      ev.push({ type: "extra", cup, customer: null });
      return;
    }
    const onSeat = adx <= SEAT_HALF;
    const reason = onSeat ? "Nghiêng!" : cup.dx < 0 ? "Hụt!" : "Quá đà!";
    cup.reason = reason;
    s.stats.spills++;
    s.hintNext = true; // cú ngay sau lần đổ được hiện lại điểm rơi
    ev.push({ type: "spill", cup, reason, onSeat, customer: c });
    loseLife(s, onSeat ? "Cốc đáp nghiêng rồi đổ" : cup.dx < 0 ? "Tung chưa tới ghế" : "Tung quá đà", ev);
  }

  function pickWind(s, max) {
    const opts = [];
    for (let w = -max; w <= max; w++) if (w !== 0 && w !== s.wind) opts.push(w);
    return opts[Math.floor(s.rnd() * opts.length)];
  }

  function update(s, dt) {
    const ev = [];
    if (s.over) return ev;
    s.t += dt;
    const P = params(s.t);
    if (s.holding) s.power = Math.min(1, s.power + dt / FILL);

    for (const cup of s.cups) {
      if (cup.done) continue;
      cup.age += dt;
      if (cup.age >= cup.T) { resolve(s, cup, ev); if (s.over) return ev; }
    }
    s.cups = s.cups.filter((c) => !c.done);

    for (const c of s.customers) {
      c.age += dt;
      if (c.state === "sit") {
        c.warmth -= dt / P.chill * P.chillScale;
        if (c.warmth <= 0) {
          c.warmth = 0;
          c.state = "gone";
          s.stats.cold++;
          ev.push({ type: "cold", customer: c });
          loseLife(s, "Khách lạnh quá bỏ về", ev);
          if (s.over) return ev;
        }
      } else if (c.state === "happy") {
        c.leave -= dt;
        if (c.leave <= 0) { c.state = "gone"; ev.push({ type: "leave", customer: c }); }
      }
    }
    s.customers = s.customers.filter((c) => c.state !== "gone");

    if (s.customers.filter((c) => c.state === "sit").length < P.maxCustomers && s.t >= s.nextSpawn) {
      const free = freeSpots(s);
      if (free.length) {
        const spot = free[Math.floor(s.rnd() * free.length)];
        const r = s.rnd();
        const stack = r < P.stack3 ? 3 : r < P.stack3 + P.stack2 ? 2 : 1;
        const c = addCustomer(s, spot, stack);
        ev.push({ type: "arrive", customer: c });
      }
      s.nextSpawn = s.t + P.spawnDelay;
    }

    if (P.windMax > 0 && s.t >= s.nextWind) {
      s.wind = pickWind(s, P.windMax);
      s.nextWind = s.t + 20;
      ev.push({ type: "wind", wind: s.wind });
    }
    return ev;
  }

  const api = { WORLD_W, X0, REACH, FILL, SPOTS, SEAT_HALF, UPRIGHT, PERFECT, WIND_PX, MAX_LIVES, GUIDE_THROWS,
    MERCY_STREAK, STACK_TIGHTEN, uprightFor, rng, params, newGame, update, startHold, cancelHold, release, landX, powerFor, present, sitting, basePoints };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TungCoc = api;
})(typeof window !== "undefined" ? window : globalThis);
