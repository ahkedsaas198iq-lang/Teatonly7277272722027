# 📊 نظام محاسبة الطلبات

نظام متكامل لإدارة طلبات المبيعات يتكون من:
- **🌐 لوحة تحكم ويب** - إحصائيات الأرباح والتكاليف
- **🤖 بوت تيليجرام** - الموظفون يدخلون الطلبات منه
- **💾 قاعدة بيانات Supabase** - مجانية وسحابية

## 📁 هيكل المشروع

```
.
├── index.html           # لوحة التحكم
├── style.css            # تنسيق اللوحة
├── app.js               # منطق اللوحة
├── bot/                 # بوت تيليجرام
│   ├── bot.js
│   ├── package.json
│   └── .env.example
├── database/            
│   └── schema.sql       # سكيمة قاعدة البيانات
└── .github/workflows/
    └── pages.yml        # نشر تلقائي على GitHub Pages
```

## 🚀 خطوات الإعداد

### 1️⃣ إنشاء قاعدة البيانات (Supabase)

1. ادخل على https://supabase.com وأنشئ حساب مجاني
2. اضغط **"New Project"** واختار اسم وكلمة سر
3. بعد ما يجهز المشروع، اذهب إلى **SQL Editor**
4. الصق محتوى `database/schema.sql` ثم اضغط **Run**
5. اذهب إلى **Settings → API** وانسخ:
   - **Project URL** (مثال: `https://xxxxx.supabase.co`)
   - **anon public key** (للموقع)
   - **service_role key** (للبوت - سرية!)

### 2️⃣ إعداد لوحة التحكم

افتح `index.html` وعدّل في الأعلى:
```js
window.SUPABASE_CONFIG = {
    url: 'https://YOUR_PROJECT.supabase.co',
    anonKey: 'YOUR_ANON_KEY_HERE'
};
```

اضغط push على GitHub وراح ينشر تلقائياً على GitHub Pages.

### 3️⃣ إنشاء بوت تيليجرام

1. افتح تيليجرام وابحث عن **@BotFather**
2. اكتب `/newbot` واتبع التعليمات
3. احفظ **BOT_TOKEN** اللي يعطيك إياه

### 4️⃣ تشغيل البوت

#### الخيار الأسهل: Render.com (مجاني)
1. ادخل على https://render.com وسجل بحساب GitHub
2. **New → Background Worker**
3. اختار الريبو واختر مجلد `bot/`
4. أضف Environment Variables:
   - `BOT_TOKEN`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_KEY`
   - `ALLOWED_USER_IDS` (اختياري - أرقام Telegram للموظفين المسموح لهم)
5. **Build Command:** `npm install`
6. **Start Command:** `npm start`

## 🤖 استخدام البوت

| الأمر | الوظيفة |
|-------|---------|
| `/start` | بدء البوت |
| `/new` | تسجيل طلب جديد (محادثة تفاعلية) |
| `/stats` | عرض إحصائياتك |
| `/cancel` | إلغاء العملية الحالية |
| `/help` | المساعدة |

## 🌐 رابط لوحة التحكم

بعد النشر:
```
https://ahkedsaas198iq-lang.github.io/Teatonly7277272722027/
```

## 💰 التكلفة

**0$ شهرياً** ✨

- GitHub Pages: مجاني
- Supabase: مجاني (500MB DB + 2GB bandwidth)
- Render.com: مجاني (750 ساعة/شهر)
- Telegram Bot: مجاني
