"use strict";
// In Tem Tết: vẽ canvas, hoạt họa, hạt, âm thanh và thao tác.
(function () {
  const G = window.InTem;
  const $ = (id) => document.getElementById(id);
  const canvas = $("stage");
  const ctx = canvas.getContext("2d");
  const KEYS = { timed: "dotgame:in-tem-tet:best", free: "dotgame:in-tem-tet:free-streak" };
  const reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  const INK = { red: "#d62b2f", redDark: "#9e171b", gold: "#f4b934", goldLight: "#ffe08a", lem: "#4b2a52" };
  const PAPER = "#f6e9cc";

  let W = 360, H = 600, dpr = 1;
  const L = { board: { x: 0, y: 0, size: 300, cs: 60, pad: 10 }, tray: [], info: { x: 0, y: 0, w: 300, h: 52 }, mini: { x: 0, y: 0, size: 48 } };
  let s = null, running = false, last = 0, time = 0, mode = "timed";
  let best = { timed: readNum(KEYS.timed), free: readNum(KEYS.free) };
  let muted = false, audio = null, noiseBuf = null;
  let sel = 0;                                 // khuôn đang chọn trong khay
  let ghost = null;                            // { r0, c0 } chỗ khuôn sẽ đóng
  let cursor = { r: 0, c: 0 };                 // ô con trỏ bàn phím
  let pointer = null;                          // ngón tay đang giữ trên tờ giấy
  let showGhost = false;
  let display = [];                            // số lớp mực đang hiện, trễ hơn luật một nhịp khi khuôn đang hạ
  const pending = [];                          // thay đổi mực chờ khuôn chạm giấy
  const pops = new Map();                      // ô → thời điểm mực vừa ăn vào
  const blocks = [];                           // khuôn gỗ đang hạ hoặc nhấc
  const smudges = [];                          // vết đè quá mẫu, hiện thoáng rồi nhấc
  const parts = [];
  const MAX_PARTS = reduce ? 60 : 170;
  const floats = [], petals = [];
  let shake = 0, flash = 0, flashColor = "255,209,102";
  let hintShow = null;                         // { place } hoặc { remove }, có hạn
  let slide = { in: 0 };                       // tờ giấy mới trượt vào
  let seal = null;                             // con dấu "ĐẠT" khi xong tờ
  let fibers = [];

  // ---------- Kích thước và bố cục ----------
  function resize() {
    const rect = canvas.getBoundingClientRect();
    W = rect.width || 360;
    H = rect.height || 600;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    layout();
    if (!petals.length) for (let i = 0; i < (reduce ? 8 : 22); i++) petals.push(newPetal(true));
  }

  function layout() {
    const count = s ? s.sheet.tray.length : 4;
    const landscape = W > H * 1.15;
    const gap = 8;
    if (!landscape) {
      const infoH = Math.max(46, Math.min(64, H * 0.1));
      const cols = 4;
      const slot = Math.max(40, Math.min(74, (W - 24 - gap * (cols - 1)) / cols, H * 0.12));
      const trayH = slot * 2 + gap;
      const avail = H - infoH - trayH - 28;
      const size = Math.max(120, Math.min(W - 20, avail));
      L.info = { x: 10, y: 6, w: W - 20, h: infoH };
      L.board = { x: (W - size) / 2, y: infoH + 12 + Math.max(0, (avail - size) / 2), size };
      trayGrid(count, cols, slot, gap, (W - (slot * cols + gap * (cols - 1))) / 2, H - trayH - 8);
    } else {
      const size = Math.max(120, Math.min(H - 16, W * 0.56));
      L.board = { x: 10, y: (H - size) / 2, size };
      const rx = L.board.x + size + 14, rw = W - rx - 10;
      const infoH = Math.max(46, Math.min(64, H * 0.18));
      L.info = { x: rx, y: 6, w: rw, h: infoH };
      const cols = 4;
      const slot = Math.max(36, Math.min(70, (rw - gap * (cols - 1)) / cols, (H - infoH - 30 - gap) / 2));
      trayGrid(count, cols, slot, gap, rx + (rw - (slot * cols + gap * (cols - 1))) / 2, L.info.y + infoH + 14);
    }
    L.mini = { size: L.info.h - 4, x: L.info.x + L.info.w - (L.info.h - 4), y: L.info.y + 2 };
    const N = s ? s.sheet.N : 4;
    L.board.pad = L.board.size * 0.05;
    L.board.cs = (L.board.size - L.board.pad * 2) / N;
  }

  function trayGrid(count, cols, slot, gap, x0, y0) {
    L.tray = [];
    const rows = Math.ceil(count / cols);
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / cols), inRow = row < rows - 1 ? cols : count - row * cols;
      const rowX = x0 + ((cols - inRow) * (slot + gap)) / 2;
      L.tray.push({ x: rowX + (i % cols) * (slot + gap), y: y0 + row * (slot + gap), size: slot });
    }
  }

  function newPetal(anywhere) {
    return { x: Math.random() * W, y: anywhere ? Math.random() * H : -8, r: 2 + Math.random() * 3,
      v: 10 + Math.random() * 18, sway: Math.random() * 6.28, spin: Math.random() * 6.28 };
  }

  function makeFibers() {
    fibers = [];
    for (let i = 0; i < 40; i++) fibers.push({ x: Math.random(), y: Math.random(), l: 0.02 + Math.random() * 0.05, a: Math.random() * 3.14 });
  }

  // ---------- Âm thanh tự tổng hợp ----------
  function ac() {
    if (muted) return null;
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended" && audio.resume) audio.resume();
      return audio;
    } catch (e) { return null; }
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    const a = ac();
    if (!a) return;
    try {
      const t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(vol || 0.1, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(a.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* không có âm thanh cũng chơi được */ }
  }
  function thud(vol, cutoff) {
    const a = ac();
    if (!a) return;
    try {
      if (!noiseBuf) {
        noiseBuf = a.createBuffer(1, Math.floor(a.sampleRate * 0.2), a.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      }
      const t = a.currentTime, src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      src.buffer = noiseBuf;
      f.type = "lowpass"; f.frequency.setValueAtTime(cutoff || 900, t);
      g.gain.setValueAtTime(vol || 0.3, t);
      src.connect(f).connect(g).connect(a.destination);
      src.start(t);
    } catch (e) { /* bỏ qua */ }
  }
  const PENTA = [523, 587, 659, 784, 880, 1047, 1175, 1319];
  const sfx = {
    select: () => tone(880, 0.05, "triangle", 0.05, 1100),
    stamp: (gain) => { thud(0.35, 700); tone(120, 0.16, "sine", 0.18, 60); if (gain > 0) tone(PENTA[Math.min(7, gain)], 0.1, "triangle", 0.05, 0, 0.04); },
    gold: () => tone(1320, 0.18, "sine", 0.06, 1760, 0.05),
    smudge: (lem) => { thud(0.3, 400); tone(lem ? 140 : 200, 0.26, "square", 0.05, lem ? 70 : 110); },
    undo: () => tone(320, 0.1, "sine", 0.06, 460),
    hint: () => { tone(990, 0.25, "sine", 0.06); tone(1480, 0.25, "sine", 0.04, 0, 0.08); },
    win: (streak) => { const up = Math.min(3, streak); [0, 2, 4, 5].forEach((k, i) => tone(PENTA[k] * (1 + up * 0.06), 0.2, "triangle", 0.08, 0, i * 0.07)); },
    clean: () => tone(2093, 0.3, "sine", 0.04, 0, 0.3),
    over: () => [392, 330, 262].forEach((f, i) => tone(f, 0.3, "triangle", 0.08, 0, i * 0.16)),
  };

  // ---------- Hạt và chữ bay ----------
  function addPart(p) {
    if (parts.length >= MAX_PARTS) parts.shift();
    parts.push(p);
  }
  function burst(x, y, n, color, speed, kind, g) {
    const k = reduce ? Math.ceil(n / 3) : n;
    for (let i = 0; i < k; i++) {
      const a = Math.random() * 6.283, v = speed * (0.35 + Math.random() * 0.85);
      addPart({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.25, life: 0, max: 0.45 + Math.random() * 0.5,
        size: 1.5 + Math.random() * 3, color, kind: kind || "dot", g: g == null ? 300 : g, rot: Math.random() * 6 });
    }
  }
  function floatText(x, y, text, color, size) {
    floats.push({ x, y, text, color, size: size || 18, life: 0, max: 1.15 });
  }
  function doShake(a) { if (!reduce) shake = Math.max(shake, a); }
  function doFlash(a, color) { if (!reduce) { flash = Math.max(flash, a); flashColor = color || "255,209,102"; } }
  function toast(msg, danger) {
    const el = $("toast");
    el.textContent = msg;
    el.className = "show" + (danger ? " danger" : "");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { el.className = ""; }, 1500);
  }

  // ---------- Toạ độ ----------
  function cellRect(q) {
    const N = s.sheet.N, b = L.board;
    const r = Math.floor(q / N), c = q % N;
    return { x: b.x + b.pad + c * b.cs, y: b.y + b.pad + r * b.cs, s: b.cs };
  }
  function cellCenter(q) { const r = cellRect(q); return { x: r.x + r.s / 2, y: r.y + r.s / 2 }; }
  function cellAt(x, y) {
    const b = L.board, N = s.sheet.N;
    const c = Math.floor((x - b.x - b.pad) / b.cs), r = Math.floor((y - b.y - b.pad) / b.cs);
    // Chạm sát mép giấy vẫn tính vào ô gần nhất.
    if (x < b.x - 6 || y < b.y - 6 || x > b.x + b.size + 6 || y > b.y + b.size + 6) return null;
    return { r: Math.max(0, Math.min(N - 1, r)), c: Math.max(0, Math.min(N - 1, c)) };
  }
  function slotAt(x, y) {
    for (let i = 0; i < L.tray.length && s && i < s.sheet.tray.length; i++) {
      const t = L.tray[i];
      if (x >= t.x - 3 && x <= t.x + t.size + 3 && y >= t.y - 3 && y <= t.y + t.size + 3) return i;
    }
    return -1;
  }
  function shapeOf(ti) { return G.SHAPES[s.sheet.tray[ti]]; }

  // ---------- Sự kiện từ luật chơi ----------
  function handleEvents() {
    for (const ev of s.events) {
      if (ev.kind === "start") {
        if (s.mode === "timed") toast("Đồng hồ bắt đầu chạy");
      } else if (ev.kind === "stamp") {
        blocks.push({ ti: ev.ti, cells: ev.cells, t: 0, kind: "ok" });
        pending.push({ at: time + 0.12, cells: ev.cells, d: 1, ev });
        afterPlace();
      } else if (ev.kind === "smudge") {
        blocks.push({ ti: ev.ti, cells: ev.cells, t: 0, kind: "bad" });
        smudges.push({ at: time + 0.12, cells: ev.cells, bad: ev.bad, layers: ev.layers, lem: ev.lem, life: 0 });
        setTimeout(() => smudgeHit(ev), reduce ? 0 : 120);
      } else if (ev.kind === "undo") {
        for (const q of ev.cells) { const p = cellCenter(q); burst(p.x, p.y, 3, "246,233,204", 70, "dot", -40); }
        sel = ev.ti; ghost = null;
        sfx.undo();
        syncDisplay();
      } else if (ev.kind === "clear") {
        const b = L.board;
        burst(b.x + b.size / 2, b.y + b.size / 2, 14, "246,233,204", 160, "dot", -20);
        sel = firstFree(0); ghost = null;
        sfx.undo();
        syncDisplay();
      } else if (ev.kind === "hint") {
        hintShow = { ev, until: time + 2.8 };
        if (ev.place) { sel = ev.place.ti; ghost = { r0: ev.place.r0, c0: ev.place.c0 }; showGhost = true; cursor = { r: ev.place.r0 + shapeOf(sel).ar, c: ev.place.c0 + shapeOf(sel).ac }; toast("Thử " + shapeOf(ev.place.ti).name + " ở chỗ sáng" + (ev.penalty ? " · −" + ev.penalty + " giây" : "")); }
        else if (ev.remove >= 0) toast("Tờ này vào ngõ cụt. Gỡ khuôn đang nháy" + (ev.penalty ? " · −" + ev.penalty + " giây" : ""), true);
        sfx.hint();
      } else if (ev.kind === "win") {
        winFx(ev);
      } else if (ev.kind === "sheet") {
        layout();
        makeFibers();
        pending.length = 0; blocks.length = 0; smudges.length = 0;
        display = s.print.slice();
        pops.clear();
        sel = 0; ghost = null; showGhost = false; hintShow = null;
        cursor = { r: Math.floor(s.sheet.N / 2), c: Math.floor(s.sheet.N / 2) };
        slide = { in: reduce ? 0 : 1 };
        seal = null;
        if (s.n === 1) toast("Ô hai chấm cần hai khuôn chồng lên nhau");
        else if (G.params(s.n).decoys > G.params(s.n - 1).decoys) toast(G.params(s.n).decoys > 1 ? "Từ giờ có hai khuôn thừa" : "Từ giờ khay có một khuôn thừa");
        else if (G.params(s.n).N > G.params(s.n - 1).N) toast("Tờ giấy rộng hơn");
      } else if (ev.kind === "over") {
        const ended = s;
        setTimeout(() => { if (s === ended) gameOver(); }, 650);
      }
    }
    s.events.length = 0;
    updateHud();
  }

  function firstFree(from) {
    const n = s.sheet.tray.length;
    for (let k = 0; k < n; k++) { const i = (from + k) % n; if (!s.used[i]) return i; }
    return from % n;
  }

  function afterPlace() {
    sel = firstFree(sel);
    ghost = null;
    if (!pointer) showGhost = false;
    if (hintShow && hintShow.ev.place) hintShow = null;
  }

  function smudgeHit(ev) {
    for (const q of ev.bad) {
      const p = cellCenter(q);
      burst(p.x, p.y, ev.lem ? 10 : 6, ev.lem ? "75,42,82" : "214,43,47", 150);
    }
    doShake(ev.lem ? 9 : 6);
    doFlash(0.18, "120,20,30");
    sfx.smudge(ev.lem);
    const msg = ev.lem ? "Lem! Ô đó đã đủ hai lớp" : ev.blank ? "Thừa mực: ô trắng không cần in" : "Thừa mực: ô đó chỉ cần một lớp";
    toast(msg + (ev.penalty ? " · −" + ev.penalty + " giây" : ""), true);
    const c = cellCenter(ev.bad[0]);
    floatText(c.x, c.y - 10, ev.penalty ? "−" + ev.penalty + "s" : "Nhấc ra", "#ffb3a8", 18);
  }

  function inkLand(p) {
    for (const q of p.cells) {
      display[q] = (display[q] || 0) + p.d;
      pops.set(q, time);
      const c = cellCenter(q);
      const gold = display[q] === 2;
      burst(c.x, c.y, gold ? 7 : 4, gold ? "244,185,52" : "214,43,47", gold ? 140 : 100);
    }
    if (!pending.length) display = s.print.slice();
    const ev = p.ev;
    doShake(3);
    sfx.stamp(ev.gain);
    if (ev.layers.some((v) => v === 2)) sfx.gold();
    const c = cellCenter(ev.cells[Math.floor(ev.cells.length / 2)]);
    if (ev.gain > 0 && s && !s.trans) floatText(c.x, c.y - 8, "khớp " + ev.matched + "/" + ev.total, "#fff3c8", 14);
  }

  function winFx(ev) {
    const b = L.board;
    const cx = b.x + b.size / 2, cy = b.y + b.size / 2;
    // Mực chưa kịp hiện thì cho hiện luôn.
    while (pending.length) inkLand(pending.shift());
    for (let q = 0; q < display.length; q++) if (display[q] > 0) pops.set(q, time + 0.05 + (Math.abs(Math.floor(q / s.sheet.N) - s.sheet.N / 2) + Math.abs((q % s.sheet.N) - s.sheet.N / 2)) * 0.04);
    seal = { t: 0, clean: ev.clean };
    burst(cx, cy, 34, "255,209,102", 280, "petal", 120);
    burst(cx, cy, 20, "214,43,47", 240, "petal", 120);
    doFlash(0.25);
    floatText(cx, cy - b.size * 0.12, "+" + ev.points, "#ffe08a", 26);
    if (ev.bonus) floatText(cx, cy + 18, "+" + ev.bonus + " giây", "#bde7ff", 16);
    if (ev.sheets % 5 === 0) {
      // Mốc mỗi xấp năm tờ: thêm pháo giấy.
      burst(cx, b.y, 30, "255,240,200", 320, "petal", 160);
      toast("Xong xấp tem thứ " + ev.sheets / 5 + "!" + (ev.clean && ev.mult > 1 ? " Điểm ×" + ev.mult : ""));
    } else if (ev.clean && ev.mult > 1) toast("Tờ sạch! Điểm ×" + ev.mult);
    else if (ev.clean) toast("Tờ sạch!");
    else toast(ev.name + " xong");
    sfx.win(ev.streak);
    if (ev.clean) sfx.clean();
  }

  function syncDisplay() {
    if (!pending.length) display = s.print.slice();
  }

  // ---------- Vẽ ----------
  function drawBackground(dt) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#5a1517");
    g.addColorStop(1, "#2a080a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // hoa văn quả trám mờ
    ctx.strokeStyle = "rgba(255,209,102,.06)";
    ctx.lineWidth = 1;
    const step = 34;
    ctx.beginPath();
    for (let x = -step; x < W + step; x += step) {
      for (let y = -step; y < H + step; y += step) {
        ctx.moveTo(x, y + step / 2); ctx.lineTo(x + step / 2, y); ctx.lineTo(x + step, y + step / 2); ctx.lineTo(x + step / 2, y + step); ctx.closePath();
      }
    }
    ctx.stroke();
    // cánh mai rơi
    for (const p of petals) {
      if (!reduce) { p.y += p.v * dt; p.sway += dt; p.spin += dt * 1.5; p.x += Math.sin(p.sway) * 10 * dt; }
      if (p.y > H + 8) Object.assign(p, newPetal(false));
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.spin);
      ctx.fillStyle = "rgba(255,209,102,.55)";
      ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, 6.283); ctx.fill();
      ctx.restore();
    }
  }

  function roundRect(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  function drawInfo() {
    const I = L.info;
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffe9c4";
    ctx.font = "800 " + Math.round(Math.min(17, I.h * 0.32)) + "px Georgia,serif";
    const nameW = I.w - L.mini.size - 10;
    ctx.fillText(fit(s.sheet.name + " · tờ " + (s.n + 1), nameW, ctx.font), I.x, I.y + I.h * 0.26);
    const m = G.matched(s), total = s.print.length;
    if (s.mode === "timed") {
      // nén nhang làm đồng hồ: cháy ngắn dần
      const bw = nameW, bx = I.x, by = I.y + I.h * 0.62, cap = 60;
      const k = Math.max(0, Math.min(1, s.clock / cap));
      ctx.fillStyle = "rgba(0,0,0,.3)";
      roundRect(bx, by - 3, bw, 6, 3); ctx.fill();
      const low = s.clock < 10;
      ctx.fillStyle = low ? "#ff8a6a" : "#c98d4b";
      roundRect(bx, by - 3, Math.max(4, bw * k), 6, 3); ctx.fill();
      const tipX = bx + Math.max(4, bw * k);
      if (s.started && !s.over && !s.trans) {
        ctx.fillStyle = "rgba(255,120,40," + (0.6 + 0.4 * Math.sin(time * 9)) + ")";
        ctx.beginPath(); ctx.arc(tipX, by, 4.5, 0, 6.283); ctx.fill();
        if (!reduce && Math.random() < 0.25) addPart({ x: tipX, y: by - 4, vx: (Math.random() - 0.5) * 8, vy: -18, life: 0, max: 1.1, size: 3, color: "255,240,220", kind: "smoke", g: -4 });
      }
      ctx.fillStyle = low ? "#ffb39f" : "#f0c9a8";
      ctx.font = "700 12px system-ui,sans-serif";
      const txt = (s.started ? Math.ceil(s.clock) + " giây" : "Đồng hồ chưa chạy") + " · khớp " + m + "/" + total;
      ctx.fillText(fit(txt, bw, ctx.font), bx, by + 14);
    } else {
      ctx.fillStyle = "#f0c9a8";
      ctx.font = "700 12px system-ui,sans-serif";
      ctx.fillText("Khớp " + m + "/" + total + " ô", I.x, I.y + I.h * 0.66);
    }
    // Mẫu nhỏ: hình tem sẽ ra
    const M = L.mini, N = s.sheet.N;
    ctx.fillStyle = "#fff3d6";
    roundRect(M.x, M.y, M.size, M.size, 6); ctx.fill();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 2]); roundRect(M.x + 2, M.y + 2, M.size - 4, M.size - 4, 4); ctx.stroke(); ctx.setLineDash([]);
    const mp = M.size * 0.12, mc = (M.size - mp * 2) / N;
    for (let q = 0; q < N * N; q++) {
      const v = s.sheet.target[q];
      if (!v) continue;
      ctx.fillStyle = v === 1 ? INK.red : INK.gold;
      ctx.fillRect(M.x + mp + (q % N) * mc + 0.5, M.y + mp + Math.floor(q / N) * mc + 0.5, mc - 1, mc - 1);
    }
    ctx.fillStyle = "rgba(58,13,16,.7)"; ctx.font = "800 8px system-ui,sans-serif"; ctx.textAlign = "center";
    ctx.fillText("MẪU", M.x + M.size / 2, M.y + M.size - 4);
  }

  function fit(text, w, font) {
    if (ctx.measureText(text).width <= w || text.length < 4) return text;
    let t = text;
    while (t.length > 3 && ctx.measureText(t + "…").width > w) t = t.slice(0, -1);
    return t + "…";
  }

  function drawInkCell(x, y, size, v, popT) {
    let k = 1;
    if (popT != null) {
      const since = time - popT;
      if (since < 0) return false;
      if (since < 0.3 && !reduce) k = 1 + Math.sin(since * 18) * Math.exp(-since * 9) * 0.25;
    }
    const inset = size * 0.08, sz = (size - inset * 2) * k, cx = x + size / 2, cy = y + size / 2;
    if (v === 1) {
      ctx.fillStyle = INK.red;
      roundRect(cx - sz / 2, cy - sz / 2, sz, sz, size * 0.12); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.12)";
      ctx.fillRect(cx - sz / 2 + 2, cy - sz / 2 + 2, sz * 0.35, sz * 0.12);
    } else if (v === 2) {
      ctx.fillStyle = INK.redDark;
      roundRect(cx - sz / 2, cy - sz / 2, sz, sz, size * 0.12); ctx.fill();
      ctx.fillStyle = INK.gold;
      roundRect(cx - sz / 2 + 3, cy - sz / 2 + 3, sz - 6, sz - 6, size * 0.1); ctx.fill();
      ctx.fillStyle = "rgba(255,240,180,.55)";
      ctx.beginPath(); ctx.arc(cx - sz * 0.18, cy - sz * 0.18, sz * 0.12, 0, 6.283); ctx.fill();
    } else if (v >= 3) {
      drawLem(cx - sz / 2, cy - sz / 2, sz);
    }
    return true;
  }

  function drawLem(x, y, sz) {
    ctx.fillStyle = INK.lem;
    roundRect(x, y, sz, sz, sz * 0.2); ctx.fill();
    ctx.save();
    roundRect(x, y, sz, sz, sz * 0.2); ctx.clip();
    ctx.strokeStyle = "rgba(215,184,255,.7)"; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let d = -sz; d < sz * 2; d += 6) { ctx.moveTo(x + d, y); ctx.lineTo(x + d - sz, y + sz); }
    ctx.stroke();
    ctx.restore();
  }

  function drawDots(x, y, size, n) {
    const r = Math.max(2.4, size * 0.085);
    ctx.fillStyle = "rgba(90,20,24,.85)";
    ctx.strokeStyle = "rgba(255,248,230,.9)"; ctx.lineWidth = 1.2;
    const cx = x + size / 2, cy = y + size / 2;
    const xs = n === 1 ? [0] : [-r * 1.4, r * 1.4];
    for (const dx of xs) { ctx.beginPath(); ctx.arc(cx + dx, cy, r, 0, 6.283); ctx.fill(); ctx.stroke(); }
  }

  function drawBoard() {
    const b = L.board, N = s.sheet.N;
    let ox = 0;
    if (s.trans > 0 && !reduce) { const k = 1 - s.trans / G.TRANSITION; ox = k > 0.55 ? -Math.pow((k - 0.55) / 0.45, 2) * (W + 40) : 0; }
    if (slide.in > 0) ox = slide.in * slide.in * (W * 0.9);
    ctx.save();
    ctx.translate(ox, 0);
    // bóng và tờ giấy dó
    ctx.fillStyle = "rgba(0,0,0,.35)";
    roundRect(b.x + 4, b.y + 6, b.size, b.size, 10); ctx.fill();
    ctx.fillStyle = PAPER;
    roundRect(b.x, b.y, b.size, b.size, 10); ctx.fill();
    ctx.strokeStyle = "rgba(150,110,60,.18)"; ctx.lineWidth = 1;
    ctx.beginPath();
    for (const f of fibers) { const fx = b.x + f.x * b.size, fy = b.y + f.y * b.size, l = f.l * b.size; ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.cos(f.a) * l, fy + Math.sin(f.a) * l); }
    ctx.stroke();
    // viền răng cưa của con tem
    ctx.fillStyle = "#3a0d10";
    const teeth = Math.max(8, Math.round(b.size / 16)), tr = b.size / teeth / 3.2;
    for (let i = 0; i <= teeth; i++) {
      const u = b.x + (i / teeth) * b.size, v = b.y + (i / teeth) * b.size;
      ctx.beginPath(); ctx.arc(u, b.y, tr, 0, 6.283); ctx.arc(u, b.y + b.size, tr, 0, 6.283); ctx.fill();
      ctx.beginPath(); ctx.arc(b.x, v, tr, 0, 6.283); ctx.arc(b.x + b.size, v, tr, 0, 6.283); ctx.fill();
    }
    // lưới ô
    ctx.strokeStyle = "rgba(120,70,40,.2)"; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const p = b.pad + i * b.cs;
      ctx.moveTo(b.x + b.pad, b.y + p); ctx.lineTo(b.x + b.size - b.pad, b.y + p);
      ctx.moveTo(b.x + p, b.y + b.pad); ctx.lineTo(b.x + p, b.y + b.size - b.pad);
    }
    ctx.stroke();
    // ô mẫu: viền đứt, chấm cho lớp còn thiếu
    for (let q = 0; q < N * N; q++) {
      const t = s.sheet.target[q];
      const r = cellRect(q);
      const v = display[q] || 0;
      if (t > 0 && v < t) {
        ctx.strokeStyle = t === 2 ? "rgba(190,130,20,.75)" : "rgba(190,40,40,.6)";
        ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
        roundRect(r.x + 3, r.y + 3, r.s - 6, r.s - 6, r.s * 0.12); ctx.stroke();
        ctx.setLineDash([]);
      }
      if (v > 0) {
        const drawn = drawInkCell(r.x, r.y, r.s, v, pops.has(q) ? pops.get(q) : null);
        if (!drawn) drawInkCell(r.x, r.y, r.s, v - 1, null);
      }
      if (t > v) drawDots(r.x, r.y, r.s, t - v);
    }
    // vết đè quá mẫu (thoáng hiện rồi biến)
    for (const sm of smudges) {
      if (time < sm.at) continue;
      const a = Math.max(0, 1 - sm.life / 0.7);
      ctx.globalAlpha = a;
      sm.cells.forEach((q, i) => {
        const r = cellRect(q), v = sm.layers[i];
        const isBad = sm.bad.indexOf(q) >= 0;
        if (v >= 3) drawLem(r.x + r.s * 0.08, r.y + r.s * 0.08, r.s * 0.84);
        else drawInkCell(r.x, r.y, r.s, v, null);
        if (isBad) {
          ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3;
          const m = r.s * 0.28;
          ctx.beginPath(); ctx.moveTo(r.x + m, r.y + m); ctx.lineTo(r.x + r.s - m, r.y + r.s - m);
          ctx.moveTo(r.x + r.s - m, r.y + m); ctx.lineTo(r.x + m, r.y + r.s - m); ctx.stroke();
        }
      });
      ctx.globalAlpha = 1;
    }
    // gợi ý gỡ: nháy các ô của khuôn cần gỡ
    if (hintShow && hintShow.ev.remove >= 0 && time < hintShow.until) {
      const p = s.placed.find((pp) => pp.ti === hintShow.ev.remove);
      if (p) {
        ctx.strokeStyle = "rgba(255,255,255," + (0.5 + 0.5 * Math.sin(time * 10)) + ")"; ctx.lineWidth = 3;
        for (const q of G.cellsAt(shapeOf(p.ti), p.r0, p.c0, N)) { const r = cellRect(q); roundRect(r.x + 2, r.y + 2, r.s - 4, r.s - 4, 6); ctx.stroke(); }
      }
    }
    // bóng khuôn sắp đóng
    if (showGhost && ghost && !s.used[sel] && !s.trans) {
      const sh = shapeOf(sel);
      const hinted = hintShow && hintShow.ev.place && hintShow.ev.place.ti === sel && hintShow.ev.place.r0 === ghost.r0 && hintShow.ev.place.c0 === ghost.c0 && time < hintShow.until;
      for (const q of G.cellsAt(sh, ghost.r0, ghost.c0, N)) {
        const r = cellRect(q);
        ctx.fillStyle = hinted ? "rgba(255,230,120," + (0.35 + 0.2 * Math.sin(time * 8)) + ")" : "rgba(110,60,30,.22)";
        roundRect(r.x + 2, r.y + 2, r.s - 4, r.s - 4, r.s * 0.14); ctx.fill();
        ctx.strokeStyle = hinted ? "#fff3b0" : "rgba(80,40,20,.8)"; ctx.lineWidth = 2; ctx.setLineDash([5, 3]);
        roundRect(r.x + 2, r.y + 2, r.s - 4, r.s - 4, r.s * 0.14); ctx.stroke(); ctx.setLineDash([]);
      }
    }
    // con dấu khi xong tờ
    if (seal) {
      const k = Math.min(1, seal.t / 0.18);
      const sc = reduce ? 1 : 1.8 - 0.8 * k;
      const rr = b.size * 0.2;
      const sx = b.x + b.size - rr - b.pad * 0.6, sy = b.y + b.size - rr - b.pad * 0.6;
      ctx.save();
      ctx.translate(sx, sy); ctx.rotate(-0.25); ctx.scale(sc, sc);
      ctx.globalAlpha = 0.35 + 0.55 * k;
      ctx.strokeStyle = "#b3141b"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, rr, 0, 6.283); ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, rr - 6, 0, 6.283); ctx.stroke();
      ctx.fillStyle = "#b3141b"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "900 " + Math.round(rr * 0.5) + "px Georgia,serif";
      ctx.fillText(seal.clean ? "SẠCH" : "ĐẠT", 0, 0);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawStampShape(sh, x, y, size, opts) {
    // vẽ khuôn gỗ thu nhỏ: mặt cao su đỏ theo hình khuôn
    const pad = size * 0.14, cell = (size - pad * 2) / Math.max(3, sh.h, sh.w);
    const ox = x + (size - cell * sh.w) / 2, oy = y + (size - cell * sh.h) / 2;
    for (const [r, c] of sh.cells) {
      ctx.fillStyle = opts.dim ? "rgba(214,43,47,.35)" : INK.red;
      roundRect(ox + c * cell + 1, oy + r * cell + 1, cell - 2, cell - 2, cell * 0.2); ctx.fill();
    }
  }

  function drawTray() {
    for (let i = 0; i < s.sheet.tray.length && i < L.tray.length; i++) {
      const t = L.tray[i], sh = shapeOf(i), used = s.used[i];
      const active = i === sel && !used;
      const lift = active && !reduce ? -3 - Math.sin(time * 5) * 1.5 : 0;
      const hintRemove = hintShow && hintShow.ev.remove === i && time < hintShow.until;
      const hintPlace = hintShow && hintShow.ev.place && hintShow.ev.place.ti === i && time < hintShow.until;
      ctx.fillStyle = "rgba(0,0,0,.3)";
      roundRect(t.x + 2, t.y + 4, t.size, t.size, 12); ctx.fill();
      const wood = ctx.createLinearGradient(t.x, t.y, t.x, t.y + t.size);
      wood.addColorStop(0, used ? "#6b4a3a" : "#c99a63");
      wood.addColorStop(1, used ? "#4d342a" : "#94643a");
      ctx.fillStyle = wood;
      roundRect(t.x, t.y + lift, t.size, t.size, 12); ctx.fill();
      if (active || hintPlace || hintRemove) {
        ctx.strokeStyle = hintRemove ? "rgba(255,255,255," + (0.5 + 0.5 * Math.sin(time * 10)) + ")" : "#ffe08a";
        ctx.lineWidth = 3;
        roundRect(t.x - 1, t.y + lift - 1, t.size + 2, t.size + 2, 13); ctx.stroke();
      }
      drawStampShape(sh, t.x, t.y + lift, t.size, { dim: used });
      ctx.textAlign = "left"; ctx.textBaseline = "top";
      ctx.fillStyle = used ? "rgba(255,240,220,.5)" : "rgba(58,20,10,.75)";
      ctx.font = "800 10px system-ui,sans-serif";
      ctx.fillText(String(i + 1), t.x + 5, t.y + lift + 4);
      if (used) {
        ctx.textAlign = "right";
        ctx.fillStyle = "rgba(255,240,220,.85)";
        ctx.font = "800 " + Math.round(Math.max(11, t.size * 0.2)) + "px system-ui,sans-serif";
        ctx.fillText("↺", t.x + t.size - 5, t.y + 3);
      }
    }
  }

  function drawBlocks(dt) {
    for (let i = blocks.length - 1; i >= 0; i--) {
      const bl = blocks[i];
      bl.t += dt;
      const down = 0.12, hold = bl.kind === "bad" ? 0.45 : 0.06, up = 0.2;
      const total = down + hold + up;
      if (bl.t >= total || !s || bl.cells.some((q) => q >= s.print.length)) { blocks.splice(i, 1); continue; }
      let h;
      if (bl.t < down) h = 1 - bl.t / down;
      else if (bl.t < down + hold) h = 0;
      else h = (bl.t - down - hold) / up;
      if (reduce) h = Math.min(h, 0.15);
      const lift = h * L.board.cs * 0.9;
      const sc = 1 + h * 0.12;
      ctx.globalAlpha = bl.t > down + hold ? 1 - h : 1;
      for (const q of bl.cells) {
        const r = cellRect(q);
        const cx = r.x + r.s / 2, cy = r.y + r.s / 2;
        ctx.fillStyle = "rgba(0,0,0," + (0.25 * (1 - h)) + ")";
        roundRect(cx - r.s * 0.45, cy - r.s * 0.45 + 3, r.s * 0.9, r.s * 0.9, 6); ctx.fill();
        const w = r.s * 0.96 * sc;
        const gy = cy - lift;
        ctx.fillStyle = bl.kind === "bad" && bl.t >= down ? "#7a3d2a" : "#a8743f";
        roundRect(cx - w / 2, gy - w / 2, w, w, 7); ctx.fill();
        ctx.fillStyle = "rgba(255,230,190,.25)";
        ctx.fillRect(cx - w / 2 + 3, gy - w / 2 + 3, w - 6, w * 0.16);
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawFx(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += dt;
      if (p.life >= p.max) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 4;
      const a = 1 - p.life / p.max;
      if (p.kind === "smoke") {
        ctx.fillStyle = "rgba(" + p.color + "," + (0.25 * a) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 + p.life * 2), 0, 6.283); ctx.fill();
      } else if (p.kind === "petal") {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = "rgba(" + p.color + "," + a + ")";
        ctx.beginPath(); ctx.ellipse(0, 0, p.size * 1.6, p.size * 0.8, 0, 0, 6.283); ctx.fill();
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
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(40,8,10,.85)";
      ctx.strokeText(f.text, f.x, f.y - k * 36);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - k * 36);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- Vòng lặp ----------
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000 || 0));
    last = now;
    time += dt;
    if (running && s && !s.over) {
      G.update(s, dt);
      handleEvents();
    }
    for (let i = pending.length - 1; i >= 0; i--) if (time >= pending[i].at) inkLand(pending.splice(i, 1)[0]);
    for (let i = smudges.length - 1; i >= 0; i--) { if (time >= smudges[i].at) smudges[i].life += dt; if (smudges[i].life > 0.7) smudges.splice(i, 1); }
    if (slide.in > 0) slide.in = Math.max(0, slide.in - dt * 3);
    if (seal) seal.t += dt;
    if (hintShow && time > hintShow.until) hintShow = null;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      shake = Math.max(0, shake - dt * 30);
    }
    drawBackground(dt);
    if (s) {
      drawInfo();
      drawBoard();
      drawBlocks(dt);
      drawTray();
    }
    drawFx(dt);
    if (flash > 0) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "rgba(" + flashColor + "," + flash + ")";
      ctx.fillRect(0, 0, W, H);
      flash = Math.max(0, flash - dt * 1.4);
    }
    requestAnimationFrame(frame);
  }

  // ---------- Thao tác ----------
  function canAct() { return running && s && !s.over && !s.trans; }

  function selectSlot(i) {
    if (!canAct() || i < 0 || i >= s.sheet.tray.length) return;
    if (s.used[i]) { G.undo(s, i); handleEvents(); return; }
    if (sel !== i) sfx.select();
    sel = i;
    if (ghost) { const sh = shapeOf(sel); ghost = G.placeFor(sh, cursor.r, cursor.c, s.sheet.N); }
  }

  function aimAt(cell) {
    if (s.used[sel]) sel = firstFree(sel);
    if (s.used[sel]) return;
    cursor = { r: cell.r, c: cell.c };
    ghost = G.placeFor(shapeOf(sel), cell.r, cell.c, s.sheet.N);
    showGhost = true;
  }

  function commit() {
    if (!canAct() || !ghost || s.used[sel]) return;
    G.stamp(s, sel, ghost.r0, ghost.c0);
    handleEvents();
  }

  function local(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (!canAct()) return;
    const p = local(e);
    const slot = slotAt(p.x, p.y);
    if (slot >= 0) { selectSlot(slot); return; }
    const cell = cellAt(p.x, p.y);
    if (!cell) return;
    // Chạm trúng bóng khuôn đang hiện (ví dụ chỗ gợi ý) thì giữ nguyên chỗ, kéo thì khuôn đi theo.
    let off = null;
    if (showGhost && ghost && !s.used[sel]) {
      const sh = shapeOf(sel), dr = cell.r - ghost.r0, dc = cell.c - ghost.c0;
      if (sh.cells.some(([r, c]) => r === dr && c === dc)) off = { dr, dc };
    }
    pointer = { id: e.pointerId, off };
    if (off) cursor = { r: cell.r, c: cell.c }; else aimAt(cell);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!s) return;
    const p = local(e);
    const cell = canAct() ? cellAt(p.x, p.y) : null;
    if (pointer) {
      if (cell && pointer.off) {
        const sh = shapeOf(sel), N = s.sheet.N;
        cursor = { r: cell.r, c: cell.c };
        ghost = { r0: Math.max(0, Math.min(N - sh.h, cell.r - pointer.off.dr)), c0: Math.max(0, Math.min(N - sh.w, cell.c - pointer.off.dc)) };
        showGhost = true;
      } else if (cell) aimAt(cell); else { ghost = null; }
    } else if (e.pointerType === "mouse" && cell && canAct() && !s.used[sel]) {
      aimAt(cell);
    } else if (e.pointerType === "mouse" && !cell) {
      showGhost = false;
    }
  });
  function release() {
    if (!pointer) return;
    pointer = null;
    if (ghost) commit();
    if (!ghost) showGhost = false;
  }
  canvas.addEventListener("pointerup", (e) => { e.preventDefault && e.preventDefault(); release(); });
  canvas.addEventListener("pointercancel", () => { pointer = null; ghost = null; showGhost = false; });
  canvas.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !pointer) showGhost = false; });

  document.addEventListener("keydown", (e) => {
    if (!canAct()) return;
    const k = e.key;
    // Đang đứng trên nút hay liên kết thì để Enter và phím cách bấm nút đó.
    const tag = e.target && e.target.tagName;
    if ((k === "Enter" || k === " ") && (tag === "BUTTON" || tag === "A")) return;
    const n = parseInt(k, 10);
    const N = s.sheet.N;
    if (n >= 1 && n <= 9) { selectSlot(n - 1); e.preventDefault && e.preventDefault(); return; }
    const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (moves[k]) {
      e.preventDefault && e.preventDefault();
      if (!ghost) aimAt(cursor);
      else aimAt({ r: Math.max(0, Math.min(N - 1, cursor.r + moves[k][0])), c: Math.max(0, Math.min(N - 1, cursor.c + moves[k][1])) });
    } else if (k === "Enter" || k === " ") {
      e.preventDefault && e.preventDefault();
      if (!ghost) aimAt(cursor); else commit();
    } else if (k === "z" || k === "Z" || k === "Backspace") {
      G.undo(s); handleEvents();
    } else if (k === "h" || k === "H") {
      G.hint(s); handleEvents();
    }
  });

  $("undo").addEventListener("click", () => { if (canAct()) { G.undo(s); handleEvents(); } });
  $("clear").addEventListener("click", () => { if (canAct()) { G.clear(s); handleEvents(); } });
  $("hint").addEventListener("click", () => { if (canAct()) { G.hint(s); handleEvents(); } });
  $("quit").addEventListener("click", () => { if (s && !s.over && running) { G.quit(s); handleEvents(); } });

  // ---------- HUD và màn hình ----------
  function updateHud() {
    if (!s) return;
    $("sheets").textContent = s.sheets;
    if (s.mode === "timed") {
      $("score-label").textContent = "Điểm";
      $("score").textContent = s.score;
      $("best").textContent = Math.max(best.timed, s.score);
    } else {
      $("score-label").textContent = "Chuỗi sạch";
      $("score").textContent = s.streak;
      $("best").textContent = Math.max(best.free, s.bestStreak);
    }
    const busyNow = !canAct();
    $("undo").disabled = busyNow || !s.placed.length;
    $("clear").disabled = busyNow || !s.placed.length;
    $("hint").disabled = busyNow;
    $("quit").hidden = s.mode !== "free";
    const pr = G.params(s.n);
    let line = "Tờ " + (s.n + 1) + " · " + s.sheet.k + " khuôn cần dùng" + (pr.decoys ? " · " + pr.decoys + " khuôn thừa" : "");
    if (s.streak > 0) line += " · Chuỗi sạch " + s.streak;
    $("level").textContent = line;
    canvas.setAttribute("aria-label", s.sheet.name + ", khớp " + G.matched(s) + " trên " + s.print.length + " ô");
  }

  function readNum(k) {
    try { return parseInt(localStorage.getItem(k), 10) || 0; } catch (e) { return 0; }
  }
  function saveNum(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { /* bỏ qua */ } }

  function start(m) {
    mode = m || mode;
    s = G.newGame({ mode });
    parts.length = 0; floats.length = 0; blocks.length = 0; smudges.length = 0; pending.length = 0;
    pops.clear();
    shake = 0; flash = 0; seal = null; hintShow = null; slide = { in: 0 };
    sel = 0; ghost = null; showGhost = false; pointer = null;
    cursor = { r: Math.floor(s.sheet.N / 2), c: Math.floor(s.sheet.N / 2) };
    display = s.print.slice();
    layout(); makeFibers();
    $("title").hidden = true; $("over").hidden = true;
    running = true;
    handleEvents();
    toast("Chạm khuôn, rồi chạm lên ô có chấm");
  }

  function gameOver() {
    running = false;
    const timed = s.mode === "timed";
    let isBest;
    if (timed) { isBest = s.score > best.timed; if (isBest) { best.timed = s.score; saveNum(KEYS.timed, best.timed); } }
    else { isBest = s.bestStreak > best.free; if (isBest) { best.free = s.bestStreak; saveNum(KEYS.free, best.free); } }
    $("over-title").textContent = timed ? "HẾT CA IN" : "NGHỈ TAY";
    $("over-score").textContent = timed ? s.score : s.sheets + " tờ";
    $("over-stats").textContent = (timed ? "In " + s.sheets + " tờ · " : "") + s.cleanSheets + " tờ sạch · chuỗi sạch dài nhất " + s.bestStreak + (s.lifts ? " · nhấc khuôn " + s.lifts + " lần" : "");
    $("over-best").textContent = isBest && (timed ? s.score > 0 : s.bestStreak > 0) ? "Kỷ lục mới!" : timed ? "Kỷ lục: " + best.timed + " điểm" : "Kỷ lục chuỗi sạch: " + best.free;
    $("over-best").className = isBest ? "record" : "";
    $("over").hidden = false;
    const b = L.board;
    burst(b.x + b.size / 2, b.y + b.size / 2, 24, "255,240,220", 120, "smoke", -20);
    sfx.over();
    updateHud();
    $("again").focus();
  }

  $("start").addEventListener("click", () => start("timed"));
  $("start-free").addEventListener("click", () => start("free"));
  $("again").addEventListener("click", () => start());
  $("menu").addEventListener("click", () => { $("over").hidden = true; $("title").hidden = false; $("start").focus(); });
  $("mute").addEventListener("click", () => {
    muted = !muted;
    $("mute").textContent = muted ? "Bật âm" : "Tắt âm";
    $("mute").setAttribute("aria-pressed", String(muted));
  });
  // Rời tab thì đồng hồ dừng.
  const resume = { need: false };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && running) { running = false; resume.need = true; }
    else if (!document.hidden && resume.need) { resume.need = false; running = !!(s && !s.over); last = performance.now(); }
  });
  window.addEventListener("resize", resize);

  // Cho kiểm thử biết toạ độ ô trên màn hình.
  window.InTemView = { cellCenter: (r, c) => (s ? cellCenter(r * s.sheet.N + c) : null) };

  $("best").textContent = best.timed;
  for (const id of ["undo", "clear", "hint"]) $(id).disabled = true;
  resize();
  requestAnimationFrame((t) => { last = t; frame(t); });
})();
