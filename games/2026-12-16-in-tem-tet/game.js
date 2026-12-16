"use strict";
const levels=[{"name":"Khai mực","k":2,"deck":[[1,2,7,8,12],[10,11,12,15,20],[6,11,16,17,18],[12,14,18,22,24],[3,7,8,9,13]],"target":"0110000110112001000010000"},{"name":"Ánh kim","k":3,"deck":[[1,6,11,12,13],[10,11,12,15,20],[2,6,7,8,12],[0,1,2],[6,7,12,13],[2,3,4]],"target":"0011101100112101000010000"},{"name":"Góc phố","k":3,"deck":[[11,12,13,17],[2,8,14],[6,7,11,12],[5,6,11,12,16],[1,2,3],[5,6,11,12],[2,3,4,7,12]],"target":"0010011010022110010000000"},{"name":"Mẻ cuối","k":4,"deck":[[10,11,12,16],[2,6,7,8,12],[5,6,7],[11,15,16,17,21],[16,17,18,22],[6,10,11,12,16],[5,6,10,11],[11,16,21,22,23]],"target":"0010012110121001221001100"}];
function print(deck,bits){const out=Array(25).fill(0);deck.forEach((a,i)=>{if(bits>>i&1)a.forEach(j=>out[j]++)});return out}
function count(bits){return bits.toString(2).replace(/0/g,"").length}
function solved(l,b){return count(b)===l.k && print(l.deck,b).join("")===l.target}
function solution(l){for(let b=0;b<1<<l.deck.length;b++)if(solved(l,b))return b;return 0}
if(typeof module!=="undefined")module.exports={levels,print,count,solved,solution};
if(typeof document!=="undefined"){
const $=id=>document.getElementById(id);
let at=0,bits=0,history=[],message="",mark=-1;
const done=new Set();
function cells(a,target){return a.map((n,i)=>'<span data-ink="'+Math.min(3,n)+'"'+(target&&+target[i]!==n?' data-miss="true"':'')+'></span>').join("")}
function draw(){
 const l=levels[at], ink=print(l.deck,bits), win=solved(l,bits), used=count(bits), match=ink.filter((n,i)=>n===+l.target[i]).length;
 if(win)done.add(at);
 $("target").innerHTML=cells([...l.target]);$("target").setAttribute("aria-label","Mẫu: "+[...l.target].join(" "));
 $("print").innerHTML=cells(ink,l.target);$("print").setAttribute("aria-label","Bản in: "+ink.join(" "));
 $("budget").textContent=used+"/"+l.k+" khuôn";
 $("status").textContent=message||(win?(done.size===levels.length?"Hoàn thành cả 4 bàn!":"In chuẩn! Bản in đã khớp mẫu.") :match+"/25 ô khớp"+(ink.some(n=>n>2)?" · Có ô bị lem":""));
 $("undo").disabled=!history.length;$("next").hidden=!win||at===levels.length-1;
 [...$("levels").children].forEach((el,i)=>{el.textContent=(done.has(i)?"✓ ":"")+(i+1)+". "+levels[i].name;el.setAttribute("aria-current",String(i===at))});
 [...$("cards").children].forEach((el,i)=>{el.setAttribute("aria-pressed",String(Boolean(bits>>i&1)));el.classList.toggle("hinted",i===mark)});
}
function toggle(i){message="";mark=-1;const l=levels[at];if(!(bits>>i&1)&&count(bits)>=l.k){message="Đã đủ "+l.k+" khuôn. Bỏ chọn một khuôn để đổi.";draw();return}history.push(bits);bits^=1<<i;draw()}
function open(i){at=i;bits=0;history=[];message="";mark=-1;const l=levels[at];$("cards").replaceChildren();
 l.deck.forEach((a,j)=>{const el=document.createElement("button"), key=String.fromCharCode(65+j);
 el.innerHTML='<span aria-hidden="true" class="mini">'+cells(Array.from({length:25},(_,q)=>+a.includes(q)))+'</span>Khuôn '+key;
 el.setAttribute("aria-label","Khuôn "+key+", các ô "+a.map(q=>(1+Math.floor(q/5))+"."+ (1+q%5)).join(", "));el.addEventListener("click",()=>toggle(j));$("cards").append(el)});draw()}
levels.forEach((_,i)=>{const b=document.createElement("button");b.addEventListener("click",()=>open(i));$("levels").append(b)});
$("undo").onclick=()=>{if(history.length)bits=history.pop();message="";mark=-1;draw()};
$("reset").onclick=()=>open(at);
$("hint").onclick=()=>{const s=solution(levels[at]);if(bits===s){message="Bạn đã chọn đúng bộ khuôn!";mark=-1;}else{const wrong=bits&~s, diff=wrong||(s&~bits);mark=Math.log2(diff&-diff);message=(wrong?"Thử bỏ khuôn ":"Thử thêm khuôn ")+String.fromCharCode(65+mark)+"."}draw()};
$("next").onclick=()=>{open(at+1);$("levels").children[at].focus()};open(0);
}
