const fs=require('fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const data=vm.runInNewContext(fs.readFileSync(__dirname+'/assets/data.js','utf8')+'\nDATA');
const app=require('./assets/app.js');const s=app.retailSummary(data.sales);
assert.equal(s.orders,400);assert.equal(s.revenue,1093750);assert.equal(s.profit,404670);
const regions=['North','South','East','West'];
assert.equal(regions.map(x=>app.retailSummary(data.sales.filter(y=>y.region===x)).revenue).reduce((a,b)=>a+b,0),s.revenue);
assert.deepEqual(app.reconSummary(data.reconciliation),{'Matched':194,'Missing payment':3,'Amount mismatch':3,'Orphan payment':1});
assert.equal(data.duplicates,1);
console.log('Verified retail counts / totals, regional reconciliation, payment statuses and duplicate count');
