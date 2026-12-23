"""Generate fictional vendor/invoice/payment data. No external systems or real records."""
from pathlib import Path
import csv, random, zipfile
from datetime import date, timedelta
ROOT=Path(__file__).resolve().parent
R=random.Random(2026)
def write(z,name,headers,rows):
    import io
    f=io.StringIO(newline="")
    w=csv.writer(f);w.writerow(headers);w.writerows(rows)
    z.writestr(name,f.getvalue())
def generate():
    vendors=[]
    sectors=['IT Services','Office Supplies','Logistics','Facilities','Professional Services','Marketing']
    regions=['North','South','East','West']
    for v in range(1,81):
        vendors.append((f'V{v:03}',f'Demo Vendor {v:03}',sectors[(v-1)%6],regions[(v-1)%4],R.randint(450,3800)*10))
    invoices=[];payments=[];pid=1;seeds={'missing_payment':0,'amount_mismatch':0,'duplicate_row':0,'multiple_payment':0,'large_invoice':0,'orphan_payment':0}
    for i in range(1,12001):
        vid,name,cat,region,base=vendors[R.randrange(len(vendors))]
        day=date(2026,1,1)+timedelta(days=R.randrange(334))
        amt=max(100,round(base*R.uniform(.45,1.65)/10)*10)
        if i%197==0:amt=round(amt*4.5);seeds['large_invoice']+=1
        iid=f'INV-{i:05}';invoices.append((iid,vid,day.isoformat(),amt,cat,region))
        if i%173==0:seeds['missing_payment']+=1;continue
        paid=amt
        if i%131==0:paid=amt+R.randint(100,750)*10;seeds['amount_mismatch']+=1
        paydate=(day+timedelta(days=R.randrange(1,16))).isoformat()
        p=(f'PAY-{pid:05}',iid,paydate,paid,R.choice(['Bank transfer','UPI','Card']));pid+=1;payments.append(p)
        if i%223==0:payments.append(p);seeds['duplicate_row']+=1
        if i%199==0:
            payments.append((f'PAY-{pid:05}',iid,paydate,amt,'Bank transfer'));pid+=1;seeds['multiple_payment']+=1
    for j in range(20):
        payments.append((f'PAY-{pid:05}',f'UNKNOWN-{j+1:03}','2026-11-15',R.randint(250,900)*10,'Bank transfer'));pid+=1;seeds['orphan_payment']+=1
    with zipfile.ZipFile(ROOT/'synthetic_inputs.zip','w',zipfile.ZIP_DEFLATED) as z:
        write(z,'vendors.csv',['vendor_id','vendor_name','category','region','baseline'],vendors)
        write(z,'invoices.csv',['invoice_id','vendor_id','invoice_date','invoice_amount','category','region'],invoices)
        write(z,'payments.csv',['payment_id','invoice_id','payment_date','payment_amount','channel'],payments)
    print('Synthetic source records:',len(invoices),len(payments),len(vendors),'seed scenarios:',seeds)
if __name__=='__main__':generate()
