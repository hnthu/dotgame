'use strict';
const BANK=['Bến Chợ','Bến Cồn'];
const cargo=(name,side,size,from,to,need=null)=>({name,side,size,from,to,need});
const levels=[
{id:'don-sang',name:'Đơn sáng',note:'Chở giỏ rau sang Cồn. Có rau rồi, quán mới gửi trả rổ.',tide:[2,2,2,2,2],jobs:[cargo('Giỏ rau',0,2,1,2),cargo('Rổ trả',1,1,1,3,0),cargo('Bánh lá',0,1,2,5)]},
{id:'nuoc-rong',name:'Nước ròng',note:'Nhịp 2 và 5 cạn quá, đò không chạy được.',tide:[2,0,1,2,0,2],jobs:[cargo('Hũ mắm',0,2,1,1),cargo('Phiếu nhận',1,1,1,3,0),cargo('Rau thơm',0,1,2,4),cargo('Trái cây',0,1,3,4),cargo('Khay rỗng',1,2,4,6,3)]},
{id:'hoi-cho',name:'Phiên chợ',note:'Chở cá trước hay chở đá trước? Xem món nào phải về đúng hẹn.',tide:[2,1,3,2,1,3,2],jobs:[cargo('Thùng cá',0,2,1,4),cargo('Bao đá',0,1,1,3),cargo('Khay đá trả',1,1,2,2,1),cargo('Giỏ dừa',0,1,2,4),cargo('Rổ cá trả',1,1,3,5,0),cargo('Thúng xôi',0,2,4,6,4),cargo('Tiền hàng',1,1,5,7,5)]},
{id:'chuyen-chot',name:'Chuyến chót',note:'Một lượt đò trống có thể cứu cả ca.',tide:[2,1,0,2,1,2,3,2,3],jobs:[cargo('Bún tươi',0,2,1,2),cargo('Giỏ ớt',0,1,2,6),cargo('Hộp gia vị',1,1,4,5,0),cargo('Nải chuối',0,1,4,6),cargo('Rổ trả',1,2,6,7,3),cargo('Khay bánh',0,3,7,9,4),cargo('Lá gói',0,1,6,9),cargo('Giấy hẹn',1,1,7,7,1)]}
];
const start=()=>({beat:0,side:0,done:0,trips:0});
const has=(s,i)=>Boolean(s.done & (1<<i));
const win=(l,s)=>s.done===(1<<l.jobs.length)-1;
function ready(l,s,i){
 const j=l.jobs[i];
 return !!j&&!has(s,i)&&j.side===s.side&&s.beat+1>=j.from&&s.beat+1<=j.to&&(j.need===null||has(s,j.need));
}
function expired(l,s){return l.jobs.filter((j,i)=>!has(s,i)&&s.beat>=j.to);}
function move(l,s,ids,cross){
 if(win(l,s)||s.beat>=l.tide.length||expired(l,s).length)return null;
 if(new Set(ids).size!==ids.length||ids.some(i=>!ready(l,s,i))||(!cross&&ids.length))return null;
 const capacity=l.tide[s.beat];
 if(cross&&(!capacity||ids.reduce((a,i)=>a+l.jobs[i].size,0)>capacity))return null;
 return {beat:s.beat+1,side:cross?1-s.side:s.side,done:s.done|ids.reduce((m,i)=>m|(1<<i),0),trips:s.trips+Number(cross)};
}
function solve(l,initial){
 const memo=new Map();
 function best(s){
   if(win(l,s))return {cost:0,steps:[]};
   if(s.beat>=l.tide.length||expired(l,s).length)return null;
   const key=[s.beat,s.side,s.done].join(':'); if(memo.has(key))return memo.get(key);
   const available=l.jobs.map((_,i)=>i).filter(i=>ready(l,s,i));
   const options=[{ids:[],cross:false}];
   if(l.tide[s.beat])for(let m=0;m<(1<<available.length);m++)options.push({cross:true,ids:available.filter((_,i)=>m&(1<<i))});
   let result=null;
   for(const o of options){
      const n=move(l,s,o.ids,o.cross);if(!n)continue;
      const tail=best(n);if(!tail)continue;
      const cost=tail.cost+Number(o.cross);
      if(!result||cost<result.cost||(cost===result.cost&&tail.steps.length+1<result.steps.length))result={cost,steps:[o,...tail.steps]};
   }
   memo.set(key,result);return result;
 }
 return best(initial);
}
if(typeof module!=='undefined')module.exports={levels,start,ready,expired,win,move,solve};
if(typeof document!=='undefined'){
 const $=x=>document.getElementById(x);
 const base='https://hnthu.github.io/dotgame/games/2026-12-14-ben-do-cho-noi/';
 const params=new URLSearchParams(location.search).getAll('ca');
 let at=params.length===1?Math.max(0,levels.findIndex(l=>l.id===params[0])):0;
 let state=start(),selected=new Set(),history=[],hints=0;
 const progress=new Set();try{JSON.parse(localStorage.getItem('ben-do-wins')||'[]').forEach(x=>progress.add(x));}catch{}
 const status=(t)=>{$('notice').textContent=t;};
 function init(i){
   at=i;state=start();selected.clear();history=[];hints=0;$('copy').hidden=true;
   status('Chọn hàng ở bến có đò, rồi bấm Qua sông.');render();
 }
 function take(cross){
   const l=levels[at],ids=cross?[...selected]:[];
   const n=move(l,state,ids,cross);if(!n)return;
   history.push(state);state=n;selected.clear();
   if(win(l,state)){progress.add(l.id);try{localStorage.setItem('ben-do-wins',JSON.stringify([...progress]));}catch{}
     status('Xong ca! Mọi món hàng đều đến đúng hẹn.');}
   else if(expired(l,state).length){status('Lỡ hẹn: '+expired(l,state).map(j=>j.name).join(', ')+'. Bấm Hoàn tác để thử lại.');}
   else status(cross?'Đò đã sang '+BANK[n.side]+'.':'Đò đứng yên qua một nhịp.');
   render();
 }
 function render(){
   const l=levels[at],done=win(l,state),late=expired(l,state).length>0,over=done||late||state.beat>=l.tide.length;
   $('level').value=l.id;$('level-note').textContent=l.note;
   for(const o of $('level').options){const item=levels.find(x=>x.id===o.value);o.textContent=(progress.has(o.value)?'✓ ':'')+item.name;}
   if(!done)$('copy').hidden=true;
   $('progress').textContent=l.jobs.filter((_,i)=>has(state,i)).length+'/'+l.jobs.length+' món';
   $('water').textContent=over?(done?'Xong ca':'Lỡ ca'):'Nhịp '+(state.beat+1)+'/'+l.tide.length;
   $('bank').textContent='Đò ở '+BANK[state.side];
   $('river').dataset.side=state.side;
   $('tides').replaceChildren(...l.tide.map((cap,i)=>{const b=document.createElement('li');b.textContent=cap?cap+' ô':'Cạn';b.title='Nhịp '+(i+1);if(i===state.beat&&!over)b.setAttribute('aria-current','step');if(i<state.beat)b.className='past';return b;}));
   const focus=document.activeElement?.dataset?.cargo;
   for(let bank=0;bank<2;bank++){
     const list=$('bank'+bank);list.replaceChildren();
     l.jobs.forEach((j,i)=>{
       if(j.side!==bank)return;
       const b=document.createElement('button');b.type='button';b.className='cargo';b.dataset.cargo=i;
       b.disabled=over||!ready(l,state,i);b.setAttribute('aria-pressed',selected.has(i));
       const title=document.createElement('strong');title.textContent=j.name;
       const sub=document.createElement('span');sub.textContent=has(state,i)?'✓ Đã giao':j.size+' ô · nhịp '+(j.from===j.to?j.from:j.from+'–'+j.to)+(j.need!==null&&!has(state,j.need)?' · chờ '+l.jobs[j.need].name:'');
       b.append(title,sub);
       b.onclick=()=>{if(selected.has(i)){selected.delete(i);}else{
         const used=[...selected].reduce((k,id)=>k+l.jobs[id].size,0);
         if(used+j.size>(l.tide[state.beat]||0)){status('Không đủ chỗ trên đò ở nhịp này.');return;}
         selected.add(i);
       }render();};
       list.append(b);if(focus===String(i)&&!b.disabled)b.focus({preventScroll:true});
     });
   }
   const cap=over?0:l.tide[state.beat],used=[...selected].reduce((k,i)=>k+l.jobs[i].size,0);
   $('load').textContent=over?state.trips+' lượt qua sông':cap?used+'/'+cap+' ô trên đò':'Nước cạn · chỉ có thể chờ';
   $('cross').textContent=selected.size?'Qua sông · '+selected.size+' món':'Qua sông · đò trống';
   $('cross').disabled=over||!cap;$('wait').disabled=over;$('undo').disabled=!history.length;
   $('hint').disabled=over;$('share').hidden=!done;$('next').hidden=!done||at>=levels.length-1;
 }
 for(const l of levels){const o=document.createElement('option');o.value=l.id;o.textContent=l.name;$('level').append(o);}
 $('level').onchange=()=>init(levels.findIndex(l=>l.id===$('level').value));
 $('cross').onclick=()=>take(true);$('wait').onclick=()=>take(false);
 $('undo').onclick=()=>{if(!history.length)return;state=history.pop();selected.clear();status('Đã quay lại một nhịp.');render();};
 $('reset').onclick=()=>init(at);$('next').onclick=()=>init(at+1);
 $('hint').onclick=()=>{const l=levels[at],plan=solve(l,state),step=plan?.steps[0];hints++;
   status(!step?'Từ đây không còn cách giao kịp. Thử hoàn tác.':!step.cross?'Gợi ý: Chờ ở bến một nhịp.':step.ids.length?'Gợi ý: Chở '+step.ids.map(i=>l.jobs[i].name).join(', ')+'.':'Gợi ý: Qua sông bằng đò trống.');
 };
 $('share').onclick=async()=>{const l=levels[at],t='Bến Đò Chợ Nổi · '+l.name+' · '+state.trips+' lượt đò · '+hints+' gợi ý. Thử đúng ca này: '+base+'?ca='+l.id;
   try{await navigator.clipboard.writeText(t);status('Đã chép kết quả và link đúng ca.');}catch{$('copy').hidden=false;$('copy').value=t;$('copy').focus();$('copy').select();}
 };
 init(at);
}
