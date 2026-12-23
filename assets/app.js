"use strict";
const fmt = n => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
function total(rows,key){return rows.reduce((sum,r)=>sum+key(r),0)}
function retailSummary(rows){
const revenue=total(rows,r=>r.quantity*r.unit_price),profit=total(rows,r=>r.quantity*(r.unit_price-r.unit_cost));
return {orders:rows.length,revenue,profit,aov:rows.length?revenue/rows.length:0};
}
function group(rows,key){let m={};for(const r of rows){const k=key(r);m[k]=(m[k]||0)+r.quantity*r.unit_price}return Object.entries(m)}
function card(label,value){return '<div class="card"><span>'+label+'</span><strong>'+value+'</strong></div>'}
function bars(el,arr){const max=Math.max(...arr.map(x=>x[1]),1);el.innerHTML=arr.map(([k,v])=>'<div class="barrow"><span>'+k+'</span><div class="track"><div class="fill" style="width:'+Math.round(100*v/max)+'%"></div></div><span class="num">'+fmt(v)+'</span></div>').join('')}
function retail(){
const region=document.getElementById('region').value;
const rows=DATA.sales.filter(r=>region==='All'||r.region===region);
const s=retailSummary(rows);
document.getElementById('retail-kpis').innerHTML=card('Orders',s.orders)+card('Revenue',fmt(s.revenue))+card('Gross profit',fmt(s.profit))+card('Avg. order value',fmt(s.aov));
bars(document.getElementById('months'),group(rows,r=>r.order_date.slice(0,7)).sort((a,b)=>a[0].localeCompare(b[0])));
bars(document.getElementById('categories'),group(rows,r=>r.category).sort((a,b)=>b[1]-a[1]));
}
function reconSummary(rows){return rows.reduce((m,r)=>{m[r.status]=(m[r.status]||0)+1;return m},{})}
function recon(){
const s=reconSummary(DATA.reconciliation);
document.getElementById('recon-kpis').innerHTML=card('Matched',s.Matched||0)+card('Open exceptions',DATA.reconciliation.length-(s.Matched||0))+card('Duplicate ID records',DATA.duplicates)+card('Input orders',DATA.reconciliation.filter(x=>x.order_amount!==null).length);
const status=document.getElementById('status').value;
const rows=DATA.reconciliation.filter(r=>r.status!=='Matched'&&(status==='All'||r.status===status));
document.getElementById('exceptions').innerHTML=rows.map(r=>'<tr>'+[r.order_id,r.order_amount===null?'—':fmt(r.order_amount),r.payment_amount===null?'—':fmt(r.payment_amount),fmt(r.difference),r.status].map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('');
}
if(typeof document!=='undefined'){document.getElementById('region').addEventListener('change',retail);document.getElementById('status').addEventListener('change',recon);retail();recon()}
if(typeof module!=='undefined')module.exports={retailSummary,reconSummary,group};
