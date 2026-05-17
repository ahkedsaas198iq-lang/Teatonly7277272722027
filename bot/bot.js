// ============================================
// بوت تيليجرام لتسجيل الطلبات
// يعمل على Cloudflare Workers / Vercel / أي بيئة Node
// ============================================

import { Telegraf, Markup, session } from 'telegraf';
import { createClient } from '@supabase/supabase-js';

const BOT_TOKEN = process.env.BOT_TOKEN;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
const ALLOWED_USER_IDS = (process.env.ALLOWED_USER_IDS || '').split(',').filter(Boolean).map(Number);

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
const bot = new Telegraf(BOT_TOKEN);

bot.use(session({ defaultSession: () => ({}) }));

// ===== التحقق من صلاحية المستخدم =====
async function ensureEmployee(ctx) {
    const tgId = ctx.from.id;

    if (ALLOWED_USER_IDS.length && !ALLOWED_USER_IDS.includes(tgId)) {
        await ctx.reply('⛔ غير مصرح لك باستخدام هذا البوت.');
        return null;
    }

    let { data: emp } = await supabase
        .from('employees')
        .select('*')
        .eq('telegram_id', tgId)
        .maybeSingle();

    if (!emp) {
        const { data, error } = await supabase
            .from('employees')
            .insert({
                telegram_id: tgId,
                name: ctx.from.first_name + (ctx.from.last_name ? ' ' + ctx.from.last_name : ''),
                username: ctx.from.username
            })
            .select()
            .single();
        if (error) {
            await ctx.reply('خطأ بإنشاء حساب الموظف: ' + error.message);
            return null;
        }
        emp = data;
    }
    return emp;
}

// ===== أوامر البوت =====
bot.start(async (ctx) => {
    const emp = await ensureEmployee(ctx);
    if (!emp) return;
    await ctx.reply(
        `أهلاً ${emp.name} 👋\n\n` +
        `أوامر البوت:\n` +
        `🆕 /new - إضافة طلب جديد\n` +
        `📊 /stats - إحصائياتي\n` +
        `❓ /help - المساعدة`
    );
});

bot.command('help', async (ctx) => {
    await ctx.reply(
        `📖 المساعدة\n\n` +
        `🆕 /new - إضافة طلب جديد (يسألك خطوة بخطوة)\n` +
        `📊 /stats - عرض إحصائياتك\n` +
        `❌ /cancel - إلغاء العملية الحالية`
    );
});

// ===== إضافة طلب جديد - محادثة خطوة بخطوة =====
bot.command('new', async (ctx) => {
    const emp = await ensureEmployee(ctx);
    if (!emp) return;
    ctx.session.order = { employee_id: emp.id, step: 'customer' };
    await ctx.reply('📝 لنبدأ تسجيل طلب جديد!\n\nاكتب اسم العميل:');
});

bot.command('cancel', async (ctx) => {
    ctx.session.order = null;
    await ctx.reply('❌ تم إلغاء العملية.');
});

bot.command('stats', async (ctx) => {
    const emp = await ensureEmployee(ctx);
    if (!emp) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { data: orders } = await supabase
        .from('orders')
        .select('price, cost, profit, quantity, status, created_at')
        .eq('employee_id', emp.id);

    const valid = (orders || []).filter(o => o.status !== 'cancelled');
    const todayOrders = valid.filter(o => new Date(o.created_at) >= today);

    const sum = (arr, key) => arr.reduce((s, o) => s + Number(o[key] || 0) * Number(o.quantity || 1), 0);

    await ctx.reply(
        `📊 إحصائياتك يا ${emp.name}\n\n` +
        `📅 اليوم:\n` +
        `   الطلبات: ${todayOrders.length}\n` +
        `   الإيرادات: ${sum(todayOrders, 'price').toLocaleString()}\n` +
        `   الربح: ${sum(todayOrders, 'profit').toLocaleString()}\n\n` +
        `📈 الإجمالي:\n` +
        `   الطلبات: ${valid.length}\n` +
        `   الربح: ${sum(valid, 'profit').toLocaleString()}`
    );
});

// ===== معالجة المحادثة =====
bot.on('text', async (ctx) => {
    const order = ctx.session.order;
    if (!order) {
        await ctx.reply('استخدم /new لإضافة طلب جديد، أو /help للمساعدة.');
        return;
    }

    const text = ctx.message.text.trim();

    switch (order.step) {
        case 'customer':
            order.customer_name = text;
            order.step = 'product';
            await ctx.reply('🛍️ ما هو المنتج؟');
            break;

        case 'product':
            order.product = text;
            order.step = 'quantity';
            await ctx.reply('🔢 كم الكمية؟ (رقم)');
            break;

        case 'quantity':
            const qty = parseInt(text);
            if (!qty || qty < 1) {
                await ctx.reply('⚠️ اكتب رقم صحيح أكبر من 0');
                return;
            }
            order.quantity = qty;
            order.step = 'price';
            await ctx.reply('💰 سعر البيع للقطعة الواحدة؟');
            break;

        case 'price':
            const price = parseFloat(text);
            if (isNaN(price) || price < 0) {
                await ctx.reply('⚠️ اكتب سعر صحيح');
                return;
            }
            order.price = price;
            order.step = 'cost';
            await ctx.reply('💸 تكلفة القطعة الواحدة؟');
            break;

        case 'cost':
            const cost = parseFloat(text);
            if (isNaN(cost) || cost < 0) {
                await ctx.reply('⚠️ اكتب تكلفة صحيحة');
                return;
            }
            order.cost = cost;
            order.step = 'confirm';

            const profit = (order.price - cost) * order.quantity;
            const total = order.price * order.quantity;

            await ctx.reply(
                `📋 تأكيد الطلب:\n\n` +
                `👤 العميل: ${order.customer_name}\n` +
                `🛍️ المنتج: ${order.product}\n` +
                `🔢 الكمية: ${order.quantity}\n` +
                `💰 السعر/قطعة: ${order.price.toLocaleString()}\n` +
                `💸 التكلفة/قطعة: ${order.cost.toLocaleString()}\n` +
                `📦 الإجمالي: ${total.toLocaleString()}\n` +
                `📈 الربح: ${profit.toLocaleString()}\n\n` +
                `هل تريد الحفظ؟`,
                Markup.inlineKeyboard([
                    [Markup.button.callback('✅ حفظ', 'save'), Markup.button.callback('❌ إلغاء', 'cancel')]
                ])
            );
            break;
    }
});

// ===== أزرار التأكيد =====
bot.action('save', async (ctx) => {
    const order = ctx.session.order;
    if (!order || order.step !== 'confirm') {
        await ctx.answerCbQuery('لا يوجد طلب للحفظ');
        return;
    }

    const { error } = await supabase.from('orders').insert({
        employee_id: order.employee_id,
        customer_name: order.customer_name,
        product: order.product,
        quantity: order.quantity,
        price: order.price,
        cost: order.cost,
        status: 'completed'
    });

    if (error) {
        await ctx.answerCbQuery();
        await ctx.reply('❌ خطأ بالحفظ: ' + error.message);
        return;
    }

    ctx.session.order = null;
    await ctx.answerCbQuery('تم الحفظ ✅');
    await ctx.editMessageText('✅ تم حفظ الطلب بنجاح!\n\nاستخدم /new لإضافة طلب آخر.');
});

bot.action('cancel', async (ctx) => {
    ctx.session.order = null;
    await ctx.answerCbQuery();
    await ctx.editMessageText('❌ تم إلغاء الطلب.');
});

// ===== التشغيل =====
if (process.env.NODE_ENV === 'production' && process.env.WEBHOOK_URL) {
    bot.launch({
        webhook: {
            domain: process.env.WEBHOOK_URL,
            port: process.env.PORT || 3000
        }
    });
    console.log('Bot running in webhook mode');
} else {
    bot.launch();
    console.log('Bot running in polling mode');
}

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
