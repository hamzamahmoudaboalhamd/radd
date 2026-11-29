(function () {
  'use strict';
  var R = window.R, lang = 'ar';
  try { lang = localStorage.getItem('radd_lang') === 'en' ? 'en' : 'ar'; } catch (e) {}
  R.lang = lang;
  R.loc = lang === 'en' ? 'en-GB' : 'ar-EG';
  R.setLang = function (l) { try { localStorage.setItem('radd_lang', l); } catch (e) {} location.reload(); };
  R.tr = function (s) { return s; };
  if (lang !== 'en') return;
  document.documentElement.lang = 'en'; document.documentElement.dir = 'ltr';
  var D = {
    'الإيميل أو كلمة السر غلط.': 'Wrong email or password.', 'الإيميل ده مسجل قبل كده. جرب تدخل.': 'This email is already registered. Try logging in.',
    'محاولات كتير. استنى شوية وجرب تاني.': 'Too many attempts. Wait a moment and try again.', 'كلمة السر ضعيفة. استخدم 8 حروف على الأقل.': 'Weak password. Use at least 8 characters.',
    'لازم تأكد الإيميل الأول. شوف الرسالة اللي وصلتك.': 'Confirm your email first. Check the message we sent.', 'اختار كلمة سر مختلفة عن القديمة.': 'Choose a password different from the old one.',
    'مفيش اتصال بالإنترنت. جرب تاني.': 'No internet connection. Try again.', 'حصلت مشكلة. جرب تاني.': 'Something went wrong. Try again.',
    'النهارده': 'Today', 'بكرة': 'Tomorrow', 'دلوقتي': 'Now', 'اليوم': 'Today', 'المحادثات': 'Chats', 'الحجوزات': 'Appointments', 'العيادة': 'Clinic', 'الاشتراك': 'Subscription',
    'التقارير': 'Reports', 'الإعدادات': 'Settings', 'القائمة الرئيسية': 'Main menu', 'القائمة': 'Menu', 'خروج': 'Log out', 'التنقل': 'Navigation',
    'تجربة مجانية': 'Free trial', 'اشتراك شغال': 'Active subscription', 'الاشتراك منتهي': 'Subscription expired', 'موقوف': 'Suspended',
    'مقدرناش نحدّث البيانات.': "Couldn't refresh the data.", 'العيادة قفلت. رَدّ لسه بيردّ.': 'The clinic is closed. Radd is still replying.',
    'موظف استقبال ذكي على واتساب عيادتك. بيرد على المرضى ويحجز المواعيد على مدار الساعة.': "A smart receptionist on your clinic's WhatsApp. It answers patients and books appointments around the clock.",
    'عايز أحجز كشف بكرة بعد المغرب': 'I want to book a visit tomorrow evening', 'أهلاً بحضرتك. متاح بكرة الساعة 7:30 أو 8:00. أحجزلك أنهي ميعاد؟': 'Welcome. Tomorrow 7:30 or 8:00 is available. Which one should I book?',
    'ابدأ تجربتك المجانية 14 يوم': 'Start your 14-day free trial', 'أهلاً بيك تاني': 'Welcome back', 'من غير كارت. البوت يشتغل في نص ساعة.': 'No card needed. Your bot is live in half an hour.', 'ادخل بحسابك.': 'Log in to your account.',
    'حساب جديد': 'New account', 'دخول': 'Log in', 'الإيميل': 'Email', 'كلمة السر': 'Password', '8 حروف على الأقل.': 'At least 8 characters.', 'إنشاء حساب': 'Create account', 'نسيت كلمة السر؟': 'Forgot password?',
    'بعتنا لك رسالة تأكيد على الإيميل. دوس على اللينك وارجع هنا.': 'We sent a confirmation email. Click the link, then come back here.', 'نسيت كلمة السر': 'Forgot password',
    'اكتب إيميلك وهنبعتلك لينك تختار منه كلمة جديدة.': "Enter your email and we'll send a link to choose a new password.", 'ابعت اللينك': 'Send link', 'رجوع للدخول': 'Back to log in',
    'لو الإيميل مسجل عندنا هيوصلك لينك خلال دقيقة.': "If the email is registered, you'll get a link within a minute.", 'اختار كلمة سر جديدة': 'Choose a new password', 'كلمة السر الجديدة': 'New password', 'حفظ ودخول': 'Save and log in',
    'السبت': 'Saturday', 'الأحد': 'Sunday', 'الإثنين': 'Monday', 'الثلاثاء': 'Tuesday', 'الأربعاء': 'Wednesday', 'الخميس': 'Thursday', 'الجمعة': 'Friday',
    'المواعيد': 'Hours', 'الدكاترة': 'Doctors', 'الخدمات': 'Services', 'إلغاء': 'Cancel', 'رجوع': 'Back', 'حفظ وإنهاء': 'Save and finish', 'التالي': 'Next',
    'تعديل بيانات العيادة': 'Edit clinic details', 'عيادتك': 'Your clinic', 'البوت بيستخدم البيانات دي في ردوده.': 'The bot uses this information in its replies.', 'مثلاً: أسنان، جلدية، أطفال': 'e.g. Dental, Dermatology, Pediatrics',
    'اسم العيادة': 'Clinic name', 'التخصص': 'Specialty', 'العنوان': 'Address', 'رابط الموقع على الخريطة (اختياري)': 'Map link (optional)', 'رقم العيادة': 'Clinic phone', 'اسم موظفة الاستقبال الذكية': 'Smart receptionist name',
    'ده الاسم اللي المرضى هيشوفوه في الرد.': 'Patients will see this name in replies.', 'مواعيد العمل': 'Working hours', 'البوت مش هيحجز غير جوه المواعيد دي.': 'The bot only books within these hours.', 'أيام العمل': 'Working days',
    'من': 'From', 'إلى': 'To', 'مدة الكشف الافتراضية': 'Default visit length', 'اختار يوم عمل واحد على الأقل.': 'Choose at least one working day.', 'ميعاد الإغلاق لازم يكون بعد الفتح.': 'Closing time must be after opening time.',
    'اضف كل دكتور واختار أيامه.': 'Add each doctor and choose their days.', 'اسم الدكتور': 'Doctor name', 'التخصص (اختياري)': 'Specialty (optional)', 'أيام الدكتور (سيبها فاضية لو كل أيام العيادة)': 'Doctor days (leave empty for all clinic days)',
    'حذف الدكتور': 'Remove doctor', '+ إضافة دكتور': '+ Add doctor', 'اكتب اسم دكتور واحد على الأقل.': 'Enter at least one doctor name.', 'الخدمات والأسعار': 'Services and prices', 'البوت بيرد على المرضى بالأسعار دي.': 'The bot quotes these prices to patients.',
    'اسم الخدمة': 'Service name', 'السعر (جنيه)': 'Price (EGP)', 'المدة (دقيقة)': 'Duration (min)', 'حذف الخدمة': 'Remove service', '+ إضافة خدمة': '+ Add service', 'مثلاً: بنقبل فيزا، في جراج قدام العيادة…': 'e.g. We accept Visa, parking in front of the clinic…',
    'معلومات تانية يعرفها البوت (اختياري)': 'Other information the bot should know (optional)', 'اكتب خدمة واحدة على الأقل.': 'Enter at least one service.', 'بنحفظ…': 'Saving…', 'اتحفظت.': 'Saved.',
    'الجاية': 'Upcoming', 'محتاجة رد': 'Needs reply', 'جدول النهارده': "Today's schedule", 'مفيش حجوزات النهارده': 'No appointments today', 'أول ما البوت يحجز لمريض هتلاقيه هنا.': 'As soon as the bot books a patient, you will see it here.',
    'بيانات العيادة': 'Clinic details', 'الدكاترة والخدمات والمواعيد جاهزة.': 'Doctors, services and hours are ready.', 'ربط واتساب العيادة': 'Connect clinic WhatsApp', 'من غيره البوت مش هيستقبل رسايل المرضى.': "Without it the bot can't receive patient messages.",
    'اربط الرقم': 'Connect number', 'تفعيل الاشتراك': 'Activate subscription', 'التجربة المجانية شغالة. اشترك قبل ما تخلص.': 'Free trial is running. Subscribe before it ends.', 'اشتراكك منتهي. جدده عشان البوت يرجع يرد.': 'Your subscription expired. Renew so the bot replies again.',
    'الباقات': 'Plans', 'محتاجة رد منك': 'Needs your reply', 'جهّز عيادتك': 'Set up your clinic', 'كله تمام': 'All good', 'مفيش حاجة محتاجة تدخلك': 'Nothing needs your attention', 'البوت شغال والمحادثات متابَعة.': 'The bot is running and chats are covered.',
    'كل رسايل المرضى مع البوت.': 'All patient messages with the bot.', 'الكل': 'All', 'مع الفريق': 'With team', 'ابحث بالاسم أو الرقم': 'Search by name or number', 'بحث': 'Search', 'مفيش نتايج': 'No results', 'لسه مفيش محادثات': 'No chats yet',
    'جرب فلتر تاني.': 'Try another filter.', 'أول ما مريض يكلم البوت هتظهر هنا.': 'Chats appear here once a patient messages the bot.', 'الفريق': 'Team', 'اختار محادثة': 'Choose a chat', 'دوس على محادثة من القايمة عشان تشوفها.': 'Pick a chat from the list to view it.',
    'انت اللي بترد': "You're replying", 'مفيش رسايل محفوظة': 'No saved messages', 'افتح واتساب وردّ': 'Open WhatsApp and reply', 'رجّع البوت يرد': 'Let the bot reply again', 'أنا هتولى الرد': "I'll handle the replies",
    'البوت وقف رد على المحادثة دي.': 'The bot stopped replying in this chat.', 'البوت رجع يرد.': 'The bot is replying again.', 'تمام، اتعاملت': 'Done, handled', 'البوت واقف على المحادثة دي لحد ما ترجعه.': 'The bot stays off this chat until you turn it back on.',
    'اكتب ردك للمريض…': 'Write your reply to the patient…', 'رسالة': 'Message', 'إرسال': 'Send', 'عدّت 24 ساعة من آخر رسالة. ممكن الإرسال يفشل. استخدم زرار واتساب فوق لو حصل كده.': 'More than 24 hours since the last message. Sending may fail. Use the WhatsApp button above if so.',
    'مقدرناش نبعت الرسالة. جرب تاني.': "Couldn't send the message. Try again.", 'بنبعت الرسالة…': 'Sending…', 'اتبعتت.': 'Sent.', 'الرسالة ماتبعتتش. جرب من واتساب.': "The message wasn't sent. Try from WhatsApp.",
    'المواعيد اللي البوت حجزها.': 'Appointments the bot booked.', 'مفيش حجوزات في اليوم ده': 'No appointments on this day', 'ملغي': 'Cancelled', 'واتساب': 'WhatsApp', 'أكيد؟ دوس تاني': 'Sure? Tap again', 'اتلغى الحجز.': 'Appointment cancelled.',
    'طلبك وصلنا. هنكلمك قريب نكمل الربط.': "We got your request. We'll contact you soon to finish linking.", 'بنربط الرقم دلوقتي. خليك قريب من التليفون عشان كود التأكيد.': "We're linking the number now. Stay near your phone for the verification code.",
    'حصلت مشكلة في الربط. هنكلمك نحلها.': "Linking hit a problem. We'll contact you to fix it.", 'تعديل': 'Edit', 'موظفة الاستقبال': 'Receptionist', 'كل أيام العيادة': 'All clinic days', 'واتساب العيادة': 'Clinic WhatsApp', 'مربوط': 'Connected', 'غير مربوط': 'Not connected',
    'الواتساب مربوط والبوت شغال.': 'WhatsApp is connected and the bot is running.', 'جاري التحميل…': 'Loading…', 'الأفضل رقم جديد مخصص للعيادة: خط جديد أو رقم مش مستخدم على واتساب.': 'Best to use a new number dedicated to the clinic: a new line or a number not used on WhatsApp.',
    'لو الرقم عليه واتساب أو واتساب بيزنس، لازم تمسح الحساب الأول: الإعدادات ← الحساب ← حذف حسابي. بعد الربط الرقم مش هيشتغل على تطبيق واتساب العادي، والرد هيبقى من البوت ومن لوحة التحكم.': 'If the number has WhatsApp or WhatsApp Business, delete that account first: Settings > Account > Delete my account. After linking, the number will not work in the regular WhatsApp app; replies come from the bot and this dashboard.',
    'سيب الشريحة في تليفون شغال. هيجيلك كود تأكيد برسالة أو مكالمة.': 'Keep the SIM in a working phone. You will get a verification code by SMS or call.', 'ابعت الطلب وهنكلمك على واتساب نكمل الربط. بيخلص في نفس اليوم.': "Send the request and we'll contact you on WhatsApp to finish. Usually done the same day.",
    'رقم واتساب العيادة': 'Clinic WhatsApp number', 'ابعت الطلب': 'Send request', 'اكتب رقم موبايل مصري صحيح (01xxxxxxxxx).': 'Enter a valid Egyptian mobile number (01xxxxxxxxx).',
    'اشتراك رَدّ': 'Radd subscription', 'اختار مدة الاشتراك': 'Choose subscription period', 'من غير التزام': 'No commitment', 'مدة الاشتراك وسجل الدفع.': 'Subscription period and payment history.',
    'جدد الاشتراك': 'Renew subscription', 'إيصال': 'Receipt', 'اشتراكك منتهي والبوت متوقف. جدد عشان يرجع يرد.': 'Your subscription has ended and the bot is paused. Renew so it can reply again.',
    'استيراد من Excel / CSV': 'Import from Excel / CSV', 'الملف: عمود الاسم، وبعده السعر، وبعده المدة بالدقايق. من Excel اختار حفظ باسم ← CSV.': 'File: name column, then price, then duration in minutes. In Excel use Save As → CSV.',
    'الفريق': 'Team', 'دعوة موظف': 'Invite staff', 'إزالة': 'Remove', 'صاحب العيادة': 'Clinic owner', 'موظف': 'Staff', 'عندي كود دعوة لعيادة': 'I have a clinic invite code',
    'إجازات': 'Time off', 'ضيف إجازة': 'Add time off', 'مفيش إجازات جاية.': 'No upcoming time off.', 'اختار التاريخ.': 'Pick a date.',
    'أهلاً بيك في رَدّ': 'Welcome to Radd', 'اختار اللي ينطبق عليك:': 'Choose what applies to you:', 'سجّل عيادتك': 'Register your clinic', 'انضم لعيادة موجودة': 'Join an existing clinic', 'معاك كود دعوة من صاحب العيادة.': 'You have an invite code from the clinic owner.', 'الانضمام لعيادة': 'Join a clinic', 'اسمك': 'Your name', 'كود الدعوة': 'Invite code', 'انضم': 'Join', 'رجوع': 'Back',
    'بانتظار الاشتراك': 'Awaiting subscription', 'فعّل اشتراكك عشان البوت يبدأ يرد على المرضى.': 'Activate your subscription so the bot starts replying.', 'اشترك دلوقتي': 'Subscribe now', 'اختار اشتراكك': 'Choose your plan', 'المبلغ الشهري': 'Monthly amount', 'المتقدمة': 'Pro', 'الأساسية': 'Starter', 'محادثات الشهر ده': 'Conversations this month', 'اعمل حساب لعيادتك': 'Create an account for your clinic', 'جهّز البيانات في دقايق وبعدها اشترك والبوت يبدأ يرد.': 'Set up your data in minutes, then subscribe and the bot starts replying.',
 'المتقدمة': 'Pro', 'الشاملة': 'Plus', 'بانتظار التأكيد': 'Awaiting confirmation', 'اتأكد': 'Confirmed', 'مرفوض': 'Rejected', 'الباقات وسجل الدفع.': 'Plans and payment history.', 'حالة الاشتراك': 'Subscription status',
    'تجربة': 'Trial', 'شغال': 'Active', 'منتهي': 'Expired', 'مفيش اشتراك مدفوع لسه.': 'No paid subscription yet.', 'مرضى الشهر ده': 'Patients this month', 'سجل الدفع': 'Payment history', 'مفيش مدفوعات لسه': 'No payments yet',
    'اختار باقتك': 'Choose your plan', 'شهري': 'Monthly', '3 شهور': '3 months', 'سنة': 'Year', 'دكاترة بلا حد': 'Unlimited doctors', 'الإجمالي (خصم 10%)': 'Total (10% off)', 'الإجمالي (شهرين مجانًا)': 'Total (2 months free)', 'الإجمالي': 'Total',
    '1. حوّل المبلغ على إنستاباي:': '1. Transfer the amount via InstaPay:', 'نسخ': 'Copy', 'اتنسخ.': 'Copied.', 'انسخه يدوي.': 'Copy it manually.', '2. اكتب رقم العملية أو رقم الموبايل اللي حوّلت منه، وبعدين دوس "حوّلت". هنفعّل اشتراكك خلال ساعات.': '2. Enter the transaction number or the mobile you transferred from, then tap "I transferred". We will activate within hours.',
    'رقم العملية / موبايل المحوِّل': 'Transaction no. / sender mobile', 'حوّلت': 'I transferred', 'اكتب رقم العملية أو الموبايل.': 'Enter the transaction number or mobile.', 'وصلنا. هنفعّل اشتراكك قريب.': "Received. We'll activate your subscription soon.",
    'مقدرناش نحمّل البيانات': "Couldn't load the data", 'جرب تاني.': 'Try again.', 'المظهر': 'Appearance', 'الثيم': 'Theme', 'تلقائي': 'Auto', 'فاتح': 'Light', 'داكن': 'Dark', 'اللغة': 'Language', 'الحساب': 'Account', 'تغيير كلمة السر': 'Change password',
    'حفظ كلمة السر': 'Save password', 'اتغيرت كلمة السر.': 'Password changed.', 'بياناتك': 'Your data', 'تصدير الحجوزات': 'Export appointments', 'تصدير المرضى': 'Export patients', 'الشروط': 'Terms', 'الخصوصية': 'Privacy', 'قانوني': 'Legal',
    'آخر 30 يوم': 'Last 30 days', 'حجوزات': 'Bookings', 'ملغية': 'Cancelled', 'محادثات جديدة': 'New chats', 'بوت لوحده': 'Handled by bot', 'أكتر الأيام ازدحامًا': 'Busiest days', 'أكتر الخدمات حجزًا': 'Top services', 'مفيش بيانات كفاية لسه.': 'Not enough data yet.',
    'عرض التقارير': 'View reports', 'التقارير والإحصائيات': 'Reports and statistics', 'عمل مؤخرًا': 'Recent',
    'حذف الحساب': 'Delete account', 'حذف حسابي وبياناتي': 'Delete my account and data', 'تأكيد حذف الحساب': 'Confirm account deletion', 'تأكيد الحذف': 'Confirm deletion', 'بنحذف…': 'Deleting…', 'حذف': 'Delete', 'حذف البيانات': 'Data deletion',
    'بيمسح عيادتك وكل بياناتها نهائيًا: الحجوزات والمحادثات والمرضى والدكاترة والخدمات وحسابات الموظفين. مينفعش نرجعها بعد كده.': 'This permanently deletes your clinic and all its data: appointments, chats, patients, doctors, services and staff accounts. It cannot be undone.',
    'هتتمسح عيادتك وكل بياناتها نهائيًا. لو متأكد اكتب كلمة «حذف» عشان تكمّل.': 'Your clinic and all its data will be permanently deleted. If you are sure, type the word «حذف» to continue.',
    'مقدرناش نحذف الحساب. جرب تاني أو كلمنا على واتساب.': "Couldn't delete the account. Try again or message us on WhatsApp.",
    'الصفحة الرئيسية': 'Home', 'إظهار كلمة السر': 'Show password', 'إخفاء كلمة السر': 'Hide password',
    'المرضى': 'Patients', 'تحديث': 'Refresh', 'إغلاق': 'Close', 'تفاصيل الحجز': 'Appointment details',
    'ملف المريض': 'Patient profile', 'البوت متصل ويردّ الآن': 'Bot connected & replying',
    'البوت شغال على واتساب': 'Bot active on WhatsApp', 'كل الحجوزات': 'All appointments',
    'أقرب المواعيد الجاية': 'Next upcoming appointments', 'الدكاترة المتاحين اليوم': 'Doctors available today',
    'كل التخصصات': 'All specialties', 'آخر المحادثات على واتساب': 'Recent WhatsApp chats',
    'خلال الأيام القادمة': 'Over upcoming days', 'رسائل بانتظار تدخل الفريق': 'Messages awaiting team reply',
    'البوت متابع كل المحادثات': 'Bot is handling all chats', 'لا توجد مواعيد اليوم': 'No appointments today',
    'مؤكد': 'Confirmed', 'إلغاء الحجز': 'Cancel appointment', 'الموعد': 'Time', 'الخدمة': 'Service',
    'الدكتور': 'Doctor', 'المدة': 'Duration', 'المحادثة': 'Chat', 'قائمة': 'List', 'الجدول': 'Timeline',
    'ابحث باسم المريض أو الرقم أو الخدمة…': 'Search by patient name, phone, or service…',
    'كل الدكاترة': 'All doctors', 'كل الحالات': 'All statuses', 'جرب تغيير الفلتر أو البحث.': 'Try changing the filter or search.',
    'الحجوزات اللي البوت بيعملها بتظهر هنا.': 'Appointments booked by the bot appear here.',
    'كل الحجوزات في اليوم ده ملغية': 'All appointments on this day are cancelled', 'تفاصيل': 'Details',
    'دليل المرضى': 'Patients directory', 'كل المرضى اللي تواصلوا أو حجزوا مع العيادة.': 'All patients who messaged or booked with the clinic.',
    'إجمالي المرضى': 'Total patients', 'مسجلين من واتساب والحجوزات': 'Registered from WhatsApp & bookings',
    'مرضى بحجوزات': 'Patients with bookings', 'لديهم موعد مؤكد على الأقل': 'At least one confirmed visit',
    'يحتاجون متابعة': 'Need follow-up', 'محادثات بانتظار رد الفريق': 'Chats waiting for team reply',
    'سجل المرضى': 'Patient records', 'حجزوا موعد': 'Booked', 'ابحث باسم المريض أو رقم الموبايل…': 'Search by patient name or mobile…',
    'مفيش مرضى مطابقين': 'No matching patients', 'جرب تغيير البحث أو الفلتر.': 'Try changing the search or filter.',
    'المريض': 'Patient', 'آخر موعد': 'Last visit', 'آخر تواصل': 'Last contact', 'إجراءات': 'Actions',
    'الملف': 'Profile', 'فتح المحادثة': 'Open chat', 'لا توجد حجوزات مسجلة': 'No recorded appointments',
    'تواصل عبر واتساب فقط.': 'Contacted via WhatsApp only.', 'تعديل البيانات': 'Edit details', 'تخصص عام': 'General',
    'إجازات الدكتور': 'Doctor time off', 'السعر': 'Price', 'الخريطة': 'Map', 'افتح الموقع على الخريطة': 'Open location on map',
    'جاري الربط': 'Linking', 'تم إرسال الطلب': 'Request sent',
    'الواتساب مربوط والبوت شغال ويرد على رسائل المرضى تلقائياً.': 'WhatsApp is connected and the bot replies automatically.',
    'الحجوزات اليومية (آخر 14 يوم)': 'Daily bookings (last 14 days)', 'كفاءة الرد الآلي': 'Bot automation rate',
    'توزيع الحجوزات على الدكاترة': 'Bookings by doctor', 'مواعيد مؤكدة آخر 30 يوم': 'Confirmed in the last 30 days',
    'حجوزات تم إلغاؤها': 'Cancelled appointments', 'مرضى تواصلوا عبر واتساب': 'Patients who messaged on WhatsApp',
    'محادثات أتمّها البوت بالكامل': 'Chats completed fully by bot', 'المظهر واللغة': 'Appearance & Language',
    'تفضيلات النظام، الفريق، والبيانات.': 'System preferences, team, and data.'
  };
  var P = [
    [/^من (\S+) د$/, 'Xm ago', function (m) { return m[1] + ' min ago'; }], [/^من (\S+) س$/, 0, function (m) { return m[1] + ' h ago'; }], [/^من (\S+) يوم$/, 0, function (m) { return m[1] + ' d ago'; }],
    [/^(\S+) حجز$/, 0, function (m) { return m[1] + ' booked'; }], [/^(\S+) دقيقة$/, 0, function (m) { return m[1] + ' min'; }], [/^(\S+) ج$/, 0, function (m) { return m[1] + ' EGP'; }], [/^(\S+) جنيه$/, 0, function (m) { return m[1] + ' EGP'; }],
    [/^(\S+) شهر$/, 0, function (m) { return m[1] + ' mo'; }], [/^الرقم: (.*)$/, 0, function (m) { return 'Number: ' + m[1]; }], [/^ينتهي في (.*)$/, 0, function (m) { return 'Ends on ' + m[1]; }], [/^أهلاً، (.*)$/, 0, function (m) { return 'Welcome, ' + m[1]; }],
    [/^(.*) — رَدّ$/, 0, function (m) { return R.tr(m[1]) + ' — Radd'; }], [/^(\S+) \/ (\S+) \(مفتوح\)$/, 0, function (m) { return m[1]; }],
    [/^(\S+) مريض\/شهر — (.*)$/, 0, function (m) { return m[1] + ' patients/mo — ' + R.tr(m[2]); }], [/^لحد (\S+) دكاترة$/, 0, function (m) { return 'up to ' + m[1] + ' doctors'; }],
    [/^(.*) — (\S+) شهر$/, 0, function (m) { return R.tr(m[1]) + ' — ' + m[2] + ' mo'; }], [/^(\S+) منتظرة$/, 0, function (m) { return m[1]; }],
    [/^(\S+) مكتمل · (\S+) متبقي$/, 0, function (m) { return m[1] + ' completed · ' + m[2] + ' left'; }],
    [/^الكل \((\S+)\)$/, 0, function (m) { return 'All (' + m[1] + ')'; }],
    [/^محتاجة رد \((\S+)\)$/, 0, function (m) { return 'Needs reply (' + m[1] + ')'; }],
    [/^مع الفريق \((\S+)\)$/, 0, function (m) { return 'With team (' + m[1] + ')'; }],
    [/^(\S+) دكاترة · (\S+) خدمات$/, 0, function (m) { return m[1] + ' doctors · ' + m[2] + ' services'; }],
    [/^موظفة الاستقبال: (.*)$/, 0, function (m) { return 'Receptionist: ' + m[1]; }],
    [/^(\S+) اليوم$/, 0, function (m) { return m[1] + ' today'; }],
    [/^سجل الحجوزات \((\S+)\)$/, 0, function (m) { return 'Appointments (' + m[1] + ')'; }],
    [/^مؤكد: (\S+)$/, 0, function (m) { return 'Confirmed: ' + m[1]; }],
    [/^ملغي: (\S+)$/, 0, function (m) { return 'Cancelled: ' + m[1]; }],
    [/^بوت لوحده: (\S+)$/, 0, function (m) { return 'By bot: ' + m[1]; }],
    [/^مع الفريق \/ تحتاج رد: (\S+)$/, 0, function (m) { return 'With team / needs reply: ' + m[1]; }]
  ];
  R.tr = function (s) {
    var t = String(s).trim(); if (!t) return s;
    var lead = s.slice(0, s.indexOf(t.charAt(0))), tail = s.slice(s.lastIndexOf(t.charAt(t.length - 1)) + 1);
    if (D.hasOwnProperty(t)) return lead + D[t] + tail;
    for (var i = 0; i < P.length; i++) { var m = P[i][0].exec(t); if (m) return lead + P[i][2](m) + tail; }
    return s;
  };
  var AR = /[؀-ۿ]/;
  function fix(n) {
    if (n.nodeType === 3) { var v = n.nodeValue; if (AR.test(v)) { var t = R.tr(v); if (t !== v) n.nodeValue = t; } return; }
    if (n.nodeType !== 1) return;
    ['placeholder', 'aria-label', 'title'].forEach(function (a) { var v = n.getAttribute(a); if (v && AR.test(v)) { var t = R.tr(v); if (t !== v) n.setAttribute(a, t); } });
    for (var c = n.firstChild; c; c = c.nextSibling) fix(c);
  }
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      if (m.type === 'childList') m.addedNodes.forEach(fix);
      else if (m.type === 'characterData') fix(m.target);
      else fix(m.target);
    });
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title'] });
  fix(document.documentElement);
})();
