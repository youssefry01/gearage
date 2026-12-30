import type { LegalType } from "@/domain/store-content";

/**
 * Draft legal texts for a store in Egypt, written to match what this software really does. THEY ARE NOT LEGAL ADVICE and are
 * shown with a "draft" notice until the store publishes its own reviewed version (admin area, Legal texts). They refer to
 * the Consumer Protection Law 181/2018 and the Personal Data Protection Law 151/2020; a lawyer must confirm every period,
 * fee and duty, and which language prevails (HANDOFF launch checklist).
 */
export const legalTemplates: Record<LegalType, { bodyEn: string; bodyAr: string }> = {
  TERMS: {
    bodyEn: `These terms apply when you use {brand} or buy from it. By placing an order you accept them.

## Who we are
{brand} sells computer parts, ready-made PC bundles and accessories in Egypt. Our registered name, tax number and address appear on every invoice and on the [contact page](/contact).

## Your account
- You need an account with a verified email address to order.
- You must be at least 16 years old. If you are under 21, order with the approval of a parent or guardian.
- Keep your password to yourself. Tell us at once if someone else uses your account.

## Products and prices
- Prices are in Egyptian pounds and include VAT where it applies. Delivery is added at checkout, before you confirm.
- We describe products as accurately as we can. Pictures may differ slightly from the real item.
- If a price is clearly wrong, we contact you before sending anything. You can then keep or cancel the order.
- A bundle is a set of parts sold together at one price. Unless its page says otherwise, the parts arrive in their own boxes, not assembled.

## Ordering
1. You place an order and get an email with its number.
2. We confirm it, pack it and hand it to the courier.
3. The contract is made when we confirm the order.

You can cancel an order yourself, free of charge, until we confirm it. After that, [contact us](/contact).

## Payment
The checkout shows the ways to pay that are available: cash on delivery, card or transfer. Card details are entered on the payment company's page; we never see or store them. An order that is not paid in time is closed and its items go back on sale.

## Gift cards
- A gift card is a code for a game or a store. Its page says which region and account it is for. Check yours before you buy.
- Codes are paid in advance. They appear in your order after payment; larger orders may be checked first.
- Record your whole screen, without a break or an edit, from before you first show a code until the result of redeeming it. We need this recording to look at a claim about a code.
- A code that was delivered cannot be returned or exchanged because you changed your mind.
- The company that issued a card sets how it is used and may ask for more.

## Delivery, returns and warranty
See [Shipping and delivery](/shipping-delivery), [Returns and refunds](/returns-refunds) and [Warranty](/warranty). They are part of these terms.

## Reviews
Reviews must be honest and about the product. We may hide a review that is insulting, unlawful, off-topic or contains personal details.

## Our responsibility
We are responsible for selling goods that match their description and work. Nothing in these terms takes away rights that Egyptian law gives you as a consumer.

## Changes
We publish every new version here with its date. If a change is important, we email you before it applies and ask you to accept it.

## Law and disputes
Egyptian law applies. Please contact us first; most problems are solved quickly. You can also contact the Consumer Protection Agency (hotline 19588).`,
    bodyAr: `تسري هذه الشروط عند استخدامك {brand} أو الشراء منه. بإتمام الطلب فأنت توافق عليها.

## من نحن
يبيع {brand} قطع الكمبيوتر وتجميعات الكمبيوتر الجاهزة والإكسسوارات في مصر. يظهر اسمنا المسجل ورقمنا الضريبي وعنواننا على كل فاتورة وفي [صفحة التواصل](/contact).

## حسابك
- تحتاج إلى حساب ببريد إلكتروني مؤكد لإتمام الطلب.
- يجب ألا يقل عمرك عن 16 عامًا. إذا كنت دون 21 عامًا فاطلب بموافقة ولي أمرك.
- احتفظ بكلمة المرور لنفسك، وأخبرنا فورًا إذا استخدم شخص آخر حسابك.

## المنتجات والأسعار
- الأسعار بالجنيه المصري وتشمل ضريبة القيمة المضافة حيث تنطبق. تُضاف تكلفة التوصيل عند إتمام الطلب وقبل التأكيد.
- نصف المنتجات بأقصى دقة ممكنة. قد تختلف الصور قليلًا عن المنتج الفعلي.
- إذا ظهر سعر خاطئ بوضوح فسنتواصل معك قبل إرسال أي شيء، ولك أن تُبقي الطلب أو تلغيه.
- التجميعة مجموعة قطع تُباع معًا بسعر واحد. ما لم تذكر صفحتها غير ذلك، تصل القطع في عبواتها دون تجميع.

## الطلب
1. تقدّم الطلب ويصلك بريد برقمه.
2. نؤكد الطلب ونجهزه ونسلمه لشركة الشحن.
3. ينعقد العقد عند تأكيدنا للطلب.

يمكنك إلغاء الطلب بنفسك مجانًا حتى نؤكده. بعد ذلك [تواصل معنا](/contact).

## الدفع
تعرض صفحة إتمام الطلب طرق الدفع المتاحة: نقدًا عند الاستلام أو بالبطاقة أو بالتحويل. تُدخل بيانات البطاقة في صفحة شركة الدفع، ولا نراها ولا نحفظها. يُغلق الطلب الذي لا يُدفع في الوقت المحدد وتعود منتجاته للبيع.

## بطاقات الهدايا
- بطاقة الهدايا كود للعبة أو متجر. تذكر صفحتها المنطقة والحساب المناسبين. تأكد من منطقة حسابك قبل الشراء.
- تُدفع الأكواد مقدمًا، وتظهر في طلبك بعد الدفع. قد نراجع الطلبات الكبيرة أولًا.
- سجّل شاشتك كاملة دون انقطاع أو تعديل، من قبل عرض الكود لأول مرة حتى ظهور نتيجة استخدامه. نحتاج إلى هذا التسجيل للنظر في أي مطالبة تخص كودًا.
- لا يمكن إرجاع كود تم تسليمه أو استبداله لأنك غيّرت رأيك.
- تحدد الشركة المصدرة للبطاقة طريقة استخدامها وقد تطلب شروطًا إضافية.

## التوصيل والإرجاع والضمان
راجع [الشحن والتوصيل](/shipping-delivery) و[الإرجاع والاسترداد](/returns-refunds) و[الضمان](/warranty)، وهي جزء من هذه الشروط.

## التقييمات
يجب أن تكون التقييمات صادقة وعن المنتج. قد نخفي تقييمًا مسيئًا أو مخالفًا للقانون أو خارج الموضوع أو يتضمن بيانات شخصية.

## مسؤوليتنا
نحن مسؤولون عن بيع منتجات مطابقة لوصفها وتعمل. لا ينتقص أي شيء في هذه الشروط من الحقوق التي يمنحها لك القانون المصري كمستهلك.

## التعديلات
ننشر كل نسخة جديدة هنا بتاريخها. إذا كان التعديل مهمًا فسنراسلك قبل سريانه ونطلب موافقتك.

## القانون والنزاعات
يسري القانون المصري. تواصل معنا أولًا، فمعظم المشكلات تُحل بسرعة. ويمكنك أيضًا التواصل مع جهاز حماية المستهلك (الخط الساخن 19588).`,
  },
  PRIVACY: {
    bodyEn: `This policy explains what {brand} knows about you, why, and what you can do about it. It follows the Egyptian Personal Data Protection Law 151 of 2020.

## What we keep
- **Account:** your name, email, mobile number, language and, only if you give them, your date of birth and gender.
- **Password:** stored only as a scrambled value that cannot be turned back into your password.
- **Addresses:** the delivery addresses you save.
- **Orders:** what you bought, what you paid, where it was sent, and any return or refund.
- **Sign-ins:** the time and a general device name such as "Chrome on Windows". We do not keep your IP address or the full browser details.
- **What you save or write:** your cart, wishlist, stock alerts, reviews and messages to us.
- **Your choices:** when you agreed to these texts and to news emails, and when you changed your mind.

## Why we keep it
- To sell and deliver what you ordered, and to give you invoices, returns and warranty.
- To keep your account safe.
- To meet accounting and consumer protection duties.
- To send news and offers, only if you agreed. Every such email has a link to stop.

## What we do not do
We do not sell your data. We do not show advertising from others. We count visits, pages and product views as plain numbers per day. They hold no name, address or cookie, and nothing about a person is kept.

## Who else sees it
- The courier: your name, phone and address, to deliver.
- The payment company: the amount and order number, and what you type on its page.
- Our hosting, database and email providers, who process data for us and may keep it outside Egypt.
- Authorities, when the law requires it.

## How long
- Orders and invoices: as long as accounting law requires.
- Sign-in history: about 12 months.
- Newsletter sign-ups that were never confirmed: 30 days.
- Messages you send us: up to two years after we close them.
- Everything else: until you delete it or your account.

## Your rights
You can do most of this yourself under [Your data](/account/data):
- download a copy of your data;
- correct your details;
- delete your account;
- change your mind about news emails.

Deleting your account removes your profile, addresses, cart, wishlist, alerts and reviews. Past orders stay for accounting, no longer linked to an account.

## Children
{brand} is not meant for people under 16.

## Questions and complaints
Use the [contact page](/contact). We answer requests about personal data within six working days. You can also complain to the Personal Data Protection Center.`,
    bodyAr: `توضح هذه السياسة ما يعرفه {brand} عنك ولماذا، وما يمكنك فعله. وهي تتبع قانون حماية البيانات الشخصية المصري رقم 151 لسنة 2020.

## ما نحتفظ به
- **الحساب:** اسمك وبريدك ورقم هاتفك ولغتك، وتاريخ ميلادك ونوعك فقط إذا أدخلتهما.
- **كلمة المرور:** تُحفظ كقيمة مشفرة لا يمكن إعادتها إلى كلمة المرور.
- **العناوين:** عناوين التوصيل التي تحفظها.
- **الطلبات:** ما اشتريته وما دفعته وأين أُرسل، وأي إرجاع أو استرداد.
- **عمليات الدخول:** الوقت واسم عام للجهاز مثل «Chrome على Windows». لا نحتفظ بعنوان IP ولا بتفاصيل المتصفح الكاملة.
- **ما تحفظه أو تكتبه:** عربتك والمفضلة وتنبيهات التوفر وتقييماتك ورسائلك إلينا.
- **اختياراتك:** متى وافقت على هذه النصوص وعلى رسائل الأخبار، ومتى غيّرت رأيك.

## لماذا نحتفظ به
- لبيع وتوصيل ما طلبته، ولإصدار الفواتير وخدمة الإرجاع والضمان.
- للحفاظ على أمان حسابك.
- للوفاء بالتزامات المحاسبة وحماية المستهلك.
- لإرسال الأخبار والعروض، فقط إذا وافقت. وفي كل رسالة رابط لإيقافها.

## ما لا نفعله
لا نبيع بياناتك، ولا نعرض إعلانات من جهات أخرى. نحسب الزيارات والصفحات ومشاهدات المنتجات كأرقام يومية فقط، بلا اسم ولا عنوان ولا ملف ارتباط، ولا نحتفظ بأي شيء عن شخص بعينه.

## من يطّلع عليه أيضًا
- شركة الشحن: اسمك وهاتفك وعنوانك، للتوصيل.
- شركة الدفع: المبلغ ورقم الطلب وما تكتبه في صفحتها.
- مزودو الاستضافة وقاعدة البيانات والبريد لدينا، الذين يعالجون البيانات لصالحنا وقد يحفظونها خارج مصر.
- الجهات الرسمية عندما يُلزمنا القانون.

## المدة
- الطلبات والفواتير: بالقدر الذي يتطلبه قانون المحاسبة.
- سجل الدخول: نحو 12 شهرًا.
- اشتراكات النشرة غير المؤكدة: 30 يومًا.
- الرسائل التي ترسلها إلينا: حتى عامين بعد إغلاقها.
- كل ما عدا ذلك: حتى تحذفه أو تحذف حسابك.

## حقوقك
يمكنك القيام بمعظم ذلك بنفسك من [بياناتك](/account/data):
- تنزيل نسخة من بياناتك؛
- تصحيح تفاصيلك؛
- حذف حسابك؛
- تغيير رأيك بشأن رسائل الأخبار.

حذف الحساب يزيل ملفك وعناوينك وعربتك والمفضلة والتنبيهات والتقييمات. وتبقى الطلبات السابقة للمحاسبة دون ارتباط بحساب.

## الأطفال
{brand} غير موجه لمن هم دون 16 عامًا.

## الأسئلة والشكاوى
استخدم [صفحة التواصل](/contact). نرد على طلبات البيانات الشخصية خلال ستة أيام عمل. ويمكنك أيضًا تقديم شكوى إلى مركز حماية البيانات الشخصية.`,
  },
  COOKIES: {
    bodyEn: `{brand} keeps a few small items in your browser. Most are needed for the store to work. Anything else waits for your permission.

## Always on
- **auth.session_token** (cookie): keeps you signed in, for up to 7 days.
- **auth.pending** (cookie): remembers which address you are verifying, for a few minutes.
- **NEXT_LOCALE** (cookie): your language.
- **consent** (cookie): your answer to the cookie question, for 6 months.
- **theme** (this device only): light or dark.
- **cart, cart.governorate, cart.promo** (this device only): your cart before you sign in, the governorate you chose for the delivery estimate, and your promo code.
- **compare, recently viewed** (this device only): the products you compare and the ones you looked at. We use them only to show you these products and do not keep them.

## Only if you agree
- **Usage statistics:** help us see which pages are slow or confusing. Off until you turn them on.

## Content from others
Videos and maps load only when you press their button. YouTube or OpenStreetMap then receives your IP address and may set its own cookies.

## Changing your mind
Use "Cookie settings" at the foot of every page. You can also clear everything in your browser's settings; you will be signed out and a cart you filled without signing in is lost.`,
    bodyAr: `يحفظ {brand} بعض العناصر الصغيرة في متصفحك. معظمها ضروري لعمل المتجر، وما عدا ذلك ينتظر إذنك.

## تعمل دائمًا
- **auth.session_token** (ملف ارتباط): يُبقيك مسجل الدخول حتى 7 أيام.
- **auth.pending** (ملف ارتباط): يتذكر العنوان الذي تؤكده لبضع دقائق.
- **NEXT_LOCALE** (ملف ارتباط): لغتك.
- **consent** (ملف ارتباط): إجابتك عن سؤال ملفات الارتباط لمدة 6 أشهر.
- **theme** (على هذا الجهاز فقط): الوضع الفاتح أو الداكن.
- **cart و cart.governorate و cart.promo** (على هذا الجهاز فقط): عربتك قبل تسجيل الدخول، والمحافظة التي اخترتها لتقدير التوصيل، وكود الخصم.
- **compare والمنتجات التي شاهدتها** (على هذا الجهاز فقط): المنتجات التي تقارنها أو شاهدتها. نستخدمها فقط لعرض هذه المنتجات لك ولا نحفظها لدينا.

## فقط بموافقتك
- **إحصاءات الاستخدام:** تساعدنا على معرفة الصفحات البطيئة أو المربكة. متوقفة حتى تفعّلها.

## محتوى من جهات أخرى
لا تُحمَّل الفيديوهات والخرائط إلا عند الضغط على زرها. عندها يصل عنوان IP الخاص بك إلى YouTube أو OpenStreetMap وقد يضع ملفات ارتباط خاصة به.

## تغيير رأيك
استخدم «إعدادات ملفات الارتباط» أسفل كل صفحة. يمكنك أيضًا مسح كل شيء من إعدادات المتصفح؛ سيتم تسجيل خروجك وتضيع العربة التي ملأتها دون تسجيل دخول.`,
  },
  RETURNS: {
    bodyEn: `If something is not right, you can send it back. Start from the order's page in [your orders](/account/orders).

## How long you have
- **You changed your mind:** 14 days from delivery.
- **It does not work, arrived damaged, or is not what you ordered:** 30 days from delivery.

## What condition it should be in
For a change of mind, the item must be unused and complete, with its box and accessories. Some goods cannot come back for that reason, for example opened software or thermal paste. This never applies to faulty goods.

## Gift cards
A code that was delivered cannot be returned. If a code does not work, press "Report a problem" next to it in your order and send us the recording of your screen. We answer by email with another code, your money, or the reason why not.

## Bundles
If you change your mind, a bundle comes back whole, because its price was for the set. If one part is faulty, you can return just that part.

## Steps
1. Ask for the return on the order's page and tell us the reason.
2. We check it and answer by email. Do not send anything before that.
3. We arrange the collection and pay for it.
4. When the items arrive, we check them and send your money.

## Your money
- We refund what you paid for the returned items, after any promo code. If you return the whole order at once, the delivery fee comes back too.
- We send it within 7 days after the items arrive: to your card if you paid by card, otherwise by bank transfer, mobile wallet or cash.
- You get a credit note in your account.

## Cancelling
You can cancel an order from its page until we confirm it. If you paid by card, we send the money back within 7 days.`,
    bodyAr: `إذا لم يكن كل شيء على ما يرام فيمكنك إعادة المنتج. ابدأ من صفحة الطلب في [طلباتك](/account/orders).

## المدة المتاحة
- **غيّرت رأيك:** 14 يومًا من الاستلام.
- **لا يعمل أو وصل تالفًا أو ليس ما طلبته:** 30 يومًا من الاستلام.

## حالة المنتج
عند تغيير الرأي يجب أن يكون المنتج غير مستخدم وكاملًا بعبوته وملحقاته. بعض المنتجات لا تُعاد لهذا السبب، مثل البرامج المفتوحة أو المعجون الحراري. لا ينطبق ذلك أبدًا على المنتجات المعيبة.

## بطاقات الهدايا
لا يمكن إرجاع كود تم تسليمه. إذا لم يعمل الكود فاضغط «أبلغ عن مشكلة» بجانبه في طلبك وأرسل إلينا تسجيل شاشتك. نرد بالبريد بكود آخر أو برد المبلغ أو بسبب الرفض.

## التجميعات
إذا غيّرت رأيك تُعاد التجميعة كاملة لأن سعرها للمجموعة. وإذا كانت قطعة واحدة معيبة فيمكنك إعادتها وحدها.

## الخطوات
1. اطلب الإرجاع من صفحة الطلب واذكر السبب.
2. نراجع الطلب ونرد بالبريد. لا ترسل شيئًا قبل ذلك.
3. ننظم الاستلام منك ونتحمل تكلفته.
4. عند وصول المنتجات نفحصها ونرسل المبلغ.

## المبلغ المسترد
- نعيد ما دفعته مقابل المنتجات المعادة بعد أي كود خصم. وإذا أعدت الطلب كاملًا مرة واحدة تعود تكلفة التوصيل أيضًا.
- نرسله خلال 7 أيام من وصول المنتجات: إلى بطاقتك إذا دفعت بها، وإلا بتحويل بنكي أو محفظة إلكترونية أو نقدًا.
- يصلك إشعار دائن في حسابك.

## الإلغاء
يمكنك إلغاء الطلب من صفحته حتى نؤكده. إذا دفعت بالبطاقة نعيد المبلغ خلال 7 أيام.`,
  },
  SHIPPING: {
    bodyEn: `We deliver through courier companies inside Egypt.

## Where and how much
The fee depends on the governorate. You see it in the cart as soon as you choose yours, and again at checkout before you confirm. If we cannot deliver to a governorate yet, checkout says so.

## Free delivery
When a free-delivery amount is offered, the cart shows how close you are. It is compared with the price of the goods after discounts.

## How long
Each governorate has an estimate in working days, shown at checkout. It is an estimate, not a promise: holidays, weather and hard-to-reach places can add time.

## Following your order
Open the order in [your orders](/account/orders). When it ships you get an email with the courier and tracking number.

## At the door
- Have the exact amount ready if you pay cash.
- Check the box before you accept it. If it is badly damaged, you may refuse it at no cost.
- The courier may call you, so use a number you answer.

## If nobody is there
The courier usually tries again. After that the parcel comes back to us and the order is closed. If you had paid by card, we send the money back.

## Wrong address
[Contact us](/contact) as soon as you notice. We can change the address only before the order ships.`,
    bodyAr: `نوصل داخل مصر عن طريق شركات الشحن.

## الأماكن والتكلفة
تعتمد التكلفة على المحافظة. تراها في العربة بمجرد اختيار محافظتك، ومرة أخرى عند إتمام الطلب قبل التأكيد. وإذا لم نكن نوصل إلى محافظة بعد فسيظهر ذلك عند إتمام الطلب.

## التوصيل المجاني
عند توفر حد للتوصيل المجاني تعرض العربة ما تبقى للوصول إليه. ويُقارن بسعر المنتجات بعد الخصومات.

## المدة
لكل محافظة مدة تقديرية بأيام العمل تظهر عند إتمام الطلب. هي تقدير وليست وعدًا: قد تزيد بسبب العطلات أو الطقس أو صعوبة الوصول.

## متابعة طلبك
افتح الطلب من [طلباتك](/account/orders). عند الشحن يصلك بريد باسم شركة الشحن ورقم التتبع.

## عند الاستلام
- جهّز المبلغ بالضبط إذا كنت ستدفع نقدًا.
- افحص العبوة قبل قبولها. إذا كانت متضررة بشدة فيمكنك رفضها دون تكلفة.
- قد تتصل بك شركة الشحن، فاستخدم رقمًا ترد عليه.

## إذا لم يكن أحد موجودًا
تحاول شركة الشحن عادةً مرة أخرى. بعد ذلك تعود الشحنة إلينا ويُغلق الطلب. وإذا كنت دفعت بالبطاقة نعيد المبلغ.

## عنوان خاطئ
[تواصل معنا](/contact) فور ملاحظتك. يمكننا تغيير العنوان قبل شحن الطلب فقط.`,
  },
  WARRANTY: {
    bodyEn: `The warranty period of each product is on its page and starts on the day of delivery. In a bundle, each part keeps its own warranty.

## What is covered
Faults in material or manufacture that appear in normal use.

## What is not covered
- Damage from dropping, liquids, power surges or wrong installation, such as bent processor pins.
- Overclocking or changes to the product beyond what the maker allows.
- Normal wear, for example fan noise that grows over years.
- Products whose serial number was removed.

## How to claim
1. Keep your invoice. It is always in your account under the order.
2. [Contact us](/contact), choose "Return", and give the order number and a short description. A photo or video helps.
3. We tell you whether to bring it to us or to the maker's service centre in Egypt.

## What happens next
The product is repaired or replaced. If neither is possible in a reasonable time, you get your money back. A replacement carries the rest of the original warranty.

## Faulty on arrival
If a product does not work in the first 30 days, use a [return](/returns-refunds) instead. It is faster.

This warranty is in addition to the rights Egyptian consumer law gives you.`,
    bodyAr: `مدة ضمان كل منتج مذكورة في صفحته وتبدأ من يوم الاستلام. وفي التجميعات تحتفظ كل قطعة بضمانها.

## ما يغطيه الضمان
عيوب الخامة أو التصنيع التي تظهر في الاستخدام العادي.

## ما لا يغطيه
- التلف بسبب السقوط أو السوائل أو تذبذب الكهرباء أو التركيب الخاطئ، مثل انثناء سنون المعالج.
- كسر السرعة أو تعديل المنتج بما يتجاوز ما تسمح به الشركة المصنّعة.
- الاستهلاك الطبيعي، مثل زيادة صوت المروحة على مر السنين.
- المنتجات التي أُزيل رقمها التسلسلي.

## كيف تطالب بالضمان
1. احتفظ بفاتورتك. ستجدها دائمًا في حسابك مع الطلب.
2. [تواصل معنا](/contact) واختر «إرجاع» واذكر رقم الطلب ووصفًا قصيرًا. تساعد صورة أو فيديو.
3. نخبرك هل تحضره إلينا أم إلى مركز خدمة الشركة المصنّعة في مصر.

## ما يحدث بعد ذلك
يُصلَح المنتج أو يُستبدل. وإذا تعذر الأمران في وقت معقول تسترد نقودك. ويحمل البديل ما تبقى من الضمان الأصلي.

## معيب عند الوصول
إذا لم يعمل المنتج خلال أول 30 يومًا فاستخدم [الإرجاع](/returns-refunds)، فهو أسرع.

هذا الضمان إضافة إلى الحقوق التي يمنحها لك قانون حماية المستهلك المصري.`,
  },
};
