-- KPI totals: one row per order in this synthetic dataset.
SELECT COUNT(*) AS orders, SUM(quantity*unit_price) AS revenue,
 SUM(quantity*(unit_price-unit_cost)) AS gross_profit,
 ROUND(1.0*SUM(quantity*unit_price)/COUNT(*),2) AS average_order_value
FROM sales;
-- Monthly trend
SELECT substr(order_date,1,7) AS month, SUM(quantity*unit_price) AS revenue
FROM sales GROUP BY month ORDER BY month;
-- Category performance
SELECT category, COUNT(*) AS orders, SUM(quantity*unit_price) AS revenue,
 SUM(quantity*(unit_price-unit_cost)) AS gross_profit
FROM sales GROUP BY category ORDER BY revenue DESC;
-- Region performance
SELECT region, SUM(quantity*unit_price) AS revenue
FROM sales GROUP BY region ORDER BY revenue DESC;
