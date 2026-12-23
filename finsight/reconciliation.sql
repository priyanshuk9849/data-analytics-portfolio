-- Keep the first copy of each payment ID and count redundant input records.
-- A duplicate record is not necessarily a duplicate financial transfer.
WITH ranked AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY payment_id ORDER BY rowid) AS row_num
  FROM payments
),
p AS (
  SELECT invoice_id, SUM(payment_amount) AS paid_amount, COUNT(*) AS payment_count
  FROM ranked WHERE row_num=1 GROUP BY invoice_id
),
d AS (
  SELECT invoice_id, COUNT(*) AS duplicate_rows FROM ranked
  WHERE row_num>1 GROUP BY invoice_id
),
reconciled AS (
  SELECT i.invoice_id,i.vendor_id,i.invoice_date,i.category,i.region,
    i.invoice_amount, COALESCE(p.paid_amount,0) AS paid_amount,
    COALESCE(p.payment_count,0) AS payment_count,COALESCE(d.duplicate_rows,0) AS duplicate_rows,
    CASE WHEN p.invoice_id IS NULL THEN 'Unpaid' ELSE 'Invoice' END AS record_type
  FROM invoices i LEFT JOIN p ON i.invoice_id=p.invoice_id
  LEFT JOIN d ON i.invoice_id=d.invoice_id
  UNION ALL
  SELECT p.invoice_id, 'UNKNOWN', NULL, 'Unassigned', 'Unassigned', 0,
    p.paid_amount,p.payment_count,COALESCE(d.duplicate_rows,0),'Orphan'
  FROM p LEFT JOIN invoices i ON p.invoice_id=i.invoice_id
  LEFT JOIN d ON p.invoice_id=d.invoice_id
  WHERE i.invoice_id IS NULL
)
SELECT * FROM reconciled ORDER BY invoice_id;
