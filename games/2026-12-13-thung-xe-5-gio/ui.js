"use strict";
// Thùng Xe 5 Giờ: vẽ canvas, hoạt họa, hạt, âm thanh và thao tác.
(function () {
  const G = window.ThungXe;
  const $ = (id) => document.getElementById(id);
  const canvas = $("stage");
  const ctx = canvas.getContext("2d");
  const BEST_KEY = "dotgame:thung-xe-5-gio:best";
  const ZEN_KEY = "dotgame:thung-xe-5-gio:zen";
  const reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  const PAL = {
    hot: { body: "#ff7a4d", dark: "#b9401f", light: "#ffb38f" },
    cold: { body: "#55c6f5", dark: "#1d78a8", light: "#b5ecff" },
    heavy: { body: "#9b8a74", dark: "#5f523f", light: "#cdbfa8" },
    plain: [
      { body: "#e9c98f", dark: "#a8844a", light: "#fbe8c4" },
      { body: "#b8dc8c", dark: "#6f9a45", light: "#e1f5c9" },
      { body: "#d8b0e8", dark: "#8f64a6", light: "#f1dcf8" },
      { body: "#f3dc6e", dark: "#ad9426", light: "#fff3b8" },
    ],
  };
  const REASON = {
    bounds: () => "Món này lòi ra ngoài thùng.",
    blocked: () => "Chỗ này có kiện gửi sẵn, không đặt được.",
    overlap: () => "Chỗ này đã có hàng.",
    temp: (it, o) => (it.temp === "hot" ? it.name + " nóng" : it.name + " lạnh") + " không được kề " + (o ? o.name : "món kia") + ".",
    door: (it) => it.name + " là đơn giao đầu, phải chạm cửa thùng.",
    heavy: (it) => it.name + " nặng, phải nằm sát vách cabin.",
  };

  let W = 360, H = 560, dpr = 1;
  let s = null, running = false, last = 0, time = 0;
  let best = readNum(BEST_KEY), bestZen = readNum(ZEN_KEY), mode = "timed";
  let muted = false, audio = null;
  let cell = 40;
  const bed = { x: 0, y: 0, w: 0, h: 0 };
  let truckArea = { x: 0, y: 0, w: 0, h: 0 }, legendBox = { x: 0, y: 0, w: 0, h: 0 };
  const slots = [];
  let selected = null, drag = null, hover = null, cursor = null;
  let truck = { kind: "idle", t: 0, y: 0, doors: 1 }, road = 0;
  const parts = [], floats = [];
  const MAX_PARTS = reduce ? 50 : 140;
  const pop = {}, rotAnim = {}, back = [];
  let refuseFx = null, hintFx = null, tripFx = null, shake = 0, flash = 0, flashColor = "255,201,74";
  let lastSec = -1, overTimer = null;
  const wave = (f) => (reduce ? 0.5 : 0.5 + 0.5 * Math.sin(time * f));

  // ---------- Kích thước ----------
  function resize() {
    const rect = canvas.getBoundingClientRect();
    W = rect.width || 360;
    H = rect.height || 560;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    layout();
  }

  function layout() {
    const cols = s ? s.pz.cols : 4, rows = s ? s.pz.rows : 4;
    const land = W > H * 1.05;
    let trayArea;
    if (land) {
      truckArea = { x: 0, y: 0, w: W * 0.56, h: H };
      trayArea = { x: W * 0.56, y: 0, w: W * 0.44, h: H };
    } else {
      const th = Math.round(H * 0.6);
      truckArea = { x: 0, y: 0, w: W, h: th };
      trayArea = { x: 0, y: th, w: W, h: H - th };
    }
    const legendH = 22;
    const availW = truckArea.w - 20, availH = truckArea.h - legendH - 10;
    cell = Math.max(12, Math.min(availW / (cols + 0.8), availH / (rows + 1.75), 66));
    bed.w = cols * cell; bed.h = rows * cell;
    bed.x = truckArea.x + (truckArea.w - bed.w) / 2;
    bed.y = truckArea.y + 4 + cell * 1.3 + Math.max(0, (availH - (rows + 1.75) * cell) / 2);
    legendBox = { x: truckArea.x, y: truckArea.y + truckArea.h - legendH, w: truckArea.w, h: legendH };
    const gc = land ? 2 : 3, gr = land ? 3 : 2, pad = 6;
    const sw = (trayArea.w - pad * (gc + 1)) / gc, sh = (trayArea.h - pad * (gr + 1)) / gr;
    slots.length = 0;
    for (let i = 0; i < G.ITEMS; i++) {
      const c = i % gc, r = Math.floor(i / gc);
      slots.push({ x: trayArea.x + pad + c * (sw + pad), y: trayArea.y + pad + r * (sh + pad), w: Math.max(10, sw), h: Math.max(10, sh) });
    }
  }

  // ---------- Âm thanh tự tổng hợp ----------
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted) return;
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended" && audio.resume) audio.resume();
      const t = audio.currentTime + (delay || 0), o = audio.createOscillator(), g = audio.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, audio.currentTime);
      g.gain.setValueAtTime(vol || 0.1, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(audio.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* không có âm thanh cũng chơi được */ }
  }
  const sfx = {
    pick: () => tone(420, 0.06, "sine", 0.05, 560),
    rotate: () => tone(900, 0.04, "triangle", 0.05, 700),
    place: (n) => { tone(200 - n * 18, 0.12, "triangle", 0.14, 90); tone(620 + n * 30, 0.06, "sine", 0.04, null, 0.03); },
    refuse: () => { tone(180, 0.16, "square", 0.05, 120); tone(150, 0.16, "square", 0.04, 100, 0.08); },
    lift: () => tone(300, 0.08, "sine", 0.06, 520),
    star: (k) => tone(784 * Math.pow(1.26, k), 0.18, "triangle", 0.09, null),
    trip: () => [523, 659, 784].forEach((f, i) => tone(f, 0.14, "triangle", 0.08, null, i * 0.06)),
    horn: () => { tone(440, 0.12, "square", 0.04); tone(554, 0.16, "square", 0.04, null, 0.15); },
    tick: () => tone(1250, 0.03, "sine", 0.035),
    hint: () => [880, 1175].forEach((f, i) => tone(f, 0.1, "sine", 0.06, null, i * 0.07)),
    news: () => [523, 784, 1047].forEach((f, i) => tone(f, 0.16, "triangle", 0.07, null, i * 0.08)),
    over: () => [392, 330, 262].forEach((f, i) => tone(f, 0.28, "triangle", 0.08, null, i * 0.16)),
  };

  // ---------- Hạt và chữ bay ----------
  function addPart(p) {
    if (parts.length >= MAX_PARTS) parts.shift();
    parts.push(p);
  }
  function burst(x, y, n, color, speed, kind) {
    const k = reduce ? Math.ceil(n / 3) : n;
    for (let i = 0; i < k; i++) {
      const a = Math.random() * 6.283, v = speed * (0.4 + Math.random() * 0.8);
      addPart({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3, life: 0, max: 0.5 + Math.random() * 0.5,
        size: 2 + Math.random() * 3, color, kind: kind || "dot", g: kind === "confetti" ? 220 : 300, spin: Math.random() * 6 });
    }
  }
  function puff(x, y, color, size, vy) {
    addPart({ x, y, vx: (Math.random() - 0.5) * 12, vy: vy == null ? -24 - Math.random() * 18 : vy, life: 0, max: 1 + Math.random() * 0.6,
      size: size || 5 + Math.random() * 5, color: color || "255,255,255", kind: "puff", g: -4 });
  }
  function floatText(x, y, text, color, size) {
    floats.push({ x, y, text, color, size: size || 18, life: 0, max: 1.2 });
  }
  function doShake(a) { if (!reduce) shake = Math.max(shake, a); }
  function doFlash(a, color) { if (!reduce) { flash = Math.max(flash, a); flashColor = color || "255,201,74"; } }

  function toast(msg, danger, ms) {
    const el = $("toast");
    el.textContent = msg;
    el.className = "show" + (danger ? " danger" : "");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { el.className = ""; }, ms || 1500);
  }

  // ---------- Hình món ----------
  function colorOf(it) {
    if (it.temp) return PAL[it.temp];
    if (it.heavy) return PAL.heavy;
    return PAL.plain[it.id % PAL.plain.length];
  }
  function centerCell(shape) {
    const mx = shape.reduce((a, p) => a + p[0], 0) / shape.length, my = shape.reduce((a, p) => a + p[1], 0) / shape.length;
    let bi = 0, bd = 1e9;
    shape.forEach((p, i) => { const d = (p[0] - mx) ** 2 + (p[1] - my) ** 2; if (d < bd) { bd = d; bi = i; } });
    return shape[bi];
  }

  // Vẽ một món: các ô nối liền, kèm biểu tượng (không chỉ dựa vào màu).
  function drawPiece(it, shape, ox, oy, c, opts) {
    opts = opts || {};
    const col = colorOf(it), set = new Set(shape.map((p) => p[0] + "," + p[1]));
    const has = (x, y) => set.has(x + "," + y);
    const e = Math.max(1, c * 0.06), rad = Math.max(2, c * 0.16);
    ctx.globalAlpha = opts.alpha == null ? 1 : opts.alpha;
    for (const [x, y] of shape) {
      const l = has(x - 1, y) ? 0 : e, r = has(x + 1, y) ? 0 : e, t = has(x, y - 1) ? 0 : e, b = has(x, y + 1) ? 0 : e;
      const px = ox + x * c + l, py = oy + y * c + t, w = c - l - r, h = c - t - b;
      ctx.fillStyle = opts.ghost ? opts.ghost : col.dark;
      roundRect(px, py + (opts.ghost ? 0 : c * 0.05), w, h, rad); ctx.fill();
      if (!opts.ghost) {
        const g = ctx.createLinearGradient(px, py, px, py + h);
        g.addColorStop(0, col.light); g.addColorStop(0.35, col.body); g.addColorStop(1, col.body);
        ctx.fillStyle = g;
        roundRect(px, py, w, h - c * 0.06, rad); ctx.fill();
      }
    }
    if (!opts.ghost) {
      // hoa văn: đồ nóng có sọc lượn, đồ lạnh có chấm băng
      if (it.temp === "cold") {
        ctx.fillStyle = "rgba(255,255,255,.55)";
        for (const [x, y] of shape) { ctx.beginPath(); ctx.arc(ox + x * c + c * 0.25, oy + y * c + c * 0.72, c * 0.05, 0, 6.283); ctx.arc(ox + x * c + c * 0.78, oy + y * c + c * 0.28, c * 0.04, 0, 6.283); ctx.fill(); }
      } else if (it.temp === "hot") {
        ctx.strokeStyle = "rgba(120,30,10,.35)"; ctx.lineWidth = Math.max(1, c * 0.05);
        for (const [x, y] of shape) { ctx.beginPath(); ctx.moveTo(ox + x * c + c * 0.15, oy + y * c + c * 0.8); ctx.quadraticCurveTo(ox + x * c + c * 0.5, oy + y * c + c * 0.62, ox + x * c + c * 0.85, oy + y * c + c * 0.8); ctx.stroke(); }
      }
      const cc = centerCell(shape);
      const ix = ox + cc[0] * c + c / 2, iy = oy + cc[1] * c + c / 2;
      const isz = c * 0.34;
      let icons = 0;
      if (it.temp === "hot") { drawSteam(ix, iy, isz, "#fff"); icons++; }
      else if (it.temp === "cold") { drawFlake(ix, iy, isz, "#fff"); icons++; }
      else if (it.heavy) { drawKg(ix, iy, isz); icons++; }
      if (it.door) {
        const dx = icons ? ix + c * 0.28 : ix, dy = icons ? iy - c * 0.28 : iy;
        drawBadge(dx, dy, icons ? c * 0.2 : c * 0.26, String(it.door));
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawSteam(x, y, r, color) {
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.3, r * 0.22); ctx.lineCap = "round";
    for (let k = -1; k <= 1; k++) {
      const bx = x + k * r * 0.55;
      ctx.beginPath();
      ctx.moveTo(bx, y + r * 0.8);
      ctx.bezierCurveTo(bx - r * 0.4, y + r * 0.3, bx + r * 0.4, y - r * 0.1, bx, y - r * 0.8);
      ctx.stroke();
    }
    ctx.lineCap = "butt";
  }
  function drawFlake(x, y, r, color) {
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.3, r * 0.2); ctx.lineCap = "round";
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = k * Math.PI / 3 + Math.PI / 2;
      ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.lineTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
    }
    ctx.stroke();
    ctx.lineCap = "butt";
  }
  function drawKg(x, y, r) {
    ctx.fillStyle = "#3b3226";
    ctx.beginPath(); ctx.moveTo(x - r * 0.6, y - r * 0.5); ctx.lineTo(x + r * 0.6, y - r * 0.5); ctx.lineTo(x + r * 0.9, y + r * 0.8); ctx.lineTo(x - r * 0.9, y + r * 0.8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f2e6cf"; ctx.font = "900 " + Math.max(7, Math.round(r * 0.75)) + "px system-ui,sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("KG", x, y + r * 0.2);
  }
  function drawBadge(x, y, r, txt) {
    ctx.fillStyle = "#ffd23f"; ctx.strokeStyle = "#3a2a06"; ctx.lineWidth = Math.max(1, r * 0.18);
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#3a2a06"; ctx.font = "900 " + Math.max(8, Math.round(r * 1.25)) + "px system-ui,sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(txt, x, y + r * 0.08);
  }

  function roundRect(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function fitFont(text, maxW, size, weight) {
    const approx = (sz) => text.length * sz * 0.56;
    let sz = size;
    while (sz > 8 && approx(sz) > maxW) sz -= 1;
    ctx.font = (weight || 700) + " " + sz + "px system-ui,sans-serif";
    return sz;
  }

  // ---------- Vị trí và chạm ----------
  function shapeOf(id) { return G.rotate(s.pz.items[id].shape, s.rot[id]); }
  function cellAt(x, y) {
    const cx = Math.floor((x - bed.x) / cell), cy = Math.floor((y - bed.y - truck.y) / cell);
    if (!s || cx < 0 || cy < 0 || cx >= s.pz.cols || cy >= s.pz.rows) return null;
    return { cx, cy, i: cy * s.pz.cols + cx };
  }
  function slotAt(x, y) {
    for (let i = 0; i < slots.length; i++) {
      const r = slots[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
    }
    return -1;
  }
  function placedAt(i) {
    for (const k in s.placed) if (s.placed[k].cells.includes(i)) return Number(k);
    return -1;
  }
  // Chạm một ô: thử để món phủ ô đó, ưu tiên ô giữa của món, rồi tới các ô khác.
  function tapPlacement(id, cx, cy) {
    const sh = shapeOf(id), cc = centerCell(sh);
    const order = sh.slice().sort((a, b) => ((a[0] - cc[0]) ** 2 + (a[1] - cc[1]) ** 2) - ((b[0] - cc[0]) ** 2 + (b[1] - cc[1]) ** 2));
    let firstFail = null;
    for (const [dx, dy] of order) {
      const x = cx - dx, y = cy - dy;
      const r = G.check(s.pz, s.placed, id, s.rot[id], x, y);
      if (r.ok) return { x, y, r };
      if (!firstFail && r.reason !== "bounds") firstFail = { x, y, r };
    }
    return firstFail || { x: cx - cc[0], y: cy - cc[1], r: { ok: false, reason: "bounds" } };
  }
  // Kéo: góc trên trái theo tâm món, kẹp vào trong thùng cho dễ khớp.
  function dragPlacement(d) {
    const sh = shapeOf(d.id), dm = G.dims(sh);
    const hx = d.x, hy = d.y - d.lift;
    const near = hx > bed.x - cell * 0.7 && hx < bed.x + bed.w + cell * 0.7 && hy > bed.y - cell * 0.7 && hy < bed.y + bed.h + cell * 0.7;
    if (!near) return null;
    let x = Math.round((hx - bed.x) / cell - dm.w / 2), y = Math.round((hy - bed.y) / cell - dm.h / 2);
    x = Math.max(0, Math.min(s.pz.cols - dm.w, x));
    y = Math.max(0, Math.min(s.pz.rows - dm.h, y));
    return { x, y, r: G.check(s.pz, s.placed, d.id, s.rot[d.id], x, y) };
  }

  function canAct() { return running && s && !s.over && s.phase === "play" && truck.kind === "idle"; }

  function selectItem(id, silent) {
    if (!s || id == null || !s.pz.items[id] || s.placed[id]) return;
    selected = id;
    hintFx = hintFx && hintFx.id === id ? hintFx : null;
    if (!silent) sfx.pick();
    updateHud();
  }
  function selectNext() {
    const free = s.pz.items.filter((it) => !s.placed[it.id]);
    selected = free.length ? free.sort((a, b) => b.size - a.size)[0].id : null;
  }

  function tryPlace(id, x, y) {
    const r = G.place(s, id, x, y);
    handleEvents();
    return r;
  }

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (e.preventDefault) e.preventDefault();
    if (!canAct()) return;
    const p = pos(e);
    if (canvas.setPointerCapture && e.pointerId != null) { try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* bỏ qua */ } }
    const lift = e.pointerType === "mouse" ? 0 : cell * 1.1;
    const si = slotAt(p.x, p.y);
    if (si >= 0 && si < s.pz.items.length && !s.placed[si]) {
      drag = { id: si, from: "tray", sx: p.x, sy: p.y, x: p.x, y: p.y, moved: false, lift, wasSelected: selected === si };
      selectItem(si, true);
      return;
    }
    const c = cellAt(p.x, p.y);
    if (!c) return;
    const k = placedAt(c.i);
    if (k >= 0) { drag = { id: k, from: "bed", sx: p.x, sy: p.y, x: p.x, y: p.y, moved: false, lift, pending: true }; return; }
    if (selected != null) {
      const t = tapPlacement(selected, c.cx, c.cy);
      tryPlace(selected, t.x, t.y);
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    const p = pos(e);
    if (!drag) { hover = e.pointerType === "mouse" ? p : null; return; }
    drag.x = p.x; drag.y = p.y;
    if (!drag.moved && Math.hypot(p.x - drag.sx, p.y - drag.sy) > 10) {
      drag.moved = true;
      if (drag.from === "bed" && drag.pending) {
        drag.pending = false;
        if (G.lift(s, drag.id)) { handleEvents(); selectItem(drag.id, true); } else drag = null;
      }
    }
  });
  function pointerEnd(e) {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (!s || s.over) return;
    if (!d.moved) {
      if (d.from === "tray") {
        if (d.wasSelected) { G.rotateHeld(s, d.id, 1); handleEvents(); }
        else sfx.pick();
      } else if (d.pending && G.lift(s, d.id)) { handleEvents(); selectItem(d.id, true); }
      return;
    }
    if (s.placed[d.id] || s.phase !== "play") return;
    const g = dragPlacement(d);
    if (g) {
      const r = tryPlace(d.id, g.x, g.y);
      if (r.ok) return;
    }
    back.push({ id: d.id, x: d.x, y: d.y - d.lift, t: 0 });
  }
  canvas.addEventListener("pointerup", pointerEnd);
  canvas.addEventListener("pointercancel", () => { drag = null; });
  canvas.addEventListener("pointerleave", () => { hover = null; });

  document.addEventListener("keydown", (e) => {
    if (!s || !running) return;
    const k = e.key;
    if (k >= "1" && k <= "6") { selectItem(Number(k) - 1); return; }
    if (!canAct()) return;
    if (k === "r" || k === "R") { if (selected != null) { G.rotateHeld(s, selected, e.shiftKey ? -1 : 1); handleEvents(); } return; }
    if (k === "z" || k === "Z" || k === "Backspace") { if (e.preventDefault) e.preventDefault(); doUndo(); return; }
    if (k === "h" || k === "H") { doHint(); return; }
    if (k === "Escape") { selected = null; cursor = null; updateHud(); return; }
    const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (dirs[k]) {
      if (e.preventDefault) e.preventDefault();
      if (!cursor) cursor = { cx: 0, cy: s.pz.rows - 1 };
      else {
        cursor.cx = Math.max(0, Math.min(s.pz.cols - 1, cursor.cx + dirs[k][0]));
        cursor.cy = Math.max(0, Math.min(s.pz.rows - 1, cursor.cy + dirs[k][1]));
      }
      return;
    }
    if ((k === "Enter" || k === " ") && cursor) {
      if (e.preventDefault) e.preventDefault();
      const i = cursor.cy * s.pz.cols + cursor.cx, pk = placedAt(i);
      if (pk >= 0 && selected == null) { G.lift(s, pk); handleEvents(); selectItem(pk, true); return; }
      if (selected == null) return;
      const t = tapPlacement(selected, cursor.cx, cursor.cy);
      tryPlace(selected, t.x, t.y);
    }
  });

  function doUndo() {
    if (!canAct()) return;
    const id = G.undo(s);
    if (id !== false) { handleEvents(); selectItem(id, true); }
  }
  function doHint() {
    if (!canAct()) return;
    G.hint(s);
    handleEvents();
  }

  // ---------- Sự kiện từ luật chơi ----------
  function cellCenter(i) {
    return { x: bed.x + (i % s.pz.cols) * cell + cell / 2, y: bed.y + truck.y + Math.floor(i / s.pz.cols) * cell + cell / 2 };
  }

  function handleEvents() {
    if (!s || !s.events.length) return;
    for (const ev of s.events) {
      if (ev.kind === "trip-start") {
        layout();
        truck = { kind: "in", t: 0, y: H, doors: 1 };
        refuseFx = null; hintFx = null; back.length = 0;
        selectNext();
        if (ev.trip === 1) toast(mode === "zen" ? "Kéo món vào thùng. Không tính giờ, cứ thong thả." : "Kéo món vào thùng. Xe chạy lúc 17:00!", false, 2200);
        if (ev.news.includes("heavy")) { toast("Luật mới: đồ nặng KG phải sát vách cabin", false, 2600); sfx.news(); }
        else if (ev.news.includes("door2")) { toast("Thùng lớn hơn, hai đơn giao đầu đều phải chạm cửa", false, 2600); sfx.news(); }
        else if (ev.news.includes("bigger")) { toast("Thùng lớn hơn rồi!", false, 1600); sfx.news(); }
      } else if (ev.kind === "rotate") {
        rotAnim[ev.id] = time;
        sfx.rotate();
        if (hintFx && hintFx.id === ev.id) hintFx = null;
      } else if (ev.kind === "place") {
        pop[ev.id] = time;
        const col = colorOf(s.pz.items[ev.id]);
        for (const c of ev.cells) { const p = cellCenter(c); burst(p.x, p.y + cell * 0.3, 3, "230,210,170", 70); }
        void col;
        sfx.place(ev.cells.length);
        if (hintFx && hintFx.id === ev.id) hintFx = null;
        if (selected === ev.id || selected == null || s.placed[selected]) selectNext();
        refuseFx = null;
      } else if (ev.kind === "refuse") {
        const it = s.pz.items[ev.id], o = ev.other != null ? s.pz.items[ev.other] : null;
        toast((REASON[ev.reason] || REASON.overlap)(it, o), true);
        refuseFx = { cells: ev.cells || [], other: ev.other, t: time };
        doShake(4);
        sfx.refuse();
      } else if (ev.kind === "lift") {
        sfx.lift();
        if (hintFx && hintFx.type === "lift" && hintFx.id === ev.id) hintFx = null;
      } else if (ev.kind === "hint") {
        sfx.hint();
        hintFx = Object.assign({ t: time }, ev);
        if (ev.id != null) {
          const it = s.pz.items[ev.id];
          if (ev.type === "put") {
            selected = ev.id;
            s.rot[ev.id] = ev.rot; // xoay sẵn đúng chiều
            toast("Đặt " + it.name.toLowerCase() + " vào chỗ viền nhấp nháy" + (mode === "timed" ? " (−" + G.HINT_COST + " phút)" : ""));
          } else toast("Hết đường rồi. Nhấc " + it.name.toLowerCase() + " ra trước", true);
        }
      } else if (ev.kind === "trip") {
        tripFx = { t: time, ev };
        selected = null; cursor = cursor ? cursor : null;
        sfx.trip();
        const cx = bed.x + bed.w / 2, cy = bed.y + bed.h / 2;
        floatText(cx, cy + 34, "+" + ev.points, "#fff3c4", 26);
        if (ev.time) floatText(cx, bed.y - cell * 0.5, "+" + Math.round(ev.time) + " phút", "#9be7ff", 16);
        if (ev.stars === 3) { burst(cx, cy, 36, "255,210,63", 260, "confetti"); burst(cx, cy, 24, "120,220,255", 240, "confetti"); doFlash(0.2); }
        if (ev.combo >= 2) setTimeout(() => toast("Gọn liên tiếp ×" + ev.combo + " · điểm nhân " + String(ev.mult).replace(".", ",")), 250);
        for (let k = 0; k < ev.stars; k++) setTimeout(() => sfx.star(k), 120 + k * 120);
      } else if (ev.kind === "over") {
        selected = null; drag = null;
        if (s.mode === "timed") {
          toast(s.clock <= 0 ? "17:00 · xe chạy rồi!" : "Kết ca sớm", s.clock <= 0, 1600);
          truck = { kind: "leave", t: 0, y: 0, doors: 1, final: true }; sfx.horn();
        }
        clearTimeout(overTimer);
        overTimer = setTimeout(gameOver, s.mode === "timed" ? 1200 : 200);
      }
    }
    s.events.length = 0;
    updateHud();
  }

  // ---------- Vẽ ----------
  function drawBackground() {
    // trời chiều ngả dần về hoàng hôn khi gần 5 giờ
    const k = s && s.mode === "timed" ? Math.max(0, Math.min(1, 1 - s.clock / 60)) : 0.3;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mix("#3a5a8c", "#3b2350", k));
    g.addColorStop(0.5, mix("#6b6fa0", "#b3486a", k));
    g.addColorStop(1, mix("#2c2a3a", "#2a1a24", k));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // mặt đường và vạch kẻ trôi khi xe chạy
    const rx = truckArea.x + truckArea.w / 2;
    const rw = Math.min(truckArea.w * 0.92, bed.w + cell * 2.4);
    ctx.fillStyle = "rgba(30,30,40,.55)";
    ctx.fillRect(rx - rw / 2, 0, rw, truckArea.h);
    ctx.fillStyle = "rgba(255,220,120,.35)";
    const dash = cell * 0.9, gap = cell * 0.7, off = road % (dash + gap);
    for (let y = -dash + off; y < truckArea.h; y += dash + gap) {
      ctx.fillRect(rx - rw / 2 + 4, y, 3, dash);
      ctx.fillRect(rx + rw / 2 - 7, y, 3, dash);
    }
  }
  function mix(a, b, k) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = (sh) => Math.round(((pa >> sh) & 255) * (1 - k) + ((pb >> sh) & 255) * k);
    return "rgb(" + ch(16) + "," + ch(8) + "," + ch(0) + ")";
  }

  function drawTruck() {
    const pz = s.pz, ty = truck.y;
    const x0 = bed.x - cell * 0.3, x1 = bed.x + bed.w + cell * 0.3;
    const top = bed.y + ty - cell * 1.25, bot = bed.y + ty + bed.h + cell * 0.3;
    // bóng xe
    ctx.fillStyle = "rgba(0,0,0,.35)";
    roundRect(x0 + 6, top + 8, x1 - x0, bot - top, cell * 0.3); ctx.fill();
    // bánh xe
    ctx.fillStyle = "#15161c";
    for (const wy of [top + cell * 0.55, bot - cell * 0.75]) {
      roundRect(x0 - cell * 0.12, wy, cell * 0.22, cell * 0.6, 4); ctx.fill();
      roundRect(x1 - cell * 0.1, wy, cell * 0.22, cell * 0.6, 4); ctx.fill();
    }
    // cabin
    const cg = ctx.createLinearGradient(x0, top, x1, top);
    cg.addColorStop(0, "#2f7fc0"); cg.addColorStop(0.5, "#4aa3e0"); cg.addColorStop(1, "#2f7fc0");
    ctx.fillStyle = cg;
    roundRect(x0 + cell * 0.1, top, x1 - x0 - cell * 0.2, cell * 1.15, cell * 0.35); ctx.fill();
    // kính chắn gió
    ctx.fillStyle = "rgba(190,230,255,.85)";
    ctx.beginPath();
    ctx.moveTo(x0 + cell * 0.35, top + cell * 0.18); ctx.lineTo(x1 - cell * 0.35, top + cell * 0.18);
    ctx.lineTo(x1 - cell * 0.5, top + cell * 0.55); ctx.lineTo(x0 + cell * 0.5, top + cell * 0.55); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.5)";
    ctx.fillRect(x0 + cell * 0.6, top + cell * 0.24, cell * 0.25, cell * 0.06);
    // đèn pha (trời chiều nên bật)
    ctx.fillStyle = "rgba(255,236,160,.9)";
    ctx.beginPath(); ctx.arc(x0 + cell * 0.35, top + cell * 0.08, cell * 0.08, 0, 6.283); ctx.arc(x1 - cell * 0.35, top + cell * 0.08, cell * 0.08, 0, 6.283); ctx.fill();
    // gương
    ctx.fillStyle = "#2a5f90";
    ctx.fillRect(x0 - cell * 0.12, top + cell * 0.5, cell * 0.18, cell * 0.12);
    ctx.fillRect(x1 - cell * 0.06, top + cell * 0.5, cell * 0.18, cell * 0.12);
    // thùng
    ctx.fillStyle = "#5a4630";
    roundRect(x0, bed.y + ty - cell * 0.12, x1 - x0, bed.h + cell * 0.42, cell * 0.12); ctx.fill();
    ctx.fillStyle = "#c79a5c";
    ctx.fillRect(bed.x, bed.y + ty, bed.w, bed.h);
    ctx.strokeStyle = "rgba(90,60,30,.35)"; ctx.lineWidth = 1;
    for (let i = 1; i < pz.cols * 2; i++) { const x = bed.x + i * cell / 2; ctx.beginPath(); ctx.moveTo(x, bed.y + ty); ctx.lineTo(x, bed.y + ty + bed.h); ctx.stroke(); }
    // gợi ý vùng theo món đang cầm: hàng cửa, hàng cabin, ô cấm vì nóng lạnh
    const held = drag ? drag.id : selected;
    const it = held != null && !s.placed[held] ? pz.items[held] : null;
    if (it && it.door) { ctx.fillStyle = "rgba(255,210,63," + (0.12 + 0.18 * wave(6)) + ")"; ctx.fillRect(bed.x, bed.y + ty + (pz.rows - 1) * cell, bed.w, cell); }
    if (it && it.heavy) { ctx.fillStyle = "rgba(80,60,40," + (0.18 + 0.2 * wave(6)) + ")"; ctx.fillRect(bed.x, bed.y + ty, bed.w, cell); }
    // lưới ô
    ctx.strokeStyle = "rgba(70,45,20,.4)"; ctx.lineWidth = 1;
    for (let i = 0; i <= pz.cols; i++) { ctx.beginPath(); ctx.moveTo(bed.x + i * cell, bed.y + ty); ctx.lineTo(bed.x + i * cell, bed.y + ty + bed.h); ctx.stroke(); }
    for (let j = 0; j <= pz.rows; j++) { ctx.beginPath(); ctx.moveTo(bed.x, bed.y + ty + j * cell); ctx.lineTo(bed.x + bed.w, bed.y + ty + j * cell); ctx.stroke(); }
    if (it && it.temp) {
      const opp = it.temp === "hot" ? "cold" : "hot";
      const bad = new Set();
      for (const k in s.placed) if (pz.items[k].temp === opp) for (const c of s.placed[k].cells) for (const nb of nbs(c)) bad.add(nb);
      ctx.strokeStyle = "rgba(255,80,60,.55)"; ctx.lineWidth = 2;
      for (const c of bad) {
        if (placedAt(c) >= 0 || pz.blocked.includes(c)) continue;
        const px = bed.x + (c % pz.cols) * cell, py = bed.y + ty + Math.floor(c / pz.cols) * cell;
        ctx.beginPath(); ctx.moveTo(px + 5, py + 5); ctx.lineTo(px + cell - 5, py + cell - 5); ctx.moveTo(px + cell - 5, py + 5); ctx.lineTo(px + 5, py + cell - 5); ctx.stroke();
      }
    }
    // kiện gửi sẵn
    for (const c of pz.blocked) {
      const px = bed.x + (c % pz.cols) * cell, py = bed.y + ty + Math.floor(c / pz.cols) * cell, e = cell * 0.08;
      ctx.fillStyle = "#7a5530"; roundRect(px + e, py + e + 2, cell - 2 * e, cell - 2 * e, 4); ctx.fill();
      ctx.fillStyle = "#a8773f"; roundRect(px + e, py + e, cell - 2 * e, cell - 2 * e - 2, 4); ctx.fill();
      ctx.strokeStyle = "#e8d3a8"; ctx.lineWidth = Math.max(1.5, cell * 0.07);
      ctx.beginPath(); ctx.moveTo(px + cell / 2, py + e); ctx.lineTo(px + cell / 2, py + cell - e - 2); ctx.moveTo(px + e, py + cell / 2); ctx.lineTo(px + cell - e, py + cell / 2); ctx.stroke();
    }
    // các món đã xếp
    for (const k in s.placed) {
      const p = s.placed[k], id = Number(k), item = pz.items[id];
      const sh = G.rotate(item.shape, p.rot);
      let sc = 1;
      const since = time - (pop[id] == null ? -9 : pop[id]);
      if (since < 0.35 && !reduce) sc = 1 + Math.sin(since / 0.35 * Math.PI) * 0.12;
      const dm = G.dims(sh), cx = bed.x + (p.x + dm.w / 2) * cell, cy = bed.y + ty + (p.y + dm.h / 2) * cell;
      ctx.save();
      ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
      drawPiece(item, sh, bed.x + p.x * cell, bed.y + ty + p.y * cell, cell);
      ctx.restore();
    }
    // cửa thùng
    const dy = bed.y + ty + bed.h + cell * 0.05;
    ctx.fillStyle = "#3e3022"; ctx.fillRect(x0, dy, x1 - x0, cell * 0.22);
    ctx.fillStyle = "#ffd23f";
    fitFont("CỬA THÙNG", bed.w * 0.6, Math.max(8, Math.round(cell * 0.18)), 800);
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("CỬA THÙNG", bed.x + bed.w / 2, dy + cell * 0.11);
    const open = truck.doors, leaf = Math.min(bed.w / 2, cell * 0.75);
    ctx.strokeStyle = "#8a6a44"; ctx.lineWidth = Math.max(3, cell * 0.1); ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      const hx = side < 0 ? x0 + 2 : x1 - 2, hy = dy + cell * 0.22;
      const a = side < 0 ? (open * Math.PI * 0.55) : Math.PI - open * Math.PI * 0.55;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(a) * leaf, hy + Math.sin(a) * leaf); ctx.stroke();
    }
    ctx.lineCap = "butt";
  }
  function nbs(c) {
    const pz = s.pz, x = c % pz.cols, y = Math.floor(c / pz.cols), out = [];
    if (x > 0) out.push(c - 1);
    if (x < pz.cols - 1) out.push(c + 1);
    if (y > 0) out.push(c - pz.cols);
    if (y < pz.rows - 1) out.push(c + pz.cols);
    return out;
  }

  function outlineCells(cells, color, lw, dash) {
    ctx.strokeStyle = color; ctx.lineWidth = lw;
    if (dash && ctx.setLineDash) ctx.setLineDash(dash);
    for (const c of cells) {
      const px = bed.x + (c % s.pz.cols) * cell, py = bed.y + truck.y + Math.floor(c / s.pz.cols) * cell;
      roundRect(px + 3, py + 3, cell - 6, cell - 6, 6); ctx.stroke();
    }
    if (dash && ctx.setLineDash) ctx.setLineDash([]);
  }

  function drawGhostAndHints() {
    if (hintFx) {
      const a = wave(8);
      if (hintFx.cells) outlineCells(hintFx.cells, "rgba(126,240,160," + (0.5 + 0.5 * a) + ")", 3, [6, 4]);
      else if (s.placed[hintFx.id]) outlineCells(s.placed[hintFx.id].cells, "rgba(255,90,70," + (0.5 + 0.5 * a) + ")", 3, [6, 4]);
    }
    if (refuseFx && time - refuseFx.t < 0.9) {
      const a = 1 - (time - refuseFx.t) / 0.9;
      if (refuseFx.other != null && s.placed[refuseFx.other]) outlineCells(s.placed[refuseFx.other].cells, "rgba(255,80,60," + a + ")", 3);
    }
    let g = null, id = null;
    if (drag && drag.moved && !s.placed[drag.id]) { g = dragPlacement(drag); id = drag.id; }
    else if (selected != null && !s.placed[selected]) {
      let c = null;
      if (cursor) c = cursor;
      else if (hover) c = cellAt(hover.x, hover.y);
      if (c && placedAt(c.cy * s.pz.cols + c.cx) < 0) { g = tapPlacement(selected, c.cx, c.cy); id = selected; }
      if (cursor) { const px = bed.x + cursor.cx * cell, py = bed.y + truck.y + cursor.cy * cell; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; roundRect(px + 1, py + 1, cell - 2, cell - 2, 6); ctx.stroke(); }
    }
    if (g && id != null) {
      const sh = shapeOf(id);
      drawPiece(s.pz.items[id], sh, bed.x + g.x * cell, bed.y + truck.y + g.y * cell, cell, { ghost: g.r.ok ? "rgba(140,255,170,.45)" : "rgba(255,90,70,.45)" });
      if (!g.r.ok && g.r.reason === "temp" && g.r.other != null && s.placed[g.r.other]) outlineCells(s.placed[g.r.other].cells, "rgba(255,80,60,.9)", 3);
    }
  }

  function drawLegend() {
    if (!s) return;
    const r = s.pz.rules, L = legendBox, fs = Math.max(9, Math.min(12, Math.round(L.w / 34)));
    const segs = [{ icon: "hot" }, { text: "≠" }, { icon: "cold" }, { text: "không kề nhau" }, { icon: "door" }, { text: r.door > 1 ? "và 2 chạm cửa" : "chạm cửa" }];
    if (r.heavy) segs.push({ icon: "kg" }, { text: "sát cabin" });
    const iw = fs * 1.3;
    const wOf = (sg) => sg.icon ? iw : sg.text.length * fs * 0.52 + 6;
    let total = segs.reduce((a, sg) => a + wOf(sg), 0) + (r.heavy ? 2 : 1) * 10;
    let x = L.x + Math.max(4, (L.w - total) / 2);
    const y = L.y + L.h / 2;
    ctx.font = "700 " + fs + "px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    segs.forEach((sg, i) => {
      if (i === 4 || i === 6) x += 10;
      if (sg.icon === "hot") { ctx.fillStyle = PAL.hot.body; roundRect(x, y - iw / 2, iw, iw, 4); ctx.fill(); drawSteam(x + iw / 2, y, iw * 0.3, "#fff"); }
      else if (sg.icon === "cold") { ctx.fillStyle = PAL.cold.body; roundRect(x, y - iw / 2, iw, iw, 4); ctx.fill(); drawFlake(x + iw / 2, y, iw * 0.32, "#fff"); }
      else if (sg.icon === "door") drawBadge(x + iw / 2, y, iw * 0.45, "1");
      else if (sg.icon === "kg") { ctx.fillStyle = PAL.heavy.body; roundRect(x, y - iw / 2, iw, iw, 4); ctx.fill(); drawKg(x + iw / 2, y, iw * 0.4); }
      else { ctx.fillStyle = "#f3ead8"; ctx.font = "700 " + fs + "px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.fillText(sg.text, x + 3, y); }
      x += wOf(sg);
    });
  }

  function drawTray() {
    if (!s) return;
    for (let i = 0; i < slots.length; i++) {
      const r = slots[i], it = s.pz.items[i];
      if (!it) continue;
      const placed = !!s.placed[it.id], sel = selected === it.id && !placed;
      const lift = sel && !reduce ? Math.sin(time * 4) * 1.5 - 2 : 0;
      ctx.fillStyle = placed ? "rgba(255,255,255,.04)" : sel ? "rgba(255,210,63,.16)" : "rgba(255,255,255,.08)";
      roundRect(r.x, r.y + lift, r.w, r.h, 12); ctx.fill();
      ctx.strokeStyle = sel ? "#ffd23f" : "rgba(255,255,255,.16)"; ctx.lineWidth = sel ? 2.5 : 1;
      roundRect(r.x, r.y + lift, r.w, r.h, 12); ctx.stroke();
      // số phím
      ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.font = "700 10px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "top";
      ctx.fillText(String(i + 1), r.x + 6, r.y + 5 + lift);
      const labelH = Math.min(18, r.h * 0.26);
      if (placed) {
        ctx.fillStyle = "rgba(200,255,200,.7)"; fitFont("✓ " + it.name, r.w - 8, 12, 700);
        ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("✓ " + it.name, r.x + r.w / 2, r.y + r.h / 2);
        continue;
      }
      if (drag && drag.id === it.id && drag.moved) continue;
      if (back.some((b) => b.id === it.id)) continue;
      const sh = shapeOf(it.id), dm = G.dims(sh);
      const tc = Math.min((r.w - 12) / Math.max(dm.w, 2), (r.h - labelH - 12) / Math.max(dm.h, 2), cell * 0.8);
      const ox = r.x + (r.w - dm.w * tc) / 2, oy = r.y + 6 + lift + (r.h - labelH - 10 - dm.h * tc) / 2;
      const since = time - (rotAnim[it.id] == null ? -9 : rotAnim[it.id]);
      const cx = ox + dm.w * tc / 2, cy = oy + dm.h * tc / 2;
      ctx.save();
      if (since < 0.16 && !reduce) { ctx.translate(cx, cy); ctx.rotate(-(1 - since / 0.16) * Math.PI / 2); ctx.translate(-cx, -cy); }
      drawPiece(it, sh, ox, oy, tc);
      ctx.restore();
      ctx.fillStyle = sel ? "#ffe9a8" : "#efe6d6";
      fitFont(it.name, r.w - 8, 12, 700);
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(it.name, r.x + r.w / 2, r.y + r.h - labelH / 2 - 3 + lift);
      if (sel) {
        // nút xoay nhỏ ở góc: chạm lại món đang chọn để xoay
        const bx = r.x + r.w - 14, by = r.y + 14 + lift;
        ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.arc(bx, by, 10, 0, 6.283); ctx.fill();
        ctx.fillStyle = "#3a2a06"; ctx.font = "900 13px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("↻", bx, by + 1);
      }
    }
  }

  function drawHeld(dt) {
    for (let i = back.length - 1; i >= 0; i--) {
      const b = back[i], r = slots[b.id];
      b.t += dt;
      const k = Math.min(1, b.t / 0.25), e = 1 - Math.pow(1 - k, 3);
      if (!r || !s.pz.items[b.id] || k >= 1) { back.splice(i, 1); continue; }
      const tx = r.x + r.w / 2, ty = r.y + r.h / 2;
      const x = b.x + (tx - b.x) * e, y = b.y + (ty - b.y) * e;
      const sh = shapeOf(b.id), dm = G.dims(sh), c = cell * (1 - 0.5 * e);
      drawPiece(s.pz.items[b.id], sh, x - dm.w * c / 2, y - dm.h * c / 2, c, { alpha: 0.9 });
    }
    if (!drag || !drag.moved || s.placed[drag.id]) return;
    const sh = shapeOf(drag.id), dm = G.dims(sh);
    const x = drag.x - dm.w * cell / 2, y = drag.y - drag.lift - dm.h * cell / 2;
    ctx.fillStyle = "rgba(0,0,0,.25)";
    roundRect(x + 8, y + 10, dm.w * cell, dm.h * cell, 8); ctx.fill();
    drawPiece(s.pz.items[drag.id], sh, x, y, cell, { alpha: 0.95 });
  }

  function drawTripFx() {
    if (!tripFx) return;
    const t = time - tripFx.t;
    if (t > 1.4) { tripFx = null; return; }
    const cx = bed.x + bed.w / 2, cy = bed.y + truck.y + bed.h / 2 - cell * 0.2;
    const a = t < 1.1 ? 1 : 1 - (t - 1.1) / 0.3;
    ctx.globalAlpha = Math.max(0, a);
    const r = Math.min(cell * 0.55, 26);
    for (let k = 0; k < 3; k++) {
      const at = 0.12 + k * 0.12, on = k < tripFx.ev.stars;
      const sc = t < at ? 0 : reduce ? 1 : Math.min(1, (t - at) / 0.15) * (1 + Math.max(0, 0.3 - (t - at)) * 1.2);
      if (sc <= 0) continue;
      drawStar(cx + (k - 1) * r * 2.3, cy - (k === 1 ? r * 0.4 : 0), r * sc, on ? "#ffd23f" : "rgba(255,255,255,.25)");
    }
    const label = tripFx.ev.stars === 3 ? "Gọn & nhanh!" : tripFx.ev.tidy ? "Gọn gàng!" : "Xong chuyến!";
    ctx.font = "900 " + Math.round(Math.min(24, cell * 0.5)) + "px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = 5; ctx.strokeStyle = "rgba(30,14,10,.85)"; ctx.strokeText(label, cx, cy + r * 1.6);
    ctx.fillStyle = "#fff6d6"; ctx.fillText(label, cx, cy + r * 1.6);
    ctx.globalAlpha = 1;
  }
  function drawStar(x, y, r, color) {
    ctx.fillStyle = color; ctx.strokeStyle = "rgba(60,30,0,.6)"; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      i ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  function drawFx(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += dt;
      if (p.life >= p.max) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const a = 1 - p.life / p.max;
      if (p.kind === "puff") {
        ctx.fillStyle = "rgba(" + p.color + "," + (0.25 * a) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 + p.life), 0, 6.283); ctx.fill();
      } else if (p.kind === "confetti") {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin + p.life * 8);
        ctx.fillStyle = "rgba(" + p.color + "," + a + ")"; ctx.fillRect(-p.size, -p.size / 2, p.size * 2, p.size);
        ctx.restore();
      } else {
        ctx.fillStyle = "rgba(" + p.color + "," + a + ")";
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.life += dt;
      if (f.life >= f.max) { floats.splice(i, 1); continue; }
      const k = f.life / f.max;
      ctx.globalAlpha = 1 - k * k;
      ctx.font = "800 " + Math.round(f.size * (1 + (k < 0.15 ? (0.15 - k) * 3 : 0))) + "px system-ui,sans-serif";
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(20,10,30,.8)";
      ctx.strokeText(f.text, f.x, f.y - k * 40);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - k * 40);
    }
    ctx.globalAlpha = 1;
  }

  // Hơi nóng bốc lên và tinh thể băng lấp lánh từ các món trong thùng.
  function ambient(dt) {
    if (!s || reduce) return;
    for (const k in s.placed) {
      const it = s.pz.items[k];
      if (!it.temp || Math.random() > dt * 1.4) continue;
      const c = s.placed[k].cells[Math.floor(Math.random() * s.placed[k].cells.length)], p = cellCenter(c);
      if (it.temp === "hot") puff(p.x, p.y - cell * 0.2, "255,255,255", cell * 0.12);
      else addPart({ x: p.x + (Math.random() - 0.5) * cell * 0.6, y: p.y + (Math.random() - 0.5) * cell * 0.6, vx: 0, vy: -6, life: 0, max: 0.6, size: 2.5, color: "220,250,255", kind: "dot", g: 0 });
    }
  }

  // ---------- Xe vào, xe chạy ----------
  function updateTruck(dt) {
    if (truck.kind === "in") {
      truck.t += dt;
      const k = reduce ? 1 : Math.min(1, truck.t / 0.32), e = 1 - Math.pow(1 - k, 3);
      truck.y = (1 - e) * H; truck.doors = 1;
      road += dt * 600 * (1 - e);
      if (k >= 1) { truck = { kind: "idle", t: 0, y: 0, doors: 1 }; }
    } else if (truck.kind === "leave") {
      truck.t += dt;
      const closeT = 0.16;
      truck.doors = Math.max(0, 1 - truck.t / closeT);
      if (truck.t > closeT) {
        const k = reduce ? 1 : Math.min(1, (truck.t - closeT) / 0.42), e = k * k;
        truck.y = -e * (H + bed.h + cell * 3);
        road += dt * 900 * e;
        if (!reduce && Math.random() < 0.6) puff(bed.x + bed.w / 2 + (Math.random() - 0.5) * bed.w * 0.6, bed.y + truck.y + bed.h + cell * 0.5, "200,200,210", cell * 0.2, 30);
        if (k >= 1) {
          if (truck.final) { truck.kind = "gone"; return; }
          truck = { kind: "idle", t: 0, y: 0, doors: 1 };
          if (s && !s.over) { G.nextTrip(s); handleEvents(); }
        }
      }
    }
  }

  // ---------- Vòng lặp ----------
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000 || 0));
    last = now;
    time += dt;
    if (running && s && !s.over && truck.kind === "idle") {
      G.update(s, dt);
      if (s.mode === "timed" && s.phase === "play") {
        const sec = Math.ceil(s.clock);
        if (sec !== lastSec) { lastSec = sec; if (sec <= 10 && sec > 0) sfx.tick(); updateHud(); }
      }
      handleEvents();
    }
    if (tripFx && truck.kind === "idle" && s && s.phase === "done" && time - tripFx.t > 0.55) { truck = { kind: "leave", t: 0, y: 0, doors: 1 }; sfx.horn(); }
    updateTruck(dt);
    ambient(dt);
    layout();

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      shake = Math.max(0, shake - dt * 30);
    }
    drawBackground();
    if (s && truck.kind !== "gone") {
      drawTruck();
      if (truck.kind === "idle") drawGhostAndHints();
    }
    drawLegend();
    drawTray();
    drawTripFx();
    drawFx(dt);
    if (s) drawHeld(dt);
    if (flash > 0) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "rgba(" + flashColor + "," + flash + ")";
      ctx.fillRect(0, 0, W, H);
      flash = Math.max(0, flash - dt * 1.2);
    }
    requestAnimationFrame(frame);
  }

  // ---------- HUD và màn hình ----------
  function clockText(sec) {
    const m = 17 * 60 - Math.ceil(Math.max(0, sec));
    return Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
  }
  function updateHud() {
    if (!s) return;
    $("score").textContent = s.score;
    $("best").textContent = s.mode === "timed" ? Math.max(best, s.score) : Math.max(bestZen, s.trips);
    $("best-label").textContent = s.mode === "timed" ? "Kỷ lục" : "Nhiều nhất";
    const c = $("clock");
    if (s.mode === "timed") {
      c.textContent = clockText(s.clock);
      c.setAttribute("aria-label", "Còn " + Math.ceil(s.clock) + " giây tới 5 giờ");
      c.className = s.clock <= 10 && !s.over ? "urgent" : "";
    } else { c.textContent = "—"; c.setAttribute("aria-label", "Không tính giờ"); c.className = ""; }
    $("level").textContent = "Chuyến " + s.trip + " · thùng " + s.pz.cols + "×" + s.pz.rows + (s.combo > 0 ? " · Gọn liên tiếp ×" + s.combo : "");
    const can = !s.over && s.phase === "play";
    $("rotate").disabled = !can || selected == null;
    $("undo").disabled = !can || !Object.keys(s.placed).length;
    $("hint").disabled = !can;
    $("quit").disabled = s.over;
  }

  function readNum(k) {
    try { return parseInt(localStorage.getItem(k), 10) || 0; } catch (e) { return 0; }
  }
  function saveNum(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { /* bỏ qua */ } }

  function start(m) {
    mode = m || mode;
    clearTimeout(overTimer);
    s = G.newGame({ mode });
    parts.length = 0; floats.length = 0; back.length = 0;
    for (const k in pop) delete pop[k];
    for (const k in rotAnim) delete rotAnim[k];
    shake = 0; flash = 0; tripFx = null; drag = null; cursor = null; lastSec = -1;
    $("title").hidden = true; $("over").hidden = true;
    $("best").textContent = mode === "timed" ? best : bestZen;
    running = true;
    handleEvents();
  }

  function gameOver() {
    if (!s) return;
    running = false;
    let isBest;
    if (s.mode === "timed") { isBest = s.score > best; if (isBest) { best = s.score; saveNum(BEST_KEY, best); } }
    else { isBest = s.trips > bestZen; if (isBest) { bestZen = s.trips; saveNum(ZEN_KEY, bestZen); } }
    $("over-title").textContent = s.mode !== "timed" ? "KẾT CA THONG THẢ" : s.clock <= 0 ? "17:00 · XE CHẠY RỒI" : "KẾT CA SỚM";
    $("over-score").textContent = s.score;
    $("over-stats").textContent = "Giao " + s.trips + " chuyến · " + s.stars + " sao · " + s.threeStars + " chuyến ba sao · gọn liên tiếp dài nhất " + s.bestCombo;
    $("over-best").textContent = isBest ? "Kỷ lục mới!" : s.mode === "timed" ? "Kỷ lục: " + best + " điểm" : "Kỷ lục thong thả: " + bestZen + " chuyến";
    $("over-best").className = isBest ? "record" : "";
    $("again").textContent = s.mode === "timed" ? "Vào ca mới" : "Chơi tiếp thong thả";
    $("over").hidden = false;
    if (s.mode === "timed") sfx.over();
    updateHud();
    if ($("again").focus) $("again").focus();
  }

  $("start").addEventListener("click", () => start("timed"));
  $("zen").addEventListener("click", () => start("zen"));
  $("again").addEventListener("click", () => start());
  $("menu").addEventListener("click", () => { $("over").hidden = true; $("title").hidden = false; });
  $("rotate").addEventListener("click", () => { if (canAct() && selected != null) { G.rotateHeld(s, selected, 1); handleEvents(); } });
  $("undo").addEventListener("click", doUndo);
  $("hint").addEventListener("click", doHint);
  $("quit").addEventListener("click", () => { if (s && !s.over && running) { G.end(s); handleEvents(); } });
  $("mute").addEventListener("click", () => {
    muted = !muted;
    $("mute").textContent = muted ? "Bật âm" : "Tắt âm";
    $("mute").setAttribute("aria-pressed", String(muted));
  });
  // Rời tab thì đồng hồ tạm dừng.
  const resume = { need: false };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && running) { running = false; resume.need = true; }
    else if (!document.hidden && resume.need) { resume.need = false; running = !!(s && !s.over); last = performance.now(); }
  });
  window.addEventListener("resize", resize);

  // Cửa sổ nhỏ để kiểm thử đọc trạng thái (chỉ đọc, không đổi luật).
  window.ThungXeUI = { state: () => s, geom: () => ({ bed: Object.assign({}, bed), cell, slots: slots.map((r) => Object.assign({}, r)), truck: truck.kind }) };
  $("best").textContent = best;
  resize();
  requestAnimationFrame((t) => { last = t; frame(t); });
})();
