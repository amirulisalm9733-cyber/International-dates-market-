INTERNATIONAL DATES MARKET — সেটআপ নির্দেশিকা
================================================

এই ZIP-এ Customer Storefront, Admin Dashboard, Supabase SQL, একাধিক ছবি আপলোড ও Product Gallery আছে।

ফাইলসমূহ
--------
- index.html: কাস্টমারদের মাংস ও ফুড শপ
- admin.html: অ্যাডমিন লগইন, পণ্য/অর্ডার/রিপোর্ট/সেটিংস
- app.js / admin.js: ওয়েবসাইটের কার্যকারিতা
- styles.css: responsive premium dark-gold styling
- config.js: Supabase URL, publishable key, Storage bucket ও WhatsApp
- supabase.sql: database migration, RLS এবং Storage policies

Supabase সেটআপ (অবশ্যই করতে হবে)
-------------------------------
1. Supabase Dashboard → Database → Backups থেকে backup নিন।
2. SQL Editor-এ supabase.sql সম্পূর্ণ রান করুন। এটি products/orders টেবিল drop করে না; image_urls column, settings, admin allowlist এবং Storage policy যোগ করে।
3. Authentication → Users থেকে নিজের Admin user তৈরি করুন।
4. ঐ user-এর UUID কপি করে SQL Editor-এ চালান: insert into public.admin_users(user_id) values ('YOUR-AUTH-USER-UUID');
5. Authentication settings-এ public sign-up বন্ধ রাখুন।
6. config.js-এ বর্তমানে তোমার দেওয়া Project URL ও Publishable Key বসানো আছে। service_role/secret key কখনো frontend-এ বসাবে না।
7. ZIP extract করে সব ফাইল একসঙ্গে Netlify/Vercel/static hosting-এ deploy করো; index.html root-এ থাকতে হবে।

পণ্য ও ছবি
----------
Admin → পণ্য থেকে পণ্য যোগ/সম্পাদনা করো। একসঙ্গে একাধিক image file নির্বাচন করলে সেগুলো idm-product-images Storage bucket-এ upload হবে। একই পণ্যের একাধিক ছবি customer product details-এ thumbnail slider-এ দেখা যাবে। প্রতি ছবির সীমা ৮ MB; JPEG/PNG/WebP/GIF সমর্থিত।

অর্ডার ও সেটিংস
---------------
- COD checkout, order ID, WhatsApp-এ order details draft, customer order tracking (নিরাপদ RPC endpoint)।
- Admin থেকে Pending/Confirmed/Preparing/Out for delivery/Delivered/Cancelled status পরিবর্তন।
- Store name, address, WhatsApp ও delivery charge admin settings থেকে বদলানো যায়।

গুরুত্বপূর্ণ সীমাবদ্ধতা ও নিরাপত্তা
---------------------------------
- তোমার Supabase project-এ SQL চালানো বা Auth user তৈরি করা হয়নি; এগুলো dashboard-এ তোমাকেই করতে হবে।
- Online payment gateway এই build-এ সক্রিয় নয়; COD checkout আছে।
- WhatsApp-এ স্বয়ংক্রিয় পাঠানো হয় না; customer-এর WhatsApp message draft খোলে।
- Public order insert policy থাকায় production-এর আগে server-side validation/Edge Function যোগ করা উচিত: price, stock, delivery fee ও order totals সার্ভারে যাচাই করো।
- Supabase RLS চালু রাখবে এবং admin_users allowlist-এ কেবল নিজের UUID যোগ করবে।
- Storage bucket public read; upload/update/delete শুধু allowlisted admin-দের জন্য।

তোমার Project URL ও Publishable Key config.js-এ বসানো আছে। Publishable key public frontend key; এটি secret নয়।
