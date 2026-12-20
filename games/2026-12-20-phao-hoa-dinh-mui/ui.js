"use strict";
// Vẽ, hoạt họa, âm thanh và thao tác. Luật chơi nằm trong game.js.
(function () {
  const L = window.PhaoLogic, PICTURES = window.PhaoArt.PICTURES;
  const $ = id => document.getElementById(id);
  const canvas = $("stage"), ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const BEST_KEY = "phao-hoa-dinh-mui-best";
  const MAX_PARTICLES = reduceMotion ? 120 : 360;

  let W = 360, H = 640, dpr = 1;
  let state = null, vis = [], exposedSet = new Set(), geo = null, picCanvas = null;
  let mode = "title", modeTime = 0, acc = 0, stepMs = 50, runSeed = 1, runScore = 0, levelIndex = 0;
  let best = readBest();
  let particles = [], floats = [], shots = [], flyers = [], rockets = [], shake = 0, toastTimer = 0;
  let wiggle = { key: "", t: 0 }, lostTube = null, winInfo = null, hearts = 3, dudThisLevel = false, flash = 0, heartBonus = false, last = 0, muted = false, warned = false;

  // ---------- Âm thanh tự tổng hợp ----------
  let ac = null, master = null;
  function audio() {
    if (ac || muted) return ac;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.5;
    master.connect(ac.destination);
    return ac;
  }
  function tone(freq, dur, type, vol, slide) {
    if (muted || !ac) return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, from, to) {
    if (muted || !ac) return;
    const t = ac.currentTime, len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf;
    f.type = "bandpass";
    f.frequency.setValueAtTime(from || 1200, t);
    f.frequency.exponentialRampToValueAtTime(to || 3000, t + dur);
    g.gain.setValueAtTime(vol || 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }
  const PENTA = [0, 2, 4, 7, 9];
  function note(i) { return 392 * Math.pow(2, (PENTA[i % 5] + 12 * Math.floor(i / 5)) / 12); }
  const sfx = {
    launch() { noise(0.25, 0.25, 500, 4000); },
    hit(combo) { tone(note(Math.min(combo + 2, 14)), 0.16, "triangle", 0.22); noise(0.07, 0.18, 2500, 5000); },
    park() { tone(330, 0.12, "sine", 0.15, 0.8); },
    empty() { tone(note(10), 0.25, "sine", 0.18); tone(note(12), 0.3, "sine", 0.12); },
    deny() { tone(160, 0.15, "square", 0.08, 0.7); },
    warn() { tone(220, 0.18, "sawtooth", 0.08); tone(208, 0.22, "sawtooth", 0.08); },
    dud() { noise(0.35, 0.3, 900, 200); tone(200, 0.3, "square", 0.08, 0.5); },
    heart() { tone(note(7), 0.2, "triangle", 0.18); setTimeout(() => tone(note(9), 0.3, "triangle", 0.18), 90); },
    boom() { noise(0.5, 0.35, 200, 1200); tone(80, 0.4, "sine", 0.3, 0.5); },
    win() { [0, 2, 4, 5, 7, 10].forEach((k, i) => setTimeout(() => tone(note(k + 3), 0.35, "triangle", 0.2), i * 110)); },
    lose() { tone(330, 0.6, "sawtooth", 0.12, 0.4); setTimeout(() => noise(0.8, 0.2, 400, 150), 150); }
  };

  // ---------- Bố cục ----------
  function resize() {
    const box = canvas.parentElement.getBoundingClientRect();
    W = Math.max(300, Math.floor(box.width));
    H = Math.max(480, Math.floor(box.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    if (state) layout();
  }

  function layout() {
    const n = state.n, pad = 10;
    const ring = Math.max(24, Math.min(34, W * 0.07));
    const ns = state.stalls.length;
    const sb = Math.min(58, (W - 2 * pad - 4 * 8) / 5);
    const tb = Math.min(70, (W - 2 * pad) / 3 * 0.62, H * 0.1);
    const bottom = 18 + sb + 30 + tb * 1.75 + 26;
    const availW = W - 2 * pad - 2 * ring;
    const availH = H - bottom - 2 * ring - pad;
    const cs = Math.max(12, Math.floor(Math.min(availW, availH) / n));
    const side = cs * n;
    const gx = Math.round((W - side) / 2), gy = Math.round(pad + ring);
    const stallY = gy + side + ring + 16;
    const stallW = sb * ns + 8 * (ns - 1), stallX = (W - stallW) / 2;
    const stackY = stallY + sb + 30;
    const colW = Math.min(120, (W - 2 * pad) / 3);
    geo = { n, cs, side, gx, gy, ring, off: ring * 0.56, sb, stallX, stallY, tb, stackY, colW };
    picCanvas = renderPicture(PICTURES[state.level % PICTURES.length], side);
  }

  function slotXY(p) {
    const { n, cs, side, gx, gy, off } = geo;
    if (p < 0) return { x: gx - off + (p + 1) * cs * 0.55, y: gy - off };
    if (p >= 4 * n) return { x: gx - off, y: gy - off };
    const s = Math.floor(p), side4 = Math.floor(s / n), k = s % n + 0.5;
    if (side4 === 0) return { x: gx + k * cs, y: gy - off };
    if (side4 === 1) return { x: gx + side + off, y: gy + k * cs };
    if (side4 === 2) return { x: gx + side - k * cs, y: gy + side + off };
    return { x: gx - off, y: gy + side - k * cs };
  }
  function railXY(pos, frac) {
    const a = slotXY(pos), b = slotXY(pos + 1);
    return { x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac };
  }
  function cellXY(i) {
    const { n, cs, gx, gy } = geo;
    return { x: gx + (i % n + 0.5) * cs, y: gy + (Math.floor(i / n) + 0.5) * cs };
  }
  function stallXY(i) { return { x: geo.stallX + i * (geo.sb + 8) + geo.sb / 2, y: geo.stallY + geo.sb / 2 }; }
  // Ống trên cùng to, ống kế tiếp nhỏ hơn nằm ngay dưới để người chơi tính trước một bước.
  function stackXY(i, depthIndex) {
    const cx = W / 2 + (i - 1) * geo.colW;
    if (depthIndex === 0) return { x: cx, y: geo.stackY + geo.tb * 0.55, size: geo.tb };
    return { x: cx, y: geo.stackY + geo.tb * 1.42, size: geo.tb * 0.5 };
  }

  // ---------- Tranh nền ----------
  function renderPicture(pic, side) {
    const c = document.createElement("canvas");
    c.width = Math.ceil(side * dpr); c.height = Math.ceil(side * dpr);
    const g = c.getContext("2d");
    g.scale(dpr, dpr);
    const sky = g.createLinearGradient(0, 0, 0, side);
    sky.addColorStop(0, "#0b1033"); sky.addColorStop(1, "#2a1240");
    g.fillStyle = sky; g.fillRect(0, 0, side, side);
    const r = L.rng(side * 7 + 3);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = "rgba(255,240,200," + (0.3 + r() * 0.6) + ")";
      g.beginPath(); g.arc(r() * side, r() * side, r() * 1.4 + 0.3, 0, 7); g.fill();
    }
    const p = side / 16;
    g.shadowBlur = p * 0.9;
    pic.rows.forEach((row, y) => [...row].forEach((ch, x) => {
      const col = pic.palette[ch];
      if (!col) return;
      g.shadowColor = col; g.fillStyle = col;
      rounded(g, x * p + 0.6, y * p + 0.6, p - 1.2, p - 1.2, p * 0.25); g.fill();
    }));
    return c;
  }

  // ---------- Vẽ ----------
  function rounded(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function glyph(g, kind, x, y, s) {
    g.beginPath();
    if (kind === "circle") g.arc(x, y, s * 0.5, 0, 7);
    else if (kind === "tri") { g.moveTo(x, y - s * 0.55); g.lineTo(x + s * 0.55, y + s * 0.42); g.lineTo(x - s * 0.55, y + s * 0.42); g.closePath(); }
    else if (kind === "diamond") { g.moveTo(x, y - s * 0.6); g.lineTo(x + s * 0.5, y); g.lineTo(x, y + s * 0.6); g.lineTo(x - s * 0.5, y); g.closePath(); }
    else if (kind === "plus") { const a = s * 0.18, b = s * 0.55; g.rect(x - a, y - b, 2 * a, 2 * b); g.rect(x - b, y - a, 2 * b, 2 * a); }
    else { for (let i = 0; i < 10; i++) { const rr = i % 2 ? s * 0.25 : s * 0.58, an = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } g.closePath(); }
    g.fill();
  }
  function rainbow(g, x, y, h) {
    const gr = g.createLinearGradient(x, y - h / 2, x, y + h / 2);
    L.COLORS.forEach((c, i) => gr.addColorStop(i / (L.COLORS.length - 1), c.fill));
    return gr;
  }

  // Vẽ một ống pháo đứng: thân màu, nắp vàng, ngòi, biểu tượng màu và số viên.
  function drawTube(x, y, size, tube, opt) {
    opt = opt || {};
    const w = size * 0.6, h = size * 0.9;
    const col = tube.color >= 0 ? L.COLORS[tube.color] : null;
    ctx.save();
    if (opt.wiggle) ctx.translate(Math.sin(opt.wiggle * 40) * 4 * opt.wiggle, 0);
    ctx.globalAlpha *= opt.dim ? 0.45 : 1;
    if (opt.glow) { ctx.shadowColor = col ? col.fill : "#fff"; ctx.shadowBlur = 14; }
    ctx.fillStyle = col ? col.fill : rainbow(ctx, x, y, h);
    rounded(ctx, x - w / 2, y - h / 2, w, h, w * 0.22); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    rounded(ctx, x - w / 2 + w * 0.12, y - h / 2 + 3, w * 0.18, h - 6, w * 0.09); ctx.fill();
    ctx.fillStyle = "#f2c14e";
    ctx.fillRect(x - w / 2, y - h / 2 + h * 0.1, w, h * 0.07);
    ctx.fillRect(x - w / 2, y + h / 2 - h * 0.17, w, h * 0.07);
    ctx.strokeStyle = "#f6e7c1"; ctx.lineWidth = Math.max(1.2, size * 0.04);
    ctx.beginPath(); ctx.moveTo(x, y - h / 2); ctx.quadraticCurveTo(x + w * 0.3, y - h / 2 - size * 0.12, x + w * 0.1, y - h / 2 - size * 0.2); ctx.stroke();
    ctx.fillStyle = col ? "rgba(20,10,10,0.55)" : "rgba(255,255,255,0.9)";
    glyph(ctx, col ? col.glyph : "star", x, y - h * 0.12, w * 0.5);
    ctx.fillStyle = "#fffaf0";
    ctx.font = "800 " + Math.round(size * 0.27) + "px system-ui,sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = 3; ctx.strokeStyle = "rgba(30,10,10,0.6)";
    ctx.strokeText(tube.ammo, x, y + h * 0.22);
    ctx.fillText(tube.ammo, x, y + h * 0.22);
    // Ngòi: mỗi chấm sáng là một vòng dây đèn còn được chạy.
    for (let f = 0; f < L.FUSE; f++) {
      ctx.fillStyle = f < tube.fuse ? "#ffe08a" : "rgba(40,20,30,0.6)";
      ctx.beginPath(); ctx.arc(x + (f - (L.FUSE - 1) / 2) * w * 0.34, y + h / 2 + Math.max(3, size * 0.07), Math.max(1.6, size * 0.045), 0, 7); ctx.fill();
    }
    if (opt.preview !== undefined) {
      const bx = x + w / 2 + 2, by = y - h / 2;
      const full = opt.preview >= tube.ammo;
      ctx.fillStyle = opt.preview <= 0 ? "#5b5470" : full ? "#d6f179" : "#f2a65a";
      rounded(ctx, bx - 4, by - 8, 26, 16, 8); ctx.fill();
      ctx.fillStyle = opt.preview > 0 ? "#18240f" : "#cfc7e0";
      ctx.font = "700 11px system-ui,sans-serif";
      ctx.fillText("+" + opt.preview, bx + 9, by);
    }
    ctx.restore();
  }

  function drawCover(i, color, outline) {
    const { cs } = geo, c = L.COLORS[color], p = cellXY(i), s = cs - 2;
    const x = p.x - s / 2, y = p.y - s / 2;
    ctx.fillStyle = c.fill;
    rounded(ctx, x, y, s, s, Math.min(6, s * 0.2)); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(x + 2, y + 2, s - 4, s * 0.28);
    ctx.fillStyle = c.dark;
    ctx.fillRect(x + 2, y + s - s * 0.14, s - 4, s * 0.1);
    if (cs >= 16) { ctx.fillStyle = "rgba(30,10,10,0.38)"; glyph(ctx, c.glyph, p.x, p.y, s * 0.38); }
    if (outline) {
      ctx.strokeStyle = "rgba(255,250,230,0.85)"; ctx.lineWidth = 1.6;
      rounded(ctx, x + 0.8, y + 0.8, s - 1.6, s - 1.6, Math.min(6, s * 0.2)); ctx.stroke();
    }
  }

  function drawRail(t) {
    const { gx, gy, side, off } = geo;
    ctx.save();
    ctx.strokeStyle = "rgba(242,193,78,0.55)"; ctx.lineWidth = 3;
    ctx.setLineDash([2, 7]); ctx.lineCap = "round";
    rounded(ctx, gx - off, gy - off, side + 2 * off, side + 2 * off, off);
    ctx.stroke();
    ctx.setLineDash([]);
    // Đèn lồng nhỏ treo ở bốn góc dây.
    [[gx - off, gy - off], [gx + side + off, gy - off], [gx + side + off, gy + side + off], [gx - off, gy + side + off]].forEach(([x, y], k) => {
      const sw = Math.sin(t / 500 + k) * 2;
      ctx.fillStyle = "#e63946"; ctx.shadowColor = "#ff8a5b"; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.ellipse(x + sw, y, 7, 9, 0, 0, 7); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = "#f2c14e";
      ctx.fillRect(x + sw - 4, y - 10, 8, 2.5); ctx.fillRect(x + sw - 4, y + 8, 8, 2.5);
    });
    ctx.restore();
  }

  function flyingIds() { return new Set(flyers.map(f => f.tube.id)); }

  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (!state) { drawParticles(); return; }
    ctx.save();
    if (shake > 0.2 && !reduceMotion) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    const { gx, gy, side } = geo;
    ctx.save();
    ctx.shadowColor = "rgba(242,193,78,0.35)"; ctx.shadowBlur = 24;
    ctx.drawImage(picCanvas, gx, gy, side, side);
    ctx.restore();
    for (let i = 0; i < vis.length; i++) if (vis[i] >= 0) drawCover(i, vis[i], exposedSet.has(i) && state.grid[i] >= 0);
    drawRail(t);
    const flying = flyingIds();
    const frac = mode === "play" ? Math.min(1, acc / stepMs) : 0;
    for (const tube of state.rail) {
      if (flying.has(tube.id)) continue;
      const p = railXY(tube.pos, frac);
      drawTube(p.x, p.y, geo.ring * 0.95, tube, { glow: true });
      if (mode === "play" && Math.random() < 0.6) spark(p.x, p.y, tube.color >= 0 ? L.COLORS[tube.color].fill : "#fff", 0.6);
    }
    drawStalls(t, flying);
    drawStacks(flying);
    for (const s of shots) {
      const k = Math.min(1, s.t / s.dur);
      const x = s.from.x + (s.to.x - s.from.x) * k, y = s.from.y + (s.to.y - s.from.y) * k;
      ctx.strokeStyle = s.fill; ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x - (s.to.x - s.from.x) * 0.15, y - (s.to.y - s.from.y) * 0.15); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, 7); ctx.fill();
    }
    for (const f of flyers) {
      const k = ease(Math.min(1, f.t / f.dur));
      drawTube(f.from.x + (f.to.x - f.from.x) * k, f.from.y + (f.to.y - f.from.y) * k - Math.sin(k * Math.PI) * 30, f.size, f.tube, {});
    }
    if (state.level === 0 && mode === "play" && state.score < 60) {
      ctx.fillStyle = "rgba(255,248,230,0.85)"; ctx.font = "600 13px system-ui,sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Chạm ống pháo có số xanh. Ống chỉ bắn ô cùng màu có viền sáng.", W / 2, H - 10);
    }
    drawParticles();
    ctx.restore();
    if (flash > 0.02) { ctx.fillStyle = "rgba(230,57,70," + (flash * 0.25) + ")"; ctx.fillRect(0, 0, W, H); }
  }

  function drawStalls(t, flying) {
    const ns = state.stalls.length, occupied = state.stalls.filter(Boolean).length;
    const danger = occupied >= ns - 1 || mode === "lose";
    ctx.font = "700 11px system-ui,sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = danger ? "#ff9b8a" : "#c9bfd9";
    ctx.fillText("SẠP CHỜ " + occupied + "/" + ns + (occupied === ns - 1 && mode === "play" ? " · sắp đầy!" : ""), geo.stallX, geo.stallY - 8);
    for (let i = 0; i < ns; i++) {
      const p = stallXY(i), s = geo.sb;
      const pulse = danger ? 0.35 + 0.25 * Math.sin(t / 140) : 0;
      ctx.fillStyle = danger ? "rgba(230,57,70," + pulse + ")" : "rgba(255,255,255,0.07)";
      rounded(ctx, p.x - s / 2, p.y - s / 2, s, s, 10); ctx.fill();
      ctx.strokeStyle = danger ? "#ff6b5b" : "rgba(242,193,78,0.35)"; ctx.lineWidth = 1.5;
      rounded(ctx, p.x - s / 2, p.y - s / 2, s, s, 10); ctx.stroke();
      const tube = state.stalls[i];
      if (tube && !flying.has(tube.id)) {
        const k = L.exposedOf(state.grid, state.n, tube.color);
        drawTube(p.x, p.y + 2, s * 0.82, tube, { dim: k === 0, preview: Math.min(k, tube.ammo), wiggle: wiggle.key === "stall" + i ? wiggle.t : 0 });
      }
    }
  }

  function drawStacks(flying) {
    for (let i = 0; i < L.STACKS; i++) {
      const st = state.stacks[i];
      for (let d = Math.min(1, st.length - 1); d >= 0; d--) {
        const tube = st[d];
        if (flying.has(tube.id)) continue;
        const p = stackXY(i, d);
        if (d === 0) {
          const k = L.exposedOf(state.grid, state.n, tube.color);
          drawTube(p.x, p.y, p.size, tube, { dim: k === 0, preview: Math.min(k, tube.ammo), glow: k > 0, wiggle: wiggle.key === "stack" + i ? wiggle.t : 0 });
        } else {
          ctx.save(); ctx.globalAlpha = 0.6; drawTube(p.x, p.y, p.size, tube, {}); ctx.restore();
        }
      }
      if (st.length > 2) {
        const p = stackXY(i, 1);
        ctx.fillStyle = "#c9bfd9"; ctx.font = "600 11px system-ui,sans-serif"; ctx.textAlign = "left";
        ctx.fillText("+" + (st.length - 2) + " ống", p.x + geo.tb * 0.25, p.y + 4);
      }
    }
  }

  function drawParticles() {
    for (const p of particles) {
      const a = Math.max(0, 1 - p.age / p.life);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      if (p.kind === "smoke") { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + p.age / p.life * 1.5), 0, 7); ctx.fill(); }
      else if (p.kind === "shard") { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.r, -p.r, p.r * 2, p.r * 2); ctx.restore(); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    for (const r of rockets) { ctx.fillStyle = r.color; ctx.beginPath(); ctx.arc(r.x, r.y, 2.5, 0, 7); ctx.fill(); }
    for (const f of floats) {
      const a = Math.max(0, 1 - f.age / f.life);
      ctx.globalAlpha = a; ctx.fillStyle = f.color;
      ctx.font = "800 " + f.size + "px system-ui,sans-serif"; ctx.textAlign = "center";
      ctx.lineWidth = 3; ctx.strokeStyle = "rgba(20,8,20,0.7)";
      ctx.strokeText(f.text, f.x, f.y - f.age * 0.04); ctx.fillText(f.text, f.x, f.y - f.age * 0.04);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- Hạt và pháo hoa ----------
  function add(p) { if (particles.length >= MAX_PARTICLES) particles.shift(); particles.push(p); }
  function spark(x, y, color, power) {
    const a = Math.random() * 7, v = (0.03 + Math.random() * 0.08) * (power || 1);
    add({ kind: "spark", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0.00012, r: 1.2 + Math.random(), color, age: 0, life: 300 + Math.random() * 250 });
  }
  function burst(x, y, color, count, power) {
    const k = reduceMotion ? Math.ceil(count / 3) : count;
    for (let i = 0; i < k; i++) {
      const a = Math.random() * 7, v = (0.06 + Math.random() * 0.2) * (power || 1);
      add({ kind: Math.random() < 0.4 ? "shard" : "spark", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.04, g: 0.0004, r: 1.5 + Math.random() * 2.2, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.02, color, age: 0, life: 450 + Math.random() * 350 });
    }
  }
  function smoke(x, y) { add({ kind: "smoke", x, y, vx: (Math.random() - 0.5) * 0.02, vy: -0.03, g: 0, r: 8 + Math.random() * 8, color: "rgba(160,150,170,0.35)", age: 0, life: 1100 }); }
  function firework(x, y) {
    const pal = ["#ffd23f", "#e63946", "#ff9f1c", "#4cb1f0", "#c77dda", "#2bb37a", "#fff"];
    rockets.push({ x, y: H + 10, ty: y, vx: (x - W / 2) * 0.0004, color: pal[Math.floor(Math.random() * pal.length)] });
  }
  function floatText(text, x, y, color, size) { floats.push({ text, x, y, color: color || "#fff8e6", size: size || 16, age: 0, life: 900 }); }

  function updateFx(dt) {
    for (const p of particles) { p.age += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.vr) p.rot += p.vr * dt; }
    particles = particles.filter(p => p.age < p.life);
    for (const f of floats) f.age += dt;
    floats = floats.filter(f => f.age < f.life);
    for (const r of rockets) {
      r.y -= dt * 0.55; r.x += r.vx * dt;
      if (Math.random() < 0.7) add({ kind: "spark", x: r.x, y: r.y, vx: 0, vy: 0.02, g: 0, r: 1.2, color: "#ffe9b0", age: 0, life: 250 });
      if (r.y <= r.ty) { r.done = true; burst(r.x, r.y, r.color, 46, 1.1); if (Math.random() < 0.5) burst(r.x, r.y, "#fff8e6", 12, 0.6); sfx.boom(); }
    }
    rockets = rockets.filter(r => !r.done);
    shake *= Math.pow(0.9, dt / 16);
    flash *= Math.pow(0.9, dt / 16);
    if (wiggle.t > 0) wiggle.t = Math.max(0, wiggle.t - dt / 400);
    for (const s of shots) {
      s.t += dt;
      if (s.t >= s.dur && !s.done) {
        s.done = true;
        vis[s.cell] = -1;
        burst(s.to.x, s.to.y, s.fill, 14, 0.8);
        spark(s.to.x, s.to.y, "#fff8e6", 1.5);
      }
    }
    shots = shots.filter(s => !s.done);
    for (const f of flyers) f.t += dt;
    flyers = flyers.filter(f => f.t < f.dur);
  }
  function ease(k) { return 1 - Math.pow(1 - k, 3); }

  // ---------- Luồng ván chơi ----------
  function startLevel(i) {
    levelIndex = i;
    state = L.newLevel(i, runSeed + i * 101, hearts);
    dudThisLevel = false;
    vis = state.grid.slice();
    exposedSet = L.exposed(state.grid, state.n);
    stepMs = Math.max(36, Math.min(70, 1900 / (4 * state.n)));
    shots = []; flyers = []; acc = 0; lostTube = null; warned = false;
    layout();
    setMode("play");
    updateHud();
    const pic = PICTURES[i % PICTURES.length];
    toast("Bức " + (i + 1) + " · " + pic.name);
  }

  function newRun() {
    runSeed = Math.floor(Math.random() * 1e9);
    runScore = 0;
    hearts = L.HEARTS;
    startLevel(0);
  }

  function setMode(m) {
    mode = m; modeTime = 0;
    ["title", "clear", "over"].forEach(id => { $(id).hidden = m !== id; });
  }

  function totalScore() { return runScore + (state ? state.score : 0); }

  function updateHud() {
    $("score").textContent = totalScore().toLocaleString("vi-VN");
    $("best").textContent = best.toLocaleString("vi-VN");
    const hv = state ? state.hearts : hearts;
    $("hearts").innerHTML = Array.from({ length: L.HEARTS }, (_, k) => '<i class="' + (k < hv ? "on" : "") + '"></i>').join("");
    $("hearts").setAttribute("aria-label", hv + " bao lì xì");
    if (state) $("level").textContent = "Bức " + (state.level + 1) + " · " + PICTURES[state.level % PICTURES.length].name;
  }

  function toast(text, danger) {
    const el = $("toast");
    el.textContent = text;
    el.className = "show" + (danger ? " danger" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.className = ""; }, 1500);
  }

  function handle(events) {
    for (const e of events) {
      if (e.type === "hit") {
        const from = railXY(e.slot, 0), to = cellXY(e.cell);
        shots.push({ from, to, cell: e.cell, fill: L.COLORS[e.color].fill, t: 0, dur: 110 });
        sfx.hit(e.combo);
        if (e.combo >= 3) floatText("x" + e.combo, to.x, to.y - 6, e.combo >= 6 ? "#ffd23f" : "#fff8e6", 13 + Math.min(e.combo, 10));
        if (e.combo >= 5) shake = Math.max(shake, Math.min(4, 1.5 + e.combo * 0.3));
      } else if (e.type === "empty") {
        const p = railXY(e.slot, 0);
        burst(p.x, p.y, "#ffd23f", 18, 0.9); sfx.empty();
      } else if (e.type === "park") {
        const from = slotXY(4 * state.n), to = stallXY(e.stall);
        flyers.push({ tube: e.tube, from, to, size: geo.sb * 0.82, t: 0, dur: 260 });
        sfx.park();
        const occ = state.stalls.filter(Boolean).length;
        const ns = state.stalls.length;
        if (occ === ns - 1 && !warned) { warned = true; toast("Sắp đầy sạp chờ!", true); sfx.warn(); }
        if (occ < ns - 1) warned = false;
      } else if (e.type === "dud") {
        const from = slotXY(4 * state.n), st = stackXY(e.stack, Math.min(1, state.stacks[e.stack].length - 1));
        for (let k = 0; k < 4; k++) smoke(from.x + k * 4, from.y);
        flyers.push({ tube: e.tube, from, to: { x: st.x, y: st.y }, size: geo.tb * 0.55, t: 0, dur: 420 });
        shake = Math.max(shake, 5);
        flash = 1;
        sfx.dud();
        const name = L.COLORS[e.tube.color].name;
        if (e.hearts > 0) toast(e.reason === "fuse" ? "Xịt! Ống " + name + " chạy hết 2 vòng vẫn còn " + e.tube.ammo + " viên" : "Xịt! Hết sạp chờ cho ống " + name, true);
        dudThisLevel = true;
      } else if (e.type === "fizzle") {
        const p = e.stall !== undefined ? stallXY(e.stall) : slotXY(0);
        burst(p.x, p.y, "#d6f179", 10, 0.6);
      } else if (e.type === "win") {
        winInfo = e;
        setMode("celebrate");
        sfx.win();
        shake = 5;
        const { gx, gy, side } = geo;
        for (let k = 0; k < (reduceMotion ? 3 : 7); k++) setTimeout(() => firework(gx + Math.random() * side, gy + Math.random() * side * 0.7), k * 180);
      } else if (e.type === "lose") {
        lostTube = e.tube;
        setMode("lose");
        sfx.lose();
        shake = 6;
        for (let i = 0; i < state.stalls.length; i++) { const p = stallXY(i); smoke(p.x, p.y); smoke(p.x + 6, p.y - 4); }
      }
    }
    if (events.length) { exposedSet = L.exposed(state.grid, state.n); updateHud(); }
  }

  function showClear() {
    const pic = PICTURES[state.level % PICTURES.length];
    runScore += state.score;
    state.score = 0;
    hearts = state.hearts;
    heartBonus = !dudThisLevel && hearts < L.HEARTS;
    if (heartBonus) { hearts++; sfx.heart(); }
    const w = winInfo, ns = state.stalls.length;
    $("clear-title").textContent = pic.name;
    $("clear-bonus").textContent = "Thưởng " + w.bonus + " điểm" + (w.emptyStalls === ns ? " · sạp trống trơn!" : " · " + w.emptyStalls + " sạp trống");
    $("clear-heart").textContent = heartBonus ? "Không xịt lần nào: thêm 1 bao lì xì!" : (!dudThisLevel ? "Không xịt lần nào!" : "");
    saveBest();
    updateHud();
    setMode("clear");
    $("next").focus();
  }

  function showOver() {
    const lost = state.lost, isNew = saveBest();
    const name = lost.color >= 0 ? L.COLORS[lost.color].name : "ngũ sắc";
    $("over-why").textContent = lost.reason === "fuse"
      ? "Ống pháo " + name + " chạy hết 2 vòng mà vẫn còn " + lost.ammo + " viên. Thử bắn ống có số xanh: số xanh nghĩa là đủ ô lộ ra để bắn hết."
      : "Ống pháo " + name + " còn " + lost.ammo + " viên mà sạp chờ đã đầy. Chạm ống trên sạp để giải phóng chỗ.";
    $("over-score").textContent = totalScore().toLocaleString("vi-VN");
    $("over-level").textContent = state.level ? "Bạn đã mở " + state.level + " bức tranh." : "Chưa mở được bức nào, thử lại nhé.";
    $("over-best").textContent = isNew ? "Kỷ lục mới!" : "Kỷ lục: " + best.toLocaleString("vi-VN");
    $("over-best").className = isNew ? "record" : "";
    setMode("over");
    $("again").focus();
  }

  function readBest() { try { return +localStorage.getItem(BEST_KEY) || 0; } catch (e) { return 0; } }
  function saveBest() {
    const s = totalScore();
    if (s > best) { best = s; try { localStorage.setItem(BEST_KEY, String(s)); } catch (e) { /* bỏ qua */ } updateHud(); return true; }
    return false;
  }

  // ---------- Thao tác ----------
  function pick(x, y) {
    for (let i = 0; i < L.STACKS; i++) {
      if (!state.stacks[i].length) continue;
      const p = stackXY(i, 0);
      if (Math.abs(x - p.x) < Math.max(28, geo.colW * 0.45) && y > p.y - p.size * 0.75 && y < p.y + p.size * 0.6) return { stack: i };
    }
    for (let i = 0; i < state.stalls.length; i++) {
      if (!state.stalls[i]) continue;
      const p = stallXY(i);
      if (Math.abs(x - p.x) < geo.sb / 2 + 4 && Math.abs(y - p.y) < geo.sb / 2 + 6) return { stall: i };
    }
    return null;
  }

  function tryLaunch(from) {
    if (mode !== "play") return;
    const key = from.stack !== undefined ? "stack" + from.stack : "stall" + from.stall;
    const src = from.stack !== undefined ? stackXY(from.stack, 0) : stallXY(from.stall);
    const tube = from.stack !== undefined ? state.stacks[from.stack][0] : state.stalls[from.stall];
    if (L.railFull(state)) { wiggle = { key, t: 1 }; sfx.deny(); toast("Dây đèn đã đủ " + L.RAIL_MAX + " ống, chờ một chút"); return; }
    if (!L.launch(state, from)) return;
    flyers.push({ tube, from: { x: src.x, y: src.y }, to: slotXY(Math.max(-1, tube.pos)), size: geo.ring * 0.95, t: 0, dur: 220 });
    sfx.launch();
    burst(src.x, src.y - 10, "#ffe9b0", 8, 0.5);
    exposedSet = L.exposed(state.grid, state.n);
  }

  canvas.addEventListener("pointerdown", ev => {
    audio();
    if (ac && ac.state === "suspended") ac.resume();
    if (!state || mode !== "play") return;
    const r = canvas.getBoundingClientRect();
    const from = pick(ev.clientX - r.left, ev.clientY - r.top);
    if (from) { ev.preventDefault(); tryLaunch(from); }
  });

  // Bàn phím: 1–3 bắn từ chồng, Q W E R T bắn từ sạp.
  window.addEventListener("keydown", ev => {
    if (mode !== "play" || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const k = ev.key.toLowerCase();
    if (k >= "1" && k <= "3") { audio(); const i = +k - 1; if (state.stacks[i].length) tryLaunch({ stack: i }); }
    const si = "qwert".slice(0, state.stalls.length).indexOf(k);
    if (si >= 0 && k.length === 1) { audio(); if (state.stalls[si]) tryLaunch({ stall: si }); }
  });

  $("start").addEventListener("click", () => { audio(); newRun(); });
  $("again").addEventListener("click", () => { audio(); newRun(); });
  $("next").addEventListener("click", () => { audio(); startLevel(levelIndex + 1); });
  $("card").addEventListener("click", saveCard);
  $("mute").addEventListener("click", () => {
    muted = !muted;
    if (muted && ac) { ac.close(); ac = null; } else if (!muted) audio();
    $("mute").textContent = muted ? "Bật tiếng" : "Tắt tiếng";
    $("mute").setAttribute("aria-pressed", String(muted));
  });

  // Thiệp Tết: ảnh bức tranh vừa mở kèm điểm, để lưu hoặc gửi bạn bè.
  function saveCard() {
    const pic = PICTURES[levelIndex % PICTURES.length];
    const c = document.createElement("canvas"); c.width = 720; c.height = 960;
    const g = c.getContext("2d");
    const bg = g.createLinearGradient(0, 0, 0, 960); bg.addColorStop(0, "#8f1d21"); bg.addColorStop(1, "#4a0d12");
    g.fillStyle = bg; g.fillRect(0, 0, 720, 960);
    g.strokeStyle = "#f2c14e"; g.lineWidth = 6; g.strokeRect(24, 24, 672, 912);
    const art = renderPicture(pic, 520);
    g.drawImage(art, 100, 170, 520, 520);
    g.fillStyle = "#ffd23f"; g.textAlign = "center";
    g.font = "800 54px system-ui,sans-serif"; g.fillText("Chúc Mừng Năm Mới", 360, 110);
    g.font = "600 30px system-ui,sans-serif"; g.fillStyle = "#fff3d6"; g.fillText("Xuân Đinh Mùi 2027", 360, 150);
    g.font = "700 34px system-ui,sans-serif"; g.fillText(pic.name + " · " + totalScore().toLocaleString("vi-VN") + " điểm", 360, 760);
    g.font = "500 24px system-ui,sans-serif"; g.fillStyle = "#f2c14e"; g.fillText("Pháo Hoa Đinh Mùi · Dotgame", 360, 880);
    const a = document.createElement("a");
    a.download = "thiep-tet-dinh-mui.png";
    a.href = c.toDataURL("image/png");
    document.body.appendChild(a); a.click(); a.remove();
  }

  // ---------- Vòng lặp ----------
  function frame(t) {
    const dt = Math.min(50, last ? t - last : 16);
    last = t;
    modeTime += dt;
    if (mode === "play" && state) {
      acc += dt;
      while (acc >= stepMs && mode === "play") { acc -= stepMs; handle(L.step(state)); }
    } else if (mode === "celebrate" && modeTime > 1900 && !shots.length) {
      showClear();
    } else if (mode === "lose") {
      if (Math.random() < 0.2) { const p = stallXY(Math.floor(Math.random() * state.stalls.length)); smoke(p.x, p.y); }
      if (modeTime > 1300) showOver();
    }
    if ((mode === "title" || mode === "clear") && Math.random() < (reduceMotion ? 0.004 : 0.02)) firework(W * (0.15 + Math.random() * 0.7), H * (0.12 + Math.random() * 0.35));
    updateFx(dt);
    draw(t);
    requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resize);
  resize();
  updateHud();
  setMode("title");
  for (let k = 0; k < 3; k++) setTimeout(() => firework(W * (0.25 + k * 0.25), H * 0.25), 200 + k * 350);
  requestAnimationFrame(frame);
})();
