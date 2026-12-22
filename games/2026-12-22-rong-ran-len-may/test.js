"use strict";
// Kiểm thử luật chơi Rồng Rắn Lên Mây: node test.js
const assert = require("node:assert/strict");
const G = require("./game.js");

const DT = 1 / 60;
function run(s, sec) { const ev = []; for (let t = 0; t < sec && !s.over; t += DT) ev.push(...G.update(s, DT)); return ev; }
const strictlyDown = (c) => c.every((v, i) => i === 0 || c[i - 1] > v);
const sum = (c) => c.reduce((a, b) => a + b, 0);

// Dựng đoàn nằm thẳng: đầu ở (x, y) nhìn theo góc ang, thân kéo dài về phía sau.
function line(s, x, y, ang, chain) {
  s.head.x = x; s.head.y = y; s.head.ang = ang; s.steer = null;
  s.trail = [];
  for (let i = 14; i >= 0; i--) s.trail.push({ x: x - Math.cos(ang) * i * G.GAP, y: y - Math.sin(ang) * i * G.GAP });
  s.kids = chain.map((v) => ({ id: s.nextId++, v, x, y }));
  G.placeKids(s);
}
function lunge(s, x, y, dx, dy) {
  Object.assign(s.doc, { state: "lunge", x, y, dx, dy, went: 0, sx: x, sy: y, ex: x + dx * G.LUNGE_LEN, ey: y + dy * G.LUNGE_LEN });
}
function quiet(s) { s.bowls = []; s.t = Math.max(s.t, 20); }

// 1. Chèn bé: đứng sau bé cuối cùng có số ≥ mình, đoàn luôn giảm dần; cùng số thì gộp dây chuyền lên đầu.
{
  assert.deepEqual(G.insertKid([16, 2], 8).chain, [16, 8, 2], "bé 8 chạy lên đứng trước bé 2, không kẹt");
  assert.equal(G.insertKid([16, 2], 8).depth, 0);
  assert.deepEqual(G.insertKid([16, 8, 2], 4).chain, [16, 8, 4, 2]);
  assert.deepEqual(G.insertKid([16, 8, 2], 1).chain, [16, 8, 2, 1], "nhỏ hơn đuôi thì nối vào đuôi");
  assert.deepEqual(G.insertKid([4], 8).chain, [8, 4], "to hơn đầu thì làm đầu mới");
  const a = G.insertKid([4, 2], 2);
  assert.deepEqual(a.chain, [8]); assert.equal(a.depth, 2); assert.deepEqual(a.merges, [4, 8]);
  const b = G.insertKid([64, 32, 16, 8, 4], 4);
  assert.deepEqual(b.chain, [128]); assert.equal(b.depth, 5, "gộp dây chuyền 5 tầng");
  const c = G.insertKid([32, 8, 4, 2], 8);
  assert.deepEqual(c.chain, [32, 16, 4, 2], "gộp ở giữa đoàn, phần đuôi giữ nguyên");
  assert.equal(c.index, 1);
}

// 2. Không bao giờ kẹt: chèn, bị bắt đuôi, lên mây ngẫu nhiên hàng chục nghìn lần, đoàn vẫn giảm dần, tổng đúng.
{
  const r = G.rng(99);
  let chain = [4, 2], steps = 0, merges = 0;
  for (let k = 0; k < 40000; k++) {
    const roll = r();
    if (roll < 0.8) {
      const v = [2, 2, 2, 4, 4, 8, 16][Math.floor(r() * 7)];
      const before = sum(chain), len = chain.length;
      const res = G.insertKid(chain, v);
      assert.equal(sum(res.chain), before + v, "tổng giá trị giữ nguyên sau khi gộp");
      assert.equal(res.chain.length, len + 1 - res.depth, "mỗi lần gộp đoàn ngắn đi một bé");
      chain = res.chain; merges += res.depth;
    } else if (roll < 0.93 && chain.length > 1) {
      chain = chain.slice(0, chain.length - Math.min(3, chain.length - 1, 1 + Math.floor(r() * 3)));
    } else if (chain[0] >= 128) {
      chain = chain.slice(1); if (!chain.length) chain = [2];
    }
    assert.ok(strictlyDown(chain), "đoàn luôn giảm dần từ đầu tới đuôi: " + chain);
    assert.ok(chain.length >= 1);
    steps++;
  }
  assert.ok(merges > 10000);
  // Đoàn bất kỳ gồm các luỹ thừa 2 khác nhau (giảm dần) cũng không kẹt.
  for (let k = 0; k < 3000; k++) {
    const bits = [];
    for (let p = 9; p >= 1; p--) if (r() < 0.45) bits.push(2 ** p);
    if (!bits.length) bits.push(2);
    const v = 2 ** (1 + Math.floor(r() * 5));
    const res = G.insertKid(bits, v);
    assert.ok(strictlyDown(res.chain));
    assert.equal(sum(res.chain), sum(bits) + v);
  }
}

// 3. Đường khó: tốc độ, báo trước, hồi chiêu, thời gian bát.
{
  assert.equal(G.speedAt(0), 120);
  assert.ok(Math.abs(G.speedAt(60) - 120 * 1.18) < 1e-9, "+3% mỗi 10 giây");
  assert.ok(Math.abs(G.speedAt(120) - 120 * 1.36) < 1e-9);
  assert.ok(Math.abs(G.speedAt(130) - 120 * 1.42) < 1e-9, "sau 120 giây là +6% mỗi 10 giây");
  assert.equal(G.speedAt(400), 175, "trần 175");
  for (let t = 0; t < 400; t += 1) assert.ok(G.speedAt(t + 1) >= G.speedAt(t));
  assert.equal(G.teleTime(15), 1.0); assert.equal(G.teleTime(59), 1.0);
  assert.ok(Math.abs(G.teleTime(90) - 0.85) < 1e-9); assert.equal(G.teleTime(120), 0.7); assert.equal(G.teleTime(500), 0.7);
  assert.equal(G.cooldownAt(15), 4); assert.equal(G.cooldownAt(120), 2); assert.equal(G.cooldownAt(400), 2);
  assert.ok(G.cooldownAt(60) < 4 && G.cooldownAt(60) > 2);
  assert.equal(G.bowlLife(30), 8); assert.equal(G.bowlLife(61), 5);
  assert.equal(G.levelAt(0), 1); assert.equal(G.levelAt(65), 3);
}

// 4. Lái: quay có giới hạn 270°/giây, chạm tường thì trượt dọc tường, không chết.
{
  const s = G.newGame(1);
  quiet(s); s.t = 0;
  const a0 = s.head.ang;
  G.setSteer(s, a0 + Math.PI);
  G.update(s, 0.1);
  assert.ok(Math.abs(Math.abs(s.head.ang - a0) - G.TURN * 0.1) < 1e-6, "0,1 giây chỉ quay được 27 độ");
  G.setSteer(s, -Math.PI / 2);
  for (let i = 0; i < 600; i++) { G.update(s, DT); s.doc.cd = 99; }
  assert.equal(s.head.y, G.KID_R, "đầu dừng ở mép trên");
  G.setSteer(s, -Math.PI / 2 + 0.3);
  const x0 = s.head.x;
  G.update(s, 0.2);
  assert.ok(s.head.x > x0 + 5, "ép vào tường chéo thì trượt dọc tường");
  assert.equal(s.over, false);
  // Đoàn bám vệt: các bé cách nhau đúng GAP dọc đường đi khi đi thẳng.
  const t = G.newGame(2); quiet(t); line(t, 180, 300, 0, [16, 8, 4, 2]);
  for (let i = 1; i < 4; i++) assert.ok(Math.abs(Math.hypot(t.kids[i].x - t.kids[i - 1].x, t.kids[i].y - t.kids[i - 1].y) - G.GAP) < 1e-6);
}

// 5. Bát: luôn 3–4 bát, có bát bằng số đuôi và số bé áp chót (tối đa 8 trước lần lên mây đầu, sau đó 16),
//    không mọc sát đầu, thầy, mép, dưới mái đình, hay dưới hai dòng hướng dẫn lúc đầu ván.
{
  const s = G.newGame(3);
  const r = G.rng(5);
  let ang = 0, late = 0, checks = 0;
  for (let k = 0; k < 60 * 240 && !s.over; k++) {
    if (k % 30 === 0) ang = r() * 6.3;
    G.setSteer(s, ang);
    for (const e of G.update(s, DT)) {
      if (e.type === "bowl") {
        const b = e.bowl;
        assert.ok(Math.hypot(b.x - s.head.x, b.y - s.head.y) >= G.BOWL_AWAY, "bát không mọc sát đầu rồng");
        assert.ok(Math.hypot(b.x - s.doc.x, b.y - s.doc.y) >= G.BOWL_AWAY, "bát không mọc sát thầy thuốc");
        assert.ok(b.x >= G.EDGE && b.y >= G.TOP && b.x <= s.w - G.EDGE && b.y <= s.h - G.EDGE, "bát cách mép 40, cách mái đình 64");
        if (s.t < G.HINT_T) assert.ok(b.y <= s.h - 100, "bát không mọc dưới dòng hướng dẫn");
        assert.ok([2, 4, 8, 16].includes(b.v) && b.v <= G.bowlCap(s), "bát mang số 2, 4, 8 (hoặc 16 sau lần lên mây đầu)");
        assert.ok(b.max === G.bowlLife(s.t));
      }
    }
    assert.ok(s.bowls.length >= 3 && s.bowls.length <= 4, "luôn có 3–4 bát");
    if (!s.over && s.bowls.length) {
      const n = s.kids.length, cap = G.bowlCap(s), want = [Math.min(cap, s.kids[n - 1].v)];
      if (n > 1) want.push(Math.min(cap, s.kids[n - 2].v));
      const ok = want.every((v) => s.bowls.some((b) => b.v === v));
      late = ok ? 0 : late + DT;
      assert.ok(late <= 1.0, "chậm nhất 1 giây là có lại bát khớp đuôi và bé áp chót");
      checks++;
    }
    s.khan = 0; // giữ ván chạy cho đủ lâu
  }
  assert.ok(checks > 60 * 100);
  assert.equal(G.bowlCap({ goal: 128 }), 8); assert.equal(G.bowlCap({ goal: 256 }), 16);
  // Màn ngang: hai dòng hướng dẫn nằm dưới mái, nên bát lúc đầu không mọc sát mép trên.
  const L = G.newGame(31, 800, 360);
  for (let k = 0; k < 60 * 11; k++) {
    G.setSteer(L, k * 0.01);
    for (const e of G.update(L, DT)) if (e.type === "bowl") assert.ok(e.bowl.y >= G.TOP + 60, "màn ngang: bát không mọc dưới chữ hướng dẫn");
    L.khan = 0;
  }
}

// 6. Bát giữ nguyên số, nguội sau 8 giây (5 giây sau phút đầu) rồi tan.
{
  const s = G.newGame(4); quiet(s); s.t = 0;
  line(s, 180, 300, 0, [4, 2]);
  s.head.ang = 0; s.doc.cd = 1e9; s.doc.x = 20; s.doc.y = 560;
  const b = G.update(s, DT) && s.bowls[0];
  const v = b.v;
  let gone = null;
  for (let i = 0; i < 60 * 9 && !gone; i++) {
    G.setSteer(s, Math.atan2(300 - s.head.y, 180 - s.head.x)); // chạy vòng quanh giữa sân, khó trúng bát
    s.head.x = 180; s.head.y = 300;
    for (const e of G.update(s, DT)) if (e.type === "cool" && e.bowl.id === b.id) gone = s.t;
    assert.equal(b.v, v, "bát không đổi số");
  }
  assert.ok(gone && Math.abs(gone - b.max) < 0.05 + DT, "bát tan đúng lúc hết giờ");
  s.t = 70;
  G.update(s, DT);
  assert.ok(s.bowls.some((x) => x.max === 5), "sau 60 giây bát mới chỉ nóng 5 giây");
}

// 7. Thầy thuốc: 15 giây đầu chỉ đi rình; khom người báo trước đúng thời gian; hồi chiêu ngắn dần.
{
  const s = G.newGame(6);
  let firstTele = null;
  const r = G.rng(8);
  let ang = 0;
  while (!s.over && s.t < 200) {
    if (Math.floor(s.t * 2) !== Math.floor((s.t - DT) * 2)) ang = r() * 6.3;
    G.setSteer(s, ang);
    const before = s.doc.state;
    for (const e of G.update(s, DT)) {
      if (e.type === "tele") {
        assert.ok(s.kids.length >= 2, "chỉ còn bé đầu thì thầy không vồ");
        if (firstTele == null) { firstTele = s.t; assert.ok(e.first); assert.equal(e.time, G.FIRST_TELE, "lần vồ đầu báo trước 1,4 giây"); }
        else assert.ok(Math.abs(e.time - G.teleTime(s.t)) < 1e-9);
      }
      if (e.type === "lunge") assert.equal(before, "tele", "lao ngay sau khi khom người");
    }
    if (s.t < G.FIRST_LUNGE) assert.equal(s.doc.state, "prowl");
    s.khan = 0;
  }
  assert.ok(firstTele >= G.FIRST_LUNGE && firstTele < 60, "thầy bắt đầu vồ từ giây 15");
  // Khom người kéo dài đúng teleTime rồi mới lao.
  const t = G.newGame(7); quiet(t); line(t, 180, 300, 0, [8, 4, 2]); t.t = 100; t.stats.lunges = 3;
  Object.assign(t.doc, { state: "prowl", cd: 0, x: t.kids[2].x, y: t.kids[2].y + 100 });
  let tTele = null, tLunge = null;
  for (let i = 0; i < 200 && tLunge == null; i++) {
    t.head.x = 180; t.head.y = 300; t.head.ang = 0; line(t, 180, 300, 0, [8, 4, 2]); t.bowls = [];
    for (const e of G.update(t, DT)) { if (e.type === "tele") tTele = t.t; if (e.type === "lunge") tLunge = t.t; }
  }
  assert.ok(tTele != null && tLunge != null);
  assert.ok(Math.abs(tLunge - tTele - G.teleTime(tTele)) < DT * 1.5, "báo trước đủ thời gian");
  // Lúc rình thầy né vòng 90 quanh đầu rồng.
  const u = G.newGame(8); quiet(u); u.doc.cd = 99;
  for (let i = 0; i < 600; i++) { G.setSteer(u, i * 0.02); G.update(u, DT); u.bowls = []; }
  assert.ok(Math.hypot(u.doc.x - u.head.x, u.doc.y - u.head.y) >= G.AVOID_R - 1e-6);
  // Chỉ còn bé đầu: thầy không khom người dù đứng sát; 2 giây sau có bé út số 2 chạy vào nắm áo.
  const o = G.newGame(30); quiet(o); line(o, 180, 300, 0, [16]); o.t = 40;
  Object.assign(o.doc, { state: "prowl", cd: 0, x: 120, y: 330 });
  const evs = [];
  for (let i = 0; i < 60 * 1.9; i++) { o.bowls = []; for (const e of G.update(o, DT)) evs.push(e); }
  assert.ok(!evs.some((e) => e.type === "tele"), "không có đuôi thì không có gì để xin");
  assert.deepEqual(G.values(o), [16]);
  for (let i = 0; i < 12; i++) { o.bowls = []; for (const e of G.update(o, DT)) evs.push(e); }
  assert.ok(evs.some((e) => e.type === "join"), "bé út chạy vào");
  assert.deepEqual(G.values(o), [16, 2]);
  assert.equal(o.stats.joins, 1);
}

// 8. Chặn: đầu rồng chắn trên đường lao, cách bé cuối ít nhất một khoảng bé, thì thầy bật ngược, choáng 1,5 giây, +50 × mức × nhân.
{
  const s = G.newGame(9); quiet(s); s.t = 65; // mức 3
  line(s, 180, 300, Math.PI, [16, 8, 4, 2]); // đầu nhìn sang trái, đuôi ở bên phải (270, 300)
  lunge(s, 60, 300, 1, 0);
  const sc = s.score;
  const ev = G.update(s, DT);
  const bl = ev.find((e) => e.type === "block");
  assert.ok(bl, "đầu nằm giữa thầy và đuôi là chặn");
  assert.equal(bl.points, 150); assert.equal(s.score, sc + 150);
  assert.equal(s.doc.state, "stun"); assert.equal(s.stats.blocks, 1);
  run(s, 1.4);
  assert.equal(s.doc.state === "stun" || s.doc.state === "prowl", true);
  assert.equal(s.khan, 0);
  // Đầu ở phía sau đuôi (thầy chạm đuôi trước) thì không tính chặn mà bị bắt.
  const t = G.newGame(10); quiet(t);
  line(t, 180, 300, -Math.PI / 2, [16, 8, 4, 2]); // đầu đi lên, đuôi ở (180, 390)
  lunge(t, 180, 480, 0, -1);
  const ev2 = run(t, 0.8);
  assert.ok(!ev2.some((e) => e.type === "block"));
  assert.ok(ev2.some((e) => e.type === "grab"), "đầu thẳng hàng phía sau đuôi thì vẫn bị bắt");
  // Không lao thì không có va chạm.
  const u = G.newGame(11); quiet(u); line(u, 180, 300, Math.PI, [16, 8, 4, 2]);
  Object.assign(u.doc, { state: "prowl", x: 60, y: 300, dx: 1, dy: 0, cd: 99 });
  assert.equal(G.blocked(u), false);
  // Đầu đứng sát ngay trước bé cuối (đoàn hai bé, đầu chỉ cách đuôi một khoảng bé) thì không tự chặn được:
  // phải đưa đầu lên chặn hẳn trước đường lao.
  const v = G.newGame(24); quiet(v); line(v, 180, 300, Math.PI, [8, 2]); // đầu (180, 300), đuôi (210, 300)
  lunge(v, 60, 330, 0.97, -0.24); // lao xéo vào đuôi, đường lao đi ngang sát đầu ngay trước đuôi
  const g = G.blockSeg(v);
  assert.ok(Math.hypot(g.x2 - v.doc.x, g.y2 - v.doc.y) < Math.hypot(v.kids[1].x - v.doc.x, v.kids[1].y - v.doc.y) - G.KID_R - G.GAP + 1, "đoạn chặn dừng trước đuôi một khoảng bé");
  assert.equal(G.BLOCK_D, 30);
  // Có nhân điểm thì điểm chặn cũng nhân lên.
  const w = G.newGame(25); quiet(w); w.t = 20; w.streak = 2; // nhân ×3, mức 1
  line(w, 180, 300, Math.PI, [16, 8, 4, 2]); lunge(w, 60, 300, 1, 0);
  assert.equal(G.update(w, DT).find((e) => e.type === "block").points, 150);
}

// 9. Bị bắt: chỉ bé cuối bị chạm, mỗi lần lấy tối đa 3 bé cuối và 1 khăn; chỉ còn đầu thì mất khăn, không mất bé.
{
  const s = G.newGame(12); quiet(s);
  line(s, 180, 300, -Math.PI / 2, [64, 32, 16, 8, 4, 2]);
  const tl = s.kids[5];
  lunge(s, tl.x, tl.y + 60, 0, -1);
  const ev = run(s, 0.5);
  const g = ev.filter((e) => e.type === "grab");
  assert.equal(g.length, 1, "một lần lao chỉ bắt một lần");
  assert.deepEqual(g[0].taken.map((k) => k.v), [8, 4, 2], "lấy 3 bé cuối");
  assert.deepEqual(G.values(s), [64, 32, 16]);
  assert.equal(s.khan, 1); assert.equal(g[0].khuc, "khúc đuôi");
  // Thầy đi xuyên thân: chạm bé giữa không sao.
  const m = G.newGame(13); quiet(m);
  line(m, 180, 200, -Math.PI / 2, [64, 32, 16, 8, 4, 2]);
  lunge(m, 60, m.kids[2].y, 1, 0); // lao ngang qua bé thứ ba
  const ev2 = run(m, 0.7);
  assert.ok(!ev2.some((e) => e.type === "grab"), "chạm bé giữa không bị bắt");
  // Đoàn hai bé: chỉ mất bé đuôi.
  const two = G.newGame(14); quiet(two); line(two, 180, 300, -Math.PI / 2, [8, 2]);
  lunge(two, 180, two.kids[1].y + 50, 0, -1);
  const e3 = run(two, 0.4).find((e) => e.type === "grab");
  assert.deepEqual(e3.taken.map((k) => k.v), [2]); assert.deepEqual(G.values(two), [8]);
  // Chỉ còn đầu: vẫn mất khăn, không mất bé.
  const one = G.newGame(15); quiet(one); line(one, 180, 300, -Math.PI / 2, [16]);
  lunge(one, 180, 420, 0, -1);
  const e4 = run(one, 0.6).find((e) => e.type === "grab");
  assert.ok(e4, "chỉ còn đầu vẫn bị xin khăn");
  assert.equal(e4.taken.length, 0); assert.deepEqual(G.values(one), [16]); assert.equal(one.khan, 1);
}

// 10. Ba khăn (đuôi → giữa → đầu) là thua, ván dừng hẳn.
{
  const s = G.newGame(16); quiet(s);
  const khucs = [];
  for (let k = 0; k < 3; k++) {
    line(s, 180, 300, -Math.PI / 2, [32, 16, 8, 4, 2]);
    lunge(s, 180, 480, 0, -1);
    for (const e of run(s, 0.8)) if (e.type === "grab") khucs.push(e.khuc);
  }
  assert.deepEqual(khucs, ["khúc đuôi", "khúc giữa", "khúc đầu"]);
  assert.equal(s.over, true); assert.equal(s.khan, 3);
  assert.match(s.reason, /khúc đuôi, khúc giữa và khúc đầu/);
  const t = s.t, sc = s.score;
  assert.deepEqual(G.update(s, 1), [], "thua rồi thì không cập nhật nữa");
  assert.equal(s.t, t); assert.equal(s.score, sc);
}

// 11. Lên mây: bé đầu đạt 128 thì bay lên trời, cộng điểm, đoàn còn lại giữ nguyên, nghỉ 1,5 giây, mốc mới 256.
{
  const s = G.newGame(17); quiet(s);
  line(s, 180, 300, 0, [64, 32, 16, 8, 2]);
  s.bowls = [{ id: 900, x: 200, y: 300, v: 8, life: 8, max: 8, kind: 0, age: 0 }];
  s.doc.x = 30; s.doc.y = 560;
  const sc = s.score;
  const ev = G.update(s, DT);
  const cl = ev.find((e) => e.type === "cloud");
  assert.ok(cl, "gộp lên 128 là lên mây");
  assert.equal(cl.kid.v, 128); assert.equal(cl.goal, 128); assert.equal(cl.next, 256);
  assert.deepEqual(G.values(s), [2], "bé 2 không tham gia gộp thì ở lại làm đầu");
  assert.equal(s.goal, 256); assert.equal(s.stats.clouds, 1);
  assert.ok(s.score >= sc + 128 * G.CLOUD_MULT);
  assert.equal(s.rest, G.CLOUD_REST);
  // Trong nhịp nghỉ thầy không khom người.
  s.doc.cd = 0; s.doc.state = "prowl";
  let tele = false;
  for (let i = 0; i < 80; i++) { for (const e of G.update(s, DT)) if (e.type === "tele") tele = true; }
  assert.equal(tele, false, "nghỉ 1,5 giây sau khi lên mây");
  // Lên mây khi cả đoàn gộp thành một bé: có bé út chạy vào làm đầu.
  const t = G.newGame(18); quiet(t); line(t, 180, 300, 0, [64, 32, 16, 8]);
  t.bowls = [{ id: 901, x: 200, y: 300, v: 8, life: 8, max: 8, kind: 0, age: 0 }];
  t.doc.x = 30; t.doc.y = 560;
  G.update(t, DT);
  assert.deepEqual(G.values(t), [2]); assert.equal(t.stats.clouds, 1);
  // Mốc 256 chỉ lên mây khi đầu đạt 256.
  const u = G.newGame(19); quiet(u); u.goal = 256; line(u, 180, 300, 0, [64, 32, 16, 8]);
  u.bowls = [{ id: 902, x: 200, y: 300, v: 8, life: 8, max: 8, kind: 0, age: 0 }];
  u.doc.x = 30; u.doc.y = 560;
  G.update(u, DT);
  assert.deepEqual(G.values(u), [128]); assert.equal(u.stats.clouds, 0);
}

// 12. Điểm và nhân điểm: mỗi tầng gộp = số mới × số tầng × nhân. Bát cùng số với một bé thì gộp, nhân lên một bậc
//     cho lần sau (tối đa ×8). Bát nhỏ hơn ĐUÔI thì nối đuôi, giữ nhân. Bát lớn hơn ĐUÔI mà lạc số là chen hàng:
//     nhân về ×1. Bị xin cũng về ×1.
{
  const feed = (s, v, chain) => {
    if (chain) line(s, 180, 300, 0, chain);
    s.bowls = [{ id: s.nextId++, x: s.head.x + 20, y: s.head.y, v, life: 8, max: 8, kind: 0, age: 0 }];
    s.doc.x = 30; s.doc.y = 560; s.doc.cd = 99;
    return G.update(s, DT);
  };
  const s = G.newGame(20); quiet(s); s.t = 20;
  assert.equal(G.mult(s), 1);
  const ev = feed(s, 2, [16, 8, 4, 2]).filter((e) => e.type === "merge");
  assert.deepEqual(ev.map((e) => e.value), [4, 8, 16, 32]);
  assert.deepEqual(ev.map((e) => e.depth), [1, 2, 3, 4]);
  assert.deepEqual(ev.map((e) => e.points), [4, 16, 48, 128], "lần đầu nhân ×1");
  assert.equal(G.mult(s), 2, "gộp xong nhân lên ×2");
  const e2 = feed(s, 2, [16, 2]).find((e) => e.type === "eat");
  assert.equal(e2.mult, 2); assert.equal(e2.points, 4 * 2); assert.equal(e2.next, 3);
  // Tối đa ×8.
  for (let k = 0; k < 9; k++) feed(s, 2, [64, 2]);
  assert.equal(G.mult(s), G.MULT_MAX);
  assert.equal(feed(s, 2, [64, 2]).find((e) => e.type === "merge").points, 4 * G.MULT_MAX);
  // Bát nhỏ hơn ĐUÔI: nối đuôi, không điểm, giữ nhân.
  const sc = s.score;
  const e3 = feed(s, 2, [16, 8]).find((e) => e.type === "eat");
  assert.equal(e3.merged, false); assert.equal(e3.lost, false);
  assert.deepEqual(G.values(s), [16, 8, 2]); assert.equal(s.score, sc); assert.equal(G.mult(s), G.MULT_MAX);
  // Bát lớn hơn ĐUÔI mà không cùng số với bé nào: chen hàng, nhân về ×1.
  const e4 = feed(s, 4, [16, 2]).find((e) => e.type === "eat");
  assert.deepEqual(G.values(s), [16, 4, 2], "bé 4 chen vào giữa, đoàn vẫn giảm dần");
  assert.equal(e4.merged, false); assert.equal(e4.lost, true); assert.equal(G.mult(s), 1); assert.equal(s.stats.stray, 1);
  // Bát cùng số với bé giữa đoàn cũng là gộp, cũng tăng nhân.
  const e5 = feed(s, 4, [16, 4, 2]).find((e) => e.type === "eat");
  assert.equal(e5.merged, true); assert.deepEqual(G.values(s), [16, 8, 2]); assert.equal(G.mult(s), 2);
  // Bị xin thì nhân về ×1.
  const g = G.newGame(21); quiet(g); g.streak = 3;
  line(g, 180, 300, -Math.PI / 2, [16, 8, 4, 2]);
  const tl = g.kids[3]; lunge(g, tl.x, tl.y + 60, 0, -1);
  assert.ok(run(g, 0.5).some((e) => e.type === "grab"));
  assert.equal(G.mult(g), 1);
  // Lên mây cũng nhân: 128 × 5 × nhân.
  const c = G.newGame(22); quiet(c); c.streak = 2;
  const cl = feed(c, 8, [64, 32, 16, 8, 2]).find((e) => e.type === "cloud");
  assert.equal(cl.points, 128 * G.CLOUD_MULT * 3);
}

// 13. Đổi cỡ sân giữa ván: mọi thứ nằm trong sân mới.
{
  const s = G.newGame(23, 360, 580);
  run(s, 3);
  G.setField(s, 800, 330);
  for (const k of s.kids) assert.ok(k.x >= 0 && k.x <= 800 && k.y >= 0 && k.y <= 330);
  assert.ok(s.doc.y <= 330 - G.DOC_R);
  run(s, 5);
  assert.ok(s.head.y <= 330 - G.KID_R);
}

// 14. Người chơi máy ở nhiều mức tay.
function gauss(r) { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
// skill: random = lái bừa; react = giây chậm phản ứng khi thầy khom người; noise = tay run (rad);
// block = biết chặn; pick = "near" (ăn bát gần nhất) hoặc "advice" (làm theo lời dặn trong game:
// ưu tiên bát sáng cùng số với một bé, bát nhỏ hơn ĐUÔI thì được, tránh bát mờ chen hàng).
function bot(seed, skill, w, h, onEv) {
  const s = G.newGame(seed, w || 360, h || 580), r = G.rng(seed * 13 + 5);
  let wobble = 0, next = 0, randAng = 0, seen = 0;
  while (!s.over && s.t < 900) {
    const H = s.head, d = s.doc;
    let want = null;
    if (skill.random) {
      if (s.t >= next) { randAng = r() * Math.PI * 2; next = s.t + 0.4 + r() * 0.6; }
      want = randAng;
    } else {
      seen = d.state === "tele" || d.state === "lunge" ? seen + DT : 0;
      const p = G.lungePath(s);
      if (p && skill.block && seen >= skill.react) { // lao vào đường lao, giữa thầy và bé cuối
        const ux = p.x2 - p.x1, uy = p.y2 - p.y1, L = Math.hypot(ux, uy) || 1;
        const k = s.kids[s.kids.length - 1];
        const u = Math.min(1, Math.max(0, ((k.x - p.x1) * ux + (k.y - p.y1) * uy) / L - 30) / L) * 0.6;
        want = Math.atan2(p.y1 + uy * u - H.y, p.x1 + ux * u - H.x);
      } else if (s.bowls.length) {
        const tv = G.tailValue(s);
        let best = null, bs = Infinity;
        for (const b of s.bowls) {
          let c = Math.hypot(b.x - H.x, b.y - H.y);
          if (c / G.speedAt(s.t) > b.life) c += 1e4;
          if (skill.pick === "advice") c += G.matches(s, b.v) ? -60 : b.v < tv ? 0 : 250;
          if (c < bs) { bs = c; best = b; }
        }
        want = Math.atan2(best.y - H.y, best.x - H.x);
      }
      if (s.t >= next) { wobble = gauss(r) * skill.noise; next = s.t + 0.25; }
      if (want != null) want += wobble;
    }
    G.setSteer(s, want);
    const ev = G.update(s, DT);
    if (onEv) onEv(s, ev);
  }
  return s;
}
function avg(list, f) { return list.reduce((a, x) => a + f(x), 0) / list.length; }
{
  const seeds = Array.from({ length: 24 }, (_, i) => i + 1);
  const MID = { react: 0.45, noise: 0.25, block: true }, GOOD = { react: 0.25, noise: 0.1, block: true };
  const firstCloud = [];
  const rnd = seeds.map((i) => bot(i, { random: true }));
  const weak = seeds.map((i) => bot(i, { react: 0.6, noise: 0.5, block: false, pick: "near" }));
  const mid = seeds.map((i) => { let c = null; const s = bot(i, { ...MID, pick: "advice" }, 360, 580, (st, ev) => { if (c == null && ev.some((e) => e.type === "cloud")) c = st.t; }); firstCloud.push(c); return s; });
  const midNear = seeds.map((i) => bot(i, { ...MID, pick: "near" }));
  const good = seeds.map((i) => bot(i, { ...GOOD, pick: "advice" }));
  const goodNear = seeds.map((i) => bot(i, { ...GOOD, pick: "near" }));
  const land = seeds.slice(0, 12).map((i) => bot(i, { ...MID, pick: "advice" }, 800, 360));
  const t = (l) => avg(l, (s) => s.t), sc = (l) => avg(l, (s) => s.score), blk = (l) => avg(l, (s) => s.stats.blocks) / avg(l, (s) => s.stats.lunges);
  const f = (l) => t(l).toFixed(0) + "/" + sc(l).toFixed(0);
  const fc = firstCloud.filter((x) => x != null).sort((a, b) => a - b), fcMed = fc[fc.length >> 1];
  console.log("Người chơi máy (giây sống / điểm): lái bừa " + f(rnd) + ", không biết chặn " + f(weak) +
    ", trung bình " + f(mid) + " (ăn bát gần nhất " + f(midNear) + "), giỏi " + f(good) + " (ăn bát gần nhất " + f(goodNear) + "), trung bình màn ngang " + f(land));
  console.log("  chặn được: lái bừa " + (100 * blk(rnd)).toFixed(0) + "%, trung bình " + (100 * blk(mid)).toFixed(0) + "%, giỏi " + (100 * blk(good)).toFixed(0) +
    "%; lên mây lần đầu (trung bình, trung vị) " + fcMed.toFixed(0) + " giây; lên mây trung bình " + avg(mid, (s) => s.stats.clouds).toFixed(1) + " lần");
  assert.ok(t(rnd) < 55 && t(rnd) < t(mid) / 2, "lái bừa thua nhanh");
  assert.ok(blk(rnd) < 0.4 && blk(mid) > 0.65 && blk(good) > blk(mid), "chặn là kỹ năng: lái bừa ít khi chặn trúng");
  assert.ok(t(weak) < t(mid) && t(mid) < t(good), "tay càng chắc trụ càng lâu");
  assert.ok(sc(weak) < sc(mid) && sc(mid) < sc(good));
  assert.ok(t(mid) > 60 && t(mid) < 180, "người chơi trung bình chơi khoảng 1–3 phút");
  assert.ok(t(land) > 60 && t(land) < 180, "màn ngang cũng khoảng 1–3 phút");
  assert.ok(good.every((s) => s.over && s.t < 600), "chơi giỏi rồi cũng bị xin đủ ba khúc");
  assert.ok(avg(mid, (s) => s.stats.clouds) >= 1, "người chơi trung bình thường lên mây được ít nhất một lần");
  assert.ok(fc.length >= 20 && fcMed >= 35 && fcMed <= 60, "lên mây lần đầu khoảng 35–60 giây");
  assert.ok(sc(mid) >= 1.2 * sc(midNear) && sc(good) >= 1.2 * sc(goodNear), "làm theo lời dặn (ăn bát sáng, tránh chen hàng) được điểm hơn hẳn ăn bát gần nhất");
  for (const s of [...rnd, ...weak, ...mid, ...good]) assert.ok(Number.isFinite(s.score) && strictlyDown(G.values(s)));
}

console.log("Rồng Rắn Lên Mây: mọi kiểm thử luật chơi đều qua.");
