(function(){
const C=Calc,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],KEY='mwot.v1';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const DAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],H16=16*36e5;
let S=load(),viewKey=C.monthKey(Date.now()),editing=null;
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&Array.isArray(d.records))return{settings:{...C.DEF,...d.settings},records:d.records,active:d.active||null};}catch(e){}return{settings:{...C.DEF},records:[],active:null};}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){toast('Storage full or blocked – export a backup!');}}
function toast(m){const t=$('#toast');t.textContent=m;t.className='show';clearTimeout(toast.t);toast.t=setTimeout(()=>t.className='',2600);}
const tm=ms=>new Date(ms).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
const dl=ms=>{const d=new Date(ms);return C.dateKey(ms)+'T'+C.p2(d.getHours())+':'+C.p2(d.getMinutes());};
const live=()=>S.active?[...S.records,{id:'live',inMs:S.active.inMs,outMs:Date.now()}]:S.records;
const hm=ms=>{const d=new Date(ms);return C.p2(d.getHours())+':'+C.p2(d.getMinutes());};
const defRec=()=>{const n=new Date(),w=n.getDay()%6===0,s=S.settings,t=h=>{const[a,b]=h.split(':').map(Number);return new Date(n.getFullYear(),n.getMonth(),n.getDate(),a,b).getTime();};return{inMs:t(w?s.satStart:s.wdStart),outMs:t(w?s.satEnd:s.wdEnd),note:''};};
const hrs=m=>(m/60).toFixed(2);
// ---- Clock actions
$('#inBtn').onclick=()=>{if(S.active)return toast('Already clocked in since '+tm(S.active.inMs));
 const n=Date.now();if(C.overlaps(S.records,n,n+1))return toast('Overlaps an existing record');S.active={inMs:n};save();render();toast('Clocked in');};
$('#outBtn').onclick=()=>{if(!S.active)return toast('Not clocked in – nothing to clock out');
 if(Date.now()-S.active.inMs>H16)return openDlg('fix');
 S.records.push({id:'r'+Date.now(),inMs:S.active.inMs,outMs:Date.now(),note:''});S.active=null;save();render();toast('Clocked out');};
// ---- Dialog (add / edit / fix missing clock-out)
function openDlg(mode,id){editing={mode,id};const r=mode==='edit'?S.records.find(x=>x.id===id):mode==='fix'?{inMs:S.active.inMs,outMs:Date.now(),note:''}:defRec();
 $('#dTitle').textContent=mode==='edit'?'Edit record':mode==='fix'?'Missing clock-out – set the real finish time':'Add record';
 $('#dDate').value=C.dateKey(r.inMs);$('#dIn').value=hm(r.inMs);$('#dOut').value=hm(r.outMs);$('#dNext').checked=C.dateKey(r.outMs)!==C.dateKey(r.inMs);$('#dNote').value=r.note||'';$('#dErr').textContent='';$('#dDel').style.display=mode==='edit'?'':'none';$('#dlg').showModal();}
$('#addBtn').onclick=$('#manualBtn').onclick=()=>openDlg('add');$('#dCancel').onclick=()=>$('#dlg').close();
$('#dSave').onclick=()=>{const dd=$('#dDate').value,i=new Date(dd+'T'+$('#dIn').value).getTime(),o=new Date(dd+'T'+$('#dOut').value).getTime()+($('#dNext').checked?864e5:0),err=m=>$('#dErr').textContent=m;
 if(isNaN(i)||isNaN(o))return err('Enter both Clock In and Clock Out.');if(o<=i)return err('Clock Out must be after Clock In.');if(o-i>864e5)return err('A session cannot exceed 24 hours.');
 const id=editing.mode==='edit'?editing.id:'r'+Date.now();const ov=S.records.filter(r=>r.id!==id&&i<r.outMs&&o>r.inMs),lab=r=>C.dateKey(r.inMs)+' '+tm(r.inMs)+'–'+tm(r.outMs);
 if(ov.length){if(editing.mode==='edit')return err('Overlaps: '+ov.map(lab).join(', '));if(!confirm('Replace existing record(s): '+ov.map(lab).join(', ')+' ?'))return;S.records=S.records.filter(r=>!ov.includes(r));}
 if(editing.mode==='add'&&S.active&&S.active.inMs<o&&Date.now()>i){if(!confirm('You are clocked in since '+tm(S.active.inMs)+'. Save this record and end the running session?'))return;S.active=null;}
 const rec={id,inMs:i,outMs:o,note:$('#dNote').value.trim()};
 if(editing.mode==='edit')S.records=S.records.map(x=>x.id===id?rec:x);else{S.records.push(rec);if(editing.mode==='fix')S.active=null;}
 save();$('#dlg').close();render();toast('Saved');};
$('#dDel').onclick=()=>{if(confirm('Delete this record?')){S.records=S.records.filter(x=>x.id!==editing.id);save();$('#dlg').close();render();}};
// ---- Rendering
const kv=(a,b,c)=>`<div class="kv ${c||''}"><span>${a}</span><b>${b}</b></div>`;
function chips(c){return(c.dow===0?'<span class="chip g">Sunday ×2</span>':'')+(c.lateMin?`<span class="chip r">Late ${c.lateMin}m</span>`:'')+(c.earlyMin?`<span class="chip r">Early ${c.earlyMin}m</span>`:'')+(c.otMin?`<span class="chip g">OT ${C.fmtMin(c.otMin)}</span>`:'');}
function item(r){const c=C.calc(r,S.settings);return `<div class="item" data-id="${r.id}"><div><b>${DAYS[c.dow]} ${C.dateKey(r.inMs)}</b><div class="muted small">${tm(r.inMs)} – ${tm(r.outMs)} · ${C.fmtMin(c.workMin)}${r.note?' · '+esc(r.note):''}</div><div>${chips(c)}</div></div><b>${c.pay?C.money(c.pay):'–'}</b></div>`;}
function tick(){const n=new Date(),a=S.active;$('#clock').textContent=n.toLocaleTimeString('en-US');$('#date').textContent=n.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 $('#status').textContent=a?'Working since '+tm(a.inMs):'Not clocked in';
 if(a){const s=Math.floor((Date.now()-a.inMs)/1e3);$('#timer').textContent=C.p2(Math.floor(s/3600))+':'+C.p2(Math.floor(s%3600/60))+':'+C.p2(s%60);}else $('#timer').textContent='';
 $('#inBtn').disabled=!!a;$('#outBtn').disabled=!a;
 const key=C.dateKey(Date.now()),tr=live().filter(r=>C.dateKey(r.inMs)===key),t={w:0,l:0,e:0,o:0,s:0,p:0};
 tr.forEach(r=>{const c=C.calc(r,S.settings);t.w+=c.workMin;t.l+=c.lateMin;t.e+=c.earlyMin;t.o+=c.otMin;t.s+=c.sunMin;t.p+=c.pay;});
 $('#today').innerHTML=tr.length?kv('Worked',C.fmtMin(t.w))+kv('Late arrival',t.l+' min')+kv('Early departure',t.e+' min')+kv('Normal OT',C.fmtMin(t.o))+kv('Sunday hours',C.fmtMin(t.s))+kv('Today\'s OT earnings',C.money(C.r2(t.p)),'big'):'<p class="muted">No work recorded today.</p>';
 if(!tick.m||tick.m!==Math.floor(Date.now()/6e4)){tick.m=Math.floor(Date.now()/6e4);monthBox();}}
function monthBox(){const m=C.summary(live(),S.settings,C.monthKey(Date.now()));
 $('#monthBox').innerHTML=kv('Days worked',m.days)+kv('Total hours',C.fmtMin(m.workMin))+kv('Normal OT',hrs(m.otMin)+' h · '+C.money(m.otPay))+kv('Sunday OT',hrs(m.sunMin)+' h (×'+S.settings.sunMult+') · '+C.money(m.sunPay))+kv('Total OT',C.money(m.totalOT))+kv('Basic salary',C.money(m.basic))+kv('Estimated salary',C.money(m.salary),'big');}
function renderCal(){const[y,mo]=viewKey.split('-').map(Number),first=new Date(y,mo-1,1).getDay(),n=new Date(y,mo,0).getDate();
 $('#calTitle').textContent=new Date(y,mo-1,1).toLocaleDateString('en-GB',{month:'long',year:'numeric'});
 let h=DAYS.map(d=>`<b>${d}</b>`).join('')+'<span></span>'.repeat(first);
 for(let d=1;d<=n;d++){const k=viewKey+'-'+C.p2(d),rs=live().filter(r=>C.dateKey(r.inMs)===k);let cls='',ot=0;
  rs.forEach(r=>{const c=C.calc(r,S.settings);cls='w';ot+=c.otMin+c.sunMin;if(c.dow===0)cls='s';else if(c.otMin)cls='o';if(c.lateMin||c.earlyMin)cls+=' l';});
  h+=`<div class="day ${cls} ${k===C.dateKey(Date.now())?'t':''}" data-k="${k}">${d}<small>${ot?hrs(ot)+'h':''}</small></div>`;}
 $('#calGrid').innerHTML=h;}
function renderList(){const q=$('#q').value.toLowerCase().trim(),mk=$('#fMonth').value,ty=$('#fType').value;
 const rows=S.records.filter(r=>{const c=C.calc(r,S.settings),k=C.dateKey(r.inMs);
  if(mk&&!k.startsWith(mk))return false;if(ty==='ot'&&!c.otMin)return false;if(ty==='sun'&&c.dow!==0)return false;if(ty==='late'&&!c.lateMin)return false;if(ty==='early'&&!c.earlyMin)return false;
  return !q||(k+' '+DAYS[c.dow]+' '+(r.note||'')).toLowerCase().includes(q);}).sort((a,b)=>b.inMs-a.inMs);
 $('#list').innerHTML=rows.map(item).join('')||'<p class="muted">No records found.</p>';}
function renderSet(){const f=[['name','Employee name','text'],['basic','Monthly basic salary (Rs.)','number'],['divisor','OT divisor (hours)','number'],['otMult','Normal OT multiplier','number'],['sunMult','Sunday OT multiplier','number'],['wdStart','Mon–Fri start','time'],['wdEnd','Mon–Fri finish','time'],['satStart','Saturday start','time'],['satEnd','Saturday finish','time']];
 $('#setForm').innerHTML=f.map(([k,l,t])=>`<label>${l}<input data-k="${k}" type="${t}" step="any" value="${esc(S.settings[k])}"></label>`).join('');rate();}
function rate(){const g=k=>$(`[data-k=${k}]`).value;$('#rateOut').textContent=C.money(g('basic')/g('divisor')*g('otMult'));}
$('#setForm').oninput=rate;
$('#saveSet').onclick=()=>{const n={...S.settings};for(const i of $$('#setForm input')){const k=i.dataset.k;n[k]=i.type==='number'?parseFloat(i.value):i.value;if(i.type==='number'&&!(n[k]>0))return toast('Enter valid positive numbers');if(!i.value)return toast('Fill all fields');}
 S.settings=n;save();render();toast('Settings saved – records kept');};
function render(){$('#hello').textContent='Hello, '+S.settings.name;document.documentElement.dataset.theme=S.settings.dark?'dark':'light';
 $('#recent').innerHTML=[...S.records].sort((a,b)=>b.inMs-a.inMs).slice(0,5).map(item).join('')||'<p class="muted">No history yet.</p>';
 tick.m=0;tick();renderCal();renderList();renderSet();
 const b=$('#banner');if(S.active&&Date.now()-S.active.inMs>H16){b.hidden=false;b.innerHTML='⚠ Missing clock-out since '+C.dateKey(S.active.inMs)+' '+tm(S.active.inMs)+'<button id="fixBtn">Fix</button>';$('#fixBtn').onclick=()=>openDlg('fix');}else b.hidden=true;}
// ---- Navigation & lists
$$('nav button').forEach(b=>b.onclick=()=>{$$('nav button').forEach(x=>x.classList.toggle('on',x===b));$$('.tab').forEach(t=>t.classList.toggle('active',t.id===b.dataset.t));});
const go=t=>$(`nav [data-t=${t}]`).click();
document.body.addEventListener('click',e=>{const it=e.target.closest('.item');if(it)openDlg('edit',it.dataset.id);
 const d=e.target.closest('.day');if(d){$('#q').value=d.dataset.k;$('#fMonth').value='';go('hist');renderList();}
 const m=e.target.closest('[data-m]');if(m){const[y,mo]=viewKey.split('-').map(Number),n=new Date(y,mo-1+ +m.dataset.m,1);viewKey=C.dateKey(n.getTime()).slice(0,7);renderCal();}});
['q','fMonth','fType'].forEach(i=>$('#'+i).oninput=renderList);
$('#themeBtn').onclick=()=>{S.settings.dark=!S.settings.dark;save();render();};
// ---- Reports & backup
const dl_=(name,txt,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);};
const mrecs=k=>S.records.filter(r=>C.monthKey(r.inMs)===k).sort((a,b)=>a.inMs-b.inMs);
$('#rMonth').value=$('#fMonth').value=viewKey;$('#fMonth').value='';
const rk=()=>$('#rMonth').value||viewKey;
$('#csvBtn').onclick=()=>{const k=rk(),s=S.settings,q=v=>'"'+String(v).replace(/"/g,'""')+'"';
 const rows=[['Date','Day','Clock In','Clock Out','Worked (h)','Late (min)','Early (min)','Normal OT (h)','Sunday hours','Sunday OT-equiv (h)','Normal OT (Rs)','Sunday OT (Rs)','Total OT (Rs)','Note']];
 mrecs(k).forEach(r=>{const c=C.calc(r,s);rows.push([C.dateKey(r.inMs),DAYS[c.dow],tm(r.inMs),tm(r.outMs),hrs(c.workMin),c.lateMin,c.earlyMin,hrs(c.otMin),hrs(c.sunMin),(c.sunMin/60*s.sunMult).toFixed(2),c.otPay.toFixed(2),c.sunPay.toFixed(2),c.pay.toFixed(2),r.note||'']);});
 const m=C.summary(S.records,s,k);rows.push([],['TOTAL','','','',hrs(m.workMin),m.lateMin,m.earlyMin,hrs(m.otMin),hrs(m.sunMin),'',m.otPay.toFixed(2),m.sunPay.toFixed(2),m.totalOT.toFixed(2)],['Basic salary','','','','','','','','','','','',m.basic.toFixed(2)],['Estimated salary','','','','','','','','','','','',m.salary.toFixed(2)]);
 dl_(`OT-report-${k}.csv`,'\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n'),'text/csv;charset=utf-8');};
$('#pdfBtn').onclick=()=>{const k=rk(),s=S.settings,m=C.summary(S.records,s,k);
 $('#print').innerHTML=`<h1>Salary &amp; OT Report – ${esc(s.name)}</h1><p>Month: ${k} · Normal OT rate ${C.money(C.rate(s))}/h · Sunday ×${s.sunMult}</p><table><tr><th>Date</th><th>In</th><th>Out</th><th>Worked</th><th>Late</th><th>Early</th><th>Normal OT</th><th>Sunday hrs</th><th>Earnings</th></tr>`+
 mrecs(k).map(r=>{const c=C.calc(r,s);return `<tr><td>${C.dateKey(r.inMs)} ${DAYS[c.dow]}</td><td>${tm(r.inMs)}</td><td>${tm(r.outMs)}</td><td>${C.fmtMin(c.workMin)}</td><td>${c.lateMin}m</td><td>${c.earlyMin}m</td><td>${C.fmtMin(c.otMin)} (${C.money(c.otPay)})</td><td>${C.fmtMin(c.sunMin)} (${C.money(c.sunPay)})</td><td>${C.money(c.pay)}</td></tr>`;}).join('')+
 `</table><h3>Summary</h3><p>Days worked: ${m.days} · Total hours: ${C.fmtMin(m.workMin)}<br>Normal OT: ${hrs(m.otMin)} h = ${C.money(m.otPay)}<br>Sunday OT: ${hrs(m.sunMin)} h = ${C.money(m.sunPay)}<br>Total OT: ${C.money(m.totalOT)}<br>Basic salary: ${C.money(m.basic)}<br><b>Estimated monthly salary: ${C.money(m.salary)}</b></p>`;window.print();};
$('#expBtn').onclick=()=>dl_(`ot-backup-${C.dateKey(Date.now())}.json`,JSON.stringify({app:'manoj-ot-tracker',v:1,...S},null,1),'application/json');
$('#impBtn').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const d=JSON.parse(await f.text());
 if(!Array.isArray(d.records)||d.records.some(r=>!Number.isFinite(r.inMs)||!Number.isFinite(r.outMs)||r.outMs<=r.inMs))throw 0;
 if(!confirm('Restore '+d.records.length+' records? Existing records are kept; same-ID records are overwritten.'))return;
 const m=new Map(S.records.map(r=>[r.id,r]));d.records.forEach(r=>m.set(r.id,{id:r.id||'r'+r.inMs,inMs:r.inMs,outMs:r.outMs,note:r.note||''}));
 S.records=[...m.values()];if(d.settings)S.settings={...S.settings,...d.settings};save();render();toast('Backup restored');}catch(x){toast('Invalid backup file');}};
// ---- Start
render();setInterval(tick,1000);
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('service-worker.js').catch(()=>{}));
})();
