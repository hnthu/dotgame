const assert=require('node:assert/strict');
const {levels,start,win,move,solve,expired,ready}=require('./game');
for(const [i,l] of levels.entries()){
 let s=start(); const p=solve(l,s);assert(p);assert.equal(p.cost,[3,4,6,7][i]);
 for (const o of p.steps){const n=move(l,s,o.ids,o.cross);assert(n);assert.equal(n.beat,s.beat+1);s=n;}
 assert(win(l,s));assert.equal(move(l,s,[],true),null);
}
const l=levels[1],s=start();
assert(!ready(l,s,1));assert.equal(move(l,s,[0,0],true),null);
const cs=move(l,s,[0],true);assert(!win(l,s));assert.equal(cs.side,1);assert.equal(s.side,0);assert(ready(l,cs,1));assert.equal(move(l,cs,[1],true),null);
const w=move(l,s,[],false);assert.equal(expired(l,w)[0].name,'Hũ mắm');assert.equal(solve(l,w),null);
const f=levels[3];assert(solve(f,start()).steps.some(o=>o.cross&&!o.ids.length));
console.log('All four solutions and rule checks passed');
