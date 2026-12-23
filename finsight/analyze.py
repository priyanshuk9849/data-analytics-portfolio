"""Reproduce an explainable, review-only report with SQL and Pandas."""
from pathlib import Path
import json, sqlite3, zipfile
import pandas as pd
ROOT=Path(__file__).resolve().parent
RULES={
 'Unmatched payment':60,'Missing payment':35,'Payment amount mismatch':35,
 'Multiple payment IDs':45,'Duplicate input row':20,'Unusually large invoice':20
}
def money(n):return int(n)
def run():
 with zipfile.ZipFile(ROOT/'synthetic_inputs.zip') as z:
  invoices=pd.read_csv(z.open('invoices.csv'));payments=pd.read_csv(z.open('payments.csv'));vendors=pd.read_csv(z.open('vendors.csv'))
 assert invoices.invoice_id.is_unique and vendors.vendor_id.is_unique
 assert set(invoices.vendor_id).issubset(set(vendors.vendor_id))
 assert not invoices.isna().any().any() and not payments.isna().any().any()
 assert (invoices.invoice_amount>0).all() and (payments.payment_amount>0).all()
 db=sqlite3.connect(':memory:')
 invoices.to_sql('invoices',db,index=False);payments.to_sql('payments',db,index=False)
 results=pd.read_sql_query((ROOT/'reconciliation.sql').read_text(),db)
 medians=invoices.groupby('vendor_id').invoice_amount.median().to_dict()
 names=vendors.set_index('vendor_id').vendor_name.to_dict()
 rows=[];counts={k:0 for k in RULES}
 for t in results.itertuples(index=False):
  reasons=[];median=medians.get(t.vendor_id,0)
  if t.record_type=='Orphan':reasons.append('Unmatched payment')
  if t.record_type=='Unpaid':reasons.append('Missing payment')
  if t.record_type=='Invoice' and t.paid_amount!=t.invoice_amount:reasons.append('Payment amount mismatch')
  if t.payment_count>1:reasons.append('Multiple payment IDs')
  if t.duplicate_rows>0:reasons.append('Duplicate input row')
  if median and t.invoice_amount>3*median:reasons.append('Unusually large invoice')
  if reasons:
   score=min(100,sum(RULES[r] for r in reasons))
   priority='High' if score>=60 else 'Medium' if score>=35 else 'Low'
   for reason in reasons:counts[reason]+=1
   rows.append({'id':t.invoice_id,'vendor':names.get(t.vendor_id,'Unassigned'),'date':t.invoice_date if isinstance(t.invoice_date,str) else '',
     'category':t.category,'region':t.region,'invoice':money(t.invoice_amount),'paid':money(t.paid_amount),
     'difference':money(t.paid_amount-t.invoice_amount),'payments':money(t.payment_count),'duplicate_rows':money(t.duplicate_rows),
     'median':money(median),'score':score,'priority':priority,'reasons':reasons})
 rows.sort(key=lambda x:(-x['score'],x['id']))
 df=pd.DataFrame(rows)
 dup=int(payments.duplicated('payment_id').sum())
 assert len(invoices)==12000 and len(results)==len(invoices)+20
 assert int(results.duplicate_rows.sum())==dup
 assert int(results.paid_amount.sum())==int(payments.drop_duplicates('payment_id').payment_amount.sum())
 assert int(results.invoice_amount.sum())==int(invoices.invoice_amount.sum())
 assert len(rows)==len(set(x['id'] for x in rows))
 assert counts['Unmatched payment']==20 and counts['Duplicate input row']==dup
 assert all(x['score']==min(100,sum(RULES[r] for r in x['reasons'])) for x in rows)
 monthly=invoices.assign(month=invoices.invoice_date.str[:7]).groupby('month').invoice_amount.sum().to_dict()
 assert sum(monthly.values())==int(invoices.invoice_amount.sum())
 priority=df.groupby('priority').size().to_dict()
 ven=df[df.vendor!='Unassigned'].groupby('vendor').agg(cases=('id','count'),exposure=('difference',lambda v:v.abs().sum())).sort_values(['cases','exposure'],ascending=False).head(8)
 data={'meta':{'invoice_count':len(invoices),'payment_rows':len(payments),'unique_payments':len(payments.drop_duplicates('payment_id')),
    'vendor_count':len(vendors),'invoice_total':int(invoices.invoice_amount.sum()),'payment_total':int(results.paid_amount.sum()),
    'duplicate_rows':dup,'review_cases':len(rows),'gross_discrepancy':sum(abs(x['difference']) for x in rows),
    'high':int(priority.get('High',0)),'clean_checks':5,'dataset':'Deterministic fictional dataset','method':'Rule-based review priorities, not fraud determinations'},
    'rules':RULES,'ruleCounts':counts,'priority':{k:int(v) for k,v in priority.items()},'monthly':{k:int(v) for k,v in monthly.items()},
    'vendors':[{'name':k,'cases':int(v.cases),'difference':int(v.exposure)} for k,v in ven.iterrows()],'cases':rows}
 df.assign(reasons=df.reasons.map(lambda r:'; '.join(r))).to_csv(ROOT/'audit_cases.csv',index=False)
 (ROOT/'data.js').write_text('const FINSIGHT_DATA = '+json.dumps(data,separators=(',',':'),ensure_ascii=True)+';\n')
 (ROOT/'summary.json').write_text(json.dumps({'meta':data['meta'],'rule_counts':counts,'priority':data['priority'],'monthly':data['monthly']},indent=2)+'\n')
 print(json.dumps(data['meta'],indent=2)); print('Detection counts:',counts,'Priority:',priority)
if __name__=='__main__':run()
