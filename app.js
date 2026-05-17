// ============================================
// لوحة تحكم الطلبات - تطبيق العميل
// ============================================

const config = window.SUPABASE_CONFIG;
const isConfigured = config && !config.url.includes('YOUR_PROJECT');

let supabase = null;
if (isConfigured) {
    supabase = window.supabase.createClient(config.url, config.anonKey);
}

const statusEl = document.getElementById('status');
const todayOrdersEl = document.getElementById('todayOrders');
const todayRevenueEl = document.getElementById('todayRevenue');
const todayCostEl = document.getElementById('todayCost');
const todayProfitEl = document.getElementById('todayProfit');
const ordersBody = document.getElementById('ordersBody');
const employeesGrid = document.getElementById('employeesGrid');
const refreshBtn = document.getElementById('refreshBtn');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const periodFilter = document.getElementById('periodFilter');

let allOrders = [];

// تنسيق الأرقام
const fmt = (num) => new Intl.NumberFormat('ar-IQ').format(Math.round(num || 0));
const fmtDate = (d) => new Date(d).toLocaleString('ar-IQ', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
});

// عرض رسالة تجريبية إذا لم يتم الإعداد
function showDemoMode() {
    statusEl.textContent = '⚠️ وضع التجربة - أعد إعداد Supabase';
    statusEl.className = 'status error';

    const demoOrders = [
        { id: 1, customer_name: 'أحمد علي', product: 'شاي', quantity: 2, price: 5000, cost: 2000, profit: 3000, status: 'completed', employee_name: 'محمد', created_at: new Date().toISOString() },
        { id: 2, customer_name: 'فاطمة', product: 'قهوة', quantity: 1, price: 3000, cost: 1000, profit: 2000, status: 'pending', employee_name: 'علي', created_at: new Date().toISOString() },
        { id: 3, customer_name: 'حسين', product: 'حليب', quantity: 3, price: 9000, cost: 4500, profit: 4500, status: 'completed', employee_name: 'محمد', created_at: new Date().toISOString() }
    ];

    allOrders = demoOrders;
    updateStats(demoOrders);
    renderOrders(demoOrders);
    renderEmployees([
        { name: 'محمد', orders_count: 2, total_profit: 7500 },
        { name: 'علي', orders_count: 1, total_profit: 2000 }
    ]);
}

// تحميل الطلبات
async function loadOrders() {
    if (!isConfigured) {
        showDemoMode();
        return;
    }

    statusEl.textContent = 'جاري التحميل...';
    statusEl.className = 'status';

    try {
        const { data, error } = await supabase
            .from('orders')
            .select('*, employees(name)')
            .order('created_at', { ascending: false })
            .limit(500);

        if (error) throw error;

        allOrders = (data || []).map(o => ({
            ...o,
            employee_name: o.employees?.name || 'غير محدد'
        }));

        applyFilters();
        await loadEmployeeStats();

        statusEl.textContent = '✓ متصل';
        statusEl.className = 'status connected';
    } catch (err) {
        console.error(err);
        statusEl.textContent = '✗ خطأ بالاتصال';
        statusEl.className = 'status error';
        ordersBody.innerHTML = `<tr><td colspan="10" class="empty">خطأ: ${err.message}</td></tr>`;
    }
}

// تحميل إحصائيات الموظفين
async function loadEmployeeStats() {
    try {
        const { data, error } = await supabase.from('employee_stats').select('*');
        if (error) throw error;
        renderEmployees(data || []);
    } catch (err) {
        console.error('Employee stats error:', err);
    }
}

// تطبيق الفلاتر
function applyFilters() {
    const search = searchInput.value.toLowerCase();
    const status = statusFilter.value;
    const period = periodFilter.value;

    let filtered = allOrders;

    if (search) {
        filtered = filtered.filter(o =>
            (o.customer_name || '').toLowerCase().includes(search) ||
            (o.product || '').toLowerCase().includes(search) ||
            (o.employee_name || '').toLowerCase().includes(search)
        );
    }

    if (status !== 'all') {
        filtered = filtered.filter(o => o.status === status);
    }

    if (period !== 'all') {
        const now = new Date();
        let cutoff = new Date();
        if (period === 'today') cutoff.setHours(0, 0, 0, 0);
        else if (period === 'week') cutoff.setDate(now.getDate() - 7);
        else if (period === 'month') cutoff.setMonth(now.getMonth() - 1);
        filtered = filtered.filter(o => new Date(o.created_at) >= cutoff);
    }

    updateStats(filtered);
    renderOrders(filtered);
}

// تحديث الإحصائيات
function updateStats(orders) {
    const valid = orders.filter(o => o.status !== 'cancelled');
    const todayDate = new Date().toDateString();
    const todayOrders = valid.filter(o => new Date(o.created_at).toDateString() === todayDate);

    todayOrdersEl.textContent = fmt(todayOrders.length);
    todayRevenueEl.textContent = fmt(todayOrders.reduce((s, o) => s + Number(o.price || 0) * Number(o.quantity || 1), 0));
    todayCostEl.textContent = fmt(todayOrders.reduce((s, o) => s + Number(o.cost || 0) * Number(o.quantity || 1), 0));
    todayProfitEl.textContent = fmt(todayOrders.reduce((s, o) => s + Number(o.profit || 0) * Number(o.quantity || 1), 0));
}

// رسم جدول الطلبات
function renderOrders(orders) {
    if (!orders.length) {
        ordersBody.innerHTML = '<tr><td colspan="10" class="empty">لا توجد طلبات</td></tr>';
        return;
    }

    ordersBody.innerHTML = orders.map(o => {
        const profit = Number(o.profit || 0) * Number(o.quantity || 1);
        const profitClass = profit >= 0 ? 'profit-positive' : 'profit-negative';
        const statusLabels = {
            pending: 'قيد الانتظار',
            completed: 'مكتمل',
            cancelled: 'ملغي'
        };

        return `
            <tr>
                <td>${o.id}</td>
                <td>${o.customer_name || '-'}</td>
                <td>${o.product || '-'}</td>
                <td>${o.quantity || 1}</td>
                <td>${fmt(o.price)}</td>
                <td>${fmt(o.cost)}</td>
                <td class="${profitClass}">${fmt(profit)}</td>
                <td>${o.employee_name || '-'}</td>
                <td><span class="status-badge status-${o.status}">${statusLabels[o.status] || o.status}</span></td>
                <td>${fmtDate(o.created_at)}</td>
            </tr>
        `;
    }).join('');
}

// رسم بطاقات الموظفين
function renderEmployees(employees) {
    if (!employees.length) {
        employeesGrid.innerHTML = '<p style="color:#a0aec0">لا يوجد موظفين</p>';
        return;
    }
    employeesGrid.innerHTML = employees.map(e => `
        <div class="employee-card">
            <div class="employee-name">👤 ${e.name}</div>
            <div class="employee-stat"><span>عدد الطلبات:</span><span>${e.orders_count || 0}</span></div>
            <div class="employee-stat"><span>إجمالي الأرباح:</span><span>${fmt(e.total_profit)}</span></div>
        </div>
    `).join('');
}

// أحداث
refreshBtn.addEventListener('click', loadOrders);
searchInput.addEventListener('input', applyFilters);
statusFilter.addEventListener('change', applyFilters);
periodFilter.addEventListener('change', applyFilters);

// تحديث تلقائي كل 30 ثانية
setInterval(() => { if (isConfigured) loadOrders(); }, 30000);

// البدء
loadOrders();
