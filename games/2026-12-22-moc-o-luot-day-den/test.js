"use strict";
// Kiểm thử luật chơi Móc Ô Lướt Dây Đèn: node test.js
const assert = require("node:assert/strict");
const G = require("./game.js");

const F = 1 / 60;
const near = (a, b, e, msg) => assert.ok(Math.abs(a - b) <= (e || 1e-9), (msg || "") + ` (${a} ≠ ${b})`);
function hold(s, sec, h) { const ev = []; for (let t = 0; t < sec - 1e-9 && s.mode !== "over"; t += F) ev.push(...G.step(s, F, h)); return ev; }
// Đặt người chơi đang bay tại (x, y) với vận tốc cho trước, các dây tự chọn.
function rig(wires, o) {
  const s = G.newGame(1);
  s.wires = wires.slice();
  s.cur = wires[0];
  Object.assign(s, { mode: "fly", x: 0, y: 0, vx: 0, vy: 0, lastWireId: -1, pending: "normal" }, o || {});
  s.gen.nextId = 5000;
  return s;
}
function genTo(seed, metres) {
  const s = G.newGame(seed);
  while (G.metresAt(s, s.wires[s.wires.length - 1].x0) < metres) G.genNext(s);
  return s;
}

// 1. Độ dốc khớp với đạo hàm số, dây đi qua hai đầu neo.
{
  const w = G.makeWire(1, 100, 250, 320, 290, 60);
  near(G.wireY(w, 100), 250); near(G.wireY(w, 320), 290);
  for (const t of [0, 0.1, 0.33, 0.5, 0.77, 0.99]) {
    const x = 100 + t * 220, h = 1e-4;
    near(G.wireSlope(w, x), (G.wireY(w, x + h) - G.wireY(w, x - h)) / (2 * h), 1e-6, "độ dốc ở t=" + t);
  }
  const lowest = Math.max(...Array.from({ length: 2001 }, (_, i) => G.wireY(w, 100 + 220 * i / 2000)));
  near(w.lowY, lowest, 1e-3, "điểm thấp nhất được tính đúng");
  const n = G.nearestOnWire(w, 210, 200);
  let best = Infinity;
  for (let i = 0; i <= 20000; i++) { const x = 100 + 220 * i / 20000; best = Math.min(best, Math.hypot(x - 210, G.wireY(w, x) - 200)); }
  near(n.d, best, 0.05, "điểm gần nhất trên dây");
}

// 2. Sàn và trần tốc độ, không bao giờ trượt lùi.
{
  const up = G.makeWire(1, 0, 400, 200, 200, 10);      // dốc lên rất gắt
  const st = { x: 5, v: G.VMIN };
  let lastX = st.x;
  for (let i = 0; i < 200 && st.x < 195; i++) {
    G.slideStep(up, st, G.DT);
    assert.ok(st.v >= G.VMIN && st.x > lastX, "lên dốc vẫn đi tới, không dưới sàn");
    lastX = st.x;
  }
  const down = G.makeWire(2, 0, 200, 220, 440, 80, "icy");
  const st2 = { x: 1, v: 700 };
  let top = 0;
  for (let i = 0; i < 200 && st2.x < 200; i++) { G.slideStep(down, st2, G.DT); assert.ok(st2.v <= G.VMAX); top = Math.max(top, st2.v); }
  near(top, G.VMAX, 1e-9, "dây băng dốc xuống chạm trần");
  // dây băng không ma sát nên nhanh hơn dây thường cùng hình dạng
  const a = G.makeWire(3, 0, 300, 220, 300, 55), b = G.makeWire(4, 0, 300, 220, 300, 55, "icy");
  const sa = { x: 20, v: 400 }, sb = { x: 20, v: 400 };
  for (let i = 0; i < 40; i++) { G.slideStep(a, sa, G.DT); G.slideStep(b, sb, G.DT); }
  assert.ok(sb.v > sa.v && sb.x > sa.x, "dây băng trơn hơn");
}

// 3. Giữ mãi thì luôn đâm cột trước khi tới cuối dây, không bao giờ đứng yên; rồi rơi và thua.
// Dây đầu ván có tay đỡ: giữ quá điểm cuối còn tới dây sau thì bé tự buông, giữ tiếp thì móc dây 2 rồi đâm cột ở đó.
{
  for (const seed of [1, 2, 3, 4, 5]) {
    const s = G.newGame(seed);
    assert.equal(s.mode, "ready");
    hold(s, 0.5, false);
    assert.equal(s.mode, "ready", "chưa chạm thì bé treo yên");
    near(s.x, s.wires[0].x0 + G.START_T * s.wires[0].L);
    const ev = hold(s, 5, true);
    const rel = ev.find((e) => e.type === "release");
    assert.ok(rel && rel.auto && rel.wire === s.wires.find((w) => w.id === 0), "dây đầu: giữ quá thì bé tự buông");
    assert.ok(ev.some((e) => e.type === "grab"), "vẫn giữ nên móc luôn dây 2");
    const b = ev.find((e) => e.type === "bonk");
    assert.ok(b, "giữ mãi thì đâm cột");
    assert.notEqual(b.wire.id, 0, "đâm cột ở dây sau dây đầu");
    assert.ok(b.x >= b.wire.x0 + G.BONK_T * b.wire.L - 1e-9 && b.x < b.wire.x1, "đâm cột ở 98% dây");
    assert.equal(s.mode, "over");
    assert.equal(s.death.reason, "bonk");
    assert.ok(s.t < 4, "đâm cột nhanh, không kẹt");
    assert.match(G.tipFor(s), /cột/);
    assert.equal(G.REASONS[s.death.reason], "Đâm cột rồi rơi");
    const t = s.t;
    hold(s, 1, true);
    assert.equal(s.t, t, "thua rồi thì đứng yên");
  }
}

// 4. Cú hất Bay Đẹp chỉ có ở t ∈ [0,80; 0,90), có khoảng đệm 8% dây trước cột (0,98).
{
  const w = G.makeWire(1, 0, 300, 200, 300, 50);
  const sp = (t) => { const v = G.releaseVel(w, t * 200, 400, true); return Math.hypot(v.vx, v.vy); };
  near(sp(0.79), 400 + G.BOOST, 1e-6, "ngoài vùng: chỉ có cú hất thường");
  near(sp(0.80), (400 + G.BOOST) * G.PERFECT_KICK, 1e-6, "đầu vùng có cú hất Bay Đẹp");
  near(sp(0.89), (400 + G.BOOST) * G.PERFECT_KICK, 1e-6);
  near(sp(0.90), 400 + G.BOOST, 1e-6, "hết vùng: khoảng đệm trước cột, không có cú hất");
  assert.ok(G.BONK_T - G.ZONE1 >= 0.08 - 1e-9, "vùng vàng không sát cột");
  const fast = G.releaseVel(w, 0.85 * 200, 780, true);
  near(Math.hypot(fast.vx, fast.vy), G.VMAX, 1e-6, "tốc độ buông không vượt trần");
  assert.equal(G.inZone(0.80), true); assert.equal(G.inZone(0.90), false); assert.equal(G.inZone(0.799), false);
}

// 5. Móc dây: chọn dây gần nhất, không móc lại dây vừa rời, không móc đoạn cuối dây.
{
  const A = G.makeWire(101, 0, 300, 200, 300, 40), B = G.makeWire(102, 150, 340, 350, 340, 40);
  const s = rig([A, B], { x: 170, y: 320 });
  // điểm (170, 320): cách A khoảng (gần cuối dây A, t = 0,85) và cách B
  const g = G.findGrab(s, 170, 345, 52);
  assert.equal(g.w, B, "dây gần hơn được chọn");
  s.lastWireId = 102;
  const g2 = G.findGrab(s, 170, 345, 52);
  assert.ok(!g2 || g2.w !== B, "không móc lại dây vừa rời");
  // t > 0,9 thì coi như ngoài tầm
  const C = G.makeWire(103, 0, 300, 200, 300, 0);
  const s3 = rig([C], { x: 190, y: 300 });
  assert.equal(G.findGrab(s3, 190, 300, 52), null, "không móc ở t = 0,95");
  assert.ok(G.findGrab(s3, 175, 300, 52), "móc được ở t = 0,875");
  // bằng nhau thì lấy dây bên phải
  const D = G.makeWire(104, 0, 300, 100, 300, 0), E = G.makeWire(105, 120, 300, 220, 300, 0);
  const s4 = rig([D, E]);
  assert.equal(G.findGrab(s4, 110, 300, 52).w, E, "hoà khoảng cách thì chọn dây bên phải");
  // ngoài tầm móc thì không móc; giữ trên không không bị phạt, móc ngay khi dây vào tầm
  const s5 = rig([B], { x: 160, y: 200, vx: 200, vy: 0, cur: A });
  assert.equal(G.findGrab(s5), null);
  let gr = null;
  for (let i = 0; i < 60 && !gr; i++) gr = G.step(s5, F, true).find((e) => e.type === "grab");
  assert.ok(gr && gr.wire === B, "giơ ô sẵn thì móc ngay khi dây vào tầm");
  assert.equal(s5.mode, "slide");
  assert.ok(s5.v >= G.VMIN && s5.v <= G.VMAX);
  // tầm móc thu hẹp theo quãng đường
  near(G.grabR(0), 52); near(G.grabR(500), 46); near(G.grabR(1000), 40); near(G.grabR(5000), 40);
}

// 6. Điểm: Bay Đẹp = buông trong vùng rồi móc được dây; +2 × hệ số, nhân tới x5; buông ngoài vùng hay đâm cột về x1; dây đứt giữ nguyên.
{
  const W = () => G.makeWire(201, 100, 300, 300, 300, 40);
  const grabWith = (pending, mult) => {
    const s = rig([W()], { x: 150, y: G.wireY(W(), 150) - 5, vx: 300, vy: 0, pending, mult });
    const e = G.step(s, F, true).find((q) => q.type === "grab");
    assert.ok(e, "móc được");
    return { s, e };
  };
  let r = grabWith("zone", 1);
  assert.equal(r.e.bayDep, true); assert.equal(r.e.points, 2); assert.equal(r.s.mult, 2); assert.equal(r.s.bonus, 2);
  r = grabWith("zone", 3); assert.equal(r.e.points, 6); assert.equal(r.s.mult, 4);
  r = grabWith("zone", 5); assert.equal(r.e.points, 10); assert.equal(r.s.mult, 5, "nhân tối đa x5");
  r = grabWith("normal", 4); assert.equal(r.e.bayDep, false); assert.equal(r.s.mult, 1, "buông ngoài vùng về x1");
  r = grabWith("snap", 4); assert.equal(r.s.mult, 4, "dây đứt giữ nguyên hệ số");
  // Đâm cột thì về x1 ngay.
  const s = G.newGame(3);
  s.assistLeft = 0;
  s.mult = 4;
  hold(s, 3, true);
  assert.equal(s.death.reason, "bonk");
  assert.equal(s.mult, 1);
  // Bay Đẹp không tính nếu không móc được dây: buông trong vùng rồi rơi.
  const s2 = G.newGame(4);
  G.step(s2, F, true);
  while (s2.mode === "slide" && !G.inZone(G.wireT(s2.cur, s2.x))) G.step(s2, F, true);
  const rel = G.step(s2, F, false).find((e) => e.type === "release");
  assert.ok(rel && rel.zone, "buông trong vùng");
  hold(s2, 5, false);
  assert.equal(s2.mode, "over"); assert.equal(s2.stats.bayDep, 0); assert.equal(s2.bonus, 0);
  assert.equal(s2.death.held, false);
  assert.match(G.tipFor(s2), /chạm giữ lại/);
  // điểm = mét + thưởng, mét = (x xa nhất − x xuất phát) / 40
  assert.equal(s2.metres, Math.floor((s2.maxX - s2.startX) / 40));
  assert.equal(s2.score, s2.metres + s2.bonus);
}

// 7. Dây sờn đứt sau 0,9 giây bám, giữ vận tốc (không có cú hất), hệ số giữ nguyên.
{
  const fw = G.makeWire(301, 0, 300, 600, 300, 20, "fray");
  const s = rig([fw], { mode: "slide", cur: fw, x: 10, y: G.wireY(fw, 10), v: 300, grabT: 0, mult: 3, pending: "on" });
  let ev = [], t = 0;
  while (!ev.some((e) => e.type === "snap") && t < 2) { ev.push(...G.step(s, F, true)); t += F; }
  const sn = ev.find((e) => e.type === "snap");
  assert.ok(sn, "dây sờn đứt");
  near(t, G.FRAY_T, F + 1e-9, "đứt đúng 0,9 giây");
  assert.equal(fw.snapped, true); assert.equal(fw.dead, true);
  near(sn.speed, sn.v, 1e-9, "giữ vận tốc, không có cú hất");
  assert.equal(s.mult, 3);
  assert.equal(G.findGrab(s, s.x, s.y + 1, 52), null, "dây đứt không móc lại được");
  hold(s, 3, false);
  assert.equal(s.death.reason, "snap");
  assert.match(G.tipFor(s), /sờn/);
}

// 8. Bước vật lý cố định: mỗi khung 1/60 giây chạy đúng 2 bước 1/120.
{
  const s = G.newGame(9);
  G.step(s, F, true);
  near(s.t, 2 * G.DT, 1e-12);
  for (let i = 0; i < 59; i++) G.step(s, F, true);
  near(s.t, 1, 1e-9, "60 khung = 1 giây");
}

// 9. Độ khó tăng dần theo mét, có sàn; làm quen ở 60 m đầu.
{
  const p0 = G.params(0), p1 = G.params(200), p2 = G.params(600), p3 = G.params(1200);
  assert.ok(p0.gap[1] < p1.gap[1] && p1.gap[1] < p2.gap[1] && p2.gap[1] < p3.gap[1], "khe rộng dần");
  assert.ok(p0.dy[0] > 0, "làm quen: dây sau luôn thấp hơn");
  assert.ok(p3.dy[0] < p1.dy[0], "về sau có dây cao hơn");
  assert.equal(p0.tutorial, true); assert.equal(G.params(61).tutorial, false);
  assert.equal(G.params(240).icy, 0); assert.ok(G.params(260).icy > 0.149);
  near(G.params(1000).icy, 0.30); near(G.params(5000).icy, 0.30);
  assert.equal(G.params(440).fray, 0); near(G.params(1200).fray, 0.25);
  near(G.needWindow(0), 0.22); near(G.needWindow(600), 0.16); near(G.needWindow(1200), 0.10); near(G.needWindow(9000), 0.10);
  near(G.params(5000).gap[1], 190);
}

// 10. Dây dự phòng luôn qua kiểm tra, dù dây trước là loại nào.
{
  const r = G.rng(77);
  let n = 0;
  for (let i = 0; i < 600; i++) {
    const row = G.ROWS[i % G.ROWS.length];
    const pick = (a) => a[0] + (a[1] - a[0]) * r();
    const L = pick(row.L), sag = pick(row.sag);
    const y0 = 200 + r() * 240, y1 = Math.max(200, Math.min(440, y0 + (r() * 2 - 1) * 30));
    const type = ["plain", "icy", "fray"][i % 3];
    const prev = G.makeWire(1, 0, y0, L, y1, sag, type);
    const fake = { wires: [prev], startX: 0, gen: { nextId: 2 } };
    const fb = G.fallbackWire(fake, prev, true);
    assert.ok(G.pairOK(prev, fb, G.needWindow(0), 0), "dây dự phòng qua kiểm tra sau dây " + JSON.stringify({ L, sag, y0, y1, type }));
    n++;
  }
  assert.equal(n, 600);
}

// 11. 200 ván × 2000 m: mọi cặp dây đều qua kiểm tra cửa sổ buông tay, hiểm hoạ đúng luật.
{
  let pairs = 0, fallbacks = 0, icy = 0, fray = 0;
  const t0 = Date.now();
  for (let seed = 1; seed <= 200; seed++) {
    const s = genTo(seed, 2000);
    const ws = s.wires;
    assert.ok(G.metresAt(s, ws[ws.length - 1].x0) >= 2000);
    let seenIcy = false, seenFray = false;
    for (let i = 1; i < ws.length; i++) {
      const a = ws[i - 1], b = ws[i];
      const d = G.metresAt(s, b.x1);
      const need = a.first || b.first ? G.needWindow(0) : G.needWindow(d);
      assert.ok(G.pairOK(a, b, need, d), `ván ${seed}, dây ${i} (${Math.round(d)} m) phải qua kiểm tra`);
      assert.ok(b.y0 >= G.ANCHOR_MIN && b.y0 <= G.ANCHOR_MAX && b.y1 >= G.ANCHOR_MIN && b.y1 <= G.ANCHOR_MAX, "đầu neo trong dải giữa");
      assert.ok(b.x0 > a.x1, "dây sau nằm bên phải dây trước");
      assert.ok(["plain", "icy", "fray"].includes(b.type), "mỗi dây chỉ một loại: không vừa băng vừa sờn");
      const dm = G.metresAt(s, a.x1);
      if (b.type === "icy") { assert.ok(dm >= 250, "dây băng từ 250 m"); icy++; }
      if (b.type === "fray") { assert.ok(dm >= 450, "dây sờn từ 450 m"); fray++; }
      if (dm < 800 && a.type !== "plain") assert.equal(b.type, "plain", "trước 800 m không có hai dây hiểm liền nhau");
      if (b.type === "icy" && !seenIcy) { assert.equal(b.first, true, "dây băng đầu tiên có báo"); seenIcy = true; }
      else if (b.type === "fray" && !seenFray) { assert.equal(b.first, true, "dây sờn đầu tiên có báo"); seenFray = true; }
      else assert.equal(b.first, false);
      pairs++;
    }
    fallbacks += s.gen.fallbacks;
  }
  assert.ok(icy > 0 && fray > 0, "có cả dây băng và dây sờn");
  assert.ok(fallbacks / pairs < 0.08, "ít khi phải dùng dây dự phòng: " + (fallbacks / pairs).toFixed(3));
  console.log(`Bộ sinh: ${pairs} cặp dây ở 200 ván × 2000 m đều qua kiểm tra (${Date.now() - t0} ms), dự phòng ${(100 * fallbacks / pairs).toFixed(1)}%, băng ${icy}, sờn ${fray}.`);
  // cùng hạt giống thì cùng màn
  const a = genTo(42, 600).wires.map((w) => [w.x0, w.y0, w.L, w.sag, w.type].join()), b = genTo(42, 600).wires.map((w) => [w.x0, w.y0, w.L, w.sag, w.type].join());
  assert.deepEqual(a, b);
}

// 12. Người chơi máy.
function gauss(r) { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }
// kind: random (buông bừa), forever (giữ mãi), aim (buông giữa cửa sổ, lệch ngẫu nhiên sigma giây),
// greedy: như aim, nhưng nếu vùng Bay Đẹp đủ rộng so với độ lệch tay thì nhắm vào đó.
function bot(seed, kind, sigma, maxM, maxT) {
  const s = G.newGame(seed), r = G.rng(seed * 7 + 1);
  let plan = -1, frames = 0, t = 0;
  while (s.mode !== "over" && s.metres < maxM && t < maxT) {
    let h = true; // trên không thì luôn giơ ô sẵn
    if (s.mode === "slide") {
      if (plan < 0) {
        frames = 0;
        if (kind === "random") plan = Math.floor(r() * 55);
        else if (kind === "forever") plan = 1e9;
        else {
          const mh = s.cur.type === "fray" ? G.FRAY_T - 0.1 - s.grabT : undefined;
          const sc = G.scanRelease(s.cur, G.nextWire(s), s.v, G.wireT(s.cur, s.x), { R: G.curR(s) - 0.5, real: true, maxHold: mh, keep: kind === "greedy" });
          let target = sc.a >= 0 ? Math.floor((sc.a + sc.b) / 2) : 0;
          if (kind === "greedy") {
            let best = 0, ba = -1, run = 0, ra = 0;
            sc.samples.forEach((q, i) => { if (q.ok && q.zone) { if (!run) ra = i; run++; if (run > best) { best = run; ba = ra; } } else run = 0; });
            if (best >= 2 * Math.ceil(2.5 * sigma / F) + 1) target = ba + Math.floor(best / 2);
          }
          plan = Math.max(0, Math.round(target + (sigma ? gauss(r) * sigma / F : 0)));
        }
      }
      h = frames < plan; frames++;
    } else plan = -1;
    G.step(s, F, h); t += F;
  }
  return { m: s.metres, score: s.score, t, reason: s.death && s.death.reason, bayDep: s.stats.bayDep, over: s.mode === "over" };
}
{
  const N = 30;
  const avg = (kind, sigma, maxM, maxT, n) => {
    const out = { m: 0, score: 0, t: 0, bayDep: 0, alive: 0 };
    for (let seed = 1; seed <= (n || N); seed++) {
      const o = bot(seed, kind, sigma, maxM, maxT);
      out.m += o.m; out.score += o.score; out.t += o.t; out.bayDep += o.bayDep; if (!o.over) out.alive++;
    }
    for (const k of ["m", "score", "t", "bayDep"]) out[k] /= n || N;
    return out;
  };
  // giữ mãi: đâm cột
  for (let seed = 1; seed <= 10; seed++) assert.equal(bot(seed, "forever", 0, 2000, 60).reason, "bonk");
  // buông bừa: thua trong 15 giây
  const rnd = avg("random", 0, 2000, 120);
  assert.ok(rnd.t < 15, "buông bừa thua nhanh: " + rnd.t.toFixed(1) + " giây");
  // buông đúng giữa cửa sổ, không lệch: qua 2000 m ở mọi ván thử
  for (let seed = 1; seed <= 12; seed++) {
    const o = bot(seed, "aim", 0, 2000, 900);
    assert.equal(o.over, false, "ván " + seed + ": người chơi máy chuẩn phải qua 2000 m, dừng ở " + o.m + " m");
    assert.ok(o.m >= 2000);
  }
  const perfect = bot(3, "greedy", 0, 2000, 900);
  assert.equal(perfect.over, false, "nhắm vùng Bay Đẹp mà không lệch tay cũng qua 2000 m");
  assert.ok(perfect.bayDep > 50 && perfect.score > perfect.m + 200, "Bay Đẹp liên tục thì điểm thưởng lớn");
  // tay trung bình (lệch khoảng 40 mili giây) và tay giỏi (lệch khoảng 25 mili giây, biết lúc nào nên nhắm Bay Đẹp)
  const mid = avg("aim", 0.04, 2000, 900);
  const good = avg("greedy", 0.025, 2000, 900);
  assert.ok(rnd.m < mid.m && mid.m < good.m, `thứ tự quãng đường: bừa ${rnd.m} < trung bình ${mid.m} < giỏi ${good.m}`);
  assert.ok(rnd.score < mid.score && mid.score < good.score, "thứ tự điểm cũng vậy");
  assert.ok(mid.t > 10 && mid.t < 120, "tay trung bình chơi từ 10 giây tới 2 phút: " + mid.t.toFixed(0));
  console.log(`Người chơi máy (${N} ván): bấm bừa ${rnd.m.toFixed(0)} m, ${rnd.score.toFixed(0)} điểm, ${rnd.t.toFixed(1)} giây · ` +
    `tay trung bình ${mid.m.toFixed(0)} m, ${mid.score.toFixed(0)} điểm, ${mid.t.toFixed(0)} giây · ` +
    `tay giỏi ${good.m.toFixed(0)} m, ${good.score.toFixed(0)} điểm, ${good.t.toFixed(0)} giây, ${good.bayDep.toFixed(0)} lần Bay Đẹp (${good.alive} ván chạm mốc 2000 m).`);
}

// 13. Quỹ đạo gợi ý lúc làm quen, mẹo khi rơi.
{
  const s = G.newGame(5, { firstRun: true });
  assert.equal(s.tutorialM, G.FIRST_RUN_TUTORIAL_M);
  assert.equal(G.newGame(5).tutorialM, G.TUTORIAL_M);
  assert.equal(G.isTutorial(s), true);
  const p = G.previewPath(s, 40);
  assert.ok(p.pts.length > 3, "có chấm quỹ đạo");
  G.step(s, F, true);
  while (s.mode === "slide" && G.wireT(s.cur, s.x) < 0.8) G.step(s, F, true);
  const p2 = G.previewPath(s, 40);
  assert.ok(p2.hit && p2.hit.w === G.nextWire(s), "buông ở đoạn hất lên thì quỹ đạo gợi ý tới dây sau");
  // các mẹo đều có nội dung
  for (const death of [{ reason: "fall", held: true, release: { t: 0.3 }, where: "short" }, { reason: "fall", held: true, release: { t: 0.9 }, where: "short" },
    { reason: "fall", held: true, release: { t: 0.9 }, where: "long" }, { reason: "fall", held: true, release: { t: 0.9 }, where: "under" }]) {
    assert.ok(G.tipFor({ death }).length > 20);
  }
  assert.equal(G.tipFor({ death: null }), "");
}

// 14. Tay đỡ ở dây đầu ván (ván đầu tiên: 3 dây đầu), và báo sắp tới dây khi đang bay.
{
  assert.equal(G.newGame(1).assistLeft, G.ASSIST_WIRES);
  assert.equal(G.newGame(1, { firstRun: true }).assistLeft, G.FIRST_RUN_ASSIST_WIRES);
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    // Chạm nhẹ rồi nhấc tay ngay (thói quen chạm của người mới): bé chưa buông, trượt tới giữa đoạn còn tới được rồi mới buông.
    const s = G.newGame(seed);
    const ev = G.step(s, F, true);
    assert.ok(ev.some((e) => e.type === "start") && s.assist, "dây đầu có tay đỡ");
    const A = s.assist;
    const ev2 = hold(s, 3, false);
    assert.ok(ev2.some((e) => e.type === "wait"), "báo chờ đèn vàng");
    const rel = ev2.find((e) => e.type === "release");
    assert.ok(rel && !rel.auto, "bé buông");
    near(s.lastRelease.t, G.wireT(s.wires.find((w) => w.id === 0), A.xm), 1e-9, "buông đúng giữa đoạn còn tới");
    // Nếu giơ ô lại khi bay thì móc được dây 2: đoạn tay đỡ chọn là đoạn tới được thật.
    const s2 = G.newGame(seed);
    G.step(s2, F, true);
    let ev3 = hold(s2, 0.05, false), grabbed = false;
    for (let t = 0; t < 4 && s2.mode !== "over" && !grabbed; t += F) {
      const flying = s2.mode === "fly";
      grabbed = G.step(s2, F, flying).some((e) => e.type === "grab");
    }
    assert.ok(grabbed, "ván " + seed + ": giơ ô khi bay thì móc được dây 2");
    assert.equal(s2.assist, null, "hết tay đỡ ở dây 2 khi không phải ván đầu");
  }
  // Ván đầu: 3 dây đầu đều có tay đỡ, giữ mãi thì tự buông và móc tiếp, tới dây 4 mới đâm cột.
  const s = G.newGame(11, { firstRun: true });
  const ev = hold(s, 8, true);
  const autos = ev.filter((e) => e.type === "release" && e.auto).length;
  assert.equal(autos, G.FIRST_RUN_ASSIST_WIRES, "ván đầu: ba lần tự buông");
  assert.equal(s.death.reason, "bonk");
  assert.equal(s.mult, 1, "tự buông không tính Bay Đẹp");
  // Sau dây có tay đỡ thì nhấc tay sớm là buông thật.
  const s3 = G.newGame(12);
  s3.assistLeft = 0;
  G.step(s3, F, true);
  assert.equal(s3.assist, null);
  assert.ok(G.step(s3, F, false).some((e) => e.type === "release"), "không có tay đỡ: nhấc tay là buông");
  // catchSoon: đang bay tới dây thì báo trước, đã rơi dưới mọi dây thì không.
  const A = G.makeWire(401, 0, 300, 200, 300, 40), B = G.makeWire(402, 260, 300, 460, 300, 40);
  const r1 = rig([A, B], { x: 200, y: 260, vx: 400, vy: 0, lastWireId: 401 });
  assert.equal(G.findGrab(r1), null);
  assert.ok(G.catchSoon(r1, 0.2), "sắp vào tầm dây sau");
  const r2 = rig([A, B], { x: 200, y: 590, vx: 50, vy: 300, lastWireId: 401 });
  assert.equal(G.catchSoon(r2, 0.2), null);
}

console.log("Tất cả kiểm thử luật chơi đều qua.");
