from pathlib import Path
import sqlite3
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
P=Path(__file__).resolve().parent
df=pd.read_csv(P/'sales.csv')
assert df.order_id.is_unique and df.notna().all().all() and (df.quantity>0).all()
conn=sqlite3.connect(':memory:');df.to_sql('sales',conn,index=False)
q=[x.strip() for x in (P/'queries.sql').read_text().split(';') if x.strip()]
for name,query in zip(['kpi','monthly','category','region'],q):
 result=pd.read_sql_query(query,conn); result.to_csv(P/f'{name}.csv',index=False)
k=pd.read_csv(P/'kpi.csv').iloc[0];m=pd.read_csv(P/'monthly.csv');c=pd.read_csv(P/'category.csv');r=pd.read_csv(P/'region.csv')
assert int(k.revenue)==int((df.quantity*df.unit_price).sum())==int(c.revenue.sum())==int(m.revenue.sum())==int(r.revenue.sum())
fig,ax=plt.subplots(1,2,figsize=(12,4.5),facecolor='#f8fafc')
ax[0].plot(m.month,m.revenue,marker='o',color='#146c94');ax[0].tick_params(axis='x',rotation=25);ax[0].set_title('Monthly revenue');ax[0].set_ylabel('INR')
ax[1].barh(c.category,c.revenue,color='#146c94');ax[1].invert_yaxis();ax[1].set_title('Revenue by product category');ax[1].set_xlabel('INR')
fig.suptitle(f"Retail analytics | Orders: {int(k.orders)} | Revenue: INR {int(k.revenue):,} | Gross profit: INR {int(k.gross_profit):,}",fontsize=12,fontweight='bold')
fig.tight_layout();fig.savefig(P/'dashboard.png',dpi=160);plt.close(fig)
(P/'findings.txt').write_text(f"Sample output, synthetic only. Orders={int(k.orders)}; revenue INR {int(k.revenue):,}; gross profit INR {int(k.gross_profit):,}; average order value INR {k.average_order_value:,.2f}. Highest revenue category: {c.iloc[0].category}. Revenue is reconciled across monthly, category and region totals.\n")
print('Retail sales verified:',int(k.orders),int(k.revenue),int(k.gross_profit))
