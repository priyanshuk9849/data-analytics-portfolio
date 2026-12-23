"use strict";
const fmt = (n) => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
const nf = (n) => new Intl.NumberFormat('en-IN').format(n);
const esc = (v) => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statuses = ['Open','Investigating','Resolved'];
const storeKey = 'finsight-synthetic-review-v1';
function cleanState(v){
  if(!v||typeof v!=='object'||!statuses.includes(v.status))return {status:'Open',note:''};
  return {status:v.status,note:typeof v.note==='string'?v.note.slice(0,500):''};
}
function filterRows(rows, filters, state = {}){
  const q=(filters.search||'').trim().toLowerCase();
  return rows.filter(r=>(!q||[r.id,r.vendor,r.category,r.region].some(x=>String(x).toLowerCase().includes(q)))&&
    (filters.priority==='All'||r.priority===filters.priority)&&
    (filters.status==='All'||cleanState(state[r.id]).status===filters.status)&&
    (filters.rule==='All'||r.reasons.includes(filters.rule))).sort((a,b)=>{
    if(filters.sort==='difference')return Math.abs(b.difference)-Math.abs(a.difference)||a.id.localeCompare(b.id);
    if(filters.sort==='date')return b.date.localeCompare(a.date)||a.id.localeCompare(b.id);
    return b.score-a.score||a.id.localeCompare(b.id);
  });
}
function csvCell(x){let s=String(x??'');if(/^\s*[=+@-]/.test(s)&&typeof x!=='number')s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
function csvFor(rows,state){
  const out=[['Case ID','Vendor','Invoice date','Category','Region','Invoice amount (INR)','Paid amount (INR)','Difference (INR)','Payment IDs','Duplicate input rows','Score','Priority','Rules','Review status','Reviewer note']];
  for(const r of rows){let s=cleanState(state[r.id]);out.push([r.id,r.vendor,r.date,r.category,r.region,r.invoice,r.paid,r.difference,r.payments,r.duplicate_rows,r.score,r.priority,r.reasons.join('; '),s.status,s.note])}
  return out.map(x=>x.map(csvCell).join(',')).join('\r\n');
}
function explain(r,reason,rules){
  const details={
   'Unmatched payment':'Payment refers to an invoice ID absent from the input ledger; inspect the source reference.',
   'Missing payment':'No unique payment was matched to the invoice in the synthetic records.',
   'Payment amount mismatch':'Recorded payments differ from the invoice total by '+fmt(r.difference)+'.',
   'Multiple payment IDs':nf(r.payments)+' distinct payment IDs match this invoice; review whether they are legitimate installments or duplicate transfers.',
   'Duplicate input row':nf(r.duplicate_rows)+' additional input row(s) reused a payment ID. They were excluded from deduplicated totals.',
   'Unusually large invoice':'Invoice is unusually large relative to this synthetic vendor’s median ('+fmt(r.median)+'). Verify supporting documentation.'
  };
  return {text:details[reason]||reason,weight:rules[reason]};
}
function downloadFile(name,content,type){
 const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),700);
}
function launch(D){
 const $=id=>document.getElementById(id);let state={};
 try{state=JSON.parse(localStorage.getItem(storeKey)||'{}');if(!state||typeof state!=='object'||Array.isArray(state))state={}}catch(_){state={}}
 let page=0,selected=null,filtered=[];const size=12;
 function card(t,v,n){return '<div class="kpi"><span>'+esc(t)+'</span><strong>'+esc(v)+'</strong><small>'+esc(n)+'</small></div>'}
 const m=D.meta;
 $('kpis').innerHTML=card('Invoices analyzed',nf(m.invoice_count),nf(m.vendor_count)+' fictional vendors')+
 card('Invoice value',fmt(m.invoice_total),'Actual sum of synthetic invoices')+
 card('Review cases',nf(m.review_cases),nf(m.high)+' high-priority cases')+
 card('Gross discrepancy',fmt(m.gross_discrepancy),'Absolute differences; not proven losses');
 const months=Object.entries(D.monthly);const max=Math.max(...months.map(x=>x[1]));
 $('trend').innerHTML=months.map(([k,v])=>'<div class="month" title="'+esc(k+' '+fmt(v))+'"><span class="amount">'+esc((v/10000000).toFixed(2)+'Cr')+'</span><div aria-label="'+esc(k+' '+fmt(v))+'" class="vbar" style="height:'+Math.round(100*v/max)+'%"></div><span>'+esc(k.slice(5))+'</span></div>').join('');
 const colors={High:'highbg',Medium:'mediumbg',Low:'lowbg'};
 const priorities=['High','Medium','Low'];
 $('priority').innerHTML='<div class="priority-total">'+nf(m.review_cases)+'</div><p>Cases prioritized for manual review</p><div class="stack" aria-label="Priority distribution">'+priorities.map(k=>'<span title="'+esc(k+': '+(D.priority[k]||0))+'" class="'+colors[k]+'" style="width:'+100*(D.priority[k]||0)/m.review_cases+'%"></span>').join('')+'</div><div class="legend">'+priorities.map(k=>'<span><i class="priority-dot '+colors[k]+'"></i>'+k+' '+nf(D.priority[k]||0)+'</span>').join('')+'</div><p style="margin-top:18px">Scores combine documented rules; they do not estimate fraud probability.</p>';
 function bars(arr){const top=Math.max(1,...arr.map(x=>x[1]));return arr.map(([label,v])=>'<div class="barrow"><span class="label">'+esc(label)+'</span><div class="bartrack"><div class="barfill" style="width:'+Math.round(100*v/top)+'%"></div></div><span class="num">'+nf(v)+'</span></div>').join('')}
 $('rules').innerHTML=bars(Object.entries(D.ruleCounts).sort((a,b)=>b[1]-a[1]));
 $('vendors').innerHTML=bars(D.vendors.map(x=>[x.name,x.cases]));
 $('checks').innerHTML='<div class="check"><strong>✓ Invoice key validation</strong>'+nf(m.invoice_count)+' unique invoice IDs / vendor references checked.</div><div class="check"><strong>✓ Payment deduplication</strong>'+nf(m.duplicate_rows)+' duplicate input rows removed from payment totals.</div><div class="check"><strong>✓ Reconciliation totals</strong>Unique payment value reconciles to '+esc(fmt(m.payment_total))+' across the dataset.</div>';
 for(const r of Object.keys(D.rules)){const x=document.createElement('option');x.value=r;x.textContent=r;$('rule-filter').appendChild(x)}
 function criteria(){return {search:$('search').value,priority:$('priority-filter').value,status:$('status-filter').value,rule:$('rule-filter').value,sort:$('sort').value}}
 function render(reset=false){
  if(reset)page=0;filtered=filterRows(D.cases,criteria(),state);
  page=Math.min(page,Math.max(0,Math.ceil(filtered.length/size)-1));
  const start=page*size,end=Math.min(filtered.length,start+size),visible=filtered.slice(start,end);
  $('count').textContent=nf(filtered.length)+' / '+nf(D.cases.length);$('page-info').textContent=filtered.length?(start+1)+'–'+end+' of '+nf(filtered.length)+' cases':'No matching cases';
  $('prev').disabled=page===0;$('next').disabled=end>=filtered.length;
  $('case-table').innerHTML=visible.length?visible.map(r=>{
    let s=cleanState(state[r.id]).status;
    return '<tr><td><span class="primarytext">'+esc(r.id)+'</span><span class="vendor">'+esc(r.vendor)+'</span></td><td><span class="tag '+esc(r.priority)+'">'+esc(r.priority)+' · '+nf(r.score)+'</span></td><td>'+esc(fmt(r.invoice))+'</td><td>'+esc(fmt(r.paid))+'</td><td>'+esc(fmt(r.difference))+'</td><td class="reason-col">'+esc(r.reasons.join(' · '))+'</td><td><span class="tag status-tag '+esc(s)+'">'+esc(s)+'</span></td><td><button class="detailbtn" data-case="'+esc(r.id)+'">Review</button></td></tr>'
  }).join(''):'<tr><td colspan="8">No cases match these filters. Try resetting or changing a filter.</td></tr>';
 }
 $('case-table').addEventListener('click',e=>{let btn=e.target.closest('[data-case]');if(btn)openCase(btn.dataset.case)});
 function openCase(id){
  selected=D.cases.find(r=>r.id===id);if(!selected)return;let r=selected,s=cleanState(state[r.id]);
  $('case-title').textContent=r.id;$('case-subtitle').textContent=r.vendor+' • '+(r.date||'No matched invoice date')+' • '+r.category;
  $('case-evidence').innerHTML='<div class="evidence-grid">'+[['Invoice',fmt(r.invoice)],['Paid',fmt(r.paid)],['Difference',fmt(r.difference)],['Distinct payment IDs',nf(r.payments)],['Duplicate rows',nf(r.duplicate_rows)],['Priority score',r.score+' / 100']].map(([k,v])=>'<div><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join('')+'</div>';
  $('case-reasons').innerHTML=r.reasons.map(reason=>{let x=explain(r,reason,D.rules);return '<li><strong>'+esc(reason)+' (+'+x.weight+')</strong><br>'+esc(x.text)+'</li>'}).join('');
  $('case-status').value=s.status;$('note').value=s.note;$('save-info').textContent='';$('detail').showModal()
 }
 $('save-case').addEventListener('click',()=>{if(!selected)return;state[selected.id]=cleanState({status:$('case-status').value,note:$('note').value});try{localStorage.setItem(storeKey,JSON.stringify(state));$('save-info').textContent='Review saved in this browser.'}catch(_){$('save-info').textContent='Saved for this visit only.'}render(false)});
 ['priority-filter','status-filter','rule-filter','sort'].forEach(id=>$(id).addEventListener('change',()=>render(true)));
 $('search').addEventListener('input',()=>render(true));
 $('reset-filters').addEventListener('click',()=>{$('search').value='';['priority-filter','status-filter','rule-filter'].forEach(id=>$(id).value='All');$('sort').value='score';render(true)});
 $('prev').addEventListener('click',()=>{if(page>0)page--;render(false)});
 $('next').addEventListener('click',()=>{if((page+1)*size<filtered.length)page++;render(false)});
 $('export').addEventListener('click',()=>downloadFile('finsight_filtered_audit.csv',csvFor(filtered,state),'text/csv;charset=utf-8'));
 $('print').addEventListener('click',()=>window.print());
 document.querySelectorAll('.navlink').forEach(a=>a.addEventListener('click',()=>{document.querySelectorAll('.navlink').forEach(n=>n.classList.remove('active'));a.classList.add('active')}));
 render(true);
}
if(typeof document!=='undefined')launch(FINSIGHT_DATA);
if(typeof module!=='undefined')module.exports={cleanState,filterRows,csvFor,explain};
