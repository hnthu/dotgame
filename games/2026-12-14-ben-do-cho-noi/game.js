"use strict";
// Bến Đò Chợ Nổi: luật chơi thuần, không đụng tới DOM, để test bằng Node.
(function (root) {
  const BANKS = ["Bến Chợ", "Bến Cồn"];
  const KINDS = [
    { id: "rau", name: "Rau", short: "Rau" },
    { id: "ca", name: "Cá", short: "Cá" },
    { id: "trai", name: "Trái cây", short: "Trái" },
    { id: "banh", name: "Bánh lá", short: "Bánh" },
    { id: "mam", name: "Hũ mắm", short: "Mắm" },
    // Hai loại cuối chỉ là đơn chở về.
    { id: "ro", name: "Rổ trả", short: "Rổ" },
    { id: "tien", name: "Tiền hàng", short: "Tiền" },
  ];
  const GOODS = 5;            // năm loại đầu là hàng đi
  const SLOTS = 5;            // mỗi bờ có 5 chỗ để hàng
  const BOAT_CAP = 3;         // đò chở tối đa 3 ô
  const MAX_LIVES = 3;        // ba chiếc nón
  const PER_LEVEL = 8;        // giao 8 đơn thì lên con nước mới
  const CROSS = 0.95;         // giây qua sông khi đò trống
  const CROSS_PER = 0.1;      // thêm mỗi ô hàng
  const POINT = 10;           // điểm mỗi ô hàng
  const TWO_WAY = 25, FULL_BOAT = 15, EARLY = 5;
  const TAU = Math.PI * 2;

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

  // Độ khó theo con nước (số đơn đã giao), không theo thời gian.
  function params(level) {
    const period = Math.max(5.5, 10 - level * 0.55);
    const interval = Math.max(1.2, 3.6 - level * 0.32);
    // Hạn tối thiểu đủ cho đò quay về đón (2 lượt qua sông đầy) và đợi nửa con nước.
    const floor = 2 * (CROSS + CROSS_PER * BOAT_CAP) + period * 0.5 + 3;
    return {
      period,
      interval,
      life: Math.max(floor, 20 - level * 1.5),
      retChance: Math.min(0.55, 0.32 + level * 0.035),
      bigChance: level < 1 ? 0 : Math.min(0.4, 0.12 + level * 0.04),
      dry: level >= 3,       // từ con nước 4 có lúc nước cạn hẳn, đò mắc cạn
      floor,
    };
  }

  // Mực nước 0..1 theo pha. Bắt đầu ở mức giữa và đang lên.
  function tideAt(phase) { return 0.5 + 0.5 * Math.sin(phase); }
  function limitAt(h, dry) {
    if (h >= 0.75) return 3;
    if (h >= 0.42) return 2;
    if (h >= 0.08 || !dry) return 1;
    return 0;
  }
  function tideHeight(s) { return tideAt(s.tide); }
  function rising(s) { return Math.cos(s.tide) > 0; }
  function limit(s) { return limitAt(tideAt(s.tide), params(s.level).dry); }
  // Dự báo: mấy giây nữa thì giới hạn chở đạt ít nhất n (nhìn trước tối đa một chu kỳ).
  function waitFor(s, n) {
    const pr = params(s.level), step = 0.05;
    for (let t = 0; t <= pr.period; t += step) {
      if (limitAt(tideAt(s.tide + (t * TAU) / pr.period), pr.dry) >= n) return t;
    }
    return Infinity;
  }

  function newGame(seed) {
    const s = {
      rand: rng(seed == null ? (Date.now() & 0xffffffff) : seed),
      t: 0, tide: 0.35, level: 0, lives: MAX_LIVES, score: 0,
      delivered: 0, late: 0, trips: 0, emptyTrips: 0, arrivals: 0, returnsDone: 0, twoWays: 0,
      chain: 0, bestChain: 0, side: 0,
      boat: { moving: false, from: 0, to: 1, p: 0, dur: CROSS },
      banks: [new Array(SLOTS).fill(null), new Array(SLOTS).fill(null)],
      cargo: [], pendingReturns: [], nextId: 1, spawnTimer: 0, over: false, events: [],
    };
    s.lastLimit = limit(s);
    // Mở màn: một đơn rau ở bến đang có đò, giao xong sẽ mở đơn chở về.
    addItem(s, 0, { kind: 0, size: 1, makesReturn: true, life: 30 }, 2);
    s.spawnTimer = 5;
    return s;
  }

  function freeSlots(s, side) {
    const out = [];
    for (let i = 0; i < SLOTS; i++) if (!s.banks[side][i]) out.push(i);
    return out;
  }
  function waiting(s, side) { return s.banks[side].filter((x) => x && !x.onBoat).length; }
  function load(s) { return s.cargo.reduce((n, x) => n + x.size, 0); }

  function addItem(s, side, o, slotWanted) {
    const free = freeSlots(s, side);
    if (!free.length) return null;
    const slot = free.includes(slotWanted) ? slotWanted : free[Math.floor(s.rand() * free.length)];
    const life = o.life || params(s.level).life;
    const it = {
      id: s.nextId++, kind: o.kind, size: o.size || 1, side, slot, ret: !!o.ret,
      makesReturn: !!o.makesReturn, born: s.t, deadline: s.t + life, life,
      onBoat: false, reserved: false, bornArrival: o.bornArrival == null ? -9 : o.bornArrival,
    };
    s.banks[side][slot] = it;
    s.events.push({ kind: o.ret ? "return" : "spawn", item: it });
    return it;
  }

  function spawnOrder(s) {
    const pr = params(s.level);
    const a = freeSlots(s, 0).length, b = freeSlots(s, 1).length;
    if (!a && !b) return false;
    // Ưu tiên bờ đang ít đơn để hai chiều đều có hàng.
    let side;
    if (!a) side = 1; else if (!b) side = 0;
    else {
      const wa = waiting(s, 0), wb = waiting(s, 1);
      side = wa === wb ? (s.rand() < 0.5 ? 0 : 1) : (s.rand() < 0.72 ? (wa < wb ? 0 : 1) : (wa < wb ? 1 : 0));
    }
    const big = s.rand() < pr.bigChance;
    addItem(s, side, {
      kind: Math.floor(s.rand() * GOODS), size: big ? 2 : 1,
      makesReturn: s.rand() < pr.retChance,
      life: pr.life * (0.9 + s.rand() * 0.25) + (big ? 2 : 0),
    });
    return true;
  }

  function lose(s, it, where) {
    s.lives -= 1; s.late += 1; s.chain = 0;
    s.events.push({ kind: "late", item: it, where, lives: s.lives });
    if (s.lives <= 0) { s.over = true; s.events.push({ kind: "over" }); }
  }

  function update(s, dt) {
    if (s.over) return;
    s.t += dt;
    const pr = params(s.level);
    s.tide += (dt * TAU) / pr.period;
    const lim = limit(s);
    if (lim !== s.lastLimit) { s.events.push({ kind: "tide", from: s.lastLimit, to: lim }); s.lastLimit = lim; }
    if (s.boat.moving) {
      s.boat.p += dt / s.boat.dur;
      if (s.boat.p >= 1) arrive(s);
    }
    // Đơn chở về đang đợi chỗ trống.
    for (let i = s.pendingReturns.length - 1; i >= 0; i--) {
      const r = s.pendingReturns[i];
      if (freeSlots(s, r.side).length) { s.pendingReturns.splice(i, 1); addItem(s, r.side, r.o); }
    }
    // Hết hạn. Hàng đã rời bến (đò đang chạy) không còn ở trên bờ nên không trễ.
    for (let side = 0; side < 2; side++) {
      for (let i = 0; i < SLOTS; i++) {
        const it = s.banks[side][i];
        if (!it || s.t < it.deadline) continue;
        s.banks[side][i] = null;
        if (it.onBoat) s.cargo = s.cargo.filter((x) => x !== it);
        lose(s, it, side);
        if (s.over) return;
      }
    }
    s.spawnTimer -= dt;
    if (s.spawnTimer <= 0) {
      if (spawnOrder(s)) s.spawnTimer = pr.interval * (0.75 + s.rand() * 0.5);
      else s.spawnTimer = 0.5;
    }
  }

  // Chạm vào ô hàng ở một bờ: xếp lên đò, dỡ xuống, hoặc hẹn đón ở bờ bên kia.
  function tap(s, side, slot) {
    if (s.over) return null;
    const it = s.banks[side] && s.banks[side][slot];
    if (!it) return null;
    if (!s.boat.moving && side === s.side) {
      if (it.onBoat) return unloadItem(s, it);
      if (load(s) + it.size > BOAT_CAP) {
        const ev = { kind: "full", item: it, load: load(s) };
        s.events.push(ev); return ev;
      }
      it.onBoat = true; it.reserved = false;
      s.cargo.push(it);
      const ev = { kind: "load", item: it, seat: s.cargo.length - 1 };
      s.events.push(ev); return ev;
    }
    if (s.boat.moving && side === s.boat.from) return null; // bờ vừa rời
    it.reserved = !it.reserved;
    const ev = { kind: it.reserved ? "reserve" : "unreserve", item: it };
    s.events.push(ev); return ev;
  }

  function unloadItem(s, it) {
    if (s.boat.moving || !it.onBoat) return null;
    it.onBoat = false;
    s.cargo = s.cargo.filter((x) => x !== it);
    const ev = { kind: "unload", item: it };
    s.events.push(ev); return ev;
  }
  function unloadSeat(s, k) {
    const it = s.cargo[k];
    return it ? unloadItem(s, it) : null;
  }

  function depart(s) {
    if (s.over || s.boat.moving) return null;
    const lim = limit(s), ld = load(s);
    if (lim === 0) { const ev = { kind: "stuck", lim, load: ld }; s.events.push(ev); return ev; }
    if (ld > lim) { const ev = { kind: "heavy", lim, load: ld }; s.events.push(ev); return ev; }
    for (const it of s.cargo) s.banks[s.side][it.slot] = null;
    s.boat = { moving: true, from: s.side, to: 1 - s.side, p: 0, dur: CROSS + CROSS_PER * ld };
    s.trips += 1;
    if (!ld) s.emptyTrips += 1;
    const ev = { kind: "depart", from: s.side, to: 1 - s.side, load: ld, lim };
    s.events.push(ev); return ev;
  }

  function arrive(s) {
    const side = s.boat.to;
    s.boat = { moving: false, from: side, to: 1 - side, p: 0, dur: CROSS };
    s.side = side;
    const cargo = s.cargo;
    s.cargo = [];
    if (cargo.length) s.chain += 1; else s.chain = 0;
    s.bestChain = Math.max(s.bestChain, s.chain);
    const mult = Math.min(5, Math.max(1, s.chain));
    const ld = cargo.reduce((n, x) => n + x.size, 0);
    let total = 0;
    const items = [];
    for (const it of cargo) {
      const early = it.deadline - s.t > it.life * 0.5;   // cập bến khi còn hơn nửa hạn
      const two = it.ret && it.bornArrival === s.arrivals - 1;
      let pts = (POINT * it.size * (it.ret ? 2 : 1) + (early ? EARLY : 0)) * mult;
      if (two) { pts += TWO_WAY; s.twoWays += 1; }
      if (it.ret) s.returnsDone += 1;
      total += pts;
      items.push({ item: it, points: pts, early, two });
      if (it.makesReturn) {
        const o = { kind: s.rand() < 0.5 ? 5 : 6, size: 1, ret: true, bornArrival: s.arrivals,
          life: params(s.level).life + 2 };
        if (freeSlots(s, side).length) addItem(s, side, o); else s.pendingReturns.push({ side, o });
      }
    }
    const full = ld >= BOAT_CAP;
    if (full) total += FULL_BOAT;
    s.score += total;
    const before = s.level;
    s.delivered += cargo.length;
    s.level = Math.floor(s.delivered / PER_LEVEL);
    s.events.push({ kind: "arrive", side, items, total, mult, full, chain: s.chain, empty: !cargo.length });
    if (s.level > before) {
      let life = false;
      // Cứ hai con nước được trả lại một nón.
      if (s.level % 2 === 0 && s.lives < MAX_LIVES) { s.lives += 1; life = true; }
      s.events.push({ kind: "level", level: s.level, life });
    }
    s.arrivals += 1;
    // Hàng đã hẹn ở bến này tự lên đò nếu còn chỗ.
    const want = s.banks[side].filter((x) => x && x.reserved && !x.onBoat);
    for (const it of want) {
      it.reserved = false;
      if (load(s) + it.size > BOAT_CAP) continue;
      it.onBoat = true;
      s.cargo.push(it);
      s.events.push({ kind: "load", item: it, seat: s.cargo.length - 1, auto: true });
    }
  }

  const api = { BANKS, KINDS, GOODS, SLOTS, BOAT_CAP, MAX_LIVES, PER_LEVEL, CROSS, CROSS_PER, POINT,
    TWO_WAY, FULL_BOAT, EARLY, params, tideAt, limitAt, tideHeight, rising, limit, waitFor,
    newGame, update, tap, unloadSeat, depart, load, waiting, freeSlots, rng };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.BenDo = api;
})(typeof window !== "undefined" ? window : globalThis);
