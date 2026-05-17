-- ============================================
-- نظام محاسبة الطلبات - مخطط قاعدة البيانات
-- شغّل هذا السكربت في Supabase SQL Editor
-- ============================================

-- جدول الموظفين
CREATE TABLE IF NOT EXISTS employees (
    id BIGSERIAL PRIMARY KEY,
    telegram_id BIGINT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    username TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- جدول الطلبات
CREATE TABLE IF NOT EXISTS orders (
    id BIGSERIAL PRIMARY KEY,
    employee_id BIGINT REFERENCES employees(id),
    customer_name TEXT NOT NULL,
    customer_phone TEXT,
    product TEXT NOT NULL,
    quantity INTEGER DEFAULT 1,
    price NUMERIC(12, 2) NOT NULL,
    cost NUMERIC(12, 2) NOT NULL,
    profit NUMERIC(12, 2) GENERATED ALWAYS AS (price - cost) STORED,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'cancelled')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- فهارس لتسريع الاستعلامات
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_employee ON orders(employee_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

-- تفعيل Row Level Security
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;

-- سياسات القراءة العامة (للوحة التحكم)
CREATE POLICY "Allow public read on orders" ON orders FOR SELECT USING (true);
CREATE POLICY "Allow public read on employees" ON employees FOR SELECT USING (true);

-- سياسات الكتابة (البوت يستخدم service_role لتجاوزها)
CREATE POLICY "Allow public insert on orders" ON orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert on employees" ON employees FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on orders" ON orders FOR UPDATE USING (true);

-- ===== Views للإحصائيات =====

-- إحصائيات اليوم
CREATE OR REPLACE VIEW today_stats AS
SELECT
    COUNT(*) AS total_orders,
    COALESCE(SUM(price), 0) AS total_revenue,
    COALESCE(SUM(cost), 0) AS total_cost,
    COALESCE(SUM(profit), 0) AS total_profit
FROM orders
WHERE DATE(created_at) = CURRENT_DATE
  AND status != 'cancelled';

-- إحصائيات حسب الموظف
CREATE OR REPLACE VIEW employee_stats AS
SELECT
    e.id,
    e.name,
    COUNT(o.id) AS orders_count,
    COALESCE(SUM(o.profit), 0) AS total_profit
FROM employees e
LEFT JOIN orders o ON o.employee_id = e.id AND o.status != 'cancelled'
GROUP BY e.id, e.name
ORDER BY total_profit DESC;
