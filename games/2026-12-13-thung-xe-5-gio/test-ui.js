'use strict';
// Offline harness: exercises DOM event handlers and state; does not test layout.
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const saved=new Map();
const js=fs.readFileSync(__dirname+'/game.js','utf8');
function documentRun(source){
 const ids=['levels','shiftTitle','count','now','board','items','rules','rotate','undo','clear','hint','check','share','status'];
 const doc={activeElement:null,querySelector:()=>null};
 class Element{
  constructor(){this.dataset={};this.children=[];this.textContent='';this.hidden=false;this.style={setProperty(){},gridTemplateColumns:''};}
  append(...v){this.children.push(...v);}
  replaceChildren(...v){this.children=v;}
  setAttribute(key,value){this[key]=String(value);}
  click(){if(!this.disabled)this.onclick?.();}
 }
 const nodes=Object.fromEntries(ids.map(id=>[id,new Element()]));
 doc.getElementById=(id)=>nodes[id];doc.createElement=()=>new Element();
 vm.runInNewContext(source,{document:doc,window:{addEventListener(){}},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}},{timeout:3000});
 return nodes;
}
const ui=documentRun(js);
assert.equal(ui.board.children.length,16);
ui.check.click();assert.match(ui.status.textContent,/Chưa đủ/);
for(let i=1;i<=4;i++){
 ui.levels.children[i].click();assert.equal(ui.count.textContent,'0 / 6 món');
 const before=ui.now.children[2].style.gridTemplateColumns;
 ui.rotate.click();assert.notEqual(ui.status.textContent,'');
 for(let n=0;n<6;n++){
  ui.hint.click();const tip=ui.board.children.find(x=>x.className.includes('tip'));assert.ok(tip);tip.click();
 }
 ui.check.click();assert.match(ui.status.textContent,/Xe lăn bánh/);assert.equal(ui.share.hidden,false);
 ui.undo.click();assert.equal(ui.count.textContent,'5 / 6 món');assert.equal(ui.share.hidden,true);
}
ui.levels.children[0].click();
for(let n=0;n<6;n++){ui.hint.click();ui.board.children.find(x=>x.className.includes('tip')).click();}
ui.check.click();assert.equal(saved.size,1);assert.match(ui.levels.children[0].textContent,/✓/);
const offline=fs.readFileSync(__dirname+'/choi-ngay.html','utf8').match(/<script>([\s\S]+)<\/script>/)[1];
const fresh=documentRun(offline);
assert.match(fresh.levels.children[0].textContent,/✓/);
assert.equal(fresh.board.children.length,16);
console.log('PASS: luồng nút ở cả 4 ca, gợi ý, xoay, chốt, hoàn tác, dấu đã chơi, và mã trong bản một tệp.');
