'use strict';
const tutorial={n:4,lamps:[4,9],walls:[3],targets:[[5,1],[6,1],[7,1]],quiet:[13],cap:1};
const [first,hard]=[{"n":5,"lamps":[11,12,16,9],"walls":[6],"targets":[[10,1],[17,1],[22,1]],"quiet":[21,8],"cap":2},{"n":6,"lamps":[1,17,32,22,20,30],"walls":[3,19,34],"targets":[[14,2],[16,1],[15,1],[2,1]],"quiet":[8,5,10,4],"cap":3}];
const finale={...hard,lamps:[...hard.lamps,35],targets:[...hard.targets,[29,1]],cap:4};
const levels=[
 {id:'truoc-ngo',name:'Trước ngõ',note:'Một đèn đủ sáng cả ba ô lối đi.',...tutorial},
 {id:'qua-goc',name:'Qua góc hẻm',note:'Dùng hai đèn. Cửa sổ trăng phải tối.',...first},
 {id:'san-chung',name:'Sân chung',note:'Ô có số 2 cần hai luồng đèn cùng rọi.',...hard},
 {id:'cuoi-hem',name:'Cuối hẻm',note:'Thêm một lối đi xa nhưng chỉ thêm đúng một pin.',...finale}
];
const dirs=[[0,-1,'↑','Lên'],[1,0,'→','Phải'],[0,1,'↓','Xuống'],[-1,0,'←','Trái']];
function ray(l,k,d){
 let x=k%l.n,y=Math.floor(k/l.n),out=[];const [dx,dy]=dirs[d];
 for(let i=0;i<3;i++){x+=dx;y+=dy;const k=y*l.n+x;if(x<0||y<0||x>=l.n||y>=l.n||l.walls.includes(k))break;out.push(k);}
 return out;
}
function blank(l){return l.lamps.map(()=>-1);}
function assess(l,s){
 const lit=Array(l.n*l.n).fill(0);let use=0;
 s.forEach((d,i)=>{if(d>=0){use++;for(const k of ray(l,l.lamps[i],d))lit[k]++;}});
 const missing=l.targets.filter(([k,n])=>lit[k]<n), spill=l.quiet.filter(k=>lit[k]>0);
 return {lit,use,missing,spill,win:use<=l.cap&&!missing.length&&!spill.length};
}
function solutions(l,limit=2){
 const rays=l.lamps.map(k=>dirs.map((_,d)=>ray(l,k,d))), out=[], s=blank(l),lit=Array(l.n*l.n).fill(0);
 function run(i,left){
  if(out.length>=limit)return;
  if(i===s.length){if(l.targets.every(([k,n])=>lit[k]>=n))out.push([...s]);return;}
  s[i]=-1;run(i+1,left);
  if(!left)return;
  rays[i].forEach((rr,d)=>{if(!rr.some(k=>l.quiet.includes(k))&&rr.some(k=>l.targets.some(([j])=>j===k))){s[i]=d;rr.forEach(k=>lit[k]++);run(i+1,left-1);rr.forEach(k=>lit[k]--);}});
 }
 run(0,l.cap);return out;
}
if(typeof module==='object')module.exports={levels,blank,assess,ray,solutions};
if(typeof document==='object'){
 const el=id=>document.getElementById(id),board=el('board'),sel=el('level');
 const base='https://hnthu.github.io/dotgame/games/2026-12-15-hem-len-den/';
 const q=new URLSearchParams(location.search).getAll('man');
 let idx=q.length===1?Math.max(0,levels.findIndex(l=>l.id===q[0])):0;
 let l,s,active,past,hints,done,taps;
 for(const v of levels){const o=document.createElement('option');o.value=v.id;o.textContent=v.name;sel.append(o);}
 const notice=t=>el('notice').textContent=t;
 function setup(i){
  idx=i;l=levels[i];s=blank(l);active=0;past=[];hints=0;taps=0;done=false;
  sel.value=l.id;el('brief').textContent=l.note;el('copy').hidden=true;
  notice('Chọn một đèn A, B… rồi bấm mũi tên.');render();
 }
 function render(){
  const {lit,missing,spill,use}=assess(l,s);
  el('stats').textContent='Pin '+use+'/'+l.cap+' · Sáng '+(l.targets.length-missing.length)+'/'+l.targets.length+' · Rọi nhầm '+spill.length;
  el('selected').textContent='Đèn '+String.fromCharCode(65+active);
  board.style.setProperty('--n',l.n);const focus=document.activeElement?.dataset?.lamp;
  board.replaceChildren(...lit.map((value,k)=>{
   const i=l.lamps.indexOf(k),t=l.targets.find(([j])=>k===j),quiet=l.quiet.includes(k),wall=l.walls.includes(k);
   const b=document.createElement(i>=0?'button':'div');b.className='tile';
   if(value)b.classList.add('lit');
   if(wall){b.classList.add('wall');b.textContent='▰';b.setAttribute('aria-label','Tường');}
   if(quiet){b.classList.add('quiet');if(value)b.classList.add('spill');b.textContent=value?'☾!':'☾';b.setAttribute('aria-label',value?'Cửa sổ bị rọi':'Cửa sổ tối');}
   if(t){b.classList.add('target'); if(value>=t[1])b.classList.add('met');b.textContent=(value>=t[1]?'✓':t[1]);b.setAttribute('aria-label','Lối đi: '+value+'/'+t[1]+' luồng sáng');}
   if(i>=0){
    b.type='button';b.dataset.lamp=i;b.classList.add('lamp');b.setAttribute('aria-pressed',i===active);
    const letter=String.fromCharCode(65+i),d=s[i];b.textContent=letter+' '+(d<0?'·':dirs[d][2]);
    b.setAttribute('aria-label','Đèn '+letter+' '+(d<0?'đang tắt':'hướng '+dirs[d][3]));
    b.onclick=()=>{active=i;render();};
   }
   return b;
  }));
  if(focus!==undefined)board.querySelector('[data-lamp="'+focus+'"]')?.focus({preventScroll:true});
  el('undo').disabled=!past.length;el('hint').disabled=done;el('share').hidden=!done;el('next').hidden=!done||idx===levels.length-1;
  el('check').disabled=done;
 }
 function set(d){
  if(done||s[active]===d)return;
  if(d>=0&&s[active]<0&&assess(l,s).use>=l.cap){notice('Hết pin. Tắt bớt một đèn trước.');return;}
  past.push([...s]);s[active]=d;taps++;
  const a=assess(l,s);notice(a.spill.length?'Đèn đang rọi vào cửa sổ.':a.win?'Đủ sáng, không rọi cửa sổ. Bấm Kiểm tra!':'Đã đổi hướng đèn.');render();
 }
 document.querySelectorAll('[data-dir]').forEach(b=>b.onclick=()=>set(Number(b.dataset.dir)));
 sel.onchange=()=>setup(levels.findIndex(x=>x.id===sel.value));
 el('undo').onclick=()=>{if(!past.length)return;s=past.pop();done=false;el('copy').hidden=true;notice('Đã hoàn tác một lần chỉnh.');render();};
 el('reset').onclick=()=>setup(idx);el('next').onclick=()=>setup(idx+1);
 el('check').onclick=()=>{
  const a=assess(l,s);done=a.win;notice(done?'Hẻm đã lên đèn! '+taps+' lần chỉnh, '+hints+' gợi ý.':(a.missing.length?'Còn '+a.missing.length+' ô chưa đủ sáng. ':'')+(a.spill.length?'Còn '+a.spill.length+' cửa sổ bị rọi.':''));render();
 };
 el('hint').onclick=()=>{
  const goal=solutions(l,1)[0];const i=s.findIndex((d,k)=>d!==goal[k]&&goal[k]<0);
  const next=i>=0?i:s.findIndex((d,k)=>d!==goal[k]);if(next<0){notice('Bấm Kiểm tra để hoàn tất.');return;}
  hints++;active=next;const d=goal[next];notice('Gợi ý: Đèn '+String.fromCharCode(65+next)+(d<0?' nên tắt.':' nên rọi '+dirs[d][3].toLowerCase()+'.'));render();
 };
 el('share').onclick=async()=>{
  const t='Hẻm Lên Đèn · '+l.name+' · '+taps+' lần chỉnh · '+hints+' gợi ý. Thử đúng màn: '+base+'?man='+l.id;
  try{await navigator.clipboard.writeText(t);notice('Đã chép thử thách.');}catch{const b=el('copy');b.hidden=false;b.value=t;b.focus();b.select();}
 };
 setup(idx);
}
