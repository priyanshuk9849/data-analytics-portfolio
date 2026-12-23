const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const data=vm.runInNewContext(fs.readFileSync(__dirname+'/data.js','utf8')+'\nFINSIGHT_DATA');
const {cleanState,filterRows,csvFor,explain}=require('./app.js');
const m=data.meta;
assert.equal(m.invoice_count,12000);assert.equal(m.payment_rows,12064);assert.equal(m.duplicate_rows,53);
assert.equal(data.cases.length,m.review_cases);assert.equal(data.cases.length,340);
assert.equal(data.cases.filter(r=>r.priority==='High').length,m.high);
const ids=new Set(data.cases.map(r=>r.id));assert.equal(ids.size,data.cases.length);
assert.equal(Object.values(data.monthly).reduce((a,b)=>a+b,0),m.invoice_total);
for(const r of data.cases){assert.equal(r.score,Math.min(100,r.reasons.reduce((a,k)=>a+data.rules[k],0)));assert.equal(r.difference,r.paid-r.invoice)}
const f={search:'',priority:'High',status:'All',rule:'All',sort:'score'};
assert.equal(filterRows(data.cases,f).length,80);
const r=data.cases[0];assert.equal(filterRows(data.cases,{...f,priority:'All',search:r.id}).length,1);
assert.equal(filterRows(data.cases,{...f,priority:'All',status:'Resolved'},{[r.id]:{status:'Resolved',note:'demo'}}).length,1);
assert.match(csvFor([r],{[r.id]:{status:'Resolved',note:'=2+2'}}),/"'=2\+2"/);
assert.equal(cleanState({status:'Fake',note:'x'}).status,'Open');
assert.ok(explain(r,r.reasons[0],data.rules).text.length>10);
console.log('PASS: data totals, case integrity, review filters, status handling, CSV safety, rule explanations');
