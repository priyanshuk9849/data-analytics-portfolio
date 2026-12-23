# FinSight Intelligence
**Financial Risk & Investigation Analytics | guided portfolio case study**

This is an AI-assisted, synthetic analytics training project. It is not professional financial audit work, a live transaction service, an independent achievement claim, or a fraud classifier.

## Problem
A fictional business wants to reconcile invoice obligations against payment records, check imported data integrity and prioritize discrepancies for human review. The project demonstrates a transparent SQL pipeline, Python analysis and a browser-based investigation queue.

## Dataset and pipeline
- 12,000 fictional invoices, 12,064 payment-input rows, 80 fictional vendors and 11 months of simulated activity.
- `generate_data.py` uses a deterministic seed. Download or regenerate `synthetic_inputs.zip` containing three CSVs.
- `reconciliation.sql` ranks payment IDs to remove duplicate input rows, aggregates unique payments, joins invoices against payments, then includes orphan receipts.
- `analyze.py` performs basic validation, computes per-vendor median invoice amounts, applies transparent rule weights and builds `data.js`, `summary.json` and `audit_cases.csv`.
- Dashboard reads precomputed pipeline results. Filtering, sorting, case status, local reviewer notes, and filtered CSV export run in the browser, not a Python server. The review workflow is browser-local, not shared with other users.
- `test.cjs` tests dashboard logic against pipeline results. No private data, external financial integrations or credentials.

## Rule definitions and interpretation
Rules are designed exclusively for this fictional dataset. An alert does **not** indicate confirmed or suspected criminal conduct; it indicates a record merits a review. A large invoice can be legitimate, multiple receipts can be installments, an orphan reference can be an input mistake, and the seeded cases may overlap. Score is capped at 100; High (60+), Medium (35–59), Low (<35). The weights are illustrative, not trained probabilities or validated in a real enterprise.

| Rule | Weight | Meaning |
|---|---:|---|
| Unmatched payment | 60 | Payment reference is absent in input invoice ledger |
| Missing payment | 35 | No unique payment matched invoice |
| Payment amount mismatch | 35 | Deduplicated payment total differs from invoice amount |
| Multiple payment IDs | 45 | More than one distinct payment ID matched invoice |
| Duplicate input row | 20 | Additional exported row repeats a payment ID |
| Unusually large invoice | 20 | Invoice amount greater than three times synthetic vendor median |

Gross discrepancy is the sum of absolute differences over flagged cases; it is not estimated loss. Vendor ranking shows number of flags for review, not an adverse judgment about any person or business.

## Reproduce and extend
1. `python -m pip install pandas`
2. `python generate_data.py`
3. `python analyze.py`
4. `node test.cjs`
5. Open `index.html` locally or via GitHub Pages; filter cases and inspect evidence. Save local notes and export filtered CSV. Print dashboard for a PDF-style summary (table contains the current page; export CSV for the complete filtered set).
6. Independently explain rule results and create another analysis (for example, month-wise discrepancy breakdown). Do this before presenting as completed personal work.

Pipeline asserts unique invoice/vendor keys, key matching, data completeness, positive amounts, deduplication, reconciliation totals, unique cases, and score consistency. Seeded data are intentionally artificial; results do not generalize to real-world operations.
