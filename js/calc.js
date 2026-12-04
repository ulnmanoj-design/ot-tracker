(function(root){
const DEF={name:'Manoj',basic:31000,divisor:240,otMult:1.5,sunMult:2,wdStart:'08:30',wdEnd:'17:30',satStart:'08:30',satEnd:'13:30',dark:false};
const r2=n=>Math.round((n+Number.EPSILON)*100)/100;
const rate=s=>s.basic/s.divisor*s.otMult;
const at=(ms,hhmm)=>{const d=new Date(ms),[h,m]=hhmm.split(':').map(Number);d.setHours(h,m,0,0);return d.getTime();};
const p2=n=>String(n).padStart(2,'0');
const dateKey=ms=>{const d=new Date(ms);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());};
const monthKey=ms=>dateKey(ms).slice(0,7);
// Core rule: OT = time after the SCHEDULED finish (or after clock-in if arrived later). Sunday: every worked hour x sunMult x OT rate.
function calc(rec,s){
  const {inMs,outMs}=rec,dow=new Date(inMs).getDay(),mins=Math.max(0,Math.round((outMs-inMs)/60000));
  const o={dow,workMin:mins,lateMin:0,earlyMin:0,otMin:0,sunMin:0,otPay:0,sunPay:0,pay:0},R=rate(s);
  if(dow===0){o.sunMin=mins;o.sunPay=r2(mins/60*s.sunMult*R);}
  else{
    const st=at(inMs,dow===6?s.satStart:s.wdStart),en=at(inMs,dow===6?s.satEnd:s.wdEnd);
    o.lateMin=Math.max(0,Math.round((Math.min(inMs,en)-st)/60000));
    if(inMs<en&&outMs<en)o.earlyMin=Math.round((en-outMs)/60000);
    o.otMin=Math.max(0,Math.round((outMs-Math.max(inMs,en))/60000));
    o.otPay=r2(o.otMin/60*R);
  }
  o.pay=r2(o.otPay+o.sunPay);return o;
}
function summary(recs,s,key){
  const t={days:0,workMin:0,lateMin:0,earlyMin:0,otMin:0,sunMin:0,otPay:0,sunPay:0};
  recs.filter(r=>monthKey(r.inMs)===key).forEach(r=>{const c=calc(r,s);t.days++;for(const k of['workMin','lateMin','earlyMin','otMin','sunMin','otPay','sunPay'])t[k]+=c[k];});
  t.otPay=r2(t.otPay);t.sunPay=r2(t.sunPay);t.totalOT=r2(t.otPay+t.sunPay);t.basic=s.basic;t.salary=r2(s.basic+t.totalOT);return t;
}
const overlaps=(recs,inMs,outMs,ignoreId)=>recs.some(r=>r.id!==ignoreId&&inMs<r.outMs&&outMs>r.inMs);
const fmtMin=m=>Math.floor(m/60)+'h '+p2(m%60)+'m';
const money=n=>'Rs. '+Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const api={DEF,calc,summary,overlaps,fmtMin,money,dateKey,monthKey,rate,r2,p2};
if(typeof module!=='undefined')module.exports=api;else root.Calc=api;
})(this);
