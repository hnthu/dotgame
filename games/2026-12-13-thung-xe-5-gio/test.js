'use strict';
const assert=require('node:assert/strict');
const {scenarios,solve,ruleState,footprint,rotated}=require('./game.js');
for (const s of scenarios) {
 const p=solve(s);assert.ok(p,s.title);assert.equal(Object.keys(p).length,6);
 const x=Object.values(p).flatMap(o=>o.cells);assert.equal(x.length,new Set(x).size);
 assert.ok(x.every(c=>c>=0&&c<16&&!s.blocked.includes(c)));
 assert.deepEqual(ruleState(s,p),[true,true,true]);
 const a=p[0];assert.deepEqual(footprint(s.items[0].shape,a.rot,a.at),a.cells);
 assert.equal(solve(s,{[s.first]:{cells:[10]}}),null);
}
assert.equal(footprint([[0,0],[1,0]],0,3),null);
assert.deepEqual(rotated([[0,0],[1,0]],1),[[0,0],[0,1]]);
console.log('PASS: 4 ca, đặt ô, xoay, điều kiện và nhánh không còn lời giải.');
