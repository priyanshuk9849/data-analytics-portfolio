# Data Analytics Portfolio | Guided Practice Labs

AI-assisted portfolio case studies with reproducible synthetic data. These are training examples, not employer work or independent project completion claims.

## FinSight Intelligence — Financial Risk & Investigation Analytics
12,000 fictional invoices, 12,064 payment input rows, 80 fictional vendors, SQL deduplication and reconciliation, rule-based alert scoring, a browser-local investigation workflow and downloadable audit evidence. [Launch the flagship project](finsight/) or [read the methodology](finsight/README.md).

## Retail Sales & Revenue Analytics
400 fictional orders. SQL aggregation and Python/Pandas analysis with a Matplotlib chart; reconcile revenue by month, category and region.
- [CSV dataset](retail_sales/sales.csv)
- [SQL queries](retail_sales/queries.sql)
- [Python analysis](retail_sales/analyze.py)
- [Findings](retail_sales/findings.txt)

## Merchant Payment Reconciliation & Data Quality
200 fictional orders, with seeded duplicate payments, missing receipts, amount mismatches and orphan receipts. Python/Pandas merges and checks generated exceptions; discrepancies require review and are not evidence of fraud.
- [Orders](transaction_reconciliation/orders.csv)
- [Payments](transaction_reconciliation/payments.csv)
- [Python analysis](transaction_reconciliation/analyze.py)
- [Exceptions](transaction_reconciliation/exceptions.csv)

## Reproduce locally
Install Python with pandas, numpy and matplotlib, then run each project's analyze.py. The scripts include assertions over the synthetic inputs and outputs. Open index.html for an interactive browser dashboard using the same data; it runs locally and uses no API, account or backend. All datasets contain fictional records only.

The learner should rerun, explain and extend these examples before representing them as personal completed work. No confidential employer data is included.
