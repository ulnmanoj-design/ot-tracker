const C=require('../js/calc.js'),a=require('assert'),s={...C.DEF};
const T=(d,h,m)=>new Date(2026,10,d,h,m).getTime(); // Nov 23 2026 = Mon, 28 = Sat, 29 = Sun
let n=0;const t=(name,f)=>{f();n++;console.log('ok -',name);};
t('OT rate 193.75',()=>a.strictEqual(C.rate(s),193.75));
t('Mon out 6:30PM = 1h OT',()=>{const c=C.calc({inMs:T(23,8,30),outMs:T(23,18,30)},s);a.strictEqual(c.otMin,60);a.strictEqual(c.otPay,193.75);});
t('Mon exact finish = 0 OT (no double count)',()=>a.strictEqual(C.calc({inMs:T(23,8,30),outMs:T(23,17,30)},s).otMin,0));
t('Late 9:00 = 30 min late, OT unaffected',()=>{const c=C.calc({inMs:T(23,9,0),outMs:T(23,18,30)},s);a.strictEqual(c.lateMin,30);a.strictEqual(c.otMin,60);});
t('Early departure 4:30PM',()=>{const c=C.calc({inMs:T(23,8,30),outMs:T(23,16,30)},s);a.strictEqual(c.earlyMin,60);a.strictEqual(c.otMin,0);});
t('Sat out 3:30PM = 2h OT',()=>{const c=C.calc({inMs:T(28,8,30),outMs:T(28,15,30)},s);a.strictEqual(c.otMin,120);a.strictEqual(c.otPay,387.5);});
t('Sat early leave 12:30',()=>a.strictEqual(C.calc({inMs:T(28,8,30),outMs:T(28,12,30)},s).earlyMin,60));
t('Sun 4h = 8 OT-equiv hrs = Rs 1550',()=>{const c=C.calc({inMs:T(29,10,0),outMs:T(29,14,0)},s);a.strictEqual(c.sunMin,240);a.strictEqual(c.sunPay,1550);});
t('Overnight Mon 8:30 -> Tue 1:30 = 8h OT',()=>a.strictEqual(C.calc({inMs:T(23,8,30),outMs:T(24,1,30)},s).otMin,480));
t('Arrive after finish: OT only from arrival',()=>a.strictEqual(C.calc({inMs:T(23,19,0),outMs:T(23,21,0)},s).otMin,120));
t('Monthly summary',()=>{const r=[{inMs:T(23,8,30),outMs:T(23,18,30)},{inMs:T(29,10,0),outMs:T(29,14,0)}];const m=C.summary(r,s,'2026-11');a.strictEqual(m.totalOT,1743.75);a.strictEqual(m.salary,32743.75);});
t('Settings change keeps records untouched',()=>{const r={inMs:T(23,8,30),outMs:T(23,18,30)},b=JSON.stringify(r);C.calc(r,{...s,basic:40000});a.strictEqual(JSON.stringify(r),b);});
t('Overlap detection',()=>{const r=[{id:1,inMs:T(23,8,30),outMs:T(23,17,30)}];a.ok(C.overlaps(r,T(23,9,0),T(23,10,0)));a.ok(!C.overlaps(r,T(23,18,0),T(23,19,0)));a.ok(!C.overlaps(r,T(23,9,0),T(23,10,0),1));});
console.log(n+' tests passed');
