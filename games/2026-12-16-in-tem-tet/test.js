const assert=require("node:assert/strict");
const {levels,print,count,solved}=require("./game.js");
assert.equal(levels.length,4);
for(const l of levels){const matches=[];for(let b=0;b<1<<l.deck.length;b++){const independent=Array.from({length:25},(_,j)=>l.deck.filter((a,i)=>Boolean(b & (1<<i)) && a.includes(j)).length);assert.deepEqual(print(l.deck,b),independent);if(independent.join("")===l.target)matches.push(b);assert.equal(solved(l,b),count(b)===l.k&&independent.join("")===l.target)}
assert.equal(matches.length,1);assert.equal(count(matches[0]),l.k);assert.ok(l.target.includes("2"));console.log(l.name,matches[0]);}
