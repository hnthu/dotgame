"use strict";
// Năm bức tranh Tết 16×16 nằm dưới lớp giấy. Dấu chấm là nền trời đêm.
(function (root) {
  const PICTURES = [
    {
      name: "Dê Lửa",
      palette: { h: "#f5b83d", w: "#f6ecd6", k: "#2a1a12", p: "#f19a9a", o: "#ff7a2f", y: "#ffd23f" },
      rows: [
        "................",
        "..hh........hh..",
        ".h..h......h..h.",
        ".h.hh......hh.h.",
        "..hh.wwwwww.hh..",
        "....wwwwwwww....",
        "...wwkwwwwkww...",
        "...wwkwwwwkww...",
        "...wwwwwwwwww...",
        "....wwwwwwww....",
        ".....wwppww.....",
        ".....wwwwww.....",
        "......wwww......",
        "......owwo......",
        ".....oyooyo.....",
        "....o.o..o.o...."
      ]
    },
    {
      name: "Bánh Chưng",
      palette: { g: "#2e8b57", d: "#1f6b40", s: "#e8d9a8", y: "#ffd23f" },
      rows: [
        "................",
        ".y............y.",
        "..gggggggggggg..",
        "..gdgggssgggdg..",
        "..gggggssggggg..",
        "..gggggssggggg..",
        "..gggggssggggg..",
        "..ssssssssssss..",
        "..ssssssssssss..",
        "..gggggssggggg..",
        "..gggggssggggg..",
        "..gggggssggggg..",
        "..gdgggssgggdg..",
        "..gggggggggggg..",
        ".y............y.",
        "................"
      ]
    },
    {
      name: "Cành Mai",
      palette: { b: "#8a5a35", y: "#ffd23f", c: "#ff9f1c" },
      rows: [
        "................",
        "..........yy....",
        ".........ycy....",
        "..yy.....yyb....",
        ".ycy....b.......",
        ".yyb...b...yy...",
        "....b.b...ycy...",
        ".....b...bbyy...",
        "....yybbb.......",
        "...ycyb.........",
        "...yyb..........",
        ".....b...yy.....",
        "......b.ycy.....",
        ".......byy......",
        "........b.......",
        "........b......."
      ]
    },
    {
      name: "Đèn Lồng",
      palette: { r: "#e63946", y: "#ffd166", t: "#ffb703", l: "#ffe8a3" },
      rows: [
        ".......yy.......",
        ".......yy.......",
        ".....yyyyyy.....",
        "....rrrrrrrr....",
        "...rrrllllrrr...",
        "..rrrllllllrrr..",
        "..rrllllllllrr..",
        "..rrllllllllrr..",
        "..rrrllllllrrr..",
        "...rrrllllrrr...",
        "....rrrrrrrr....",
        ".....yyyyyy.....",
        ".......tt.......",
        "......tttt......",
        "......t..t......",
        "......t..t......"
      ]
    },
    {
      name: "Bao Lì Xì",
      palette: { r: "#d62828", y: "#fcbf49" },
      rows: [
        "................",
        "...rrrrrrrrrr...",
        "...ryyyyyyyyr...",
        "...rryyyyyyrr...",
        "...rrryyyyrrr...",
        "...rrrryyrrrr...",
        "...rrrryyrrrr...",
        "...rrryyyyrrr...",
        "...rryyrryyrr...",
        "...rrrrrrrrrr...",
        "...rrrryyrrrr...",
        "...rrryrryrrr...",
        "...rrrryyrrrr...",
        "...rrrrrrrrrr...",
        "...rrrrrrrrrr...",
        "................"
      ]
    }
  ];
  if (typeof module !== "undefined" && module.exports) module.exports = { PICTURES };
  else root.PhaoArt = { PICTURES };
})(typeof window !== "undefined" ? window : globalThis);
