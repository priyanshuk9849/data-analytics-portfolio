from pathlib import Path
import pandas as pd
import numpy as np
P=Path(__file__).resolve().parent
orders=pd.read_csv(P/'orders.csv');payments=pd.read_csv(P/'payments.csv')
assert orders.order_id.is_unique
duplicates=payments[payments.duplicated('payment_id',keep='first')]
duplicates.to_csv(P/'duplicate_payments.csv',index=False)
payments=payments.drop_duplicates('payment_id')
totals=payments.groupby('order_id',as_index=False).payment_amount.sum()
rec=orders.merge(totals,on='order_id',how='outer',indicator=True)
rec['difference']=rec.payment_amount.fillna(0)-rec.order_amount.fillna(0)
rec['status']=np.select([rec['_merge'].eq('left_only'),rec['_merge'].eq('right_only'),rec.difference.ne(0)],['Missing payment','Orphan payment','Amount mismatch'],default='Matched')
rec=rec.drop(columns=['_merge']);rec.to_csv(P/'reconciliation.csv',index=False)
rec[rec.status!='Matched'].to_csv(P/'exceptions.csv',index=False)
summary=rec.groupby('status',as_index=False).agg(records=('order_id','count'),net_difference=('difference','sum'));summary.to_csv(P/'summary.csv',index=False)
counts=rec.status.value_counts().to_dict()
assert counts=={'Matched':194,'Amount mismatch':3,'Missing payment':3,'Orphan payment':1}
assert len(duplicates)==1 and len(rec)==201
(P/'findings.txt').write_text('Synthetic training scenario, not actual financial activity. 200 orders, '+str(len(duplicates))+' duplicated payment record, '+str(counts['Matched'])+' matched orders, '+str(counts['Missing payment'])+' missing payments, '+str(counts['Amount mismatch'])+' payment amount mismatches and '+str(counts['Orphan payment'])+' orphan payment. Exceptions require human review; they are not proof of fraud.\n')
print('Transactions verified:',counts)
