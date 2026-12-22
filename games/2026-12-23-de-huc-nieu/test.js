"use strict";
// Kiểm thử luật chơi, vạch ngắm và độ khó: node test.js
const assert = require("node:assert/strict");
const { C, Game, rng, aimFrom, touchKind, potAt, fmt, dareLine, rankLine, nearMiss } = require("./game.js");
const DEG = Math.PI / 180, UP = -Math.PI / 2;
const t0 = Date.now();

// Sân trống: không niêu, không sinh thêm, đã qua ba cú tay đỡ và hết thời gian chờ.
function empty(o = {}) {
  const G = new Game(1);
  G.pots = []; G.spawnAt = 1e9; G.launches = C.ASSIST_N; G.hold = 0; G.t = 30;
  return Object.assign(G, o);
}
function run(G, sec, until) { for (let i = 0; i < sec / C.DT && !(until && until(G)); i++) G.step(C.DT); return G; }
const kinds = (G, type) => G.ev.filter((e) => e.type === type);
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, (m || "") + " " + a + " ≈ " + b);

// ---------- 1. Mở màn ----------
{
  const G = new Game(3);
  assert.equal(G.pots.length, 14, "mở màn: tam giác 6, hàng chéo 3, tam giác 5");
  const y0 = G.pots[0].y;
  run(G, 3.9);
  assert.equal(G.pots[0].y, y0, "niêu đứng yên chờ cú húc đầu");
  run(G, 0.5);
  assert.ok(G.pots[0].y > y0, "quá 4 giây thì niêu tự lăn");
  for (const d of [-20, -10, 0, 10, 20]) { // cú đầu quanh hướng thẳng lên luôn vỡ cả dây
    const H = new Game(3);
    H.launch(UP + d * DEG); run(H, 2.5);
    assert.ok(H.maxChain >= 3, "cú đầu lệch " + d + " độ phải vỡ từ 3 niêu, được " + H.maxChain);
  }
}

// ---------- 2. Điểm và chuỗi ----------
{
  const G = empty();
  G.inChain = true;
  let want = 0;
  for (let n = 1; n <= 15; n++) { G.brk(G.add("nieu", 40, 40)); want += 10 * Math.min(n, 12); assert.equal(G.score, want, "điểm gốc × n, n tối đa 12"); }
  assert.equal(kinds(G, "break").at(-1).n, 15, "số trên màn hình vẫn là số niêu vỡ thật");
  G.endChain(); want += 10 * 15 * 15; assert.equal(G.score, want, "chốt chuỗi 15 thưởng 10 × 15 × 15"); assert.equal(kinds(G, "chainend").at(-1).bonus, 2250);
  for (const [n, b] of [[4, 0], [5, 250], [8, 640]]) { const B = empty(); B.inChain = true; B.chain = n; B.endChain(); assert.equal(B.score, b, "thưởng chuỗi " + n); }
  assert.equal(G.maxChain, 15); assert.equal(G.chain, 0);
  G.inChain = true; G.brk(G.add("giay", 40, 40)); assert.equal(G.score, want + 30, "hết chuỗi thì đếm lại từ 1");
  // chuỗi kết thúc 0,7 giây sau cú vỡ cuối
  const H = empty();
  H.add("nieu", 180, 380); H.launch(UP); run(H, 6, (g) => g.broken === 1);
  assert.equal(H.inChain, true);
  run(H, 3, (g) => !g.inChain);
  assert.deepEqual(H.chains, [1]);
  // cú húc mới chốt chuỗi cũ
  const K = empty(); K.launch(UP); K.chain = 3; K.launch(0); assert.deepEqual(K.chains, [3]); assert.equal(K.chain, 0);
}

// ---------- 3. Chỉ một đời văng ----------
{
  const G = empty();
  const a = G.add("nieu", 180, 400), b = G.add("nieu", 194, 340), c = G.add("nieu", 200, 296);
  a.pierce = 0;
  G.launch(Math.atan2(400 - C.HOME_Y, 188 - 180) );
  let flew = new Set();
  run(G, 1.2, (g) => { for (const p of g.pots) if (p.armed > 0) flew.add(p.id); return false; });
  assert.ok(flew.has(a.id), "niêu dê húc trúng thì bay");
  const G2 = empty();
  const p = G2.add("nieu", 100, 200), q = G2.add("nieu", 100, 160), z = G2.add("nieu", 100, 120);
  G2.arm(p, 0, -1, 1, 1);
  run(G2, 0.3);
  assert.ok(q.dead && p.dead, "niêu bay chạm niêu đứng thì cả hai vỡ");
  assert.ok(!z.dead && z.armed <= 0, "niêu bị niêu bay trúng không bay tiếp");
  // hũ: niêu bay chạm thì nứt, chạm lần nữa thì vỡ
  const G3 = empty();
  const h = G3.add("hu", 100, 160);
  for (let i = 1; i <= 2; i++) { const n = G3.add("nieu", 100, 205); G3.arm(n, 0, -1, 1, 1); run(G3, 0.12); assert.equal(h.hp, 2 - i); assert.equal(h.armed, 0, "hũ bị niêu bay trúng chỉ nứt"); }
  assert.ok(h.dead);
}

// ---------- 4. Hũ, niêu giấy, lu ----------
{
  const G = empty();
  const h = G.add("hu", 180, 380);
  G.launch(UP); run(G, 0.3, () => h.armed > 0);
  assert.ok(h.armed > 0 && h.hp === 1, "dê húc hũ: hũ nứt và bay");
  run(G, 1.2); assert.ok(h.dead, "bay hết 0,9 giây thì vỡ"); assert.equal(G.score, 20);
  // lu: ba lần húc thường
  const L = empty();
  const lu = L.add("lu", 180, 250);
  for (let i = 1; i <= 3; i++) {
    lu.x = 180; lu.y = 250; Object.assign(L.goat, { x: 197, y: 400, state: "home" }); L.breath = 2;
    L.launch(UP); run(L, 0.4, () => lu.hp === 3 - i || lu.dead);
    assert.equal(lu.hp, 3 - i, "húc lệch tâm: mỗi lần 1 đòn"); assert.ok(L.goat.vy > 0 || L.goat.vx !== 0, "dê bật ra");
  }
  assert.ok(lu.dead); assert.equal(L.score, 60);
  const L2 = empty(); const lu2 = L2.add("lu", 180, 250); L2.launch(UP); run(L2, 0.5, () => lu2.hp < 3);
  assert.equal(lu2.hp, 1, "trúng tim lu tính 2 đòn");
  const L3 = empty({ frenzy: 5 }); const lu3 = L3.add("lu", 180, 250); L3.launch(UP); run(L3, 0.5, () => lu3.dead);
  assert.ok(lu3.dead, "Dê Hăng húc một phát vỡ lu");
  // niêu giấy nổ: vỡ niêu trong bán kính, không đụng niêu ngoài
  const B = empty();
  const g = B.add("giay", 180, 200), inn = B.add("nieu", 180 + 84, 200), out = B.add("nieu", 180, 200 - 84 - 16 - 4), hh = B.add("hu", 130, 200);
  B.inChain = true; B.brk(g); assert.ok(!inn.dead, "nổ lan có độ trễ");
  run(B, 0.2);
  assert.ok(inn.dead && !out.dead); assert.equal(hh.hp, 1, "hũ trong vùng nổ bị nứt"); assert.ok(hh.armed > 0, "và bị hất bay");
}

// ---------- 5. Trúng tim ----------
{
  const G = empty();
  const p = G.add("nieu", 180, 400), v0 = () => Math.hypot(G.goat.vx, G.goat.vy);
  G.launch(UP); let before = 0; run(G, 0.3, () => { if (p.armed > 0) return true; before = v0(); return false; });
  assert.equal(kinds(G, "ram")[0].perfect, true);
  near(v0(), before, 20, "trúng tim: dê không mất đà"); near(p.vx, 0, 1); assert.ok(p.vy < -600, "niêu bay thẳng, nhanh hơn 25%"); assert.equal(p.pierce, 1);
  const H = empty(); const q = H.add("nieu", 200, 400); H.launch(UP); run(H, 0.3, () => q.armed > 0);
  assert.equal(kinds(H, "ram")[0].perfect, false); assert.ok(q.vx > 0, "húc lệch trái thì niêu văng sang phải"); assert.ok(Math.hypot(H.goat.vx, H.goat.vy) < 720);
}

// ---------- 6. Lọt rào ----------
{
  const G = empty({ launches: 0, hold: 0 });
  const p = G.add("nieu", 100, 543), q = G.add("nieu", 250, 300), r = G.add("nieu", 300, 542);
  run(G, 0.1, () => p.dead);
  assert.equal(G.bars, 4); const y = q.y;
  run(G, 0.25); near(q.y, y - 45 + G.speed() * 0.25, 1.5, "cả sân lùi 45");
  assert.ok(!r.dead, "0,9 giây sau đó không mất thêm nấc"); assert.equal(G.bars, 4);
  run(G, 1.2, () => r.dead); assert.ok(r.dead, "hết 0,9 giây thì lại mất nấc"); assert.equal(G.bars, 3);
  { const S = empty({ t: 120 }); S.cluster("nieu", "row", 5, 180, 542); S.cluster("nieu", "row", 5, 180, 498); run(S, 0.88); // đang được che: cả sân đứng lại, không dồn đống
    const live = S.pots.filter((v) => !v.dead); assert.equal(S.bars, 4); for (const v of live) for (const w of live) if (v.id < w.id) assert.ok(Math.hypot(v.x - w.x, v.y - w.y) > v.r + w.r, "niêu không đè lên nhau lúc chờ ở rào"); }
  const L = empty(); const lu = L.add("lu", 100, 527); run(L, 0.1, () => lu.dead); assert.equal(L.bars, 3, "lu lọt rào mất 2 nấc");
  const M = empty({ t: 10, bars: 1, launches: 3 }); M.add("nieu", 100, 544); run(M, 0.1); assert.equal(M.bars, 1, "trước giây 22 còn được tha"); assert.equal(M.over, false);
  const N = empty({ t: 10, bars: 1, launches: 2 }); N.add("nieu", 100, 544); run(N, 0.1); assert.equal(N.over, true, "chưa húc đủ 3 lần thì không tha");
  const O = empty({ t: 23, bars: 1, launches: 9 }); O.add("nieu", 100, 544); run(O, 0.1); assert.equal(O.over, true); assert.equal(kinds(O, "over").length, 1);
  assert.equal(O.request(UP), "over");
}

// ---------- 7. Dê Hăng, hơi, trả hơi, thêm nấc rào ----------
{
  const G = empty({ frenzyCount: 36 }); G.inChain = true;
  G.brk(G.add("nieu", 40, 40)); assert.equal(G.frenzy, 0);
  G.brk(G.add("nieu", 40, 40)); assert.equal(G.frenzy, 5, "đủ 38 niêu thì Dê Hăng"); assert.equal(G.goatR(), 31); assert.equal(G.frenzyGoal, 45, "lần sau cần 45");
  G.brk(G.add("nieu", 40, 40)); assert.equal(G.frenzyCount, 0, "đang hăng thì không tích thêm");
  near(G.rollSpeed(), G.speed() * 0.7, 1e-9);
  run(G, 5.1); assert.equal(G.frenzy, 0); assert.equal(kinds(G, "frenzyend").length, 1);

  const B = empty();
  assert.equal(B.request(UP), "ram"); assert.equal(B.request(UP), "ram"); assert.equal(B.breath, 0);
  assert.equal(B.request(0), "wait"); run(B, 0.65); assert.ok(B.pending); run(B, 0.1); assert.equal(B.pending, null, "nhớ 0,7 giây rồi quên"); assert.equal(B.launches, 5);
  run(B, 0.5); assert.equal(B.breath, 0); B.request(0); assert.ok(B.pending); run(B, 0.35); assert.equal(B.launches, 6, "vừa có hơi là húc cú đã nhớ"); assert.equal(B.breath, 0);
  run(B, 3.1); assert.equal(B.breath, 2, "1,5 giây hồi một hơi, tối đa 2"); run(B, 3); assert.equal(B.breath, 2);

  const R = empty({ breath: 0 }); R.inChain = true;
  for (let i = 0; i < 5; i++) R.brk(R.add("nieu", 40, 40)); assert.equal(R.breath, 0);
  R.brk(R.add("nieu", 40, 40)); assert.equal(R.breath, 1, "niêu thứ 6 trả lại một hơi");
  for (let i = 0; i < 6; i++) R.brk(R.add("nieu", 40, 40)); assert.equal(R.breath, 1, "mỗi cú húc chỉ trả một lần");
  R.bars = 3; R.endChain(); assert.equal(R.bars, 4, "chuỗi từ 7 thêm 1 nấc rào");
  R.bars = 3; R.inChain = true; R.chain = 6; R.endChain(); assert.equal(R.bars, 3); R.inChain = true; R.chain = 7; R.endChain(); assert.equal(R.bars, 4);
  R.bars = 5; R.inChain = true; R.chain = 9; R.endChain(); assert.equal(R.bars, 5, "rào không quá 5 nấc");
}

// ---------- 8. Dê ở trong sân, nhảy về rào, giữa đường húc tiếp được ----------
{
  const r = rng(9);
  for (let i = 0; i < 60; i++) {
    const G = empty(); G.launch(r() * 2 * Math.PI);
    run(G, 1.5, () => { assert.ok(G.goat.x >= 20 && G.goat.x <= 340 && G.goat.y >= 20 && G.goat.y <= 540); return false; });
    if (G.goat.state === "hop") { assert.equal(G.launch(0), true); assert.equal(G.goat.state, "ram"); }
    run(G, 4); assert.equal(G.goat.state, "home"); assert.equal(G.goat.y, C.HOME_Y);
  }
}

// ---------- 9. Ngón tay → hướng dê ----------
{
  const G = empty(), g = G.goat, up = (a, m) => near(a, UP, 1e-6, m), drag = { dragged: true };
  const p = G.add("nieu", 90, 200);
  const tap = aimFrom(G, 92, 203, 92, 203);
  { const H = empty(); const q = H.add("nieu", 90, 200); H.request({ sx: 95, sy: 205, x: 95, y: 205 }); run(H, 1, () => q.armed > 0 || q.dead); assert.equal(kinds(H, "ram")[0].perfect, true, "chạm vào niêu là húc trúng tim niêu đó, dù niêu đang lăn"); }
  near(tap, Math.atan2(200 - g.y, 90 - g.x), 0.05, "chạm niêu thì nhắm niêu");
  near(aimFrom(G, 300, 300, 250, 220, drag), Math.atan2(220 - g.y, 250 - g.x), 1e-9, "kéo trong sân: chạy tới ngón tay");
  up(aimFrom(G, 60, 600, 60, 500, drag), "vuốt lên từ dải dưới");
  up(aimFrom(G, 180, 600, 180, 635, drag), "kéo xuống kiểu ná thì đảo hướng");
  near(aimFrom(G, 180, 600, 230, 630, drag), Math.atan2(-30, -50), 1e-9);
  up(aimFrom(G, -90, 300, -90, 200, drag), "vuốt ngoài canvas cũng tính");
  up(aimFrom(G, 180, 505, 180, 430, drag), "vuốt từ mình dê");
  assert.equal(aimFrom(G, 60, 600, 65, 604, drag), null, "kéo ra rồi đưa về chỗ cũ là huỷ");
  assert.equal(aimFrom(G, 100, 300, 101, 300, drag), null, "trong sân cũng vậy");
  assert.equal(aimFrom(G, 90, 200, 92, 203, drag), null, "kể cả khi đặt tay trên niêu");
  assert.equal(aimFrom(G, 100, 300, g.x + 5, g.y - 5, drag), null, "kéo vào mình dê là huỷ");
  const l = aimFrom(G, 40, 610, 42, 611), r = aimFrom(G, 320, 610, 320, 610);
  assert.ok(Math.sin(l) < -0.8 && Math.cos(l) < 0 && Math.sin(r) < -0.8 && Math.cos(r) > 0, "chạm nhẹ dải dưới: chạy lên, nghiêng về phía chạm");
  // kéo ná vẫn đảo hướng khi dê đang nhảy về, và không lật giữa chừng lúc dê về tới rào
  for (const y of [470, 400, 250]) { g.y = y; g.state = "hop"; up(aimFrom(G, 180, 600, 180, 635, drag), "kéo ná lúc dê ở y = " + y); }
  { g.y = 300; const kind = touchKind(G, 180, 330), a = aimFrom(G, 180, 330, 150, 400, { dragged: true, kind }); g.y = C.HOME_Y; near(aimFrom(G, 180, 330, 150, 400, { dragged: true, kind }), a, 1e-9, "kiểu chạm chốt lúc đặt tay"); }
  g.y = C.HOME_Y; g.state = "home";
  assert.equal(touchKind(G, 100, 300).swipe, false); assert.equal(touchKind(G, 100, 500).swipe, true); assert.equal(touchKind(G, -5, 300).swipe, true);
  assert.equal(G.request({ sx: 60, sy: 600, x: 62, y: 600, dragged: true }), "cancel"); assert.equal(G.breath, 2, "huỷ không tốn hơi");
  assert.equal(p.dead, false);

  // chạm niêu sát rào: dê húc đúng niêu đó, dù chỗ chạm nằm trong dải vuốt
  for (const [x, y] of [[60, 481], [60, 500], [300, 520], [120, 530]]) for (const from of [C.HOME_Y, 380, 200]) {
    if (y > 500 && from < 300) continue; // xa quá, niêu kịp chạm rào trước
    const H = empty(); H.goat.y = from; if (from < C.HOME_Y) H.goat.state = "hop";
    const q = H.add("nieu", x, y), far = H.add("nieu", 180, 120);
    assert.equal(H.request({ sx: x + 3, sy: y - 2, x: x + 3, y: y - 2 }), "ram"); run(H, 0.8, () => H.goat.hit.size > 0 || q.dead);
    assert.ok(H.goat.hit.has(q.id) && !H.goat.hit.has(far.id), "chạm niêu ở (" + x + ", " + y + "), dê ở y = " + from + ": phải húc trúng");
  }
  // chạm niêu lúc hết hơi: vẫn nhớ đúng niêu đó dù niêu đã lăn khỏi chỗ chạm
  { const H = empty({ breath: 0, bt: C.BREATH_T - 0.6, t: 90 }), q = H.add("nieu", 90, 430); assert.equal(H.request({ sx: 90, sy: 430, x: 90, y: 430, pot: q.id }), "wait"); run(H, 1.2, () => H.goat.hit.size > 0); assert.ok(H.goat.hit.has(q.id), "cú đã nhớ đuổi theo niêu đã chạm"); assert.ok(q.y > 470 || q.dead || q.armed > 0); }

  // vuốt nhanh trong sân: theo hướng vuốt; giữ lâu: theo ngón tay; ở giữa thì xoay êm, không nhảy
  const E = empty(), e = E.goat, flick = Math.atan2(-130, 70), to = Math.atan2(300 - e.y, 130 - e.x);
  const at = (held, x = 130, y = 300) => aimFrom(E, 60, 430, x, y, { dragged: true, held, kind: touchKind(E, 60, 430) });
  near(at(0.05), flick, 1e-9, "vuốt nhanh lên phải thì chạy lên phải"); near(at(0.2), flick, 1e-9); near(at(0.33), to, 1e-9, "giữ thì ngắm ngón tay"); near(at(2), to, 1e-9);
  let jump = 0; for (let h = 0; h < 0.5; h += 0.016) jump = Math.max(jump, Math.abs(at(h + 0.016) - at(h)));
  assert.ok(jump < Math.abs(flick - to) * 0.3 && jump > 0, "đổi kiểu ngắm không giật");
  near(at(0.05, 78, 412), Math.atan2(412 - e.y, 78 - e.x), 1e-9, "nhích dưới 30 ô chưa phải là vuốt");
  let bad = 0; const rr = rng(5); e.y = 300; e.state = "hop";
  for (let i = 0; i < 3000; i++) { const x = rr() * 360, y = rr() * 480, a = rr() * 7, L = 30 + rr() * 90, k = touchKind(E, x, y), w = aimFrom(E, x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, { dragged: true, held: 0.1, kind: k }); if (Math.abs(Math.sin((w - a) / 2)) > 1e-6) bad++; }
  assert.equal(bad, 0, "3000 cú vuốt nhanh giữa sân đều đi đúng hướng vuốt");
}

// ---------- 10. Tay đỡ ----------
{
  const G = empty({ launches: 0 }); G.add("nieu", 180, 250);
  near(G.assist(UP + 15 * DEG), UP, 1e-9, "trong 20 độ thì xoay vào niêu"); near(G.assist(UP + 25 * DEG), UP + 25 * DEG, 1e-9);
  G.launches = 3; near(G.assist(UP + 15 * DEG), UP + 15 * DEG, 1e-9, "hết ba cú đầu thì thôi");
}

// ---------- 11. Vạch ngắm thật thà, niêu không chồng nhau ----------
{
  let shots = 0, same = 0, perf = 0, off5 = 0, overlap = 0;
  for (let s = 1; s <= 40; s++) {
    const G = new Game(s), r = rng(s + 999); let w = 0, pv = null, f = 0;
    while (!G.over && G.t < 110) {
      G.take(); G.step(C.DT); w += C.DT;
      if (++f % 60 === 0) for (const p of G.pots) for (const q of G.pots) if (p.id < q.id && p.armed <= 0 && q.armed <= 0 && Math.hypot(p.x - q.x, p.y - q.y) < p.r + q.r - 2) overlap++;
      const e = pv && G.ev.find((v) => v.type === "ram");
      if (e) {
        const p = pv.p; shots++;
        if (G.goat.hit.has(p.id) || p.k === "lu") {
          same++; if (e.perfect === pv.perfect) perf++;
          if (p.armed > 0) { const v = Math.hypot(p.vx, p.vy); if (Math.acos(Math.min(1, (p.vx * pv.dx + p.vy * pv.dy) / v)) > 5 * DEG) off5++; }
        }
        pv = null;
      }
      if (w > 0.9 && G.breath >= 1 && G.goat.state !== "ram" && !G.pots.some((p) => p.armed > 0 || p.pend)) {
        const a = G.assist(UP + (r() * 2 - 1) * 1.2), before = JSON.stringify(G.goat), P = G.preview(a);
        assert.equal(JSON.stringify(G.goat), before, "xem trước không làm đổi con dê");
        if (P.hit) { G.launch(a); pv = P.hit; w = 0; }
      }
    }
  }
  // mái bạt: niêu còn khuất thì không húc được, vạch cũng không chỉ vào; niêu bay lên tới bạt thì vỡ ở chỗ còn nhìn thấy
  { const G = empty(); const p = G.add("nieu", 180, C.AWNING_Y - 9); assert.equal(G.live(p), false); G.goat.y = 200; assert.equal(G.preview(UP).hit, null); assert.equal(potAt(G, 180, 5), null);
    const H = empty(); H.arm(H.add("nieu", 100, 120), 0, -1, 1, 1); H.arm(H.add("hu", 260, 120), 0, -1, 1, 1); run(H, 1); const b = kinds(H, "break"); assert.equal(b.length, 2); for (const v of b) assert.ok(v.y > 16 && v.y <= C.FLY_TOP, "vỡ trước mái bạt, y = " + v.y); }
  {
    let all = 0, hid = 0, top = 0, ok = 0;
    for (let s = 1; s <= 25; s++) { const G = new Game(s), r = rng(s); while (!G.over && G.t < 90) { G.step(C.DT); for (const e of G.take()) if (e.type === "break") { all++; if (e.y < 16) hid++; } if (G.breath >= 1 && G.goat.state !== "ram") G.launch(UP + (r() * 2 - 1)); } }
    for (let s = 1; s <= 120; s++) { // bắn từ giữa sân lên hàng niêu vừa ló ra khỏi bạt
      const G = empty(), r = rng(s); G.goat.y = 260; G.goat.state = "hop"; G.cluster("nieu", "row", 5, 180, 2 + r() * 26);
      const a = UP + (r() * 2 - 1) * 0.5, h = G.preview(a).hit; if (!h) continue;
      const q = h.p; top++; G.launch(a); run(G, 0.8, () => kinds(G, "ram").length > 0); if (G.goat.hit.has(q.id)) ok++;
    }
    console.log(`Mái bạt: ${(100 * hid / all).toFixed(1)}% niêu vỡ ở chỗ khuất; ngắm hàng niêu sát bạt đúng ${ok}/${top}`);
    assert.ok(hid / all < 0.1, "phần lớn niêu vỡ ở chỗ nhìn thấy"); assert.ok(top > 40 && ok / top >= 0.95, "vạch ngắm vẫn thật thà ở sát mái bạt");
  }
  console.log(`Vạch ngắm: ${shots} cú, đúng niêu ${(100 * same / shots).toFixed(1)}%, đúng trúng tim ${(100 * perf / shots).toFixed(1)}%, mũi tên lệch quá 5 độ ${(100 * off5 / shots).toFixed(1)}%, chồng nhau ${overlap}`);
  assert.ok(shots > 300 && same / shots >= 0.97 && perf / shots >= 0.94 && off5 / shots <= 0.06);
  assert.equal(overlap, 0, "niêu không bao giờ chồng lên nhau");
}

// ---------- 12. Câu chữ màn thua ----------
assert.equal(dareLine({ maxChain: 9, broken: 50 }), "Dê tao húc một phát vỡ 9 niêu. Mày mấy?");
assert.equal(dareLine({ maxChain: 3, broken: 12 }), "Dê tao húc 12 niêu rồi mới chịu nằm. Mày thử đi.");
assert.equal(dareLine({ maxChain: 0, broken: 0, launches: 0 }), "Dê tao chưa kịp húc đã khê. Mày thử đi.");
assert.equal(dareLine({ maxChain: 0, broken: 0, launches: 4 }), "Dê tao húc trượt sạch. Mày thử đi.");
assert.deepEqual([0, 990, 1230, 20000, 1234560].map(fmt), ["0", "990", "1.230", "20.000", "1.234.560"]);
{ const L = { frenzyGoal: 45, frenzyCount: 10, frenzies: 1, frenzy: 0, score: 7600 };
  assert.equal(nearMiss(L, 10000), "Còn 2.410 điểm nữa là phá kỷ lục."); assert.equal(nearMiss(L, 20000), "", "còn xa kỷ lục thì không nhắc"); assert.equal(nearMiss(L, 0), ""); assert.equal(nearMiss(L, 7000), "", "đã phá thì thôi");
  assert.equal(nearMiss(Object.assign({}, L, { frenzy: 2 }), 8000), "Còn 410 điểm nữa là phá kỷ lục."); }
assert.equal(new Set([0, 4, 8, 12].map(rankLine)).size, 4); assert.equal(rankLine(3), rankLine(0)); assert.equal(rankLine(11), rankLine(8));
assert.equal(nearMiss({ frenzyGoal: 45, frenzyCount: 38, frenzies: 1, frenzy: 0 }), "Còn 7 niêu nữa là Dê Hăng thêm lần nữa.");
assert.equal(nearMiss({ frenzyGoal: 38, frenzyCount: 38 - 12, frenzies: 0, frenzy: 0 }), "Còn 12 niêu nữa là Dê Hăng.");
assert.equal(nearMiss({ frenzyGoal: 45, frenzyCount: 10, frenzies: 1, frenzy: 0 }), "");

// ---------- 12b. Nắng đổi màu và mưa niêu ----------
for (let seed = 1; seed <= 60; seed++) {
  const G = new Game(seed); G.launches = 5; G.hold = 0; const ev = []; let last = -9;
  while (G.t < 140) {
    const n = G.nCluster; G.bars = 5; G.step(C.DT);
    if (G.nCluster > n) last = G.t;
    for (const e of G.take()) if (e.type === "light" || e.type === "rain" || e.type === "rainwarn") {
      ev.push([e.type, G.t]);
      if (e.type === "rain") {
        const w = G.pots.filter((p) => p.rain === G.rains), xs = w.map((p) => p.x);
        assert.equal(e.n, w.length); assert.ok(w.length >= 10 && w.length <= 12, "10 đến 12 niêu"); assert.ok(Math.max(...xs) - Math.min(...xs) >= 245, "dải mưa rộng"); assert.ok(Math.min(...xs) >= 22 && Math.max(...xs) <= 338, "nằm gọn trong sân");
        assert.ok(w.every((p) => p.y < C.AWNING_Y), "ló ra từ dưới bạt"); assert.equal(w.filter((p) => p.k === "giay").length, 1);
        for (const p of G.pots) for (const o of G.pots) if (p.id < o.id && !p.dead && !o.dead) assert.ok(Math.hypot(p.x - o.x, p.y - o.y) > p.r + o.r, "mưa không đè lên niêu khác");
        assert.ok(G.t - last >= 3.4, "trước mưa có quãng lặng"); assert.ok(G.spawnAt - G.t >= 3.8, "sau mưa có quãng nghỉ");
      }
    }
  }
  assert.deepEqual(ev.filter((e) => e[0] === "light").map((e) => Math.round(e[1])), [45, 90, 130]);
  assert.deepEqual(ev.filter((e) => e[0] === "rain").map((e) => Math.round(e[1])), [75, 105, 135]);
  const w = ev.filter((e) => e[0] === "rainwarn"), n = ev.filter((e) => e[0] === "rain"); n.forEach((e, i) => near(e[1] - w[i][1], 1.5, 0.02, "báo trước 1,5 giây"));
}

// ---------- 13. Người chơi máy: chơi theo thời gian thật, có phản xạ, có run tay, có làm chậm lúc ngắm ----------
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r());
const around = (G, p, R) => { let n = 0; for (const q of G.pots) if (q !== p && G.live(q) && Math.hypot(q.x - p.x, q.y - p.y) < R) n++; return n; };
const aimAt = (G, p) => { const g = G.goat, d = Math.hypot(p.x - g.x, p.y - g.y); return Math.atan2(p.y + (G.speed() * d) / 720 - g.y, p.x - g.x); };
function pick(G, B) {
  const L = G.pots.filter((p) => G.live(p) && p.armed <= 0 && p.y > 10);
  let best = null, bs = -1e9;
  for (const p of L) {
    const danger = Math.max(0, (p.y - 330) / 230);
    let s = 0;
    if (B.mode === "low") s = p.y; // húc niêu gần rào nhất
    else if (B.mode === "mass") s = around(G, p, 90) + (p.k === "giay" ? 2.5 : 0) + danger * 6; // húc chỗ đông
    else { // giỏi: chọn đường thẳng qua tâm niêu mà phía sau xếp nhiều niêu nhất
      const g = G.goat, a = aimAt(G, p), ux = Math.cos(a), uy = Math.sin(a), R = G.goatR(); let first = 1e9, fp = null;
      for (const q of L) {
        const ex = q.x - g.x, ey = q.y - g.y, al = ex * ux + ey * uy, sd = Math.abs(ex * uy - ey * ux);
        if (al < 0 || al > 470 || sd > R + q.r - 4) continue;
        s += 1 + Math.max(0, (q.y - 330) / 230) * 4 + (q.k === "giay" ? 1 + around(G, q, 95) : q.k === "lu" ? 1 : 0);
        if (al < first) { first = al; fp = q; }
      }
      if (fp === p) s += 1.5;
    }
    if (s > bs) { bs = s; best = p; }
  }
  return best;
}
const BOTS = {
  "không chạm": null,
  "bừa 360 độ": { mode: "rand", react: 0.35, aim: 0.25 },
  "vuốt lên bừa": { mode: "up", react: 0.35, aim: 0.1 },
  "gõ dải dưới": { mode: "mash", react: 0.05, aim: 0.05 },
  "người mới": { mode: "low", err: 12, react: 0.7, aim: 0.5 },
  "gõ niêu thấp": { mode: "low", err: 4, react: 0.35, aim: 0.35 },
  "biết ngắm": { mode: "plan", err: 4, react: 0.35, aim: 0.35 },
  "trung bình": { mode: "mass", err: 6, react: 0.35, aim: 0.45 },
  "giỏi": { mode: "plan", err: 2, react: 0.25, aim: 0.3 },
};
function play(name, seed) {
  const B = BOTS[name], G = new Game(seed), r = rng(seed * 7919 + 13), D = C.DT;
  let real = 0, st = "wait", tm = 0, tgt = null, slowT = 0, rain = null; const rains = [];
  while (!G.over && real < 400) {
    let sc = 1;
    if (st === "aim" && tm > C.SLOW_AFTER && slowT < C.SLOW_MAX) { sc = C.SLOW; slowT += D; }
    else if (st !== "aim") slowT = Math.max(0, slowT - C.SLOW_REFILL * D);
    G.step(D * sc); real += D;
    for (const e of G.ev) if (e.type === "rain") { rain = { bars: G.bars, end: G.bars, t: G.t, ok: false }; rains.push(rain); }
    G.ev.length = 0;
    if (rain && !rain.ok) { rain.end = G.bars; if (!G.over && !G.pots.some((p) => p.rain === rains.length)) rain.ok = true; } // cả dải mưa đã vỡ hoặc đã qua rào mà rào còn đứng
    if (!B) continue;
    const blind = B.mode === "rand" || B.mode === "up" || B.mode === "mash";
    if (st === "wait") {
      const g = G.goat, busy = G.inChain && (G.chainT > 0.35 || (g.state === "ram" && Math.hypot(g.vx, g.vy) > 420));
      if (G.breath >= 1 && (!busy || B.mode === "rand" || B.mode === "mash")) { st = "react"; tm = 0; }
    } else if (st === "react") {
      tm += D;
      if (tm >= B.react) { tgt = blind ? 1 : pick(G, B); if (tgt) { st = "aim"; tm = 0; } else tm = B.react - 0.1; }
    } else {
      tm += D;
      if (tm < B.aim) continue;
      let a;
      if (B.mode === "rand") a = r() * 2 * Math.PI;
      else if (B.mode === "mash") { const x = 40 + r() * 280; a = aimFrom(G, x, 610, x, 610); } // đúng luật chạm nhẹ dải dưới
      else if (B.mode === "up") a = UP + (r() * 2 - 1) * 35 * DEG;
      else { if (tgt.dead) tgt = pick(G, B); if (!tgt) { st = "wait"; continue; } a = aimAt(G, tgt) + gauss(r) * B.err * DEG; }
      G.launch(a); st = "wait";
    }
  }
  return { real, t: G.t, rains, score: G.score, chains: G.chains, max: G.maxChain, fz: G.firstFrenzy === null ? 999 : G.firstFrenzy };
}
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const N = +process.env.N || 200, T = {}, RAIN = {};
for (const name of Object.keys(BOTS)) {
  const R = []; for (let i = 1; i <= (BOTS[name] ? N : 3); i++) R.push(play(name, i));
  const wet = R.filter((x) => x.rains.length); RAIN[name] = { n: wet.length, ok: wet.filter((x) => x.rains[0].ok).length / (wet.length || 1), lost: wet.reduce((v, x) => v + Math.max(0, x.rains[0].bars - x.rains[0].end), 0) / (wet.length || 1), light: [45, 90, 130].map((k) => R.filter((x) => x.t >= k).length / R.length) };
  const ch = R.flatMap((x) => x.chains), s = R.map((x) => x.real), fr = (k) => (ch.length ? ch.filter((x) => x >= k).length / ch.length : 0);
  T[name] = { "giây p10": +q(s, 0.1).toFixed(0), "giây giữa": +q(s, 0.5).toFixed(0), "giây p90": +q(s, 0.9).toFixed(0), "giây max": +q(s, 1).toFixed(0), "ngắn nhất": +q(s, 0).toFixed(1), "điểm giữa": q(R.map((x) => x.score), 0.5), "chuỗi 4+ %": +(fr(4) * 100).toFixed(0), "chuỗi 7+ %": +(fr(7) * 100).toFixed(0), "chuỗi dài nhất": q(R.map((x) => x.max), 0.5), "Dê Hăng giây": +q(R.map((x) => x.fz), 0.5).toFixed(0) };
}
console.table(T);
for (const b of ["người mới", "gõ niêu thấp", "biết ngắm", "trung bình", "giỏi"]) console.log(`${b}: ${RAIN[b].n} ván gặp mưa niêu, qua được ${(100 * RAIN[b].ok).toFixed(0)}%, mất trung bình ${RAIN[b].lost.toFixed(1)} nấc; tới chiều vàng, hoàng hôn, chạng vạng: ${RAIN[b].light.map((x) => (100 * x).toFixed(0) + "%").join(", ")}`);
console.log("Biết ngắm so với gõ niêu thấp, cùng tay: " + (T["biết ngắm"]["điểm giữa"] / T["gõ niêu thấp"]["điểm giữa"]).toFixed(2) + " lần điểm");
assert.ok(T["không chạm"]["giây max"] < 20, "không chơi thì thua trước giây 20");
assert.ok(T["bừa 360 độ"]["giây giữa"] < 35, "bấm bừa không được sống lâu");
for (const b of ["bừa 360 độ", "vuốt lên bừa", "gõ dải dưới"]) { assert.ok(T[b]["ngắn nhất"] >= 15, b + ": vuốt bừa cũng không chết trước giây 15"); assert.ok(T["người mới"]["giây giữa"] > T[b]["giây giữa"] * 1.5); }
assert.ok(T["giỏi"]["điểm giữa"] >= 5 * T["bừa 360 độ"]["điểm giữa"], "giỏi phải hơn bừa từ 5 lần điểm");
assert.ok(T["giỏi"]["điểm giữa"] > T["trung bình"]["điểm giữa"] && T["trung bình"]["điểm giữa"] > T["người mới"]["điểm giữa"], "thứ tự tay nghề");
assert.ok(T["trung bình"]["chuỗi 4+ %"] >= 25, "tay trung bình: ít nhất một phần tư số cú vỡ từ 4 niêu");
assert.ok(RAIN["trung bình"].n >= N / 4 && RAIN["trung bình"].ok >= 0.8, "tay trung bình qua được trận mưa niêu đầu tiên trong ít nhất 80% số ván");
assert.ok(T["biết ngắm"]["điểm giữa"] >= 1.5 * T["gõ niêu thấp"]["điểm giữa"], "cùng độ khéo tay, biết ngắm phải hơn hẳn gõ niêu thấp nhất");
assert.ok(T["trung bình"]["giây giữa"] >= 80 && T["trung bình"]["giây giữa"] <= 140 && T["giỏi"]["giây giữa"] >= 120 && T["giỏi"]["giây giữa"] <= 200, "ván vừa sức, không lê thê");
assert.ok(T["trung bình"]["Dê Hăng giây"] <= 32, "tay trung bình được nếm Dê Hăng sớm");
for (const b of Object.keys(T)) assert.ok(T[b]["giây max"] <= 300, "ván nào cũng kết thúc trước 300 giây");

// ---------- 14. Cùng hạt giống, cùng thao tác thì cùng ván ----------
assert.deepEqual(play("trung bình", 42), play("trung bình", 42));
assert.notEqual(play("trung bình", 42).score, play("trung bình", 43).score);
console.log("Luật chơi: đạt hết, " + ((Date.now() - t0) / 1000).toFixed(1) + " giây.");
