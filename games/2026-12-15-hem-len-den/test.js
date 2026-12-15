const assert=require('node:assert/strict');
const {levels,blank,assess,ray,solutions}=require('./game');
for(const l of levels){
 const p=solutions(l,2);assert.equal(p.length,1);assert(assess(l,p[0]).win);
 assert.equal(assess(l,p[0]).use,l.cap);
 assert(!assess(l,blank(l)).win);
 const x=[...p[0]], j=x.findIndex(x=>x>=0);x[j]=-1;assert(!assess(l,x).win);
}
const l=levels[0];
assert.deepEqual(ray(l,0,1),[1,2]);
assert.deepEqual(ray({...l,walls:[]},0,1),[1,2,3]);
assert.deepEqual(assess(l,[-1,2]).spill,[13]);
assert(!assess(l,[1,2]).win);
const h=levels[2],s=solutions(h,1)[0],a=assess(h,s);
assert.equal(a.lit[h.targets.find(([,n])=>n===2)[0]],2);
console.log('Four distinct puzzles solved; wall, light and pin rules verified');
