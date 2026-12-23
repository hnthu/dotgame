"use strict";
// Kiểm nội dung và luật: node test.js
const assert = require("node:assert/strict"), G = require("./game.js"), B = require("./bai.js");
let dem = 0; const N = 260;
const NFC = (s, o) => assert.equal(s, s.normalize("NFC"), "dấu chưa chuẩn: " + o);
function duyet(x, o) { if (typeof x === "string") { NFC(x, x); assert.ok(x.trim() || x === "", o); assert.ok(!/ {2}/.test(x), "thừa dấu cách: " + x); } else if (x && typeof x === "object") for (const k in x) duyet(x[k], o + "." + k); }
duyet(B, "bai");

// ---------- Đặt dấu thanh ----------
for (const [d, v, t, r] of [["ch", "uôi", 1, "chuối"], ["r", "ua", 2, "rùa"], ["s", "ưa", 4, "sữa"], ["ng", "ưa", 5, "ngựa"], ["m", "eo", 2, "mèo"], ["t", "ao", 1, "táo"], ["g", "âu", 1, "gấu"], ["b", "anh", 1, "bánh"], ["h", "oa", 2, "hoà"], ["th", "o", 3, "thỏ"], ["v", "it", 5, "vịt"], ["đ", "en", 2, "đèn"], ["tr", "ưng", 1, "trứng"], ["ngh", "e", 1, "nghé"], ["n", "âm", 1, "nấm"], ["v", "oi", 2, "vòi"], ["m", "ươi", 2, "mười"], ["t", "oan", 1, "toán"]]) assert.equal(G.ghepTieng(d, v, t), r);

// ---------- Lớp 1: mọi cách ghép đều sạch, đúng luật viết ----------
const TUC = new Set("cặc lồn buồi đụ địt đéo dái cứt đĩ ỉa đái lìn bú vú đít đù đệt chịch hiếp điếm trôn trym cu ngu chết hĩm bòi dâm".split(" ").map((s) => s.normalize("NFC")));
for (const [pic, cue, d, v, t, xd, xv, xt] of B.TIENG) {
  assert.equal(cue.split("_").length, 2, cue); assert.ok(xd !== d && xv !== v && !xt.includes(t), cue);
  if (/[ptc]$|ch$/.test(v)) assert.ok([t, ...xt].every((x) => x === 1 || x === 5), "vần khép chỉ có sắc, nặng: " + v);
  assert.ok(/^[ieê]/.test(v) ? !/^(c|g|ng)$/.test(d) : !/^(k|gh|ngh)$/.test(d), "sai luật chính tả: " + d + v);
  for (const a of [d, xd]) for (const b of [v, xv]) for (const c of [t, ...xt]) assert.ok(!TUC.has(G.ghepTieng(a, b, c)), `${pic} ghép ra ${G.ghepTieng(a, b, c)}`);
}
for (const [, cum, sol, x, ca] of B.LUAT) { assert.equal(cum.replace("_", sol[0]).replace("_", sol[1]), ca); assert.ok(!x.some((k) => sol.includes(k)), ca); cum.split("_").slice(1).forEach((s, i) => { const truoc = /^[ieê]/.test(s.normalize("NFD").replace(/[\u0300\u0301\u0303\u0309\u0323]/g, "").normalize("NFC")); if (/^(c|g|ng)$/.test(sol[i])) assert.ok(!truoc, ca); if (/^(k|gh|ngh)$/.test(sol[i])) assert.ok(truoc, ca); }); }
for (const c of [...B.HAICAU, ...B.CHUVI]) { assert.equal(c.split(" | ").length, 2, c); assert.ok(c.split(" ").length <= 13, "câu dài quá: " + c); }
for (const [c, a, b, x] of B.KETTU) { assert.equal(c.split("_").length, 3, c); assert.equal(new Set([a, b, ...x]).size, 4); }
for (const [e, a, b] of Object.values(B.TUHINH).flat()) assert.ok(e && a && b);
for (const k in B.TUHINH) { const w = B.TUHINH[k].map((x) => x[1]), e = B.TUHINH[k].map((x) => x[0]); assert.equal(new Set(w).size, w.length); assert.equal(new Set(e).size, e.length); assert.ok(w.length >= 24, "lớp " + k); }
{ const m = Object.values(B.TULOAI).flat(); assert.equal(new Set(m).size, m.length, "một từ không nằm ở hai loại"); }
for (const ds of [B.TRAINGHIA, B.CUNGNGHIA]) { const w = Object.values(ds).flat(2); assert.equal(new Set(w).size, w.length, "từ lặp ở hai cặp"); }
for (const c of B.DAUCAU["!"]) assert.match(c, /^(Ôi|A|Chà|Ồ|Chao ôi), /); for (const k of [".", "?", "!"]) assert.ok(B.DAUCAU[k].length >= 12);

// ---------- Mọi bộ sinh, mọi lớp, mọi mức ----------
const so1 = (s) => +s.replace(/ /g, "").replace(",", "."), cacSo = (s) => (s.match(/\d+(?: \d{3})*(?:,\d+)?/g) || []).map(so1);
function toan(t) { const n = cacSo(t.ask); switch (t.skill) { case "bu": return n[0] - n[1]; case "bot": return n[0] - n[1]; case "tam": return n[0] / n[1]; case "phan": return n[2] / n[1]; case "frac": return t.n * n[0] / n[1]; case "san": return t.cols.reduce((a, b) => a + b) / t.cols.length; case "pct": return n[0] * n[1] / 100 / (n[1] / t.n); case "dec": return Math.round((n[0] - so1(t.thuoc[0])) / ((so1(t.thuoc[1]) - so1(t.thuoc[0])) / 10) * 1e6) / 1e6; } }
function moiCach(p, n, inf) { let r = [[]]; for (let i = 0; i < n; i++) r = r.flatMap((a) => p.map((_, j) => j).filter((j) => inf || !a.includes(j)).map((j) => [...a, j])); return [...new Map(r.map((a) => a.map((j) => p[j])).map((a) => [a.join("|"), a])).values()]; }
const loi = (j, t) => { assert.ok(j.thay && j.goi, t.skill + " thiếu lời gợi ý"); for (const s of [j.thay, j.goi]) { assert.ok(!/undefined|NaN|null|\[object/.test(s), t.skill + ": " + s); NFC(s, s); assert.ok(s.length <= 96, "gợi ý dài quá: " + s); } };
for (const m in G.MON) for (const l in G.MON[m].lop) for (const id of G.MON[m].lop[l]) { assert.ok(G.TENKN[id], id); for (const lv of [1, 2, 3]) { const used = {};
  for (let s = 0; s < N; s++) { const t = G.make(id, +l, lv, G.rng(s * 7919 + lv * 31), s % 2 ? used : {}); dem++; assert.ok(t.ask.length <= 66, t.ask); assert.ok(t.done.length <= 150, t.done); for (const q of [t.ask, t.done]) { assert.ok(!/undefined|NaN/.test(q), id + q); NFC(q, q); }
    if (["cut", "sheet", "level"].includes(t.kind)) { const max = t.kind === "cut" ? t.n : t.kind === "sheet" ? t.rows : t.max, nhan = []; for (let k = 1; k <= max; k++) { const j = t.judge(k); if (j.ok) nhan.push(k); else loi(j, t); } assert.equal(toan(t), t.sol, t.ask); assert.ok(nhan.includes(t.sol)); assert.equal(nhan.length, 1, t.ask + nhan); assert.ok(Number.isInteger(t.sol)); if (t.kind === "cut") assert.ok(t.n <= 30); }
    else if (t.kind === "build") { assert.ok(t.need <= 99 && t.have + t.sol[0] * 10 + t.sol[1] === t.need); for (let a = 0; a <= 9; a++) for (let b = 0; b <= 9; b++) { const j = t.judge([a, b]); assert.equal(j.ok, t.have + a * 10 + b === t.need); if (!j.ok) loi(j, t); } }
    else if (t.kind === "slots") { let k = 0; const ds = moiCach(t.pieces, t.nSlot, t.inf); for (const a of ds) { const j = t.judge(a); if (j.ok) k++; else loi(j, t); if (t.dien && !t.lac(a).length) assert.ok(t.dien(a)); } if (id === "tuloai") assert.ok(k >= 1); else assert.equal(k, 1, t.ask + " " + t.sol + " có " + k + " đáp án"); assert.ok(t.judge(t.sol).ok); assert.ok(k / ds.length <= 1 / 5.9 && (id === "tuloai" || !t.kieu || t.kieu.reduce((a, x) => a * x.length, 1) >= 6), `${id} mức ${lv} đoán mò ${k}/${ds.length}`); if (id === "tru") { const n = cacSo(t.ask); assert.equal(+t.sol.join(""), n[0] - n[1]); } if (id === "du") { const n = cacSo(t.ask); assert.deepEqual(t.sol.map(Number), [Math.floor(n[0] / n[1]), n[0] % n[1]]); assert.ok(+t.sol[1] > 0); } }
    else if (t.kind === "syll") { const [a, b, c] = [0, 1, 2].map((i) => t.pieces.filter((p) => p.s === i).map((p) => p.v)); let k = 0, n = 0; for (const x of a) for (const y of b.length ? b : [t.sol[1]]) for (const z of c) { const j = t.judge([x, y, z]); n++; if (j.ok) k++; else loi(j, t); } assert.equal(k, 1); assert.ok(n >= 6, t.cue); }
    else if (t.kind === "words") { let k = 0; for (let i = 1; i < t.words.length; i++) { const j = t.judge(i); if (j.ok) { k++; assert.equal(i, t.sol); } else loi(j, t); } assert.equal(k, 1); }
    else { assert.equal(t.kind, "pairs"); const c = t.cards; assert.ok(c.length >= 4 && c.length <= 8 && c.length % 2 === 0); const gia = (x) => x.vien || (/^\d+\/\d+$/.test(x.t) ? eval(x.t) : /%/.test(x.t) ? parseFloat(x.t) / 100 : so1(x.t)); for (let i = 0; i < c.length; i++) for (let j = 0; j < c.length; j++) { if (i === j) continue; const ok = t.judge(i, j, c); assert.equal(ok, c[i].p === c[j].p); if (id === "bangnhau") assert.equal(ok, Math.abs(gia(c[i]) - gia(c[j])) < 1e-9, c[i].t + " " + c[j].t); if (id === "cap10") assert.equal(ok, gia(c[i]) + gia(c[j]) === t.tong); } for (const x of c) { assert.ok(x.t || x.pic); const g0 = t.goi(x.t || x.ten, x); assert.ok(g0 && !/undefined/.test(g0)); } }
  } } }
// giới hạn theo lớp: lớp 1 không cộng trừ quá 10, lớp 2 chỉ bảng 2 và 5
for (let s = 0; s < 400; s++) for (const lv of [1, 2, 3]) { const r = G.rng(s + 9); for (const id of ["bu", "bot"]) assert.ok(cacSo(G.make(id, 1, lv, r).ask).every((n) => n <= 10)); assert.ok([2, 5].includes(G.make("tam", 2, lv, r).w)); assert.ok(G.make("tam", 3, lv, r).w <= 9); }

// ---------- Không lặp câu khi còn câu mới ----------
{ const used = {}, thay = new Set(), r = G.rng(3); for (let i = 0; i < B.HAICAU.length; i++) thay.add(G.make("haicau", 2, 1, r, used).key); assert.equal(thay.size, B.HAICAU.length); }

// ---------- Lượt, mức, lưu ----------
assert.equal(G.SOBAI, 6); for (const m in G.MON) { assert.equal(G.BAN.filter((x) => x.mon === m).length, 4); assert.equal(G.DO.filter((x) => x.mon === m).length, 4); for (let l = 1; l <= 5; l++) { const d = [0, 1, 2, 3, 4, 5].map((i) => G.dang(m, l, i, null)); assert.ok(new Set(d).size >= 2, "mỗi lượt có ít nhất hai kiểu"); assert.equal(G.dang(m, l, 5, d[0]), d[0], "miếng cuối quay lại dạng bé vướng"); } }
{ const S = G.MOI(); for (let i = 0; i < 3; i++) G.ghi(S, 3, "tam", 1); assert.equal(G.muc(S, 3, "tam").lv, 2); G.ghi(S, 3, "tam", 3); assert.equal(G.muc(S, 3, "tam").lv, 2); G.ghi(S, 3, "tam", 4); assert.equal(G.muc(S, 3, "tam").lv, 1); assert.deepEqual(G.docLuu(JSON.stringify(S)).kn, S.kn); }
for (const x of ["", "null", "{", "[]", '{"v":9}', '{"v":1,"lop":77,"kn":5}']) { const S = G.docLuu(x); assert.equal(S.v, 1); assert.ok(S.lop >= 0 && S.lop <= 5); assert.equal(typeof S.kn, "object"); }
console.log(`Làng Bột Dẻo: ${dem} bài tự sinh đều đúng một đáp án, nội dung sạch.`);
