INTERNATIONAL DATES MARKET — FINAL PROJECT PACKAGE
=================================================
এই প্যাকেজে Customer storefront, account ছাড়াই guest checkout, COD order, order tracking, Bengali/English interface, Admin dashboard, product image gallery এবং homepage/store editor অন্তর্ভুক্ত।

ফাইল:
- index.html — customer website
- styles.css — responsive design
- app.js — storefront, cart, guest checkout, order tracking
- admin.html / admin.js — admin dashboard
- config.js — Supabase project config (নিজের তথ্য বসাতে হবে)
- supabase.sql — database, RLS, storage, RPC
- manifest.webmanifest — PWA manifest

প্রকাশের আগে বাধ্যতামূলক সেটআপ
-------------------------------
1) Supabase project তৈরি করুন।
2) SQL Editor-এ supabase.sql সম্পূর্ণ রান করুন।
3) config.js-এ নিজের Project URL এবং Publishable/anon key বসান। Secret/service_role key কখনো browser-এ দেবেন না।
4) কাস্টমারদের কোনো অ্যাকাউন্ট, OTP বা পাসওয়ার্ড লাগবে না। তারা নাম, মোবাইল নম্বর ও ঠিকানা দিয়ে সরাসরি COD অর্ডার করতে পারবে।
5) Admin account Supabase Dashboard থেকে তৈরি করুন।
6) Admin user UUID নিয়ে SQL Editor-এ চালান:
   insert into public.admin_users(user_id) values ('ADMIN-USER-UUID');
   Admin dashboard-এ Email + Password দিয়ে লগইন করা হবে।
7) Storage bucket ও policies SQL-এ তৈরি হবে।
8) GitHub Pages বা অন্য static hosting-এ ZIP extract করে সব ফাইল repository root-এ রাখুন। index.html root-এ থাকা চাই।
9) নিজের ফোনে guest order, order tracking, WhatsApp, admin login এবং product upload পরীক্ষা করুন।

ফিচার
------
- Category: Chicken, Mutton, Eggs, Chicken Parts, Beef, Fish, Dry Foods, Dates, Special Offers
- এক পণ্যে একাধিক ছবি; admin একাধিক ছবি upload করতে পারেন
- বাংলা/English toggle (বর্তমান UI text-এর জন্য)
- Account ছাড়া সরাসরি Guest Checkout, COD
- Checkout-এ কাস্টমারের নাম, ফোন ও ঠিকানা নেওয়া হয়
- Order ID দিয়ে public status tracking
- Admin order status update
- Admin order status update
- Admin product add/edit/delete, stock, category, price, description, sort order
- Admin store name, WhatsApp, address, delivery fee, free-delivery threshold
- Admin homepage announcement, hero text/image, logo, footer এবং menu JSON edit
- Public tracking status-only RPC

সীমাবদ্ধতা / বাস্তব সার্ভিস প্রয়োজন
----------------------------------
- এই প্যাকেজে online payment gateway নেই; COD checkout আছে।
- OTP বাস্তবে কাজ করতে Supabase Phone Auth + SMS provider configure এবং খরচ/দেশভিত্তিক delivery নিশ্চিত করতে হবে।
- Site-wide Bengali/English toggle-এর কাঠামো আছে; কিছু admin labels/notice এবং product content merchant-entered হওয়ায় সেগুলো স্বয়ংক্রিয় অনুবাদ হয় না।
- Hero image/logo URL দিতে হবে; product images upload করতে Admin login লাগবে।
- Order total/price validation client-side payload থেকে আসছে। Production payment/fulfillment-এর আগে Edge Function বা trusted server-side checkout validation যোগ করুন; browser-কে মূল্য/মোটের কর্তৃত্ব দেবেন না।
- Supabase SQL policies ও auth settings নিজের project-এ যাচাই করুন। Public tracking-এর জন্য UUID order id ব্যবহৃত হলেও এটি sensitive credential নয়; আরও কঠোর tracking চাইলে OTP-protected tracking যোগ করুন।
- Admin order dashboard-এ customer data দেখা যায় শুধুমাত্র allowlisted admin-এর জন্য।
- Guest order insert করার জন্য anon role-কে orders টেবিলে সীমিত INSERT permission দেওয়া হয়েছে; anon-কে orders SELECT permission দেওয়া হয়নি। Public order spam ঠেকাতে production-এ CAPTCHA/rate limit যোগ করা ভালো।

নিরাপত্তা
--------
- Publishable/anon key browser-এ রাখা স্বাভাবিক; service_role key নয়।
- Admin allowlist: public.admin_users table.
- RLS চালু আছে; বন্ধ করবেন না।
- Live করার আগে staging project-এ test করুন, database backup নিন, privacy policy/terms/delivery/returns policy প্রকাশ করুন।

WhatsApp default: 919647625612 (India +91). Admin settings থেকে পরিবর্তনযোগ্য.
