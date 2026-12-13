'use strict';
const N=4, colors=['#ffc073','#96dfed','#daf47f','#ffd89e','#edabca','#c5baf8'];
const cellshape=[[0,0]], bar2=[[0,0],[1,0]], bar3=[[0,0],[1,0],[2,0]], bend=[[0,0],[1,0],[0,1]];
const items=(specs)=>specs.map(([name,short,shape],id)=>({id,name,short,shape,color:colors[id]}));
const scenarios=[
 {title:'Đơn qua hẻm',blocked:[5,15],a:0,b:1,first:2,bottom:4,items:items([['Bánh mì nóng','MÌ',bar3],['Chè đá','CHÈ',bar2],['Đơn hẻm 12','H12',bar2],['Rau thơm','RAU',bend],['Trà tắc','TRÀ',bar2],['Khăn giấy','KHĂN',cellshape]])},
 {title:'Cơn mưa bất chợt',blocked:[3,13],a:0,b:1,first:2,bottom:4,items:items([['Xôi nóng','XÔI',bend],['Sữa chua','SỮA',bar2],['Đơn đầu ngõ','NGÕ',bar2],['Bánh cuốn','CUỐN',bar3],['Nước mía','MÍA',bar2],['Muỗng','MUỖNG',cellshape]])},
 {title:'Ca qua cầu',blocked:[6,8],a:0,b:1,first:2,bottom:4,items:items([['Bắp nóng','BẮP',bar2],['Rau câu đá','RAU',bar3],['Đơn chân cầu','CẦU',bar2],['Bánh bao','BAO',bend],['Nước sâm','SÂM',bar2],['Ống hút','ỐNG',cellshape]])},
 {title:'Sát giờ đóng chợ',blocked:[1,12],a:0,b:1,first:2,bottom:4,items:items([['Bánh giò nóng','GIÒ',bar3],['Yaourt đá','YA',bar2],['Đơn cổng chợ','CHỢ',bar2],['Nem cuốn','NEM',bend],['Cà phê','CÀ',bar2],['Túi giấy','TÚI',cellshape]])}
];
const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const dailyIndex=((Math.floor(Date.parse(date+'T00:00:00Z')/86400000)%scenarios.length)+scenarios.length)%scenarios.length;
function rotated(shape,rot){
 let t=shape.map(p=>p.slice());
 for(let i=0;i<rot;i++) t=t.map(([x,y])=>[-y,x]);
 const x=Math.min(...t.map(p=>p[0])),y=Math.min(...t.map(p=>p[1]));
 return t.map(p=>[p[0]-x,p[1]-y]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
}
function footprint(shape,rot,at){
 const col=at%N,row=Math.floor(at/N),out=[];
 for(const [x,y] of rotated(shape,rot)){if(col+x>=N||row+y>=N)return null;out.push((row+y)*N+col+x);}
 return out;
}
const nextTo=(a,b)=>Math.abs((a%N)-(b%N))+Math.abs(Math.floor(a/N)-Math.floor(b/N))===1;
function ruleState(s,placed) {
 const hot=placed[s.a],cool=placed[s.b],first=placed[s.first],bottom=placed[s.bottom];
 return [first?first.cells.some(i=>i<N):null,
   hot&&cool?!hot.cells.some(i=>cool.cells.some(j=>nextTo(i,j))):null,
   bottom?bottom.cells.some(i=>i>=12):null];
}
function solve(s,fixed={}){
 const placed={...fixed}, used=new Set(s.blocked);
 for(const p of Object.values(placed))for(const i of p.cells){if(used.has(i))return null;used.add(i);}
 if(ruleState(s,placed).includes(false))return null;
 const options=s.items.map(item=>{
   const m=new Map();
   for(let r=0;r<4;r++)for(let p=0;p<16;p++){
     const cells=footprint(item.shape,r,p);
     if(cells&&!cells.some(i=>s.blocked.includes(i))&&!ruleState(s,{[item.id]:{cells}}).includes(false))
      if(!m.has(cells.join('-')))m.set(cells.join('-'),{at:p,rot:r,cells});
   }
   return [...m.values()];
 });
 const order=s.items.filter(i=>!placed[i.id]).map(i=>i.id).sort((a,b)=>options[a].length-options[b].length);
 function go(k){
   if(k===order.length)return {...placed};
   const id=order[k];
   for(const o of options[id]){
     if(o.cells.some(c=>used.has(c)))continue;
     placed[id]=o;
     if(!ruleState(s,placed).includes(false)){
       for(const c of o.cells)used.add(c);
       const got=go(k+1);if(got)return got;
       for(const c of o.cells)used.delete(c);
     }
     delete placed[id];
   }
   return null;
 }
 return go(0);
}
let mode='daily',s=scenarios[dailyIndex],selected=0,rot=0,placed={},history=[],hinted=null,won=false,hintCount=0;
const $=id=>document.getElementById(id);
const el=(tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label)n.textContent=label;return n;};
const status=(message,kind='')=>{const e=$('status');e.textContent=message;e.dataset.kind=kind;};
const btn=(cls,label,fn,key)=>{const b=el('button',cls,label);b.type='button';b.onclick=fn;if(key)b.dataset.focus=key;return b;};
const memory={done:false};
function past(){try{return memory.done||localStorage.getItem('thungxe:'+date)==='yes';}catch{return memory.done;}}
function switchMode(key){
 mode=key;s=scenarios[key==='daily'?dailyIndex:Number(key)];selected=0;rot=0;placed={};history=[];hinted=null;won=false;hintCount=0;
 status('Chọn món, rồi chạm ô trống để đặt.');render();
}
function remember(){history.push({placed:{...placed},rot,selected});won=false;hinted=null;}
function visual(item,r){
 const shape=rotated(item.shape,r);
 const a=el('span','shape');a.style.setProperty('--piece',item.color);a.style.gridTemplateColumns='repeat('+Math.max(2,1+Math.max(...shape.map(p=>p[0])))+',7px)';a.setAttribute('aria-hidden','true');
 for(const [x,y] of shape){const i=el('i');i.style.gridColumn=x+1;i.style.gridRow=y+1;a.append(i);}return a;
}
function cellClick(at){
 const taken=Object.entries(placed).find(([,v])=>v.cells.includes(at));
 if(taken){remember();selected=Number(taken[0]);rot=taken[1].rot;delete placed[selected];status('Đã nhấc '+s.items[selected].name.toLowerCase()+' ra.');render();return;}
 const item=s.items[selected];
 if(!item||placed[item.id]){status('Chọn một món chưa xếp ở phiếu giao.');return;}
 const cells=footprint(item.shape,rot,at), busy=[...s.blocked,...Object.values(placed).flatMap(p=>p.cells)];
 if(!cells||cells.some(c=>busy.includes(c))){status('Không vừa ở đây. Thử xoay món hoặc chọn ô khác.','error');return;}
 remember();placed[item.id]={at,rot,cells};
 selected=s.items.find(i=>!placed[i.id])?.id??null;rot=0;
 status(selected===null?'Đã xếp đủ 6 món. Kiểm tra ba điều rồi chốt chuyến.':'Đã đặt '+item.name.toLowerCase()+'.');render();
}
function render(){
 const focus=document.activeElement?.dataset.focus;
 const l=$('levels');l.replaceChildren();
 for(const [key,label] of [['daily','Hôm nay'+(past()?' ✓':'')],...scenarios.map((x,i)=>[String(i),'Ca '+(i+1)])]){
   const b=btn('',label,()=>switchMode(key),'level'+key);b.setAttribute('aria-pressed',mode===key);l.append(b);
 }
 $('shiftTitle').textContent=s.title;$('count').textContent=Object.keys(placed).length+' / '+s.items.length+' món';
 const now=$('now'), activeItem=s.items[selected];
 now.replaceChildren(el('b','',activeItem?'Đang cầm':'Đủ hàng'),el('span','',activeItem?activeItem.name:'Kiểm tra phiếu giao để chốt.'));
 if(activeItem)now.append(visual(activeItem,rot));
 const board=$('board');board.replaceChildren();
 for(let i=0;i<16;i++){
   const hit=s.items.find(x=>placed[x.id]?.cells.includes(i));
   const closed=s.blocked.includes(i);
   const b=btn('cell'+(hit?' packed':closed?' closed':'')+(hinted?.cells.includes(i)?' tip':''),hit?hit.short:closed?'×':'',()=>cellClick(i),'cell'+i);
   b.disabled=closed;b.dataset.at=i;b.setAttribute('aria-label','Hàng '+(Math.floor(i/4)+1)+', cột '+(i%4+1)+(hit?', '+hit.name:closed?', chân khóa':', trống'));
   if(hit)b.style.setProperty('--piece',hit.color);
   board.append(b);
 }
 const tray=$('items');tray.replaceChildren();
 for(const it of s.items){
   const p=placed[it.id], active=selected===it.id;
   const b=btn('item'+(p?' is-packed':''),'',()=>{if(p){cellClick(p.at);return;}selected=it.id;rot=0;hinted=null;render();},'item'+it.id);b.setAttribute('aria-pressed',active);
   const label=el('span');label.append(el('b','',it.name),el('small','',p?'Đã xếp · nhấc ra':active?'Đang chọn':'Chờ xếp'));
   b.append(visual(it,p?p.rot:active?rot:0),label);tray.append(b);
 }
 const rules=[
   s.items[s.first].name+': chạm hàng trên cùng.',
   s.items[s.a].name+' và '+s.items[s.b].name.toLowerCase()+': không chung cạnh.',
   s.items[s.bottom].name+': chạm hàng dưới cùng.'
 ];
 $('rules').replaceChildren(...rules.map((t,i)=>el('li',ruleState(s,placed)[i]===true?'pass':'',t)));
 $('rotate').disabled=selected===null;$('undo').disabled=history.length===0;
 $('share').hidden=!won;
 if(focus)document.querySelector('[data-focus="'+focus+'"]')?.focus({preventScroll:true});
}
function check(){
 if(Object.keys(placed).length<s.items.length){status('Chưa đủ hàng. Xếp cả 6 món rồi chốt.','error');return;}
 if(!ruleState(s,placed).every(Boolean)){status('Chưa giao được. Xem điều nào chưa có dấu ✓ rồi xếp lại.','error');return;}
 won=true;if(mode==='daily'){memory.done=true;try{localStorage.setItem('thungxe:'+date,'yes');}catch{}}
 status('Xe lăn bánh! Bạn giao đủ 6 món'+(hintCount?' · đã dùng '+hintCount+' gợi ý.':' mà không cần gợi ý.'),'ok');render();
}
function hint(){
  if(Object.keys(placed).length===s.items.length){if(ruleState(s,placed).every(Boolean)){status('Cả ba điều đã đúng. Chốt chuyến để hoàn thành.');return;}}
  const a=solve(s,placed);
  hintCount++;
  if(!a){hinted=null;status('Cách xếp hiện tại không còn đường hoàn thành. Hoàn tác hoặc nhấc một món ra.','error');render();return;}
  if(!a[selected])selected=s.items.find(i=>!placed[i.id]).id;
  const p=a[selected];rot=p.rot;hinted=p;render();status('Xoay mẫu sẵn rồi: đặt '+s.items[selected].name.toLowerCase()+' tại góc trên trái của vùng viền xanh.');
}
function rotate(){if(selected===null)return;rot=(rot+1)%4;hinted=null;render();status('Đã xoay '+s.items[selected].name.toLowerCase()+'.');}
function undo(){if(!history.length)return;const prev=history.pop();({placed,rot,selected}=prev);hinted=null;won=false;status('Đã hoàn tác một bước.');render();}
if(typeof module!=='undefined')module.exports={scenarios,solve,ruleState,footprint,rotated};
if(typeof document!=='undefined'){
 $('rotate').onclick=rotate;$('undo').onclick=undo;$('clear').onclick=()=>switchMode(mode);$('hint').onclick=hint;$('check').onclick=check;
 $('share').onclick=async()=>{
  const text='Thùng Xe 5 Giờ · '+s.title+' · 6/6 món · '+hintCount+' gợi ý'+(mode==='daily'?' · '+date:'');
  try{await navigator.clipboard.writeText(text);status('Đã sao chép kết quả.','ok');}catch{window.prompt('Sao chép kết quả:',text);}
 };
 window.addEventListener('keydown',e=>{if(e.altKey)return;if(e.key.toLowerCase()==='r'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();rotate();}if(e.key.toLowerCase()==='z'&&(e.ctrlKey||e.metaKey)){e.preventDefault();undo();}});
 render();
}

