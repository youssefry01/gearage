# Arabic copy that needs native review

3460 Arabic strings are drafts that a native copywriter has not reviewed yet. Review tone, terminology (Egyptian retail wording, for
example the category names) and plural forms. Brand and model names left in Latin (AMD Ryzen, DDR5, ...) are not listed.
One native-review pass is planned before launch.

This file is GENERATED from `messages/ar.json`, `src/config/brand.ts`, the category tree and the search synonym dictionary (`src/domain/search-synonyms.ts`) and the seed data files (`prisma/seed/data`). Do not edit it by hand:
run `npm run i18n:review` after adding strings (CI runs `npm run i18n:review:check`).

<!-- prettier-ignore-start -->

## UI messages

| Where | English | Arabic (draft) |
| --- | --- | --- |
| messages: Common.skipToContent | Skip to main content | انتقل إلى المحتوى الرئيسي |
| messages: Common.language | Language | اللغة |
| messages: Common.theme | Theme | المظهر |
| messages: Common.themeLight | Light | فاتح |
| messages: Common.themeDark | Dark | داكن |
| messages: Common.themeSystem | System | حسب النظام |
| messages: Common.backToHome | Back to home | العودة إلى الرئيسية |
| messages: Common.tryAgain | Try again | حاول مرة أخرى |
| messages: Common.live | Live | مباشر |
| messages: Common.livePaused | Paused | متوقف |
| messages: Common.livePause | Updates by itself. Pause | تتحدث الصفحة تلقائيًا. إيقاف مؤقت |
| messages: Common.liveResume | Update by itself again | استئناف التحديث التلقائي |
| messages: Home.heroTitle | Everything for your next PC build | كل ما تحتاجه لتجميع جهازك القادم |
| messages: Home.heroLead | Browse CPUs, graphics cards, motherboards, memory, storage and more, or start from a curated bundle of parts. | تصفّح المعالجات وكروت الشاشة واللوحات الأم والذاكرة ووحدات التخزين وغيرها، أو ابدأ من حزمة قطع مختارة. |
| messages: Home.ctaCategories | Shop by category | تسوّق حسب الفئة |
| messages: Home.bundleLabel | Featured bundle | حزمة مميزة |
| messages: Home.bundleParts | {count, plural, one {# part} other {# parts}} | {count, plural, zero {بدون قطع} one {قطعة واحدة} two {قطعتان} few {# قطع} many {# قطعة} other {# قطعة}} |
| messages: Home.bundleMore | +{count} more | +{count} أخرى |
| messages: Home.bundleView | View bundle | عرض الحزمة |
| messages: Home.categoriesTitle | Shop by category | تسوّق حسب الفئة |
| messages: Home.productCount | {count, plural, one {# product} other {# products}} | {count, plural, zero {لا توجد منتجات} one {منتج واحد} two {منتجان} few {# منتجات} many {# منتجًا} other {# منتج}} |
| messages: Home.dealsTitle | Deals | العروض |
| messages: Home.dealsLead | Cheaper right now, and in stock. | أقل سعرًا الآن، ومتوفرة في المخزون. |
| messages: Home.featuredTitle | Featured | منتجات مميزة |
| messages: Home.featuredLead | Picked by the store, in stock. | اختيارات المتجر، ومتوفرة في المخزون. |
| messages: Home.bestSellersTitle | Best sellers | الأكثر مبيعًا |
| messages: Home.bestSellersLead | Top sellers that are in stock. | المنتجات الأكثر مبيعًا والمتوفرة في المخزون. |
| messages: Home.newArrivalsTitle | New arrivals | وصل حديثًا |
| messages: Home.newArrivalsLead | Recently added and in stock. | أحدث المنتجات المضافة والمتوفرة في المخزون. |
| messages: Home.mostViewedTitle | Most viewed | الأكثر مشاهدة |
| messages: Home.mostViewedLead | Most-viewed products that are in stock. | المنتجات الأكثر مشاهدة والمتوفرة في المخزون. |
| messages: Home.brandsTitle | Shop by brand | تسوّق حسب العلامة التجارية |
| messages: Home.emptyTitle | The catalog is being set up | الكتالوج قيد الإعداد |
| messages: Home.emptyBody | Products will appear here as soon as they are added. | ستظهر المنتجات هنا فور إضافتها. |
| messages: Home.viewAll | View all | عرض الكل |
| messages: Home.viewAllFor | View all: {title} | عرض الكل: {title} |
| messages: Home.ctaBuilder | Build your own PC | جمّع جهازك بنفسك |
| messages: Home.railBack | Show earlier products: {title} | عرض المنتجات السابقة: {title} |
| messages: Home.railNext | Show more products: {title} | عرض المزيد من المنتجات: {title} |
| messages: Home.builderTitle | Build a PC that fits together | جمّع جهازًا متوافق القطع |
| messages: Home.builderLead | Pick your parts one by one. We check the socket, sizes, memory and power as you go. | اختر القطع واحدة تلو الأخرى، ونحن نفحص المقبس والمقاسات والذاكرة والطاقة أثناء الاختيار. |
| messages: Home.slider | carousel | شرائح متتابعة |
| messages: Home.slide | slide | شريحة |
| messages: Home.sliderLabel | Highlights | أبرز العروض |
| messages: Home.slideOf | {number} of {total} | {number} من {total} |
| messages: Home.slideShow | Show slide {number} | عرض الشريحة {number} |
| messages: Home.slideBack | Previous slide | الشريحة السابقة |
| messages: Home.slideNext | Next slide | الشريحة التالية |
| messages: Home.slidePause | Pause the slides | إيقاف التنقل التلقائي |
| messages: Home.slidePlay | Play the slides | تشغيل التنقل التلقائي |
| messages: Home.slideView | View product | عرض المنتج |
| messages: Home.slideDeal | On sale now | عليه خصم الآن |
| messages: Home.slideFaces | Some of the products in the store | بعض منتجات المتجر |
| messages: NotFound.title | Page not found | الصفحة غير موجودة |
| messages: NotFound.body | That page doesn’t exist or has moved. | هذه الصفحة غير موجودة أو تم نقلها. |
| messages: Error.title | Something went wrong | حدث خطأ ما |
| messages: Error.body | The page failed to load. Try again, and contact us if it keeps happening. | تعذّر تحميل الصفحة. حاول مرة أخرى، وتواصل معنا إذا استمرت المشكلة. |
| messages: Styleguide.title | Style guide | دليل الأسلوب |
| messages: Styleguide.intro | Development reference for the {brand} design system. Not indexed and hidden in production. | مرجع التطوير لنظام تصميم {brand}. غير مفهرس ومخفي في الإنتاج. |
| messages: Styleguide.colors | Color tokens | ألوان التصميم |
| messages: Styleguide.type | Type | الخطوط |
| messages: Styleguide.typeSample | Graphics cards, memory and storage | كروت الشاشة والذاكرة والتخزين |
| messages: Styleguide.controls | Controls | عناصر التحكم |
| messages: Styleguide.primaryAction | Add to cart | أضف إلى السلة |
| messages: Styleguide.secondaryAction | Compare | قارن |
| messages: Styleguide.link | Read the delivery policy | اقرأ سياسة التوصيل |
| messages: Styleguide.fieldLabel | Email address | البريد الإلكتروني |
| messages: Styleguide.fieldHint | We only use it for order updates. | نستخدمه فقط لتحديثات الطلب. |
| messages: Nav.menu | Menu | القائمة |
| messages: Nav.closeMenu | Close menu | إغلاق القائمة |
| messages: Nav.categories | Product categories | فئات المنتجات |
| messages: Nav.mobileTitle | Browse the store | تصفح المتجر |
| messages: Nav.mobileDescription | Browse all product categories and manage your preferences. | تصفح جميع فئات المنتجات وأدر تفضيلاتك. |
| messages: Nav.shopAll | Shop all {name} | عرض كل {name} |
| messages: Nav.deals | Deals | العروض |
| messages: Nav.searchLabel | Search the store | ابحث في المتجر |
| messages: Nav.searchPlaceholder | Search CPUs, GPUs, SSDs… | ابحث عن معالجات، كروت شاشة، SSD… |
| messages: Nav.searchSubmit | Search | بحث |
| messages: Nav.account | Account | الحساب |
| messages: Nav.signIn | Sign in | تسجيل الدخول |
| messages: Nav.wishlist | Wishlist | المفضلة |
| messages: Nav.cart | Cart | السلة |
| messages: Nav.cartCount | {count, plural, =0 {Cart, empty} one {Cart, # item} other {Cart, # items}} | {count, plural, =0 {السلة فارغة} one {السلة، منتج واحد} two {السلة، منتجان} few {السلة، # منتجات} many {السلة، # منتجًا} other {السلة، # منتج}} |
| messages: Nav.support | Help & support | المساعدة والدعم |
| messages: Nav.utility | Account and help | الحساب والمساعدة |
| messages: Nav.preferences | Preferences | التفضيلات |
| messages: Nav.greeting | Hello, {name} | مرحبًا، {name} |
| messages: Nav.signedInAs | Signed in as {name} | تم تسجيل الدخول باسم {name} |
| messages: Nav.myAccount | My account | حسابي |
| messages: Nav.backOffice | Back office | إدارة المتجر |
| messages: Nav.signOut | Sign out | تسجيل الخروج |
| messages: Nav.signingOut | Signing out… | جارٍ تسجيل الخروج… |
| messages: Nav.signOutFailed | Couldn't sign out. Try again. | تعذّر تسجيل الخروج. حاول مرة أخرى. |
| messages: Nav.createAccount | Create account | إنشاء حساب |
| messages: Nav.builder | PC Builder | جمّع جهازك |
| messages: Routes.search | Search | البحث |
| messages: Routes.cart | Cart | السلة |
| messages: Routes.wishlist | Wishlist | المفضلة |
| messages: Routes.account | My account | حسابي |
| messages: Routes.compare | Compare | المقارنة |
| messages: Routes.deals | Deals | العروض |
| messages: Routes.contact | Contact us | اتصل بنا |
| messages: Routes.about | About us | من نحن |
| messages: Routes.faq | FAQ | الأسئلة الشائعة |
| messages: Routes.shipping | Shipping and delivery | الشحن والتوصيل |
| messages: Routes.returns | Returns and refunds | الإرجاع والاسترداد |
| messages: Routes.warranty | Warranty | الضمان |
| messages: Routes.terms | Terms and conditions | الشروط والأحكام |
| messages: Routes.privacy | Privacy policy | سياسة الخصوصية |
| messages: Routes.cookies | Cookie policy | سياسة ملفات الارتباط |
| messages: Routes.branches | Branches | الفروع |
| messages: Routes.status | System status | حالة النظام |
| messages: Routes.login | Sign in | تسجيل الدخول |
| messages: Routes.register | Create account | إنشاء حساب |
| messages: Routes.verifyEmail | Verify email | تأكيد البريد |
| messages: Routes.forgotPassword | Forgot password | نسيت كلمة المرور |
| messages: Routes.resetPassword | Reset password | إعادة تعيين كلمة المرور |
| messages: Routes.builder | PC Builder | جمّع جهازك |
| messages: Breadcrumb.label | Breadcrumb | مسار التنقل |
| messages: Breadcrumb.home | Home | الرئيسية |
| messages: Footer.shop | Shop | تسوق |
| messages: Footer.customerCare | Customer care | خدمة العملاء |
| messages: Footer.company | Company | الشركة |
| messages: Footer.contact | Contact | تواصل معنا |
| messages: Footer.followUs | Follow us | تابعنا |
| messages: Footer.payments | Payment methods | طرق الدفع |
| messages: Footer.payCod | Cash on Delivery | الدفع عند الاستلام |
| messages: Footer.payCard | Debit and credit cards | بطاقات الخصم والائتمان |
| messages: Footer.rights | All rights reserved. | جميع الحقوق محفوظة. |
| messages: Footer.cookieSettings | Cookie settings | إعدادات ملفات الارتباط |
| messages: Footer.email | Email | البريد الإلكتروني |
| messages: Footer.phone | Phone | الهاتف |
| messages: Footer.whatsapp | WhatsApp | واتساب |
| messages: Footer.address | Address | العنوان |
| messages: Footer.copyright | © {year} {brand}. | © {year} {brand}. |
| messages: Footer.payTransfer | InstaPay, wallet or bank transfer | تحويل إنستاباي أو محفظة أو بنك |
| messages: Status.label | System status | حالة النظام |
| messages: Status.checking | Checking status… | جارٍ فحص الحالة… |
| messages: Status.operational | All systems operational | جميع الأنظمة تعمل |
| messages: Status.degraded | Some systems are degraded | بعض الأنظمة تعمل بأداء منخفض |
| messages: Status.down | Service disruption | انقطاع في الخدمة |
| messages: Status.unavailable | Status unavailable | الحالة غير متاحة |
| messages: StatusPage.title | System status | حالة النظام |
| messages: StatusPage.intro | How our services are running right now. This page refreshes by itself about once a minute. | كيف تعمل خدماتنا الآن. تتحدّث هذه الصفحة تلقائيًا مرة كل دقيقة تقريبًا. |
| messages: StatusPage.metaDescription | The current state of the website, checkout, email and payments. | الحالة الحالية للموقع وإتمام الطلب والبريد الإلكتروني والمدفوعات. |
| messages: StatusPage.checkedAt | Last checked at {time} (Cairo time) | آخر فحص الساعة {time} (بتوقيت القاهرة) |
| messages: StatusPage.loading | Checking status… | جارٍ فحص الحالة… |
| messages: StatusPage.unavailable | We couldn't load the status just now. Please try again in a minute. | تعذّر تحميل الحالة الآن. يُرجى المحاولة بعد دقيقة. |
| messages: StatusPage.retry | Try again | حاول مرة أخرى |
| messages: StatusPage.noscript | Turn on JavaScript to see the live status. | فعّل JavaScript لعرض الحالة المباشرة. |
| messages: StatusPage.listLabel | Services | الخدمات |
| messages: StatusPage.note | Only the current state is shown. If something looks wrong for you, try again in a few minutes. | تُعرض الحالة الحالية فقط. إذا بدا لك أن هناك مشكلة، حاول مرة أخرى بعد بضع دقائق. |
| messages: StatusPage.states.operational | Operational | تعمل |
| messages: StatusPage.states.degraded | Degraded | أداء متراجع |
| messages: StatusPage.states.down | Down | متوقفة |
| messages: StatusPage.components.website.name | Website | الموقع |
| messages: StatusPage.components.website.description | Browsing the store and its pages | تصفّح المتجر وصفحاته |
| messages: StatusPage.components.api.name | Ordering and search | الطلب والبحث |
| messages: StatusPage.components.api.description | Cart, search and account actions | السلة والبحث وإجراءات الحساب |
| messages: StatusPage.components.database.name | Store data | بيانات المتجر |
| messages: StatusPage.components.database.description | Products, accounts and orders | المنتجات والحسابات والطلبات |
| messages: StatusPage.components.email.name | Email | البريد الإلكتروني |
| messages: StatusPage.components.email.description | Order and account emails | رسائل الطلبات والحساب |
| messages: StatusPage.components.payments.name | Payments | المدفوعات |
| messages: StatusPage.components.payments.description | Placing orders and paying by card | إتمام الطلبات والدفع بالبطاقة |
| messages: Cookies.title | Your privacy choices | خياراتك للخصوصية |
| messages: Cookies.body | We use essential cookies and storage to run the store (language, theme, cart). With your permission we also use analytics to improve it. Read our <link>cookie policy</link>. | نستخدم ملفات ارتباط وتخزينًا أساسيًا لتشغيل المتجر (اللغة والمظهر والسلة). وبموافقتك نستخدم أيضًا التحليلات لتحسينه. اقرأ <link>سياسة ملفات الارتباط</link>. |
| messages: Cookies.acceptAll | Accept all | قبول الكل |
| messages: Cookies.reject | Reject non-essential | رفض غير الضروري |
| messages: Cookies.customize | Customize | تخصيص |
| messages: Cookies.save | Save choices | حفظ الاختيارات |
| messages: Cookies.essentialTitle | Essential | أساسية |
| messages: Cookies.essentialDesc | Needed for the store to work. Always on. | مطلوبة لعمل المتجر. مفعّلة دائمًا. |
| messages: Cookies.analyticsTitle | Analytics | التحليلات |
| messages: Cookies.analyticsDesc | Helps us understand how the store is used. Off unless you allow it. | تساعدنا على فهم كيفية استخدام المتجر. متوقفة ما لم توافق. |
| messages: Cookies.close | Close | إغلاق |
| messages: Listing.resultCount | {count, plural, one {# product} other {# products}} | {count, plural, zero {لا توجد منتجات} one {منتج واحد} two {منتجان} few {# منتجات} many {# منتجًا} other {# منتج}} |
| messages: Listing.sortLabel | Sort by | ترتيب حسب |
| messages: Listing.sort.popular | Most popular | الأكثر رواجًا |
| messages: Listing.sort.best-selling | Best selling | الأكثر مبيعًا |
| messages: Listing.sort.rating | Top rated | الأعلى تقييمًا |
| messages: Listing.sort.newest | Newest | الأحدث |
| messages: Listing.sort.price-asc | Price: low to high | السعر: من الأقل إلى الأعلى |
| messages: Listing.sort.price-desc | Price: high to low | السعر: من الأعلى إلى الأقل |
| messages: Listing.sort.discount | Biggest discount | أكبر خصم |
| messages: Listing.sort.relevance | Most relevant | الأكثر صلة |
| messages: Listing.filters | Filters | تصفية |
| messages: Listing.filtersWithCount | Filters ({count}) | تصفية ({count}) |
| messages: Listing.filtersTitle | Filter products | تصفية المنتجات |
| messages: Listing.filtersDescription | Narrow the products in this category. | قلّل المنتجات المعروضة في هذا القسم. |
| messages: Listing.clearAll | Clear all filters | مسح كل المرشحات |
| messages: Listing.showResults | Show results | عرض النتائج |
| messages: Listing.close | Close filters | إغلاق التصفية |
| messages: Listing.activeFilters | Active filters | المرشحات المفعّلة |
| messages: Listing.removeFilter | Remove filter: {label} | إزالة المرشح: {label} |
| messages: Listing.priceChip | {min} – {max} | {min} – {max} |
| messages: Listing.priceFrom | From {min} | من {min} |
| messages: Listing.priceUpTo | Up to {max} | حتى {max} |
| messages: Listing.noResultsTitle | No products match your filters | لا توجد منتجات تطابق المرشحات |
| messages: Listing.noResultsBody | Try removing a filter or two, or clear them all to see everything in this category. | جرّب إزالة مرشح أو اثنين، أو امسحها جميعًا لعرض كل منتجات هذا القسم. |
| messages: Listing.clearFilters | Clear filters | مسح المرشحات |
| messages: Listing.pageSuffix | Page {page} | صفحة {page} |
| messages: Listing.metaDescription | {category} in Egypt at {store}: filter by price, brand and specifications, compare them side by side and see what fits your PC. | {category} في مصر من {store}: صفِّ حسب السعر والعلامة التجارية والمواصفات، وقارن بينها واعرف ما يناسب جهازك. |
| messages: Listing.demoNotice | Demo catalog: prices, discounts, stock levels and specifications are illustrative samples, not live offers. | كتالوج تجريبي: الأسعار والخصومات ومستويات المخزون والمواصفات المعروضة أمثلة توضيحية وليست عروضًا فعلية. |
| messages: Listing.productsHeading | Products | المنتجات |
| messages: Listing.subcategories | Browse subcategories | تصفح الأقسام الفرعية |
| messages: Filters.brand | Brand | العلامة التجارية |
| messages: Filters.tags | Tags | الوسوم |
| messages: Filters.price | Price (EGP) | السعر (جنيه) |
| messages: Filters.priceMin | Min | الأدنى |
| messages: Filters.priceMax | Max | الأعلى |
| messages: Filters.availability | Availability | التوفر |
| messages: Filters.inStock | In stock only | المتوفر فقط |
| messages: Filters.onSale | On sale | عليه خصم |
| messages: Filters.rating | Customer rating | تقييم العملاء |
| messages: Filters.ratingUp | {stars, plural, one {# star and up} other {# stars and up}} | {stars, plural, one {نجمة فأكثر} two {نجمتان فأكثر} few {# نجوم فأكثر} many {# نجمة فأكثر} other {# نجمة فأكثر}} |
| messages: Filters.rangeFrom | From | من |
| messages: Filters.rangeTo | To | إلى |
| messages: Filters.rangeBetween | Available range: {min} to {max} | النطاق المتاح: من {min} إلى {max} |
| messages: Filters.category | Category | الفئة |
| messages: ProductCard.bundle | PC bundle | تجميعة كمبيوتر |
| messages: ProductCard.parts | {count, plural, one {# part} other {# parts}} | {count, plural, zero {بدون قطع} one {قطعة واحدة} two {قطعتان} few {# قطع} many {# قطعة} other {# قطعة}} |
| messages: ProductCard.youSave | You save {amount} | توفّر {amount} |
| messages: ProductCard.vsParts | vs. buying the parts separately | مقارنةً بشراء القطع منفصلة |
| messages: ProductCard.wasPrice | Was {price} | كان {price} |
| messages: ProductCard.currentPrice | Price | السعر |
| messages: ProductCard.percentOff | {percent}% off | خصم {percent}٪ |
| messages: ProductCard.inStock | In stock | متوفر |
| messages: ProductCard.lowStock | Only {count} left | متبقي {count} فقط |
| messages: ProductCard.outOfStock | Out of stock | غير متوفر |
| messages: ProductCard.ordersPaused | Orders paused | الطلب متوقف مؤقتًا |
| messages: ProductCard.ordersPausedBody | You can’t order this right now, but it will be back. | لا يمكن طلبه الآن، لكنه سيعود. |
| messages: ProductCard.noImage | No image available | لا توجد صورة |
| messages: ProductCard.ratingLabel | Rated {rating} out of 5 from {count, plural, one {# review} other {# reviews}} | تقييمه {rating} من 5 بناءً على {count, plural, zero {لا توجد تقييمات} one {تقييم واحد} two {تقييمين} few {# تقييمات} many {# تقييمًا} other {# تقييم}} |
| messages: ProductCard.partPictures | Some of the parts: {title} | بعض القطع: {title} |
| messages: Pagination.label | Pagination | ترقيم الصفحات |
| messages: Pagination.previous | Previous | السابق |
| messages: Pagination.next | Next | التالي |
| messages: Pagination.goToPage | Go to page {page} | انتقل إلى الصفحة {page} |
| messages: Pagination.currentPage | Page {page}, current page | الصفحة {page}، الصفحة الحالية |
| messages: Pagination.status | Page {page} of {pages} | الصفحة {page} من {pages} |
| messages: Product.tabReviews | Reviews | التقييمات |
| messages: Product.tabsLabel | About this product | عن هذا المنتج |
| messages: Product.tabIncluded | What's included | محتويات التجميعة |
| messages: Product.galleryLabel | Product images | صور المنتج |
| messages: Product.showImage | Show image {number} of {total} | عرض الصورة {number} من {total} |
| messages: Product.enlarge | Enlarge image | تكبير الصورة |
| messages: Product.viewerTitle | Images of {title} | صور {title} |
| messages: Product.viewerDescription | Use the arrow keys or the buttons to move between images. Press Escape to close. | استخدم مفاتيح الأسهم أو الأزرار للتنقل بين الصور. اضغط Escape للإغلاق. |
| messages: Product.imageCounter | Image {current} of {total} | الصورة {current} من {total} |
| messages: Product.previous | Previous image | الصورة السابقة |
| messages: Product.next | Next image | الصورة التالية |
| messages: Product.close | Close | إغلاق |
| messages: Product.brand | Brand | العلامة التجارية |
| messages: Product.sku | SKU | رمز المنتج (SKU) |
| messages: Product.mpn | Part number (MPN) | رقم القطعة (MPN) |
| messages: Product.model | Model | الموديل |
| messages: Product.condition | Condition | الحالة |
| messages: Product.conditionNEW | New | جديد |
| messages: Product.conditionREFURBISHED | Refurbished | مجدَّد |
| messages: Product.warranty | {months, plural, one {# month warranty} other {# months warranty}} | {months, plural, one {ضمان شهر واحد} two {ضمان شهرين} few {ضمان # أشهر} many {ضمان # شهرًا} other {ضمان # شهر}} |
| messages: Product.warrantyLabel | Warranty | الضمان |
| messages: Product.weight | Weight | الوزن |
| messages: Product.dimensions | Dimensions (L × W × H) | الأبعاد (الطول × العرض × الارتفاع) |
| messages: Product.kilograms | {value} kg | {value} كجم |
| messages: Product.grams | {value} g | {value} جم |
| messages: Product.millimetres | {length} × {width} × {height} mm | {length} × {width} × {height} مم |
| messages: Product.quantity | Quantity | الكمية |
| messages: Product.addToCart | Add to cart | أضف إلى السلة |
| messages: Product.quantityFor | Quantity for {title} | الكمية لـ {title} |
| messages: Product.add | Add | أضف |
| messages: Product.unavailable | Currently unavailable | غير متاح حاليًا |
| messages: Product.addedToCart | {count, plural, one {# item added to your cart} other {# items added to your cart}} | {count, plural, one {تمت إضافة منتج واحد إلى سلتك} two {تمت إضافة منتجين إلى سلتك} few {تمت إضافة # منتجات إلى سلتك} many {تمت إضافة # منتجًا إلى سلتك} other {تمت إضافة # منتج إلى سلتك}} |
| messages: Product.viewCart | View cart | عرض السلة |
| messages: Product.maxPerOrder | Up to {max} per order | حتى {max} في الطلب الواحد |
| messages: Product.deliveryTitle | Delivery | التوصيل |
| messages: Product.deliveryBody | The delivery fee and estimated time are shown at checkout. | تظهر رسوم التوصيل والمدة المتوقعة عند إتمام الطلب. |
| messages: Product.overview | Overview | نظرة عامة |
| messages: Product.description | Description | الوصف |
| messages: Product.specifications | Specifications | المواصفات |
| messages: Product.general | General | معلومات عامة |
| messages: Product.yes | Yes | نعم |
| messages: Product.no | No | لا |
| messages: Product.topicsTitle | Shop similar | تسوّق المشابه |
| messages: Product.showcaseTitle | From the manufacturer | من الشركة المصنّعة |
| messages: Product.showcaseSource | Source: {credit} | المصدر: {credit} |
| messages: Product.videoTitle | Product video | فيديو المنتج |
| messages: Product.videoPlay | Play video | تشغيل الفيديو |
| messages: Product.videoNote | The video loads from YouTube (privacy-enhanced mode) only after you press play. | لا يتم تحميل الفيديو من يوتيوب (وضع الخصوصية المحسّن) إلا بعد الضغط على التشغيل. |
| messages: Product.relatedTitle | You may also like | قد يعجبك أيضًا |
| messages: Product.includedInTitle | Included in these bundles | متوفر ضمن هذه التجميعات |
| messages: Product.bundleSummaryTitle | At a glance | نظرة سريعة |
| messages: Product.bundleMemory | Memory | الذاكرة |
| messages: Product.bundleStorage | Storage | التخزين |
| messages: Product.bundlePsu | Power supply | مزود الطاقة |
| messages: Product.bundleEstimatedDraw | Estimated power draw | استهلاك الطاقة التقديري |
| messages: Product.bundleRecommendedPsu | Recommended power supply | مزود الطاقة الموصى به |
| messages: Product.watts | {value} W | {value} واط |
| messages: Product.gigabytes | {value} GB | {value} جيجابايت |
| messages: Product.terabytes | {value} TB | {value} تيرابايت |
| messages: Product.bundlePartsTitle | What's included | محتويات التجميعة |
| messages: Product.bundlePartsCaption | Parts included in this bundle | القطع المضمّنة في هذه التجميعة |
| messages: Product.colPart | Part | القطعة |
| messages: Product.colQuantity | Qty | الكمية |
| messages: Product.colUnitPrice | Unit price | سعر الوحدة |
| messages: Product.colTotal | Total | الإجمالي |
| messages: Product.colStock | Availability | التوفر |
| messages: Product.partsTotal | Parts bought separately | سعر القطع منفصلة |
| messages: Product.bundlePrice | Bundle price | سعر التجميعة |
| messages: Product.partShort | Not enough in stock | المخزون غير كافٍ |
| messages: Product.partUnavailable | No longer sold | لم تعد متاحة للبيع |
| messages: Product.partOk | In stock | متوفر |
| messages: Product.bundleUnavailableNote | This bundle can't be ordered right now because at least one of its parts is out of stock or no longer sold. | لا يمكن طلب هذه التجميعة حاليًا لأن إحدى قطعها على الأقل غير متوفرة أو لم تعد متاحة للبيع. |
| messages: Product.cartMax | You already have the maximum of {max} in your cart. | لديك بالفعل الحد الأقصى ({max}) في سلتك. |
| messages: Product.saving | You save | توفّر |
| messages: Product.cartUnavailable | Sorry, this product is not available right now. | عذرًا، هذا المنتج غير متاح حاليًا. |
| messages: Product.cartFull | Your cart is full. Remove an item before adding another. | سلتك ممتلئة. أزل منتجًا قبل إضافة منتج آخر. |
| messages: Product.cartError | We could not add this to your cart. Please try again. | تعذّرت إضافة المنتج إلى سلتك. حاول مرة أخرى. |
| messages: Product.buildWith | Build a PC with this part | جمّع جهازًا بهذه القطعة |
| messages: Product.customizeBuild | Change parts in the PC Builder | غيّر القطع في أداة التجميع |
| messages: Product.returnsTitle | Returns | الإرجاع |
| messages: Product.returnsBody | {days} days to change your mind, {faulty} if it’s faulty. <link>How returns work</link> | {days} يومًا إذا غيّرت رأيك، و{faulty} يومًا إذا كان به عيب. <link>كيف يعمل الإرجاع</link> |
| messages: Product.photoCredit | Photo: | الصورة: |
| messages: Product.photoResized | resized | تم تصغيرها |
| messages: Product.deliveryGift | The code appears in your order after payment, and we email you. | يظهر الكود في طلبك بعد الدفع، ونرسل إليك بريدًا. |
| messages: Product.returnsGift | Codes cannot be returned. If one does not work, report it from your order. | لا يمكن إرجاع الأكواد. إذا لم يعمل أحدها، أبلغ عنه من صفحة طلبك. |
| messages: Product.tabQuestions | Questions | الأسئلة |
| messages: Product.questionsMore | Something else? | سؤال آخر؟ |
| messages: Product.questionsContact | Contact us | تواصل معنا |
| messages: Product.questionsAll | All questions | كل الأسئلة |
| messages: Compatibility.ok | All parts verified compatible | تم التحقق من توافق جميع القطع |
| messages: Compatibility.notes | Compatible, with notes | متوافقة مع ملاحظات |
| messages: Compatibility.problem | Compatibility problem | مشكلة في التوافق |
| messages: Compatibility.heading | Compatibility check | فحص التوافق |
| messages: Compatibility.intro | Checked automatically from the parts' specifications. | يتم الفحص تلقائيًا من مواصفات القطع. |
| messages: Compatibility.cpuSocketMismatch | The {cpu} processor does not fit the {motherboard} motherboard socket. | المعالج {cpu} لا يتناسب مع مقبس اللوحة الأم {motherboard}. |
| messages: Compatibility.ramTypeMismatch | {ram} memory is not supported by this {motherboard} motherboard. | ذاكرة {ram} غير مدعومة في اللوحة الأم {motherboard}. |
| messages: Compatibility.ramSlotsExceeded | {modules} memory modules do not fit in {slots} slots. | لا يمكن تركيب {modules} وحدات ذاكرة في {slots} منافذ. |
| messages: Compatibility.ramCapacityExceeded | {gb} GB of memory exceeds the motherboard maximum of {maxGb} GB. | سعة الذاكرة {gb} جيجابايت تتجاوز الحد الأقصى للوحة الأم وهو {maxGb} جيجابايت. |
| messages: Compatibility.caseFormFactorUnsupported | This case does not support a {motherboard} motherboard (supports: {supported}). | هذا الصندوق لا يدعم لوحة أم بمقاس {motherboard} (المدعوم: {supported}). |
| messages: Compatibility.gpuTooLong | The graphics card ({gpuMm} mm) is longer than the case allows ({maxMm} mm). | كارت الشاشة ({gpuMm} مم) أطول مما يسمح به الصندوق ({maxMm} مم). |
| messages: Compatibility.coolerSocketUnsupported | The CPU cooler does not support the {cpu} socket. | مبرّد المعالج لا يدعم مقبس {cpu}. |
| messages: Compatibility.radiatorUnsupported | The case does not support a {radiatorMm} mm radiator. | الصندوق لا يدعم مشعّ تبريد بطول {radiatorMm} مم. |
| messages: Compatibility.coolerTooTall | The CPU cooler ({coolerMm} mm) is taller than the case allows ({maxMm} mm). | مبرّد المعالج ({coolerMm} مم) أطول مما يسمح به الصندوق ({maxMm} مم). |
| messages: Compatibility.coolerUnderRated | The CPU cooler is rated for {ratingW} W, below the processor's {cpuW} W. | مبرّد المعالج مصنَّف لـ {ratingW} واط، أقل من {cpuW} واط للمعالج. |
| messages: Compatibility.psuFormFactorUnsupported | The case does not support a {psu} power supply. | الصندوق لا يدعم مزود طاقة بمقاس {psu}. |
| messages: Compatibility.psuInsufficient | The {psuW} W power supply is below the estimated {estimatedW} W draw. | مزود الطاقة {psuW} واط أقل من الاستهلاك التقديري {estimatedW} واط. |
| messages: Compatibility.psuBelowRecommended | The {psuW} W power supply is below the recommended {recommendedW} W. | مزود الطاقة {psuW} واط أقل من الموصى به {recommendedW} واط. |
| messages: Compatibility.m2SlotsExceeded | {drives} M.2 drives do not fit in {slots} motherboard slots. | لا يمكن تركيب {drives} أقراص M.2 في {slots} منافذ على اللوحة الأم. |
| messages: Compatibility.unknownSpec | Could not verify one check because the specification "{spec}" is missing. | تعذّر التحقق من أحد الفحوصات لأن المواصفة "{spec}" غير متوفرة. |
| messages: Search.title | Search results | نتائج البحث |
| messages: Search.titleFor | Results for “{query}” | نتائج البحث عن «{query}» |
| messages: Search.allProducts | All products | كل المنتجات |
| messages: Search.allProductsLead | Every product in the store. Use the filters and sorting to narrow it down. | كل منتجات المتجر. استخدم عوامل التصفية والترتيب لتضييق النتائج. |
| messages: Search.metaTitleFor | Search: {query} | البحث: {query} |
| messages: Search.metaDescriptionFor | Search results for {query} at {store}. | نتائج البحث عن {query} في {store}. |
| messages: Search.metaDescriptionAll | Browse every product at {store}. | تصفّح كل المنتجات في {store}. |
| messages: Search.correctedNotice | No results for “{original}”. Showing results for “{corrected}”. | لا توجد نتائج عن «{original}». نعرض نتائج «{corrected}». |
| messages: Search.partialNotice | No product matches every word of “{query}”. Showing products that match some of the words. | لا يوجد منتج يطابق كل كلمات «{query}». نعرض المنتجات التي تطابق بعض الكلمات. |
| messages: Search.noResultsTitle | No results for “{query}” | لا توجد نتائج عن «{query}» |
| messages: Search.noResultsBody | Check the spelling, try fewer or more general words, or browse a category. | تأكد من الإملاء، أو جرّب كلمات أقل أو أعم، أو تصفّح إحدى الفئات. |
| messages: Search.noResultsInCategory | Nothing in this category matches “{query}”. | لا يوجد في هذه الفئة ما يطابق «{query}». |
| messages: Search.searchAllCategories | Search all categories | ابحث في كل الفئات |
| messages: Search.tooShortTitle | Type a little more | اكتب أكثر قليلًا |
| messages: Search.tooShortBody | Enter at least two characters to search the store. | اكتب حرفين على الأقل للبحث في المتجر. |
| messages: Search.browseCategories | Browse categories | تصفّح الفئات |
| messages: Search.clearSearch | Clear search | مسح البحث |
| messages: Search.allCategories | All categories | كل الفئات |
| messages: Search.categoryNav | Narrow by category | تضييق حسب الفئة |
| messages: Search.suggestLabel | Search suggestions | اقتراحات البحث |
| messages: Search.suggestProducts | Products | المنتجات |
| messages: Search.suggestCategories | Categories | الفئات |
| messages: Search.suggestBrands | Brands | العلامات التجارية |
| messages: Search.suggestSeeAll | See all {count, plural, one {# result} other {# results}} for “{query}” | عرض {count, plural, zero {كل النتائج} one {النتيجة} two {النتيجتين} few {كل # نتائج} many {كل # نتيجة} other {كل # نتيجة}} عن «{query}» |
| messages: Search.suggestNone | No suggestions. Press Enter to search the whole store. | لا توجد اقتراحات. اضغط Enter للبحث في المتجر كله. |
| messages: Search.suggestCorrected | Showing suggestions for “{corrected}” | نعرض اقتراحات «{corrected}» |
| messages: Search.suggestStatus | {count, plural, =0 {No suggestions} one {# suggestion available} other {# suggestions available}} | {count, plural, zero {لا توجد اقتراحات} one {يوجد اقتراح واحد} two {يوجد اقتراحان} few {توجد # اقتراحات} many {يوجد # اقتراحًا} other {يوجد # اقتراح}} |
| messages: Search.suggestLoading | Searching… | جارٍ البحث… |
| messages: Search.suggestError | Suggestions are not available right now. Press Enter to search. | الاقتراحات غير متاحة حاليًا. اضغط Enter للبحث. |
| messages: Search.outOfStock | Out of stock | غير متوفر |
| messages: Search.ordersPaused | Orders paused | الطلب متوقف مؤقتًا |
| messages: Search.bundle | Bundle | تجميعة |
| messages: Search.deals | Deals | العروض |
| messages: Search.dealsLead | Everything on sale right now. | كل المنتجات التي عليها خصم الآن. |
| messages: Compare.title | Compare products | مقارنة المنتجات |
| messages: Compare.metaDescription | Compare specifications, prices and availability side by side at {brand}. | قارن المواصفات والأسعار والتوفر جنبًا إلى جنب في {brand}. |
| messages: Compare.lead | Compare up to {max} products from the same category. | قارن حتى {max} منتجات من الفئة نفسها. |
| messages: Compare.toggle | Compare | قارن |
| messages: Compare.trayLabel | Compare list | قائمة المقارنة |
| messages: Compare.trayCount | {count, plural, one {# product} other {# products}} selected | {count, plural, zero {لا منتجات محددة} one {منتج واحد محدد} two {منتجان محددان} few {# منتجات محددة} many {# منتجًا محددًا} other {# منتج محدد}} |
| messages: Compare.trayOpen | Compare now | قارن الآن |
| messages: Compare.trayNeedMore | Add one more product to compare. | أضف منتجًا آخر للمقارنة. |
| messages: Compare.trayClear | Clear | مسح |
| messages: Compare.trayRemove | Remove {title} from the compare list | إزالة {title} من قائمة المقارنة |
| messages: Compare.trayFull | You can compare up to {max} products. Remove one to add another. | يمكنك مقارنة {max} منتجات كحد أقصى. أزل منتجًا لإضافة آخر. |
| messages: Compare.trayMismatch | Only products from the same category can be compared. Clear the list to start a new comparison. | يمكن مقارنة منتجات الفئة نفسها فقط. امسح القائمة لبدء مقارنة جديدة. |
| messages: Compare.trayDismiss | Dismiss message | إخفاء الرسالة |
| messages: Compare.emptyTitle | Nothing to compare yet | لا شيء للمقارنة بعد |
| messages: Compare.emptyBody | Tick “Compare” on up to {max} products from the same category, then come back here. | حدّد «قارن» على {max} منتجات كحد أقصى من الفئة نفسها، ثم عد إلى هنا. |
| messages: Compare.emptyCta | Browse products | تصفّح المنتجات |
| messages: Compare.loading | Loading your compare list… | جارٍ تحميل قائمة المقارنة… |
| messages: Compare.headingParts | Comparing {category} | مقارنة {category} |
| messages: Compare.headingBundles | Comparing PC bundles | مقارنة تجميعات الكمبيوتر |
| messages: Compare.needMore | Add another product from this category to compare it side by side. | أضف منتجًا آخر من هذه الفئة لمقارنته جنبًا إلى جنب. |
| messages: Compare.differencesOnly | Show differences only | عرض الاختلافات فقط |
| messages: Compare.showAll | Show all rows | عرض كل الصفوف |
| messages: Compare.differs | Differs | مختلف |
| messages: Compare.noDifferences | These products have the same value in every row. | هذه المنتجات متطابقة في كل الصفوف. |
| messages: Compare.removeFromList | Remove {title} | إزالة {title} |
| messages: Compare.viewProduct | View product | عرض المنتج |
| messages: Compare.tableLabel | Product comparison table. Scroll sideways to see all products. | جدول مقارنة المنتجات. مرّر أفقيًا لرؤية كل المنتجات. |
| messages: Compare.caption | Product comparison | مقارنة المنتجات |
| messages: Compare.notListed | Not listed | غير مذكور |
| messages: Compare.missingNotice | {count, plural, one {# product is} other {# products are}} no longer available and was left out. | {count, plural, zero {لا منتجات} one {منتج واحد لم يعد متاحًا وتم استبعاده} two {منتجان لم يعودا متاحين وتم استبعادهما} few {# منتجات لم تعد متاحة وتم استبعادها} many {# منتجًا لم تعد متاحة وتم استبعادها} other {# منتج لم تعد متاحة وتم استبعادها}}. |
| messages: Compare.droppedNotice | {count, plural, one {# product was} other {# products were}} left out: only products from the same category can be compared. | {count, plural, zero {لا منتجات} one {تم استبعاد منتج واحد} two {تم استبعاد منتجين} few {تم استبعاد # منتجات} many {تم استبعاد # منتجًا} other {تم استبعاد # منتج}}: يمكن مقارنة منتجات الفئة نفسها فقط. |
| messages: Compare.truncatedNotice | Only the first {max} products are shown. | يتم عرض أول {max} منتجات فقط. |
| messages: Compare.sectionOverview | Overview | نظرة عامة |
| messages: Compare.sectionSpecs | Specifications | المواصفات |
| messages: Compare.sectionParts | Included parts | القطع المرفقة |
| messages: Compare.sectionSummary | Build summary | ملخص التجميعة |
| messages: Compare.rowPrice | Price | السعر |
| messages: Compare.rowSavings | You save | توفّر |
| messages: Compare.rowAvailability | Availability | التوفر |
| messages: Compare.rowBrand | Brand | العلامة التجارية |
| messages: Compare.rowModel | Model | الطراز |
| messages: Compare.rowCondition | Condition | الحالة |
| messages: Compare.rowWarranty | Warranty | الضمان |
| messages: Compare.rowMemory | Memory | الذاكرة |
| messages: Compare.rowStorage | Storage | التخزين |
| messages: Compare.rowPsu | Power supply | مصدر الطاقة |
| messages: Compare.rowCompat | Compatibility | التوافق |
| messages: Compare.inStock | In stock | متوفر |
| messages: Compare.lowStock | Low stock | كمية محدودة |
| messages: Compare.outOfStock | Out of stock | غير متوفر |
| messages: Compare.ordersPaused | Orders paused | الطلب متوقف مؤقتًا |
| messages: Compare.conditionNEW | New | جديد |
| messages: Compare.conditionREFURBISHED | Refurbished | مجدّد |
| messages: Compare.months | {count, plural, one {# month} other {# months}} | {count, plural, zero {بدون ضمان} one {شهر واحد} two {شهران} few {# أشهر} many {# شهرًا} other {# شهر}} |
| messages: Compare.gigabytes | {value} GB | {value} جيجابايت |
| messages: Compare.watts | {value} W | {value} واط |
| messages: Compare.compatOk | Compatible | متوافق |
| messages: Compare.compatNotes | Compatible, with notes | متوافق مع ملاحظات |
| messages: Compare.compatProblem | Compatibility problem | مشكلة في التوافق |
| messages: Compare.legend | Rows marked with a dot differ between the products. | الصفوف المعلّمة بنقطة تختلف بين المنتجات. |
| messages: Compare.attributeColumn | Specification | المواصفة |
| messages: RecentlyViewed.title | Recently viewed | شاهدتَها مؤخرًا |
| messages: RecentlyViewed.lead | Products you looked at on this device. | المنتجات التي تصفّحتها على هذا الجهاز. |
| messages: RecentlyViewed.clear | Clear history | مسح السجل |
| messages: RecentlyViewed.clearLabel | Clear history of viewed products | مسح السجل للمنتجات التي شاهدتها |
| messages: Quantity.less | One less: {title} | قطعة أقل: {title} |
| messages: Quantity.more | One more: {title} | قطعة إضافية: {title} |
| messages: Quantity.max | Up to {max} per order | حتى {max} في الطلب الواحد |
| messages: Cart.title | Your cart | سلة التسوق |
| messages: Cart.metaDescription | Review the items in your cart, see what is available and estimate delivery. | راجع المنتجات في سلتك، وتعرّف على المتاح منها، وقدّر تكلفة التوصيل. |
| messages: Cart.loading | Loading your cart | جارٍ تحميل سلتك |
| messages: Cart.loadError | We could not load your cart. | تعذّر تحميل سلتك. |
| messages: Cart.retry | Try again | حاول مرة أخرى |
| messages: Cart.emptyTitle | Your cart is empty | سلتك فارغة |
| messages: Cart.emptyBody | Add something from the catalog and it will show up here. | أضف منتجًا من الكتالوج وسيظهر هنا. |
| messages: Cart.continueShopping | Continue shopping | متابعة التسوق |
| messages: Cart.itemsHeading | Items in your cart | المنتجات في سلتك |
| messages: Cart.bundle | PC bundle | تجميعة كمبيوتر |
| messages: Cart.remove | Remove | إزالة |
| messages: Cart.removeLabel | Remove {title} from your cart | إزالة {title} من سلتك |
| messages: Cart.quantity | Quantity | الكمية |
| messages: Cart.quantityFor | Quantity for {title} | الكمية لـ {title} |
| messages: Cart.each | {price} each | {price} للقطعة |
| messages: Cart.was | Was {price} | كان {price} |
| messages: Cart.lineTotal | Line total | إجمالي المنتج |
| messages: Cart.lowStock | {count, plural, one {Only # left} other {Only # left}} | {count, plural, one {متبقي واحد فقط} two {متبقي اثنان فقط} few {متبقي # فقط} many {متبقي # فقط} other {متبقي # فقط}} |
| messages: Cart.noteUnavailable | This product is no longer available. It is not included in your total. | لم يعد هذا المنتج متاحًا، ولا يدخل في إجمالي طلبك. |
| messages: Cart.noteOutOfStock | Out of stock right now. It is not included in your total. | غير متوفر حاليًا، ولا يدخل في إجمالي طلبك. |
| messages: Cart.notePaused | Orders for this product are paused. It is not included in your total. | الطلب على هذا المنتج متوقف مؤقتًا. لم يُحتسب في الإجمالي. |
| messages: Cart.noteReduced | {available, plural, one {Only # is available} other {Only # are available}}, so we reduced the quantity from {requested} to {quantity}. | {available, plural, one {المتاح واحد فقط} two {المتاح اثنان فقط} few {المتاح # فقط} many {المتاح # فقط} other {المتاح # فقط}}، لذلك خفّضنا الكمية من {requested} إلى {quantity}. |
| messages: Cart.notePrice | The price changed from {from} to {to}. Your total uses the new price. | تغيّر السعر من {from} إلى {to}. يعتمد إجمالي طلبك على السعر الجديد. |
| messages: Cart.gotIt | Got it | تم |
| messages: Cart.gotItLabel | Got it, {title} | تم، {title} |
| messages: Cart.notesSummary | Some items changed since you added them. Check the notes below. | تغيّرت بعض المنتجات منذ أضفتها. راجع الملاحظات أدناه. |
| messages: Cart.mergeNotice | We added the items you picked before signing in to your cart. | أضفنا إلى سلتك المنتجات التي اخترتها قبل تسجيل الدخول. |
| messages: Cart.mergeReduced | {count, plural, one {# quantity was} other {# quantities were}} lowered to what is in stock. | {count, plural, one {خُفّضت كمية واحدة} two {خُفّضت كميتان} few {خُفّضت # كميات} many {خُفّضت # كمية} other {خُفّضت # كمية}} إلى ما هو متوفر في المخزون. |
| messages: Cart.mergeDropped | {count, plural, one {# item} other {# items}} could not be added. | {count, plural, one {تعذّرت إضافة منتج واحد} two {تعذّرت إضافة منتجين} few {تعذّرت إضافة # منتجات} many {تعذّرت إضافة # منتجًا} other {تعذّرت إضافة # منتج}} |
| messages: Cart.signInHint | <link>Sign in</link> to keep this cart on all your devices. | <link>سجّل الدخول</link> لتبقى سلتك محفوظة على كل أجهزتك. |
| messages: Cart.summaryTitle | Order summary | ملخص الطلب |
| messages: Cart.itemCount | {count, plural, one {# item} other {# items}} | {count, plural, one {منتج واحد} two {منتجان} few {# منتجات} many {# منتجًا} other {# منتج}} |
| messages: Cart.goodsTotal | Items total | إجمالي المنتجات |
| messages: Cart.savings | You save | توفّر |
| messages: Cart.delivery | Delivery | التوصيل |
| messages: Cart.governorate | Governorate | المحافظة |
| messages: Cart.governoratePlaceholder | Choose a governorate | اختر المحافظة |
| messages: Cart.deliveryPick | Choose a governorate to estimate the delivery fee and time. | اختر المحافظة لتقدير رسوم التوصيل ومدته. |
| messages: Cart.deliveryFee | Delivery fee (estimate) | رسوم التوصيل (تقديرية) |
| messages: Cart.deliveryWaived | Fee waived at this total | أُعفيت الرسوم عند هذا الإجمالي |
| messages: Cart.deliveryEta | Estimated {min} to {max} working days | المدة المتوقعة من {min} إلى {max} أيام عمل |
| messages: Cart.deliveryEtaSame | Estimated {days, plural, one {# working day} other {# working days}} | المدة المتوقعة {days, plural, one {يوم عمل واحد} two {يومان} few {# أيام عمل} many {# يوم عمل} other {# يوم عمل}} |
| messages: Cart.amountToWaive | Add {amount} more to waive the delivery fee. | أضف {amount} أخرى لإعفاء رسوم التوصيل. |
| messages: Cart.noZone | We cannot deliver to {name} yet. | لا يمكننا التوصيل إلى {name} حاليًا. |
| messages: Cart.deliveryError | We could not calculate delivery right now. Please try again. | تعذّر حساب التوصيل الآن. حاول مرة أخرى. |
| messages: Cart.estimateNote | Delivery fees and times are samples while the store is in demo mode. The final fee is confirmed at checkout. | رسوم التوصيل ومدته أمثلة تجريبية ما دام المتجر في الوضع التجريبي. تُؤكَّد الرسوم النهائية عند إتمام الطلب. |
| messages: Cart.totalBeforeDelivery | Total before delivery | الإجمالي قبل التوصيل |
| messages: Cart.totalEstimate | Estimated total | الإجمالي التقديري |
| messages: Cart.checkout | Checkout | إتمام الطلب |
| messages: Cart.checkoutNote | You review everything before the order is placed. | تراجع كل شيء قبل تأكيد الطلب. |
| messages: Cart.announceQuantity | Quantity updated | تم تحديث الكمية |
| messages: Cart.announceRemoved | Removed from your cart | أُزيل من سلتك |
| messages: Cart.announceAcknowledged | Note dismissed | تم إخفاء الملاحظة |
| messages: Cart.actionError | That did not work. Please try again. | لم تنجح العملية. حاول مرة أخرى. |
| messages: Cart.actionLimited | Too many changes in a short time. Wait a moment and try again. | تغييرات كثيرة في وقت قصير. انتظر قليلًا ثم حاول مرة أخرى. |
| messages: Cart.deliveryFeeFinal | Delivery fee | رسوم التوصيل |
| messages: Cart.totalFinal | Total | الإجمالي |
| messages: Cart.promoLabel | Promo code | رمز الخصم |
| messages: Cart.promoApply | Apply | تطبيق |
| messages: Cart.promoApplied | <strong>{code}</strong> applied | تم تطبيق <strong>{code}</strong> |
| messages: Cart.promoRemove | Remove | إزالة |
| messages: Cart.promoRemoveLabel | Remove promo code {code} | إزالة رمز الخصم {code} |
| messages: Cart.promoDiscountRow | Promo discount | خصم الرمز |
| messages: Cart.promoRejected | This code can't be used with your cart. Check the code, its dates and its conditions. | لا يمكن استخدام هذا الرمز مع سلتك. تحقق من الرمز ومن تواريخه وشروطه. |
| messages: Cart.promoRateLimited | Too many code checks. Wait a few minutes and try again. | محاولات كثيرة للتحقق من الرمز. انتظر بضع دقائق ثم حاول مرة أخرى. |
| messages: Cart.promoError | We could not check the code right now. Your total is shown without it. | تعذّر التحقق من الرمز الآن. يظهر الإجمالي بدونه. |
| messages: Cart.promoChecking | Checking the code | جارٍ التحقق من الرمز |
| messages: Cart.promoNote | One code per order. The final discount is confirmed at checkout. | رمز واحد لكل طلب. يتم تأكيد الخصم النهائي عند إتمام الطلب. |
| messages: Cart.announceCodeChecking | Checking the promo code | جارٍ التحقق من رمز الخصم |
| messages: Cart.announceCodeRemoved | Promo code removed | تمت إزالة رمز الخصم |
| messages: Cart.announceCodeApplied | Promo code applied | تم تطبيق رمز الخصم |
| messages: Cart.checkoutGuestNote | You will sign in first. Your cart is kept. | ستسجّل الدخول أولًا. سلتك محفوظة. |
| messages: Cart.panelTitle | Added to your cart | أُضيف إلى سلتك |
| messages: Cart.panelClose | Close | إغلاق |
| messages: Cart.panelCart | View cart ({count}) | عرض السلة ({count}) |
| messages: Cart.panelCheckout | Checkout | إتمام الطلب |
| messages: Cart.previewMore | {count, plural, one {+# more item} other {+# more items}} | {count, plural, one {+ منتج آخر} two {+ منتجان آخران} few {+ # منتجات أخرى} many {+ # منتجًا آخر} other {+ # منتج آخر}} |
| messages: Cart.previewCart | View cart | عرض السلة |
| messages: Cart.giftCard | Gift card | بطاقة هدايا |
| messages: Cart.twoOrders | Gift cards are paid now and need no delivery, so they are a separate order. | بطاقات الهدايا تُدفع الآن ولا تحتاج إلى توصيل، لذلك هي طلب منفصل. |
| messages: Cart.checkoutGoods | Check out the items | إتمام طلب المنتجات |
| messages: Cart.checkoutCodes | Check out the gift cards | إتمام طلب بطاقات الهدايا |
| messages: Email.common.footer | You received this email because this address was used at {brand}. If that wasn't you, you can ignore it. | وصلتك هذه الرسالة لأن هذا البريد استُخدم في {brand}. إن لم تكن أنت، يمكنك تجاهلها. |
| messages: Email.common.automatic | This is an automatic message. Please don't reply to it with sensitive information. | هذه رسالة تلقائية. من فضلك لا ترد عليها بمعلومات حساسة. |
| messages: Email.verifyCode.subject | Your {brand} verification code | رمز التحقق الخاص بك في {brand} |
| messages: Email.verifyCode.heading | Verify your email | تحقق من بريدك الإلكتروني |
| messages: Email.verifyCode.intro | Enter this code to verify your email address at {brand}. | أدخل هذا الرمز للتحقق من بريدك الإلكتروني في {brand}. |
| messages: Email.verifyCode.expires | The code expires in {minutes} minutes. | تنتهي صلاحية الرمز خلال {minutes} دقيقة. |
| messages: Email.verifyCode.ignore | If you didn't create an account, you can safely ignore this email. | إن لم تنشئ حسابًا، يمكنك تجاهل هذه الرسالة بأمان. |
| messages: Email.resetPassword.subject | Reset your {brand} password | إعادة تعيين كلمة المرور في {brand} |
| messages: Email.resetPassword.heading | Reset your password | إعادة تعيين كلمة المرور |
| messages: Email.resetPassword.intro | We received a request to reset the password of your {brand} account. | وصلنا طلب لإعادة تعيين كلمة مرور حسابك في {brand}. |
| messages: Email.resetPassword.button | Reset password | إعادة تعيين كلمة المرور |
| messages: Email.resetPassword.fallback | If the button doesn't work, copy this link into your browser: | إن لم يعمل الزر، انسخ هذا الرابط والصقه في المتصفح: |
| messages: Email.resetPassword.expires | The link expires in {minutes} minutes and can be used once. | ينتهي الرابط خلال {minutes} دقيقة ويُستخدم مرة واحدة فقط. |
| messages: Email.resetPassword.ignore | If you didn't ask for this, ignore this email. Your password stays the same. | إن لم تطلب ذلك، تجاهل هذه الرسالة وستبقى كلمة مرورك كما هي. |
| messages: Email.passwordChanged.subject | Your {brand} password was changed | تم تغيير كلمة مرور حسابك في {brand} |
| messages: Email.passwordChanged.heading | Your password was changed | تم تغيير كلمة المرور |
| messages: Email.passwordChanged.intro | The password of your {brand} account was just changed. | تم تغيير كلمة مرور حسابك في {brand} الآن. |
| messages: Email.passwordChanged.device | It was changed from: {device}. | تم التغيير من: {device}. |
| messages: Email.passwordChanged.othersSignedOut | Your other signed-in devices were signed out. This device stayed signed in. | تم تسجيل الخروج من أجهزتك الأخرى. بقي هذا الجهاز مسجّلًا للدخول. |
| messages: Email.passwordChanged.wasntYou | If this wasn't you, reset your password now. Resetting it signs out every device. | إذا لم تكن أنت من قام بذلك، فأعد تعيين كلمة المرور الآن. إعادة التعيين تسجّل الخروج من جميع الأجهزة. |
| messages: Email.passwordChanged.button | Reset password | إعادة تعيين كلمة المرور |
| messages: Email.passwordChanged.fallback | If the button doesn't work, copy this link into your browser: | إذا لم يعمل الزر، انسخ هذا الرابط إلى متصفحك: |
| messages: Email.passwordChanged.itWasYou | If it was you, no action is needed. | إذا كنت أنت من قام بذلك، فلا يلزم أي إجراء. |
| messages: Email.passwordChanged.allSignedOut | Every device that was signed in to your account was signed out. | تم تسجيل الخروج من جميع الأجهزة التي كانت مسجّلة الدخول إلى حسابك. |
| messages: Email.passwordChanged.wasntYouReset | If this wasn't you, someone may have access to your email inbox. Reset your password again and secure your email account. | إذا لم تكن أنت، فقد يكون لدى شخص ما وصول إلى صندوق بريدك. أعد تعيين كلمة المرور مرة أخرى وأمّن حساب بريدك الإلكتروني. |
| messages: Email.test.subject | {brand} test email | رسالة اختبار من {brand} |
| messages: Email.test.heading | Test email | رسالة اختبار |
| messages: Email.test.body | If you can read this, your email setup works. | إن كنت تقرأ هذه الرسالة فإعداد البريد يعمل. |
| messages: Email.accountExists.subject | Someone tried to register with your {brand} email | حاول شخص ما التسجيل ببريدك في {brand} |
| messages: Email.accountExists.heading | You already have an account | لديك حساب بالفعل |
| messages: Email.accountExists.intro | Someone just tried to create a {brand} account with this email address, and an account already exists. | حاول شخص ما إنشاء حساب في {brand} بهذا البريد الإلكتروني، ولكن يوجد حساب بالفعل. |
| messages: Email.accountExists.action | If it was you, sign in instead, or use "Forgot password" on the sign-in page if you don't remember your password. | إذا كنت أنت، سجّل الدخول بدلاً من ذلك، أو استخدم «نسيت كلمة المرور» في صفحة تسجيل الدخول إذا لم تتذكرها. |
| messages: Email.accountExists.ignore | If it wasn't you, you can ignore this email. Nothing was changed. | إذا لم تكن أنت، يمكنك تجاهل هذه الرسالة. لم يتغير أي شيء. |
| messages: Email.devices.both | {browser} on {os} | {browser} على {os} |
| messages: Email.devices.browserOnly | {browser} | {browser} |
| messages: Email.devices.osOnly | {os} | {os} |
| messages: Email.devices.unknown | an unknown device | جهاز غير معروف |
| messages: Email.emailChangeCode.subject | Your {brand} email confirmation code | رمز تأكيد بريدك الإلكتروني في {brand} |
| messages: Email.emailChangeCode.heading | Confirm your new email address | أكّد عنوان بريدك الإلكتروني الجديد |
| messages: Email.emailChangeCode.intro | A request was made to use this email address for a {brand} account. Enter this code in your account to confirm it: | تم طلب استخدام هذا البريد الإلكتروني لحساب في {brand}. أدخل هذا الرمز في حسابك لتأكيده: |
| messages: Email.emailChangeCode.expires | The code is valid for {minutes} minutes. | الرمز صالح لمدة {minutes} دقيقة. |
| messages: Email.emailChangeCode.ignore | If you didn't ask for this, you can ignore this email. Nothing will change. | إذا لم تطلب ذلك، يمكنك تجاهل هذه الرسالة. لن يتغير أي شيء. |
| messages: Email.emailChangeNotice.subject | An email change was requested on your {brand} account | تم طلب تغيير البريد الإلكتروني لحسابك في {brand} |
| messages: Email.emailChangeNotice.heading | Email change requested | طلب تغيير البريد الإلكتروني |
| messages: Email.emailChangeNotice.intro | Someone asked to change the email address of your {brand} account to {address}. | طلب شخص ما تغيير البريد الإلكتروني لحسابك في {brand} إلى {address}. |
| messages: Email.emailChangeNotice.device | The request came from: {device}. | جاء الطلب من: {device}. |
| messages: Email.emailChangeNotice.wasntYou | If this wasn't you, cancel it now, then reset your password. Nothing changes until the code sent to the new address is entered. | إذا لم تكن أنت، فألغِ الطلب الآن ثم أعد تعيين كلمة المرور. لا يتغير شيء حتى يُدخَل الرمز المرسل إلى العنوان الجديد. |
| messages: Email.emailChangeNotice.button | Cancel the change | إلغاء التغيير |
| messages: Email.emailChangeNotice.fallback | If the button doesn't work, copy this link into your browser: | إذا لم يعمل الزر، انسخ هذا الرابط إلى متصفحك: |
| messages: Email.emailChangeNotice.expires | The request expires in {minutes} minutes. | ينتهي الطلب خلال {minutes} دقيقة. |
| messages: Email.emailChangeNotice.itWasYou | If it was you, no action is needed. Finish the change in your account with the code sent to the new address. | إذا كنت أنت، فلا يلزم أي إجراء. أكمل التغيير في حسابك بالرمز المرسل إلى العنوان الجديد. |
| messages: Email.emailChanged.subject | The email address of your {brand} account was changed | تم تغيير البريد الإلكتروني لحسابك في {brand} |
| messages: Email.emailChanged.heading | Your email address was changed | تم تغيير بريدك الإلكتروني |
| messages: Email.emailChanged.intro | The email address of your {brand} account was changed to {address}. From now on, emails for this account go to that address, not this one. | تم تغيير البريد الإلكتروني لحسابك في {brand} إلى {address}. ستصل رسائل هذا الحساب من الآن إلى ذلك العنوان وليس إلى هذا. |
| messages: Email.emailChanged.othersSignedOut | Your other signed-in devices were signed out. | تم تسجيل الخروج من أجهزتك الأخرى المسجّلة الدخول. |
| messages: Email.emailChanged.wasntYou | If this wasn't you, contact us right away so we can help you secure the account. | إذا لم تكن أنت، فتواصل معنا فورًا لنساعدك في تأمين الحساب. |
| messages: Email.emailChanged.button | Contact us | تواصل معنا |
| messages: Email.emailChanged.fallback | If the button doesn't work, copy this link into your browser: | إذا لم يعمل الزر، انسخ هذا الرابط إلى متصفحك: |
| messages: Email.emailChanged.itWasYou | If it was you, no action is needed. | إذا كنت أنت، فلا يلزم أي إجراء. |
| messages: Email.emailChanged.revert | If this wasn't you, you can undo the change for the next {days} days. Undoing it restores this address, signs out every device and requires a new password. Until then this address is kept for you. | إذا لم تكن أنت، يمكنك التراجع عن التغيير خلال الأيام {days} القادمة. يعيد التراجع هذا العنوان، ويسجّل الخروج من جميع الأجهزة، ويتطلب كلمة مرور جديدة. حتى ذلك الحين يبقى هذا العنوان محجوزًا لك. |
| messages: Email.emailChanged.revertButton | Undo the change | التراجع عن التغيير |
| messages: Email.emailChanged.revertHelp | If the link has expired or you need help, contact us: | إذا انتهت صلاحية الرابط أو احتجت إلى مساعدة، فتواصل معنا: |
| messages: Email.emailChangeTaken.subject | Someone asked to use your email for another {brand} account | طلب شخص ما استخدام بريدك في حساب آخر في {brand} |
| messages: Email.emailChangeTaken.heading | This address already has an account | لهذا العنوان حساب بالفعل |
| messages: Email.emailChangeTaken.intro | A request was made to use this email address for a different {brand} account, but an account with this address already exists, so nothing was changed. | تم طلب استخدام هذا البريد الإلكتروني لحساب آخر في {brand}، لكن يوجد حساب بهذا العنوان بالفعل، لذلك لم يتغير أي شيء. |
| messages: Email.emailChangeTaken.action | If you meant to use this account, sign in with this address. If you don't remember your password, use "Forgot password" on the sign-in page. | إذا كنت تقصد استخدام هذا الحساب، فسجّل الدخول بهذا العنوان. وإذا نسيت كلمة المرور فاستخدم «نسيت كلمة المرور» في صفحة تسجيل الدخول. |
| messages: Email.emailChangeTaken.ignore | If it wasn't you, you can ignore this email. | إذا لم تكن أنت، يمكنك تجاهل هذه الرسالة. |
| messages: Email.emailReverted.subject | The email address of your {brand} account was restored | تمت استعادة البريد الإلكتروني لحسابك في {brand} |
| messages: Email.emailReverted.heading | The email change was undone | تم التراجع عن تغيير البريد الإلكتروني |
| messages: Email.emailReverted.intro | The change of email address on your {brand} account was undone. This address is back on the account. | تم التراجع عن تغيير البريد الإلكتروني في حسابك في {brand}. عاد هذا العنوان إلى الحساب. |
| messages: Email.emailReverted.allSignedOut | Every device was signed out and the old password was disabled. | تم تسجيل الخروج من جميع الأجهزة وتعطيل كلمة المرور القديمة. |
| messages: Email.emailReverted.resetNext | We sent you a separate email with a link to choose a new password. | أرسلنا إليك رسالة منفصلة تحتوي على رابط لاختيار كلمة مرور جديدة. |
| messages: Email.emailReverted.wasntYou | If you didn't do this, contact us right away. | إذا لم تكن أنت من فعل ذلك، فتواصل معنا فورًا. |
| messages: Email.emailRevertReleased.subject | An email address was removed from a {brand} account | تمت إزالة بريد إلكتروني من حساب في {brand} |
| messages: Email.emailRevertReleased.heading | This address is no longer used for the account | لم يعد هذا العنوان مستخدمًا للحساب |
| messages: Email.emailRevertReleased.intro | The owner of a {brand} account restored an earlier email address, so this address is no longer used for that account. | استعاد صاحب حساب في {brand} بريدًا إلكترونيًا سابقًا، لذلك لم يعد هذا العنوان مستخدمًا لذلك الحساب. |
| messages: Email.emailRevertReleased.ignore | No action is needed. | لا يلزم أي إجراء. |
| messages: Email.orderCancelled.subject | Your {brand} order {number} was cancelled | تم إلغاء طلبك رقم {number} من {brand} |
| messages: Email.orderCancelled.heading | Your order was cancelled | تم إلغاء طلبك |
| messages: Email.orderCancelled.byYou | As you asked, order {number} has been cancelled. | بناءً على طلبك، تم إلغاء الطلب رقم {number}. |
| messages: Email.orderCancelled.unpaid | Order {number} was cancelled because its card payment was not completed in time. | تم إلغاء الطلب رقم {number} لأن الدفع بالبطاقة لم يكتمل في الوقت المحدد. |
| messages: Email.orderCancelled.codNote | Nothing was charged and the items are back in stock. | لم يتم خصم أي مبلغ، وعادت المنتجات إلى المخزون. |
| messages: Email.orderCancelled.cardNote | We had not received a payment for this order. If you paid in the last few minutes, contact us and quote your order number. | لم نستلم أي دفعة مقابل هذا الطلب. إذا دفعت خلال الدقائق الماضية، تواصل معنا واذكر رقم طلبك. |
| messages: Email.orderCancelled.unpaidNote | We had not received a payment for this order. If you did pay, contact us and quote your order number. Otherwise you can place a new order whenever you like. | لم نستلم أي دفعة مقابل هذا الطلب. إذا كنت قد دفعت، تواصل معنا واذكر رقم طلبك. وإلا يمكنك تقديم طلب جديد في أي وقت. |
| messages: Email.orderCancelled.button | View your order | عرض طلبك |
| messages: Email.orderCancelled.fallback | If the button doesn't work, copy this link into your browser: | إذا لم يعمل الزر، انسخ هذا الرابط إلى متصفحك: |
| messages: Email.orderCancelled.help | If this isn't what you expected, contact us and quote your order number. | إذا لم يكن هذا ما توقعته، تواصل معنا واذكر رقم طلبك. |
| messages: Email.orderCancelled.unavailable | Order {number} was cancelled because an item sold out before your payment arrived. | أُلغي الطلب {number} لنفاد أحد المنتجات قبل وصول دفعتك. |
| messages: Email.orderCancelled.latePayment | Your payment for order {number} arrived after the order had closed. | وصلت دفعتك للطلب {number} بعد إغلاقه. |
| messages: Email.orderCancelled.refundNote | We will send your money back within {days} days and email you when it’s on its way. | سنرد أموالك خلال {days} أيام ونراسلك عند إرسالها. |
| messages: Email.orderCancelled.byStore | We had to cancel order {number}. We're sorry for the trouble. | اضطررنا إلى إلغاء الطلب {number}. نعتذر عن الإزعاج. |
| messages: Email.orderPlaced.subject | Your {brand} order {number} is placed | تم استلام طلبك رقم {number} من {brand} |
| messages: Email.orderPlaced.heading | Your order is placed | تم استلام طلبك |
| messages: Email.orderPlaced.intro | Thank you for ordering from {brand}. Your order number is {number}. | شكرًا لطلبك من {brand}. رقم طلبك {number}. |
| messages: Email.orderPlaced.line | {title} × {quantity} | {title} × {quantity} |
| messages: Email.orderPlaced.subtotal | Items total | إجمالي المنتجات |
| messages: Email.orderPlaced.discount | Promo discount | خصم الرمز |
| messages: Email.orderPlaced.delivery | Delivery | التوصيل |
| messages: Email.orderPlaced.deliveryFree | Free | مجاني |
| messages: Email.orderPlaced.total | Total | الإجمالي |
| messages: Email.orderPlaced.payment | Pay in cash when your order arrives. | الدفع نقدًا عند وصول طلبك. |
| messages: Email.orderPlaced.paymentCard | Paid by card. Thank you. | تم الدفع بالبطاقة. شكرًا لك. |
| messages: Email.orderPlaced.deliverTo | Delivering to: | التوصيل إلى: |
| messages: Email.orderPlaced.floorWord | Floor | الدور |
| messages: Email.orderPlaced.apartmentWord | Apartment | الشقة |
| messages: Email.orderPlaced.landmarkWord | Landmark | علامة مميزة |
| messages: Email.orderPlaced.eta | Estimated delivery: {min} to {max} working days (an estimate, not a promise). | التوصيل المتوقع: من {min} إلى {max} أيام عمل (تقدير وليس وعدًا). |
| messages: Email.orderPlaced.button | View your order | عرض طلبك |
| messages: Email.orderPlaced.fallback | If the button doesn't work, copy this link into your browser: | إذا لم يعمل الزر، انسخ هذا الرابط إلى متصفحك: |
| messages: Email.orderPlaced.help | If something looks wrong, contact us and quote your order number. | إن بدا أي شيء غير صحيح، تواصل معنا واذكر رقم طلبك. |
| messages: Email.orderPlaced.paymentTransfer | Paid by transfer. | تم الدفع بالتحويل. |
| messages: Email.backInStock.subject | {title} is back in stock at {brand} | {title} عاد إلى المخزون في {brand} |
| messages: Email.backInStock.heading | Back in stock | عاد إلى المخزون |
| messages: Email.backInStock.intro | You asked us to tell you when this was available again, and it is: | طلبت أن نخبرك عندما يتوفر هذا المنتج مرة أخرى، وقد توفر الآن: |
| messages: Email.backInStock.product | {title} | {title} |
| messages: Email.backInStock.note | Stock can sell out quickly, so we can't promise how long it will last. | قد تنفد الكمية بسرعة، لذلك لا يمكننا أن نعدك بمدة توفرها. |
| messages: Email.backInStock.button | View the product | عرض المنتج |
| messages: Email.backInStock.fallback | If the button doesn't work, copy this link into your browser: | إذا لم يعمل الزر، انسخ هذا الرابط إلى متصفحك: |
| messages: Email.backInStock.once | This is the only email we'll send about it. The alert is now finished. | هذه هي الرسالة الوحيدة التي سنرسلها بخصوصه. وبهذا انتهى التنبيه. |
| messages: Email.backInStock.manage | You can see and cancel your alerts under Notifications in your account: | يمكنك عرض تنبيهاتك وإلغاءها من الإشعارات في حسابك: |
| messages: Email.accountDeleted.subject | Your account was deleted | تم حذف حسابك |
| messages: Email.accountDeleted.heading | Your account was deleted | تم حذف حسابك |
| messages: Email.accountDeleted.body | Your profile, saved addresses, wishlist, stock alerts and reviews have been removed. | تمت إزالة ملفك الشخصي وعناوينك المحفوظة وقائمة المفضلة وتنبيهات التوفر وتقييماتك. |
| messages: Email.accountDeleted.kept | Records of past orders are kept for accounting, including the delivery details you gave for them. | نحتفظ بسجلات الطلبات السابقة للأغراض المحاسبية، وتشمل بيانات التوصيل التي قدمتها لها. |
| messages: Email.accountDeleted.notYou | If you did not do this, contact us as soon as you can. | إذا لم تقم بذلك، تواصل معنا في أقرب وقت. |
| messages: Email.returnUpdate.requested.subject | Return {number} received for order {order} | استلمنا طلب الإرجاع {number} للطلب {order} |
| messages: Email.returnUpdate.requested.heading | We have your return request | وصلنا طلب الإرجاع |
| messages: Email.returnUpdate.requested.body | We’re checking return {number} for order {order}. Don’t send anything yet. | نراجع طلب الإرجاع {number} للطلب {order}. لا ترسل شيئًا الآن. |
| messages: Email.returnUpdate.approved.subject | Return {number} approved | تمت الموافقة على طلب الإرجاع {number} |
| messages: Email.returnUpdate.approved.heading | Your return is approved | تمت الموافقة على الإرجاع |
| messages: Email.returnUpdate.approved.body | Return {number} for order {order} is approved. We pay the return shipping and will arrange it with you. | تمت الموافقة على طلب الإرجاع {number} للطلب {order}. ندفع شحن الإرجاع وسننسقه معك. |
| messages: Email.returnUpdate.rejected.subject | About your return {number} | بخصوص طلب الإرجاع {number} |
| messages: Email.returnUpdate.rejected.heading | We couldn’t accept your return | تعذر قبول الإرجاع |
| messages: Email.returnUpdate.rejected.body | We couldn’t accept return {number} for order {order}. | تعذر قبول طلب الإرجاع {number} للطلب {order}. |
| messages: Email.returnUpdate.received.subject | We received return {number} | استلمنا منتجات الإرجاع {number} |
| messages: Email.returnUpdate.received.heading | Your items arrived | وصلت المنتجات |
| messages: Email.returnUpdate.received.body | The items of return {number} for order {order} have arrived. Your refund comes next. | وصلتنا منتجات طلب الإرجاع {number} للطلب {order}. الخطوة التالية رد المبلغ. |
| messages: Email.returnUpdate.note | From us: {note} | من المتجر: {note} |
| messages: Email.returnUpdate.button | View your order | عرض طلبك |
| messages: Email.returnUpdate.fallback | If the button doesn't work, copy this link into your browser: | إذا لم يعمل الزر، انسخ هذا الرابط في متصفحك: |
| messages: Email.refundSent.subject | Your refund for order {order} is on its way | أرسلنا المبلغ المسترد للطلب {order} |
| messages: Email.refundSent.heading | We sent your refund | أرسلنا المبلغ المسترد |
| messages: Email.refundSent.body | This refund is for order {order}. | هذا المبلغ المسترد للطلب {order}. |
| messages: Email.refundSent.amount | Amount | المبلغ |
| messages: Email.refundSent.method | Method | الطريقة |
| messages: Email.refundSent.reference | Reference | المرجع |
| messages: Email.refundSent.methods.CARD_REVERSAL | Card refund | رد إلى البطاقة |
| messages: Email.refundSent.methods.BANK_TRANSFER | Bank transfer | تحويل بنكي |
| messages: Email.refundSent.methods.MOBILE_WALLET | Mobile wallet | محفظة إلكترونية |
| messages: Email.refundSent.methods.CASH | Cash | نقدًا |
| messages: Email.refundSent.timing | Your bank or wallet may take a few more days to show it. | قد يستغرق ظهوره في بنكك أو محفظتك عدة أيام. |
| messages: Email.refundSent.button | View your order | عرض طلبك |
| messages: Email.refundSent.fallback | If the button doesn't work, copy this link into your browser: | إذا لم يعمل الزر، انسخ هذا الرابط في متصفحك: |
| messages: Email.orderShipped.subject | Your {brand} order {number} is on its way | طلبك {number} من {brand} في الطريق إليك |
| messages: Email.orderShipped.heading | Your order is on its way | طلبك في الطريق إليك |
| messages: Email.orderShipped.body | Order {number} has left our store. | خرج الطلب {number} من متجرنا. |
| messages: Email.orderShipped.eta | It should reach you in {min} to {max} working days. | من المتوقع أن يصلك خلال {min} إلى {max} أيام عمل. |
| messages: Email.orderShipped.etaSame | It should reach you within {max} working days. | من المتوقع أن يصلك خلال {max} أيام عمل. |
| messages: Email.orderShipped.carrier | Courier | شركة الشحن |
| messages: Email.orderShipped.tracking | Tracking number | رقم التتبع |
| messages: Email.orderShipped.button | Follow your order | تابع طلبك |
| messages: Email.orderShipped.fallback | If the button doesn't work, copy this link into your browser: | إذا لم يعمل الزر، انسخ هذا الرابط إلى متصفحك: |
| messages: Email.contactReceived.subject | We got your message ({number}) | وصلتنا رسالتك ({number}) |
| messages: Email.contactReceived.heading | Thanks for writing to us | شكرًا لتواصلك معنا |
| messages: Email.contactReceived.body | Hello {name}, your message is number {number}. We usually answer within one working day. | مرحبًا {name}، رقم رسالتك هو {number}. نرد عادةً خلال يوم عمل واحد. |
| messages: Email.contactReceived.reply | We'll reply to this email address. | سنرد على عنوان البريد هذا. |
| messages: Email.contactNotify.subject | New message {number}: {topic} | رسالة جديدة {number}: {topic} |
| messages: Email.contactNotify.heading | A customer wrote to us | رسالة من أحد العملاء |
| messages: Email.contactNotify.from | From | من |
| messages: Email.contactNotify.email | Email | البريد الإلكتروني |
| messages: Email.contactNotify.button | Open the message | افتح الرسالة |
| messages: Email.newsletterConfirm.subject | Confirm your {brand} newsletter | أكّد اشتراكك في نشرة {brand} |
| messages: Email.newsletterConfirm.heading | One more step | خطوة أخيرة |
| messages: Email.newsletterConfirm.body | Press the button to start getting news and offers from {brand}. Every email has a link to stop. | اضغط الزر لتبدأ في استلام الأخبار والعروض من {brand}. في كل رسالة رابط لإيقافها. |
| messages: Email.newsletterConfirm.button | Confirm my subscription | تأكيد الاشتراك |
| messages: Email.newsletterConfirm.fallback | If the button doesn't work, copy this link into your browser: | إذا لم يعمل الزر، انسخ هذا الرابط إلى متصفحك: |
| messages: Email.newsletterConfirm.ignore | Didn't ask for this? Ignore this email and you won't hear from us. | لم تطلب ذلك؟ تجاهل هذه الرسالة ولن نراسلك. |
| messages: Email.legalNotice.subject | We're updating our {document} | سنحدّث {document} |
| messages: Email.legalNotice.heading | An update you should know about | تحديث يهمك |
| messages: Email.legalNotice.body | Our {document} will change on {date}. | سيتغير نص {document} في {date}. |
| messages: Email.legalNotice.next | We'll ask you to accept the new version the next time you order or change your account after that date. | سنطلب منك الموافقة على النسخة الجديدة عند أول طلب أو تعديل في حسابك بعد هذا التاريخ. |
| messages: Email.legalNotice.button | Read the new version | اقرأ النسخة الجديدة |
| messages: Email.legalNotice.fallback | If the button doesn't work, copy this link into your browser: | إذا لم يعمل الزر، انسخ هذا الرابط إلى متصفحك: |
| messages: Email.legalNotice.documents.TERMS | Terms and Conditions | الشروط والأحكام |
| messages: Email.legalNotice.documents.PRIVACY | Privacy Policy | سياسة الخصوصية |
| messages: Email.legalNotice.documents.COOKIES | Cookie Policy | سياسة ملفات الارتباط |
| messages: Email.legalNotice.documents.RETURNS | Return and Refund Policy | سياسة الإرجاع والاسترداد |
| messages: Email.legalNotice.documents.SHIPPING | Shipping and Delivery Policy | سياسة الشحن والتوصيل |
| messages: Email.legalNotice.documents.WARRANTY | Warranty Policy | سياسة الضمان |
| messages: Email.lowStock.subject | {count} products are running low | {count} منتجات أوشكت على النفاد |
| messages: Email.lowStock.heading | Running low | أوشكت على النفاد |
| messages: Email.lowStock.button | Open the stock list | افتح قائمة المخزون |
| messages: Email.transferWaiting.subject | Send your transfer for {brand} order {number} | أرسل تحويلك لطلب {brand} رقم {number} |
| messages: Email.transferWaiting.heading | One step is left | تبقّت خطوة واحدة |
| messages: Email.transferWaiting.intro | We received order {number}. Send {amount} to finish it, and write the order number with the transfer. | استلمنا الطلب رقم {number}. حوّل {amount} لإتمامه، واكتب رقم الطلب مع التحويل. |
| messages: Email.transferWaiting.until | We keep your items until {date}. | نحتفظ بمنتجاتك حتى {date}. |
| messages: Email.transferWaiting.button | View your order | عرض طلبك |
| messages: Email.transferWaiting.fallback | If the button doesn't work, copy this link into your browser: | إذا لم يعمل الزر، انسخ هذا الرابط إلى متصفحك: |
| messages: Email.codesReady.subject | Your codes for {brand} order {number} are here | أكواد طلبك رقم {number} من {brand} وصلت |
| messages: Email.codesReady.heading | Your codes are in your order | أكوادك في صفحة طلبك |
| messages: Email.codesReady.intro | Order {number} is paid. For your safety the codes are not in this email: sign in and open your order. | تم دفع الطلب رقم {number}. حفاظًا على أمانك، الأكواد ليست في هذا البريد: سجّل الدخول وافتح طلبك. |
| messages: Email.codesReady.line | {title} × {quantity} | {title} × {quantity} |
| messages: Email.codesReady.total | Total paid | إجمالي المدفوع |
| messages: Email.codesReady.video | Before you show a code, start recording your whole screen and keep going until it is redeemed. Any claim about a code needs that recording. | قبل عرض أي كود، ابدأ تسجيل شاشتك كاملة واستمر حتى ينتهي استخدامه. أي مطالبة تخص كودًا تحتاج إلى هذا التسجيل. |
| messages: Email.codesReady.button | Open my codes | افتح أكوادي |
| messages: Email.codesReady.fallback | If the button doesn't work, copy this link into your browser: | إذا لم يعمل الزر، انسخ هذا الرابط إلى متصفحك: |
| messages: Email.codesReady.warning | We never ask for your codes. Do not send them to anyone. | لن نطلب منك أكوادك أبدًا. لا ترسلها إلى أي شخص. |
| messages: Email.codesChecking.subject | We are checking your {brand} order {number} | نراجع طلبك رقم {number} من {brand} |
| messages: Email.codesChecking.heading | We received your payment | استلمنا دفعتك |
| messages: Email.codesChecking.body | We look at larger gift card orders before we open the codes. Yours are kept for you, and we email you as soon as they are in your order. | نراجع طلبات بطاقات الهدايا الكبيرة قبل فتح الأكواد. أكوادك محجوزة لك، وسنرسل إليك بريدًا فور ظهورها في طلبك. |
| messages: Email.codesChecking.button | View your order | عرض طلبك |
| messages: Email.codesChecking.fallback | If the button doesn't work, copy this link into your browser: | إذا لم يعمل الزر، انسخ هذا الرابط إلى متصفحك: |
| messages: Email.codeProblem.intro | Report {number}: {product}, order {order}. | البلاغ {number}: {product}، الطلب {order}. |
| messages: Email.codeProblem.received.subject | We received your report {number} | استلمنا بلاغك رقم {number} |
| messages: Email.codeProblem.received.heading | We are looking at your code | نراجع الكود الخاص بك |
| messages: Email.codeProblem.received.body | We watch your recording and answer by email. | سنشاهد التسجيل ونرد عليك بالبريد. |
| messages: Email.codeProblem.received_no_video.subject | Report {number}: send us your recording | البلاغ {number}: أرسل إلينا التسجيل |
| messages: Email.codeProblem.received_no_video.heading | We need your recording | نحتاج إلى التسجيل |
| messages: Email.codeProblem.received_no_video.body | To continue we need the recording of your screen, from before you opened the code to the result. | لنكمل نحتاج إلى تسجيل شاشتك، من قبل فتح الكود حتى ظهور النتيجة. |
| messages: Email.codeProblem.waiting.subject | Report {number}: send us your recording | البلاغ {number}: أرسل إلينا التسجيل |
| messages: Email.codeProblem.waiting.heading | We need your recording | نحتاج إلى التسجيل |
| messages: Email.codeProblem.waiting.body | To continue we need the recording of your screen, from before you opened the code to the result. | لنكمل نحتاج إلى تسجيل شاشتك، من قبل فتح الكود حتى ظهور النتيجة. |
| messages: Email.codeProblem.replaced.subject | Report {number}: your new code is here | البلاغ {number}: كودك الجديد وصل |
| messages: Email.codeProblem.replaced.heading | You have a new code | لديك كود جديد |
| messages: Email.codeProblem.replaced.body | We replaced the code. The new one is in your order. Record your screen again before you open it. | استبدلنا الكود، وستجد الجديد في طلبك. سجّل شاشتك من جديد قبل فتحه. |
| messages: Email.codeProblem.refunded.subject | Report {number}: your refund | البلاغ {number}: استرداد المبلغ |
| messages: Email.codeProblem.refunded.heading | You get your money back | سنعيد إليك المبلغ |
| messages: Email.codeProblem.refunded.body | We send back {amount} within {days} days and email you when it is done. | سنعيد {amount} خلال {days} أيام، ونرسل إليك بريدًا عند إتمام ذلك. |
| messages: Email.codeProblem.rejected.subject | Report {number}: our answer | البلاغ {number}: ردّنا |
| messages: Email.codeProblem.rejected.heading | We could not accept this claim | لم نتمكن من قبول هذه المطالبة |
| messages: Email.codeProblem.rejected.body | We looked at your report and could not confirm the problem. | راجعنا بلاغك ولم نتمكن من تأكيد المشكلة. |
| messages: Email.codeProblem.mail | Send the video, or a link to it, to {mailbox} with “Report {number}” in the subject. | أرسل الفيديو أو رابطه إلى {mailbox} واكتب «البلاغ {number}» في العنوان. |
| messages: Email.codeProblem.note | Our answer: {note} | ردّنا: {note} |
| messages: Email.codeProblem.button | View your order | عرض طلبك |
| messages: Email.codeProblem.fallback | If the button doesn't work, copy this link into your browser: | إذا لم يعمل الزر، انسخ هذا الرابط إلى متصفحك: |
| messages: Email.codeProblemNotify.subject | Code problem {number}: {product} | مشكلة في كود {number}: {product} |
| messages: Email.codeProblemNotify.heading | A customer reports a code | عميل يبلغ عن كود |
| messages: Email.codeProblemNotify.order | Order | الطلب |
| messages: Email.codeProblemNotify.from | From | من |
| messages: Email.codeProblemNotify.email | Email | البريد الإلكتروني |
| messages: Email.codeProblemNotify.product | Gift card | البطاقة |
| messages: Email.codeProblemNotify.reason | Problem | المشكلة |
| messages: Email.codeProblemNotify.video | Recording | التسجيل |
| messages: Email.codeProblemNotify.noVideo | Not sent yet | لم يُرسل بعد |
| messages: Email.codeProblemNotify.button | Open the report | افتح البلاغ |
| messages: Email.codeProblemNotify.reasons.ALREADY_USED | It was already used | مستخدم من قبل |
| messages: Email.codeProblemNotify.reasons.INVALID | It is not valid | غير صالح |
| messages: Email.codeProblemNotify.reasons.WRONG_REGION | It is for another region | يخص منطقة أخرى |
| messages: Email.codeProblemNotify.reasons.WRONG_VALUE | The amount is wrong | القيمة غير صحيحة |
| messages: Email.codeProblemNotify.reasons.OTHER | Something else | سبب آخر |
| messages: Email.attackNotify.signups.subject | Unusual number of sign-ups | عدد غير معتاد من التسجيلات |
| messages: Email.attackNotify.signups.heading | Sign-ups reached the hourly limit | وصلت التسجيلات إلى حد الساعة |
| messages: Email.attackNotify.signups.body | More people than usual tried to sign up or asked for an email. New sign-ups wait for now; your customers can still sign in, order and get their emails. | حاول عدد أكبر من المعتاد التسجيل أو طلب رسالة. التسجيلات الجديدة متوقفة مؤقتًا، ولا يزال عملاؤك قادرين على الدخول والطلب واستلام رسائلهم. |
| messages: Email.attackNotify.signups.button | Open settings | افتح الإعدادات |
| messages: Email.attackNotify.signups.todo | If these are robots, turn on “Under attack” in Settings. If it is a busy day, the limit follows your email plan (EMAIL_DAILY_LIMIT); a larger plan raises it. | إذا كانت روبوتات، فعّل «تحت الهجوم» من الإعدادات. وإذا كان يومًا مزدحمًا، فالحد يتبع خطة البريد (EMAIL_DAILY_LIMIT)، وخطة أكبر ترفعه. |
| messages: Email.attackNotify.orders.subject | Unusual number of unpaid orders | عدد غير معتاد من الطلبات غير المدفوعة |
| messages: Email.attackNotify.orders.heading | Unpaid orders from new customers reached the hourly limit | وصلت الطلبات غير المدفوعة من العملاء الجدد إلى حد الساعة |
| messages: Email.attackNotify.orders.body | No more are taken for now. Card payment still works, and so do orders of customers who have bought before. | لا يُقبل المزيد حاليًا. يعمل الدفع بالبطاقة كالمعتاد، وكذلك طلبات العملاء الذين اشتروا من قبل. |
| messages: Email.attackNotify.orders.button | Check the orders | راجع الطلبات |
| messages: Email.attackNotify.orders.todo | If these are robots, turn on “Under attack” in Settings, then select and cancel the fake orders together. If it is a busy day, raise the limits there. | إذا كانت روبوتات، فعّل «تحت الهجوم» من الإعدادات، ثم حدّد الطلبات الوهمية وألغها معًا. وإذا كان يومًا مزدحمًا، ارفع الحدود من هناك. |
| messages: Auth.login.title | Sign in | تسجيل الدخول |
| messages: Auth.login.metaDescription | Sign in to your {brand} account. | سجّل الدخول إلى حسابك في {brand}. |
| messages: Auth.login.intro | Welcome back. Sign in to see your orders and saved items. | مرحبًا بعودتك. سجّل الدخول لمتابعة طلباتك وعناصرك المحفوظة. |
| messages: Auth.login.submit | Sign in | تسجيل الدخول |
| messages: Auth.login.submitting | Signing in… | جارٍ تسجيل الدخول… |
| messages: Auth.login.forgot | Forgot your password? | نسيت كلمة المرور؟ |
| messages: Auth.login.noAccount | New here? | جديد هنا؟ |
| messages: Auth.login.registerLink | Create an account | أنشئ حسابًا |
| messages: Auth.login.resetDone | Your password was changed. Sign in with your new password. | تم تغيير كلمة المرور. سجّل الدخول بكلمة المرور الجديدة. |
| messages: Auth.login.accountDeleted | Your account has been deleted. | تم حذف حسابك. |
| messages: Auth.register.title | Create your account | أنشئ حسابك |
| messages: Auth.register.metaDescription | Create a {brand} account to order, track deliveries and save items. | أنشئ حسابًا في {brand} لتطلب وتتابع الشحنات وتحفظ المنتجات. |
| messages: Auth.register.intro | It takes a minute. We'll email you a 6-digit code to confirm your address. | يستغرق دقيقة. سنرسل إليك رمزًا من 6 أرقام لتأكيد بريدك. |
| messages: Auth.register.submit | Create account | إنشاء الحساب |
| messages: Auth.register.submitting | Creating account… | جارٍ إنشاء الحساب… |
| messages: Auth.register.haveAccount | Already have an account? | لديك حساب بالفعل؟ |
| messages: Auth.register.loginLink | Sign in | تسجيل الدخول |
| messages: Auth.register.termsPrefix | I have read and accept the | قرأت وأوافق على |
| messages: Auth.register.termsLink | Terms & Conditions | الشروط والأحكام |
| messages: Auth.register.and | and the | و |
| messages: Auth.register.privacyLink | Privacy Policy | سياسة الخصوصية |
| messages: Auth.register.marketing | Send me news and offers by email (optional) | أرسلوا لي الأخبار والعروض بالبريد (اختياري) |
| messages: Auth.register.optional | optional | اختياري |
| messages: Auth.verify.title | Check your email | تحقق من بريدك الإلكتروني |
| messages: Auth.verify.metaDescription | Enter the 6-digit code we emailed you. | أدخل الرمز المكوّن من 6 أرقام الذي أرسلناه إليك. |
| messages: Auth.verify.intro | If {email} is new here, we've sent it a 6-digit code. It is valid for {minutes} minutes. If you already have an account with this address, we've emailed you instead. | إذا كان {email} جديدًا لدينا، فقد أرسلنا إليه رمزًا من 6 أرقام. صالح لمدة {minutes} دقائق. وإذا كان لديك حساب بهذا البريد بالفعل، فقد راسلناك بدلًا من ذلك. |
| messages: Auth.verify.codeLabel | 6-digit code | الرمز المكوّن من 6 أرقام |
| messages: Auth.verify.submit | Verify email | تأكيد البريد |
| messages: Auth.verify.submitting | Verifying… | جارٍ التحقق… |
| messages: Auth.verify.resend | Send a new code | أرسل رمزًا جديدًا |
| messages: Auth.verify.resent | If that address needs a code, a new one is on its way. | إذا كان هذا البريد يحتاج إلى رمز، فسيصله رمز جديد. |
| messages: Auth.verify.wrongEmail | Use a different email | استخدم بريدًا آخر |
| messages: Auth.verify.signIn | Already have an account? Sign in | لديك حساب بالفعل؟ سجّل الدخول |
| messages: Auth.verify.forgot | Forgot your password? | نسيت كلمة المرور؟ |
| messages: Auth.verify.expired | This verification has expired. Sign in to get a new code, or create your account again. | انتهت صلاحية هذا التحقق. سجّل الدخول للحصول على رمز جديد، أو أنشئ حسابك من جديد. |
| messages: Auth.verify.codeHint | Digits only. You can paste the code from your email. | أرقام فقط. يمكنك لصق الرمز من بريدك. |
| messages: Auth.account.title | My account | حسابي |
| messages: Auth.account.metaDescription | Your account. | حسابك. |
| messages: Auth.account.hello | Hello, {name} | مرحبًا، {name} |
| messages: Auth.account.email | Email | البريد الإلكتروني |
| messages: Auth.account.phone | Mobile | الموبايل |
| messages: Auth.account.logout | Sign out | تسجيل الخروج |
| messages: Auth.account.loggingOut | Signing out… | جارٍ تسجيل الخروج… |
| messages: Auth.account.logoutFailed | Couldn't sign out. Try again. | تعذّر تسجيل الخروج. حاول مرة أخرى. |
| messages: Auth.fields.firstName | First name | الاسم الأول |
| messages: Auth.fields.lastName | Last name | اسم العائلة |
| messages: Auth.fields.email | Email | البريد الإلكتروني |
| messages: Auth.fields.phone | Mobile number | رقم الموبايل |
| messages: Auth.fields.phoneHint | Egyptian mobile, e.g. 010 1234 5678 | رقم موبايل مصري، مثل 010 1234 5678 |
| messages: Auth.fields.password | Password | كلمة المرور |
| messages: Auth.fields.passwordHint | At least 12 characters. You can use any language. A few random words work well. | 12 حرفًا على الأقل. يمكنك استخدام أي لغة. عدة كلمات عشوائية خيار جيد. |
| messages: Auth.fields.dateOfBirth | Date of birth (optional) | تاريخ الميلاد (اختياري) |
| messages: Auth.fields.gender | Gender (optional) | النوع (اختياري) |
| messages: Auth.fields.genderNone | Prefer not to say | أفضّل عدم الذكر |
| messages: Auth.fields.genderMale | Male | ذكر |
| messages: Auth.fields.genderFemale | Female | أنثى |
| messages: Auth.fields.showPassword | Show password | إظهار كلمة المرور |
| messages: Auth.fields.hidePassword | Hide password | إخفاء كلمة المرور |
| messages: Auth.fields.phonePlaceholder | 01012345678 | 01012345678 |
| messages: Auth.strength.label | Strength | القوة |
| messages: Auth.strength.score0 | Very weak | ضعيفة جدًا |
| messages: Auth.strength.score1 | Weak | ضعيفة |
| messages: Auth.strength.score2 | Fair | متوسطة |
| messages: Auth.strength.score3 | Good | جيدة |
| messages: Auth.strength.score4 | Strong | قوية |
| messages: Auth.errors.generic | Something went wrong. Please try again. | حدث خطأ ما. حاول مرة أخرى. |
| messages: Auth.errors.required | This field is required. | هذا الحقل مطلوب. |
| messages: Auth.errors.invalid_email | Enter a valid email address. | أدخل بريدًا إلكترونيًا صحيحًا. |
| messages: Auth.errors.invalid_phone | Enter an Egyptian mobile number like 01012345678 | أدخل رقم موبايل مصريًا مثل 01012345678 |
| messages: Auth.errors.invalid_name | Use letters only (spaces, hyphens and apostrophes are fine). | استخدم الحروف فقط (المسافات والشرطات والفواصل العليا مقبولة). |
| messages: Auth.errors.too_long | This is too long. | النص طويل جدًا. |
| messages: Auth.errors.invalid_dob | Enter a valid date in the format YYYY-MM-DD. | أدخل تاريخًا صحيحًا بصيغة YYYY-MM-DD. |
| messages: Auth.errors.too_young | You must be at least 16 to create an account. | يجب ألا يقل عمرك عن 16 عامًا لإنشاء حساب. |
| messages: Auth.errors.invalid_gender | Choose one of the options. | اختر أحد الخيارات. |
| messages: Auth.errors.must_accept | You need to accept to continue. | يجب الموافقة للمتابعة. |
| messages: Auth.errors.too_short | Use at least 12 characters. | استخدم 12 حرفًا على الأقل. |
| messages: Auth.errors.contains_null | This password contains characters that are not allowed. | تحتوي كلمة المرور هذه على أحرف غير مسموح بها. |
| messages: Auth.errors.breached | This password appears in known data breaches. Choose a different one. | ظهرت كلمة المرور هذه في تسريبات بيانات معروفة. اختر كلمة أخرى. |
| messages: Auth.errors.invalid_credentials | Incorrect email or password. | البريد الإلكتروني أو كلمة المرور غير صحيحة. |
| messages: Auth.errors.locked | Too many failed attempts. Try again in {minutes} min. | محاولات فاشلة كثيرة. حاول مرة أخرى بعد {minutes} دقيقة. |
| messages: Auth.errors.rate_limited | Too many attempts. Try again in {minutes} min. | محاولات كثيرة. حاول مرة أخرى بعد {minutes} دقيقة. |
| messages: Auth.errors.unavailable | The service is temporarily unavailable. Try again shortly. | الخدمة غير متاحة مؤقتًا. حاول بعد قليل. |
| messages: Auth.errors.invalid_code | That code isn't right. Check it and try again. | هذا الرمز غير صحيح. تحقق منه وحاول مرة أخرى. |
| messages: Auth.errors.expired_code | That code has expired. Request a new one. | انتهت صلاحية هذا الرمز. اطلب رمزًا جديدًا. |
| messages: Auth.errors.too_many_attempts | Too many wrong codes. Request a new one. | رموز خاطئة كثيرة. اطلب رمزًا جديدًا. |
| messages: Auth.errors.invalid_token | This link is invalid or has expired. Request a new one. | هذا الرابط غير صالح أو منتهي. اطلب رابطًا جديدًا. |
| messages: Auth.errors.verification_expired | This verification has expired. Sign in to get a new code, or register again. | انتهت صلاحية هذا التحقق. سجّل الدخول للحصول على رمز جديد، أو سجّل من جديد. |
| messages: Auth.errors.wrong_current_password | That isn't your current password. | هذه ليست كلمة مرورك الحالية. |
| messages: Auth.errors.same_password | Choose a password that is different from your current one. | اختر كلمة مرور مختلفة عن كلمة مرورك الحالية. |
| messages: Auth.errors.invalid_session | That device could not be found. | تعذّر العثور على ذلك الجهاز. |
| messages: Auth.errors.current_session | Use Sign out to sign out of this device. | استخدم «تسجيل الخروج» للخروج من هذا الجهاز. |
| messages: Auth.errors.try_again | Your password changed while this was happening. Please try again. | تغيّرت كلمة المرور أثناء ذلك. حاول مرة أخرى. |
| messages: Auth.errors.same_email | That is already your email address. | هذا هو بريدك الإلكتروني الحالي بالفعل. |
| messages: Auth.errors.no_email_change | There's no email change in progress. Start again. | لا يوجد تغيير بريد قيد التنفيذ. ابدأ من جديد. |
| messages: Auth.errors.email_unavailable | That address can't be used. Start again with a different address. | لا يمكن استخدام هذا العنوان. ابدأ من جديد بعنوان آخر. |
| messages: Auth.errors.address_unavailable | The previous address can't be restored automatically. Contact support so we can help you. | لا يمكن استعادة العنوان السابق تلقائيًا. تواصل مع الدعم لنساعدك. |
| messages: Auth.errors.invalid_governorate | Choose a governorate from the list. | اختر محافظة من القائمة. |
| messages: Auth.errors.invalid_text | This contains characters that are not allowed. | يحتوي هذا الحقل على رموز غير مسموح بها. |
| messages: Auth.errors.address_limit | You have reached the limit of saved addresses. Delete one first. | وصلت إلى الحد الأقصى للعناوين المحفوظة. احذف عنوانًا أولًا. |
| messages: Auth.errors.address_not_found | That address could not be found. It may have been deleted. | تعذّر العثور على هذا العنوان. ربما تم حذفه. |
| messages: Auth.errors.invalid_address | That address could not be found. | تعذّر العثور على هذا العنوان. |
| messages: Auth.errors.deletion_blocked | Your account can’t be deleted yet. Reload the page to see why. | لا يمكن حذف حسابك الآن. أعد تحميل الصفحة لمعرفة السبب. |
| messages: Auth.errors.busy | Too many people are signing up right now. Please try again in {minutes} min. | يسجّل عدد كبير من الأشخاص الآن. حاول مرة أخرى بعد {minutes} دقيقة. |
| messages: Auth.errors.bot_check | We couldn’t confirm that you’re a person. Wait a moment and try again. | لم نتمكن من التأكد من أنك إنسان. انتظر لحظة ثم حاول مرة أخرى. |
| messages: Auth.forgot.title | Reset your password | إعادة تعيين كلمة المرور |
| messages: Auth.forgot.metaDescription | Request a link to reset your password. | اطلب رابطًا لإعادة تعيين كلمة المرور. |
| messages: Auth.forgot.intro | Enter your email and we'll send a link to choose a new password, if an account exists. | أدخل بريدك الإلكتروني وسنرسل رابطًا لاختيار كلمة مرور جديدة، إذا كان الحساب موجودًا. |
| messages: Auth.forgot.submit | Send reset link | إرسال رابط إعادة التعيين |
| messages: Auth.forgot.submitting | Sending… | جارٍ الإرسال… |
| messages: Auth.forgot.sent | If an account exists for that address, a reset link is on its way. It is valid for {minutes} minutes. | إذا كان هناك حساب بهذا البريد، فالرابط في طريقه إليك. صالح لمدة {minutes} دقيقة. |
| messages: Auth.forgot.back | Back to sign in | العودة إلى تسجيل الدخول |
| messages: Auth.reset.title | Choose a new password | اختر كلمة مرور جديدة |
| messages: Auth.reset.metaDescription | Choose a new password for your account. | اختر كلمة مرور جديدة لحسابك. |
| messages: Auth.reset.intro | Pick a new password. Signing in elsewhere will be ended for your safety. | اختر كلمة مرور جديدة. سيتم إنهاء الجلسات الأخرى حفاظًا على أمانك. |
| messages: Auth.reset.newPassword | New password | كلمة المرور الجديدة |
| messages: Auth.reset.submit | Save new password | حفظ كلمة المرور |
| messages: Auth.reset.submitting | Saving… | جارٍ الحفظ… |
| messages: Auth.reset.missingToken | This reset link is incomplete. Open the link from your email again, or request a new one. | رابط إعادة التعيين غير مكتمل. افتح الرابط من بريدك مرة أخرى، أو اطلب رابطًا جديدًا. |
| messages: Auth.reset.requestNew | Request a new link | اطلب رابطًا جديدًا |
| messages: Auth.reset.done | Your password was changed. Sign in with your new password. | تم تغيير كلمة المرور. سجّل الدخول بكلمة المرور الجديدة. |
| messages: Account.nav.label | Account sections | أقسام الحساب |
| messages: Account.nav.overview | Overview | نظرة عامة |
| messages: Account.nav.orders | Orders | الطلبات |
| messages: Account.nav.wishlist | Wishlist | المفضلة |
| messages: Account.nav.profile | Profile | الملف الشخصي |
| messages: Account.nav.security | Security | الأمان |
| messages: Account.nav.addresses | Addresses | العناوين |
| messages: Account.nav.reviews | Reviews | تقييماتي |
| messages: Account.nav.notifications | Notifications | الإشعارات |
| messages: Account.nav.data | Your data | بياناتك |
| messages: Account.orders.title | My orders | طلباتي |
| messages: Account.orders.metaDescription | See your orders and where each one is. | اطّلع على طلباتك وعلى مكان كل طلب. |
| messages: Account.orders.intro | Everything you've ordered, newest first. | كل ما طلبته، من الأحدث إلى الأقدم. |
| messages: Account.orders.listLabel | Your orders | طلباتك |
| messages: Account.orders.empty | You haven't placed an order yet. | لم تُجرِ أي طلب بعد. |
| messages: Account.orders.emptyHint | When you do, it will show up here. | عندما تفعل ذلك سيظهر هنا. |
| messages: Account.orders.startShopping | Start shopping | ابدأ التسوق |
| messages: Account.orders.orderLabel | Order {number} | الطلب {number} |
| messages: Account.orders.placedOn | Placed on {date} | تاريخ الطلب {date} |
| messages: Account.orders.units | {count, plural, one {# item} other {# items}} | {count, plural, one {منتج واحد} two {منتجان} few {# منتجات} many {# منتجًا} other {# منتج}} |
| messages: Account.orders.otherLines | and {count, plural, one {# other product} other {# other products}} | و{count, plural, one {منتج آخر} two {منتجان آخران} few {# منتجات أخرى} many {# منتجًا آخر} other {# منتج آخر}} |
| messages: Account.orders.total | Total | الإجمالي |
| messages: Account.orders.paymentCod | Cash on Delivery | الدفع عند الاستلام |
| messages: Account.orders.count | {total, plural, one {# order} other {# orders}} | {total, plural, one {طلب واحد} two {طلبان} few {# طلبات} many {# طلبًا} other {# طلب}} |
| messages: Account.orders.status.PENDING | Received | تم الاستلام |
| messages: Account.orders.status.CONFIRMED | Confirmed | تم التأكيد |
| messages: Account.orders.status.PACKED | Packed | تم التجهيز |
| messages: Account.orders.status.SHIPPED | Shipped | تم الشحن |
| messages: Account.orders.status.DELIVERED | Delivered | تم التسليم |
| messages: Account.orders.status.CANCELLED | Cancelled | ملغي |
| messages: Account.orders.status.RETURNED | Returned | تم الإرجاع |
| messages: Account.orders.status.AWAITING_PAYMENT | Waiting for payment | بانتظار الدفع |
| messages: Account.orders.paymentCard | Card | بطاقة |
| messages: Account.orderDetail.title | Order details | تفاصيل الطلب |
| messages: Account.orderDetail.metaDescription | Items, delivery details and progress of your order. | منتجات طلبك وتفاصيل التوصيل وتقدّم الطلب. |
| messages: Account.orderDetail.heading | Order {number} | الطلب {number} |
| messages: Account.orderDetail.back | All orders | كل الطلبات |
| messages: Account.orderDetail.placedOn | Placed on {date} | تاريخ الطلب {date} |
| messages: Account.orderDetail.cancelledOn | Cancelled on {date} | تاريخ الإلغاء {date} |
| messages: Account.orderDetail.timelineTitle | Order progress | تقدّم الطلب |
| messages: Account.orderDetail.stepDone | Completed | مكتمل |
| messages: Account.orderDetail.stepCurrent | Current step | الخطوة الحالية |
| messages: Account.orderDetail.stepUpcoming | Not reached yet | لم تتحقق بعد |
| messages: Account.orderDetail.stepStopped | Final status | الحالة النهائية |
| messages: Account.orderDetail.trackingCarrier | Carrier | شركة الشحن |
| messages: Account.orderDetail.trackingNumber | Tracking number | رقم التتبع |
| messages: Account.orderDetail.itemsTitle | Items | المنتجات |
| messages: Account.orderDetail.sku | SKU {sku} | رمز المنتج {sku} |
| messages: Account.orderDetail.each | {price} each | {price} للقطعة |
| messages: Account.orderDetail.includes | Includes | يتضمن |
| messages: Account.orderDetail.paid | Paid | تم الدفع |
| messages: Account.orderDetail.cancel.button | Cancel order | إلغاء الطلب |
| messages: Account.orderDetail.cancel.question | Cancel this order? | هل تريد إلغاء هذا الطلب؟ |
| messages: Account.orderDetail.cancel.explain | The items go back in stock and any promo code use is returned. This can't be undone. | ستعود المنتجات إلى المخزون ويُعاد استخدام رمز الخصم إن وُجد. لا يمكن التراجع عن ذلك. |
| messages: Account.orderDetail.cancel.keep | Keep my order | الاحتفاظ بطلبي |
| messages: Account.orderDetail.cancel.confirm | Yes, cancel order | نعم، ألغِ الطلب |
| messages: Account.orderDetail.cancel.working | Cancelling… | جارٍ الإلغاء… |
| messages: Account.orderDetail.cancel.lockedHint | We've already started preparing this order, so it can't be cancelled here. Contact us if you need to change it. | بدأنا بالفعل في تجهيز هذا الطلب، لذلك لا يمكن إلغاؤه من هنا. تواصل معنا إذا أردت تغييره. |
| messages: Account.orderDetail.cancel.cancelled | Your order was cancelled. | تم إلغاء طلبك. |
| messages: Account.orderDetail.cancel.alreadyCancelled | This order was already cancelled. | تم إلغاء هذا الطلب من قبل. |
| messages: Account.orderDetail.cancel.notCancellable | We've already started on this order, so it can't be cancelled here. Contact us if you need to change it. | بدأنا بالفعل في معالجة هذا الطلب، لذلك لا يمكن إلغاؤه من هنا. تواصل معنا إذا أردت تغييره. |
| messages: Account.orderDetail.cancel.rateLimited | Too many attempts. Please try again later. | محاولات كثيرة. حاول مرة أخرى لاحقًا. |
| messages: Account.orderDetail.cancel.unavailable | Temporarily unavailable. Please try again shortly. | الخدمة غير متاحة مؤقتًا. حاول مرة أخرى بعد قليل. |
| messages: Account.orderDetail.cancel.signedOut | Your session ended. Please sign in again. | انتهت جلستك. سجّل الدخول مرة أخرى. |
| messages: Account.orderDetail.cancel.generic | That didn't work. Please try again. | لم تنجح العملية. حاول مرة أخرى. |
| messages: Account.orderDetail.cancel.explainUnpaid | Your held items are released and nothing has been charged. This can't be undone. | سنفرج عن المنتجات المحجوزة ولم يُخصم أي مبلغ. لا يمكن التراجع عن هذا. |
| messages: Account.orderDetail.cancel.explainPaid | The items go back into stock and we refund your card payment within {days} days. We can’t undo this. | ستعود المنتجات إلى المخزون ونرد مبلغ البطاقة خلال {days} أيام. لا يمكن التراجع عن ذلك. |
| messages: Account.orderDetail.awaitingTitle | Waiting for your card payment | بانتظار الدفع بالبطاقة |
| messages: Account.orderDetail.awaitingBody | Your order is saved and your items are held for you for a short time. Press Pay now to finish paying. | طلبك محفوظ ومنتجاتك محجوزة لك لفترة قصيرة. اضغط «ادفع الآن» لإكمال الدفع. |
| messages: Account.orderDetail.awaitingClosing | The payment time is almost over and a new payment page can't be opened. If you've just paid, the order updates once the payment is confirmed. Otherwise it closes by itself. | اقتربت مهلة الدفع من نهايتها ولا يمكن فتح صفحة دفع جديدة. إذا دفعت للتو فسيتحدّث الطلب بعد تأكيد الدفع، وإلا فسيُغلق الطلب تلقائياً. |
| messages: Account.orderDetail.cardState.waiting | Waiting for your card payment | بانتظار الدفع بالبطاقة |
| messages: Account.orderDetail.cardState.window_closed | The payment time is almost over | مهلة الدفع على وشك الانتهاء |
| messages: Account.orderDetail.cardState.closed | We have not received a payment for this order | لم نستلم دفعة لهذا الطلب |
| messages: Account.orderDetail.cardState.refund_due | A refund is owed back to you on this order | لك مبلغ مسترد على هذا الطلب |
| messages: Account.orderDetail.cardState.paid | Paid by card | تم الدفع بالبطاقة |
| messages: Account.orderDetail.cardState.refunded | Your payment has been refunded | تم رد المبلغ الذي دفعته |
| messages: Account.orderDetail.cardState.waiting_transfer | Waiting for your transfer | في انتظار تحويلك |
| messages: Account.orderDetail.warrantyUntil | Under warranty until {date} | تحت الضمان حتى {date} |
| messages: Account.orderDetail.warrantyOver | Warranty ended {date} | انتهى الضمان في {date} |
| messages: Account.orderDetail.serialNumbers | Serial number: | الرقم التسلسلي: |
| messages: Account.orderDetail.warrantyHelp | Something wrong? Get warranty help | هناك مشكلة؟ اطلب خدمة الضمان |
| messages: Account.orderDetail.statusNow | Order status: {status} | حالة الطلب: {status} |
| messages: Account.overview.profileTitle | Profile | الملف الشخصي |
| messages: Account.overview.profileBody | Your name, mobile number, date of birth and gender. | اسمك ورقم موبايلك وتاريخ ميلادك ونوعك. |
| messages: Account.overview.profileLink | Edit profile | تعديل الملف الشخصي |
| messages: Account.overview.securityTitle | Security | الأمان |
| messages: Account.overview.securityBody | {count, plural, one {You're signed in on # device. Change your password and review recent security activity.} other {You're signed in on # devices. Change your password and review recent security activity.}} | {count, plural, one {أنت مسجّل الدخول على جهاز واحد. غيّر كلمة المرور واطّلع على آخر نشاط أمني.} two {أنت مسجّل الدخول على جهازين. غيّر كلمة المرور واطّلع على آخر نشاط أمني.} few {أنت مسجّل الدخول على # أجهزة. غيّر كلمة المرور واطّلع على آخر نشاط أمني.} many {أنت مسجّل الدخول على # جهازًا. غيّر كلمة المرور واطّلع على آخر نشاط أمني.} other {أنت مسجّل الدخول على # جهاز. غيّر كلمة المرور واطّلع على آخر نشاط أمني.}} |
| messages: Account.overview.securityLink | Open security | فتح الأمان |
| messages: Account.overview.signedInAs | Signed in as <email></email>. | تم تسجيل الدخول باسم <email></email>. |
| messages: Account.overview.addressesTitle | Addresses | العناوين |
| messages: Account.overview.addressesBody | {count, plural, =0 {Save a delivery address so checkout is quicker.} one {You have # saved address.} other {You have # saved addresses.}} | {count, plural, =0 {احفظ عنوان توصيل ليكون إتمام الطلب أسرع.} one {لديك عنوان واحد محفوظ.} two {لديك عنوانان محفوظان.} few {لديك # عناوين محفوظة.} many {لديك # عنوانًا محفوظًا.} other {لديك # عنوان محفوظ.}} |
| messages: Account.overview.addressesLink | Manage addresses | إدارة العناوين |
| messages: Account.profile.title | Profile | الملف الشخصي |
| messages: Account.profile.metaDescription | Edit your profile details. | عدّل بيانات ملفك الشخصي. |
| messages: Account.profile.intro | Update your name, mobile number and other details. | حدّث اسمك ورقم موبايلك وبقية بياناتك. |
| messages: Account.profile.dateOfBirth | Date of birth (optional) | تاريخ الميلاد (اختياري) |
| messages: Account.profile.submit | Save changes | حفظ التغييرات |
| messages: Account.profile.submitting | Saving… | جارٍ الحفظ… |
| messages: Account.profile.saved | Your details were saved. | تم حفظ بياناتك. |
| messages: Account.profile.emailHint | Your email address is changed under Security. | يمكنك تغيير بريدك الإلكتروني من قسم الأمان. |
| messages: Account.profile.emailHintLink | Go to Security | الانتقال إلى الأمان |
| messages: Account.security.title | Security | الأمان |
| messages: Account.security.metaDescription | Change your password and manage where you're signed in. | غيّر كلمة المرور وأدر الأجهزة المسجّل دخولك منها. |
| messages: Account.security.intro | Change your password, see where you're signed in and review recent activity. | غيّر كلمة المرور، واطّلع على الأجهزة المسجّل دخولك منها وعلى آخر نشاط. |
| messages: Account.security.password.heading | Change password | تغيير كلمة المرور |
| messages: Account.security.password.intro | Changing your password signs you out of your other devices. This device stays signed in, and we email you a confirmation. | تغيير كلمة المرور يسجّل خروجك من أجهزتك الأخرى. يبقى هذا الجهاز مسجّلًا للدخول، ونرسل لك رسالة تأكيد. |
| messages: Account.security.password.current | Current password | كلمة المرور الحالية |
| messages: Account.security.password.new | New password | كلمة المرور الجديدة |
| messages: Account.security.password.submit | Change password | تغيير كلمة المرور |
| messages: Account.security.password.submitting | Changing… | جارٍ التغيير… |
| messages: Account.security.password.done | Your password was changed. Your other devices were signed out and we sent you a confirmation email. | تم تغيير كلمة المرور. تم تسجيل الخروج من أجهزتك الأخرى وأرسلنا لك رسالة تأكيد. |
| messages: Account.security.sessions.heading | Where you're signed in | الأجهزة المسجّل دخولك منها |
| messages: Account.security.sessions.intro | These devices are signed in to your account. If you don't recognise one, sign it out and change your password. | هذه الأجهزة مسجّلة الدخول إلى حسابك. إن لم تتعرّف على أحدها فسجّل خروجه وغيّر كلمة المرور. |
| messages: Account.security.sessions.thisDevice | This device | هذا الجهاز |
| messages: Account.security.sessions.signedIn | Signed in {when} | تسجيل الدخول: {when} |
| messages: Account.security.sessions.lastActive | Last active {when} | آخر نشاط: {when} |
| messages: Account.security.sessions.times | Times are shown in Cairo time. | الأوقات معروضة بتوقيت القاهرة. |
| messages: Account.security.sessions.signOut | Sign out | تسجيل الخروج |
| messages: Account.security.sessions.signOutDevice | Sign out {device} | تسجيل الخروج من {device} |
| messages: Account.security.sessions.signingOut | Signing out… | جارٍ تسجيل الخروج… |
| messages: Account.security.sessions.signOutOthers | Sign out of other devices | تسجيل الخروج من الأجهزة الأخرى |
| messages: Account.security.sessions.noOthers | You're not signed in anywhere else. | لست مسجّل الدخول في أي مكان آخر. |
| messages: Account.security.sessions.list | Signed-in devices | الأجهزة المسجّلة الدخول |
| messages: Account.security.sessions.signedOutDevices | {count, plural, =0 {No other devices were signed in.} one {Signed out of # device.} other {Signed out of # devices.}} | {count, plural, =0 {لم يكن هناك أجهزة أخرى مسجّلة الدخول.} one {تم تسجيل الخروج من جهاز واحد.} two {تم تسجيل الخروج من جهازين.} few {تم تسجيل الخروج من # أجهزة.} many {تم تسجيل الخروج من # جهازًا.} other {تم تسجيل الخروج من # جهاز.}} |
| messages: Account.security.sessions.alreadySignedOut | That device was already signed out. | تم تسجيل الخروج من ذلك الجهاز بالفعل. |
| messages: Account.security.activity.heading | Recent security activity | آخر نشاط أمني |
| messages: Account.security.activity.intro | The latest sign-ins and security changes on your account. We keep this list for about 12 months. It doesn't include IP addresses. | أحدث عمليات تسجيل الدخول والتغييرات الأمنية في حسابك. نحتفظ بهذه القائمة نحو 12 شهرًا، ولا تتضمن عناوين IP. |
| messages: Account.security.activity.empty | No activity yet. | لا يوجد نشاط بعد. |
| messages: Account.security.activity.list | Security activity | النشاط الأمني |
| messages: Account.security.activity.events.SIGN_IN | Signed in | تسجيل دخول |
| messages: Account.security.activity.events.SIGN_IN_ON | Signed in on {device} | تسجيل دخول من {device} |
| messages: Account.security.activity.events.PASSWORD_CHANGED | Password changed | تم تغيير كلمة المرور |
| messages: Account.security.activity.events.PASSWORD_RESET | Password reset by email | تمت إعادة تعيين كلمة المرور عبر البريد |
| messages: Account.security.activity.events.SESSION_REVOKED | One device was signed out | تم تسجيل الخروج من جهاز واحد |
| messages: Account.security.activity.events.OTHER_SESSIONS_REVOKED | Other devices were signed out | تم تسجيل الخروج من الأجهزة الأخرى |
| messages: Account.security.activity.events.EMAIL_CHANGE_REQUESTED | Email change requested | تم طلب تغيير البريد الإلكتروني |
| messages: Account.security.activity.events.EMAIL_CHANGE_CANCELLED | Email change cancelled | تم إلغاء تغيير البريد الإلكتروني |
| messages: Account.security.activity.events.EMAIL_CHANGED | Email address changed | تم تغيير البريد الإلكتروني |
| messages: Account.security.activity.events.EMAIL_CHANGE_REVERTED | Email change undone | تم التراجع عن تغيير البريد الإلكتروني |
| messages: Account.security.email.heading | Email address | البريد الإلكتروني |
| messages: Account.security.email.intro | This is what you sign in with and where we send order and security emails. Changing it needs your password and a code sent to the new address. | هو ما تسجّل به الدخول وما نرسل إليه رسائل الطلبات والأمان. تغييره يحتاج إلى كلمة المرور ورمز يُرسل إلى العنوان الجديد. |
| messages: Account.security.email.current | Current email address | البريد الإلكتروني الحالي |
| messages: Account.security.email.change | Change email address | تغيير البريد الإلكتروني |
| messages: Account.security.email.continue | Continue the change | متابعة التغيير |
| messages: Account.security.email.pending | A change to {address} is waiting for its code. | هناك تغيير إلى {address} ينتظر إدخال الرمز. |
| messages: Account.addresses.title | Addresses | العناوين |
| messages: Account.addresses.metaDescription | Manage your delivery addresses. | إدارة عناوين التوصيل الخاصة بك. |
| messages: Account.addresses.intro | Save the places you want orders delivered to. You can keep up to {max}. | احفظ الأماكن التي تريد توصيل طلباتك إليها. يمكنك حفظ حتى {max} عناوين. |
| messages: Account.addresses.listLabel | Saved addresses | العناوين المحفوظة |
| messages: Account.addresses.empty | You haven't saved an address yet. | لم تحفظ أي عنوان بعد. |
| messages: Account.addresses.emptyHint | Add one now and it will be ready at checkout. | أضف عنوانًا الآن ليكون جاهزًا عند إتمام الطلب. |
| messages: Account.addresses.quantityFor | Quantity for {title} | الكمية لـ {title} |
| messages: Account.addresses.add | Add an address | إضافة عنوان |
| messages: Account.addresses.addFirst | Add your first address | أضف عنوانك الأول |
| messages: Account.addresses.limitReached | You have saved the maximum of {max} addresses. Delete one to add another. | لقد وصلت إلى الحد الأقصى وهو {max} عناوين. احذف عنوانًا لتتمكن من إضافة آخر. |
| messages: Account.addresses.defaultBadge | Default | الافتراضي |
| messages: Account.addresses.setDefault | Set as default | تعيين كافتراضي |
| messages: Account.addresses.edit | Edit | تعديل |
| messages: Account.addresses.delete | Delete | حذف |
| messages: Account.addresses.deleteQuestion | Delete this address? | هل تريد حذف هذا العنوان؟ |
| messages: Account.addresses.deleteConfirm | Yes, delete | نعم، احذفه |
| messages: Account.addresses.deleteCancel | Keep it | إبقاؤه |
| messages: Account.addresses.saved | Address saved. | تم حفظ العنوان. |
| messages: Account.addresses.added | Address added. | تمت إضافة العنوان. |
| messages: Account.addresses.deleted | Address deleted. | تم حذف العنوان. |
| messages: Account.addresses.defaultSet | Default address updated. | تم تحديث العنوان الافتراضي. |
| messages: Account.addresses.failed | That didn't work. Please try again. | لم تنجح العملية. حاول مرة أخرى. |
| messages: Account.addresses.formAddTitle | New address | عنوان جديد |
| messages: Account.addresses.formEditTitle | Edit address | تعديل العنوان |
| messages: Account.addresses.cancel | Cancel | إلغاء |
| messages: Account.addresses.submitAdd | Save address | حفظ العنوان |
| messages: Account.addresses.submitEdit | Save changes | حفظ التغييرات |
| messages: Account.addresses.submitting | Saving… | جارٍ الحفظ… |
| messages: Account.addresses.label | Name for this address (optional) | اسم لهذا العنوان (اختياري) |
| messages: Account.addresses.labelHint | For example Home or Office. | مثلًا: المنزل أو العمل. |
| messages: Account.addresses.recipientName | Recipient's full name | الاسم الكامل للمستلم |
| messages: Account.addresses.phone | Recipient's mobile number | رقم موبايل المستلم |
| messages: Account.addresses.governorate | Governorate | المحافظة |
| messages: Account.addresses.governorateChoose | Choose a governorate | اختر المحافظة |
| messages: Account.addresses.city | City or district | المدينة أو المركز |
| messages: Account.addresses.area | Area or neighborhood | المنطقة أو الحي |
| messages: Account.addresses.street | Street | الشارع |
| messages: Account.addresses.building | Building name or number | اسم المبنى أو رقمه |
| messages: Account.addresses.floor | Floor (optional) | الدور (اختياري) |
| messages: Account.addresses.apartment | Apartment (optional) | الشقة (اختياري) |
| messages: Account.addresses.landmark | Nearby landmark (optional) | علامة مميزة قريبة (اختياري) |
| messages: Account.addresses.landmarkHint | Helps the courier find you, for example next to a pharmacy. | تساعد المندوب على الوصول إليك، مثلًا بجوار صيدلية. |
| messages: Account.addresses.makeDefault | Use as my default address | استخدمه كعنواني الافتراضي |
| messages: Account.addresses.firstIsDefault | Your first address becomes your default address. | عنوانك الأول يصبح عنوانك الافتراضي. |
| messages: Account.addresses.floorWord | Floor | الدور |
| messages: Account.addresses.apartmentWord | Apartment | الشقة |
| messages: Account.addresses.landmarkWord | Landmark | علامة مميزة |
| messages: Account.devices.both | {browser} on {os} | {browser} على {os} |
| messages: Account.devices.browserOnly | {browser} | {browser} |
| messages: Account.devices.osOnly | {os} | {os} |
| messages: Account.devices.unknown | Unknown device | جهاز غير معروف |
| messages: Account.email.title | Change email address | تغيير البريد الإلكتروني |
| messages: Account.email.metaDescription | Change the email address of your account. | غيّر البريد الإلكتروني لحسابك. |
| messages: Account.email.intro | Your email address is how you sign in and where we send order and security emails. Changing it needs your password. We send a code to the new address and tell your current address about the request. | بريدك الإلكتروني هو ما تسجّل به الدخول وما نرسل إليه رسائل الطلبات والأمان. يتطلب تغييره كلمة مرورك. نرسل رمزًا إلى العنوان الجديد ونُبلغ عنوانك الحالي بالطلب. |
| messages: Account.email.current | Current email address | البريد الإلكتروني الحالي |
| messages: Account.email.new | New email address | البريد الإلكتروني الجديد |
| messages: Account.email.password | Your password | كلمة مرورك |
| messages: Account.email.submit | Send code | إرسال الرمز |
| messages: Account.email.submitting | Sending… | جارٍ الإرسال… |
| messages: Account.email.pendingHeading | Enter the code | أدخل الرمز |
| messages: Account.email.pendingBody | If {address} can be used for this account, we've sent a 6-digit code there. It works until {time}, Cairo time. Check your spam folder too. | إذا كان بالإمكان استخدام {address} لهذا الحساب، فقد أرسلنا رمزًا من 6 أرقام إليه. يعمل الرمز حتى {time} بتوقيت القاهرة. تحقق من مجلد الرسائل غير المرغوب فيها أيضًا. |
| messages: Account.email.attemptsLeft | {count, plural, one {# attempt left} other {# attempts left}} | {count, plural, zero {لا توجد محاولات متبقية} one {تبقّت محاولة واحدة} two {تبقّت محاولتان} few {تبقّت # محاولات} many {تبقّت # محاولة} other {تبقّت # محاولة}} |
| messages: Account.email.code | 6-digit code | الرمز المكوّن من 6 أرقام |
| messages: Account.email.confirm | Confirm new address | تأكيد العنوان الجديد |
| messages: Account.email.confirming | Confirming… | جارٍ التأكيد… |
| messages: Account.email.resend | Send a new code | إرسال رمز جديد |
| messages: Account.email.resending | Sending… | جارٍ الإرسال… |
| messages: Account.email.resent | If the address can be used, we've sent a new code. | إذا كان بالإمكان استخدام العنوان، فقد أرسلنا رمزًا جديدًا. |
| messages: Account.email.discard | Use a different address | استخدام عنوان آخر |
| messages: Account.email.discarding | Cancelling… | جارٍ الإلغاء… |
| messages: Account.email.changed | Your email address was changed. Your other devices were signed out, and we told your previous address. | تم تغيير بريدك الإلكتروني. تم تسجيل الخروج من أجهزتك الأخرى وأبلغنا عنوانك السابق. |
| messages: Account.email.signInNote | From now on, sign in with your new address. | من الآن، سجّل الدخول بعنوانك الجديد. |
| messages: Account.email.back | Back to Security | العودة إلى الأمان |
| messages: Account.cancelEmailChange.title | Cancel the email change | إلغاء تغيير البريد الإلكتروني |
| messages: Account.cancelEmailChange.metaDescription | Cancel a request to change the email address of an account. | ألغِ طلب تغيير البريد الإلكتروني لحساب. |
| messages: Account.cancelEmailChange.intro | Someone asked to change the email address of a {brand} account. If that wasn't you, cancel it here. Nothing changes until the code sent to the new address is entered, so cancelling stops it. | طلب شخص ما تغيير البريد الإلكتروني لحساب في {brand}. إذا لم تكن أنت، فألغِ الطلب من هنا. لا يتغير شيء حتى يُدخَل الرمز المرسل إلى العنوان الجديد، لذلك يوقف الإلغاء الطلب. |
| messages: Account.cancelEmailChange.missingToken | This link is incomplete. Open the link from your email again. | هذا الرابط غير مكتمل. افتح الرابط من رسالتك مرة أخرى. |
| messages: Account.cancelEmailChange.submit | Cancel the email change | إلغاء تغيير البريد الإلكتروني |
| messages: Account.cancelEmailChange.submitting | Cancelling… | جارٍ الإلغاء… |
| messages: Account.cancelEmailChange.done | The email change was cancelled. The email address of the account has not changed, and every device was signed out. | تم إلغاء تغيير البريد الإلكتروني. لم يتغير بريد الحساب، وتم تسجيل الخروج من جميع الأجهزة. |
| messages: Account.cancelEmailChange.advice | Whoever started the change knew your password, so it no longer works. We emailed you a link to choose a new one. Use it now, then sign in again. | من بدأ التغيير كان يعرف كلمة مرورك، لذلك لم تعد تعمل. أرسلنا إليك رابطًا لاختيار كلمة مرور جديدة. استخدمه الآن ثم سجّل الدخول مرة أخرى. |
| messages: Account.cancelEmailChange.resetLink | Reset your password | إعادة تعيين كلمة المرور |
| messages: Account.cancelEmailChange.signInLink | Go to sign in | الذهاب إلى تسجيل الدخول |
| messages: Account.revertEmailChange.title | Undo the email change | التراجع عن تغيير البريد الإلكتروني |
| messages: Account.revertEmailChange.metaDescription | Restore the previous email address of an account. | استعد البريد الإلكتروني السابق لحساب. |
| messages: Account.revertEmailChange.intro | The email address of a {brand} account was changed. If that wasn't you, undo it here: the previous address is restored, every device is signed out and the password must be reset. This link works once. | تم تغيير البريد الإلكتروني لحساب في {brand}. إذا لم تكن أنت، فتراجع عن التغيير من هنا: يُستعاد العنوان السابق، ويُسجَّل الخروج من جميع الأجهزة، ويجب إعادة تعيين كلمة المرور. يعمل هذا الرابط مرة واحدة. |
| messages: Account.revertEmailChange.missingToken | This link is incomplete. Open the link from your email again. | هذا الرابط غير مكتمل. افتح الرابط من رسالتك مرة أخرى. |
| messages: Account.revertEmailChange.submit | Undo the email change | التراجع عن تغيير البريد الإلكتروني |
| messages: Account.revertEmailChange.submitting | Undoing… | جارٍ التراجع… |
| messages: Account.revertEmailChange.done | The change was undone. This email address is back on the account and every device was signed out. | تم التراجع عن التغيير. عاد هذا البريد الإلكتروني إلى الحساب وتم تسجيل الخروج من جميع الأجهزة. |
| messages: Account.revertEmailChange.advice | The old password no longer works. We emailed this address a link to choose a new one; it can take a few minutes to arrive. | لم تعد كلمة المرور القديمة تعمل. أرسلنا إلى هذا العنوان رابطًا لاختيار كلمة مرور جديدة؛ قد يستغرق وصوله بضع دقائق. |
| messages: Account.revertEmailChange.resetLink | Reset your password | إعادة تعيين كلمة المرور |
| messages: Account.revertEmailChange.signInLink | Go to sign in | الذهاب إلى تسجيل الدخول |
| messages: Account.reviews.title | My reviews | تقييماتي |
| messages: Account.reviews.intro | The reviews you wrote. Open a product to edit or delete one. | التقييمات التي كتبتها. افتح المنتج لتعديل تقييم أو حذفه. |
| messages: Account.reviews.empty | You haven't written a review yet. After a delivery you can write one on the product’s page. | لم تكتب أي تقييم بعد. بعد التوصيل يمكنك كتابة تقييم في صفحة المنتج. |
| messages: Account.reviews.hidden | Hidden by a moderator | أخفاه أحد المشرفين |
| messages: Account.reviews.viewProduct | Open product | فتح المنتج |
| messages: Account.reviews.unavailable | This product is no longer sold. | هذا المنتج لم يعد معروضًا للبيع. |
| messages: Account.reviews.posted | Posted {date} | نُشر في {date} |
| messages: Account.reviews.pageOf | Page {page} of {pages} | الصفحة {page} من {pages} |
| messages: Account.reviews.metaDescription | Reviews you wrote on {brand} products. | التقييمات التي كتبتها على منتجات {brand}. |
| messages: Account.notifications.title | Notifications | الإشعارات |
| messages: Account.notifications.metaDescription | Choose which emails you get from us. | اختر رسائل البريد الإلكتروني التي تصلك منا. |
| messages: Account.notifications.intro | Choose which emails you get from us. | اختر رسائل البريد الإلكتروني التي تصلك منا. |
| messages: Account.notifications.alwaysHeading | Emails we always send | رسائل نرسلها دائمًا |
| messages: Account.notifications.alwaysBody | These are part of running your account and your orders, so they can't be switched off. | هذه الرسائل جزء من تشغيل حسابك وطلباتك، لذلك لا يمكن إيقافها. |
| messages: Account.notifications.alwaysOrders | Order confirmations and updates about your orders | تأكيدات الطلبات والتحديثات المتعلقة بطلباتك |
| messages: Account.notifications.alwaysSecurity | Sign-in codes, password and email changes, and security notices | رموز تسجيل الدخول وتغييرات كلمة المرور والبريد الإلكتروني وإشعارات الأمان |
| messages: Account.notifications.optionalHeading | Emails you can choose | رسائل يمكنك اختيارها |
| messages: Account.notifications.marketingLabel | Send me news and offers by email | أرسلوا لي الأخبار والعروض بالبريد الإلكتروني |
| messages: Account.notifications.marketingHint | Off unless you turn it on. You can change your mind here at any time. | متوقفة ما لم تفعّلها. يمكنك تغيير رأيك هنا في أي وقت. |
| messages: Account.notifications.submit | Save | حفظ |
| messages: Account.notifications.submitting | Saving… | جارٍ الحفظ… |
| messages: Account.notifications.savedOn | Saved. You'll get news and offers by email. | تم الحفظ. ستصلك الأخبار والعروض بالبريد الإلكتروني. |
| messages: Account.notifications.savedOff | Saved. You won't get news and offers by email. | تم الحفظ. لن تصلك الأخبار والعروض بالبريد الإلكتروني. |
| messages: Account.notifications.historyHeading | Your choices over time | اختياراتك عبر الوقت |
| messages: Account.notifications.historyIntro | Each time this choice changed, with the date and where it was made. | في كل مرة تغيّر فيها هذا الاختيار، مع التاريخ ومكان اتخاذه. |
| messages: Account.notifications.historyGranted | Agreed to news and offers | وافقت على الأخبار والعروض |
| messages: Account.notifications.historyWithdrawn | Stopped news and offers | أوقفت الأخبار والعروض |
| messages: Account.notifications.sourceRegister | when you created your account | عند إنشاء حسابك |
| messages: Account.notifications.sourceAccount | on this page | في هذه الصفحة |
| messages: Account.notifications.alertsHeading | Stock alerts | تنبيهات توفر المنتجات |
| messages: Account.notifications.alertsIntro | When a product you asked about is back in stock, we email you once and the alert ends. These emails aren't news or offers. | عندما يعود منتج سألت عنه إلى المخزون، نرسل لك رسالة واحدة وينتهي التنبيه. هذه الرسائل ليست أخبارًا أو عروضًا. |
| messages: Account.notifications.alertsEmpty | No alerts. On an out-of-stock product, choose “Email me when it's back in stock”. | لا توجد تنبيهات. في صفحة منتج غير متوفر، اختر «أرسلوا لي رسالة عند عودته إلى المخزون». |
| messages: Account.notifications.alertWaiting | Waiting for stock | في انتظار التوفر |
| messages: Account.notifications.alertSent | Emailed {date} | أُرسلت الرسالة في {date} |
| messages: Account.notifications.alertCancel | Cancel alert | إلغاء التنبيه |
| messages: Account.notifications.alertCancelLabel | Cancel alert: {title} | إلغاء التنبيه: {title} |
| messages: Account.notifications.alertCancelled | Alert cancelled. | تم إلغاء التنبيه. |
| messages: Account.notifications.alertError | We couldn't cancel that alert. Try again. | تعذر إلغاء هذا التنبيه. حاول مرة أخرى. |
| messages: Account.notifications.alertsRetention | Sent alerts are listed for {days} days. | تظهر التنبيهات المرسلة لمدة {days} يومًا. |
| messages: Account.notifications.alertsListLabel | Your stock alerts | تنبيهات توفر المنتجات |
| messages: Account.data.title | Your data | بياناتك |
| messages: Account.data.metaDescription | Download your data or delete your account. | نزّل بياناتك أو احذف حسابك. |
| messages: Account.data.intro | Download a copy of your data, or delete your account. | نزّل نسخة من بياناتك، أو احذف حسابك. |
| messages: Account.data.exportHeading | Download your data | تنزيل بياناتك |
| messages: Account.data.exportBody | A JSON file with your profile, addresses, orders, reviews, wishlist, stock alerts and account activity. You can download it 3 times a day. | ملف JSON يحتوي على ملفك الشخصي وعناوينك وطلباتك وتقييماتك وقائمة المفضلة وتنبيهات التوفر ونشاط حسابك. يمكنك تنزيله 3 مرات في اليوم. |
| messages: Account.data.exportSubmit | Download my data | تنزيل بياناتي |
| messages: Account.data.exportWorking | Preparing your file… | جارٍ تجهيز الملف… |
| messages: Account.data.exportDone | Your file has been downloaded. | تم تنزيل الملف. |
| messages: Account.data.deleteHeading | Delete your account | حذف حسابك |
| messages: Account.data.deleteBody | This removes your profile, saved addresses, cart, wishlist, stock alerts, reviews and votes. It can’t be undone. | يؤدي هذا إلى إزالة ملفك الشخصي وعناوينك المحفوظة وعربة التسوق وقائمة المفضلة وتنبيهات التوفر وتقييماتك وتصويتاتك. لا يمكن التراجع عن ذلك. |
| messages: Account.data.deleteKept | We keep records of past orders for accounting, including the name, phone number and address on each one. | نحتفظ بسجلات الطلبات السابقة للأغراض المحاسبية، وتشمل الاسم ورقم الهاتف والعنوان في كل طلب. |
| messages: Account.data.deleteReturns | After deletion you can’t see past orders here. Download your data first if you want a copy. | بعد الحذف لن تتمكن من رؤية طلباتك السابقة هنا. نزّل بياناتك أولًا إذا أردت الاحتفاظ بنسخة. |
| messages: Account.data.blockedHeading | You can’t delete your account yet | لا يمكنك حذف حسابك الآن |
| messages: Account.data.open_order | You have an order that isn’t finished. Cancel it or wait until it is delivered. | لديك طلب لم يكتمل بعد. ألغه أو انتظر حتى يتم توصيله. |
| messages: Account.data.refund_owed | We owe you a refund on an order. You can delete the account once we have sent it. | لك عندنا مبلغ مسترد على أحد الطلبات. يمكنك حذف الحساب بعد إرساله. |
| messages: Account.data.recent_email_change | Your email address changed recently. You can delete the account when the undo link sent to your old address has expired. | تغيّر بريدك الإلكتروني مؤخرًا. يمكنك حذف الحساب بعد انتهاء صلاحية رابط التراجع المرسل إلى بريدك القديم. |
| messages: Account.data.password | Your password | كلمة المرور |
| messages: Account.data.confirm | I understand that deleting my account can’t be undone | أدرك أن حذف حسابي لا يمكن التراجع عنه |
| messages: Account.data.confirmRequired | Tick the box to confirm | ضع علامة في المربع للتأكيد |
| messages: Account.data.deleteSubmit | Delete my account | حذف حسابي |
| messages: Account.data.deleteWorking | Deleting… | جارٍ الحذف… |
| messages: Account.data.open_return | You have a return that isn’t finished. Cancel it or wait until we receive the items. | لديك طلب إرجاع لم يكتمل. ألغه أو انتظر حتى نستلم المنتجات. |
| messages: Account.data.open_report | You reported a problem with a code and it isn’t settled. Wait for our answer. | لديك بلاغ عن كود لم يُحسم بعد. انتظر ردّنا. |
| messages: Account.data.owner | You own this store. Make another administrator the owner first, on the Staff page. | أنت مالك هذا المتجر. اجعل مديرًا آخر المالك أولًا من صفحة فريق العمل. |
| messages: Account.returns.sectionTitle | Returns and refunds | الإرجاع ورد الأموال |
| messages: Account.returns.request | Return items | إرجاع منتجات |
| messages: Account.returns.deadline | You can return items until {date}. | يمكنك الإرجاع حتى {date}. |
| messages: Account.returns.closed | The return period for this order has ended. | انتهت مدة الإرجاع لهذا الطلب. |
| messages: Account.returns.title | Return items from order {number} | إرجاع منتجات من الطلب {number} |
| messages: Account.returns.intro | Choose a reason and what you’re sending back. We check the request before you send anything. | اختر السبب وما ستعيده. نراجع الطلب قبل أن ترسل أي شيء. |
| messages: Account.returns.back | Back to the order | العودة إلى الطلب |
| messages: Account.returns.reasonLegend | Why are you returning? | لماذا تريد الإرجاع؟ |
| messages: Account.returns.reasons.CHANGE_OF_MIND | I changed my mind | غيّرت رأيي |
| messages: Account.returns.reasons.DEFECTIVE | It doesn’t work properly | لا يعمل بشكل صحيح |
| messages: Account.returns.reasons.DAMAGED | It arrived damaged | وصل تالفًا |
| messages: Account.returns.reasons.WRONG_ITEM | It isn’t what I ordered | ليس ما طلبته |
| messages: Account.returns.reasonHints.CHANGE_OF_MIND | Within 14 days of delivery. A bundle comes back whole. | خلال 14 يومًا من الاستلام. تُعاد المجموعة كاملة. |
| messages: Account.returns.reasonHints.DEFECTIVE | Within 30 days of delivery. | خلال 30 يومًا من الاستلام. |
| messages: Account.returns.reasonHints.DAMAGED | Within 30 days of delivery. | خلال 30 يومًا من الاستلام. |
| messages: Account.returns.reasonHints.WRONG_ITEM | Within 30 days of delivery. | خلال 30 يومًا من الاستلام. |
| messages: Account.returns.itemsLegend | What are you returning? | ماذا ستعيد؟ |
| messages: Account.returns.quantityFor | Quantity of {title} | كمية {title} |
| messages: Account.returns.bundleQuantityFor | Number of complete “{title}” bundles | عدد مجموعات «{title}» الكاملة |
| messages: Account.returns.noneLeft | Already in a return | موجود بالفعل في طلب إرجاع |
| messages: Account.returns.noteLabel | Details (optional) | تفاصيل (اختياري) |
| messages: Account.returns.noteHint | What is wrong, or anything we should know. Up to {max} characters. | ما المشكلة أو ما يجب أن نعرفه. حتى {max} حرف. |
| messages: Account.returns.estimateTitle | Estimated refund | المبلغ المسترد التقديري |
| messages: Account.returns.items | Items | المنتجات |
| messages: Account.returns.delivery | Delivery fee | رسوم التوصيل |
| messages: Account.returns.total | Total | الإجمالي |
| messages: Account.returns.estimateNote | The delivery fee comes back only when you return the whole order at once. We pay the return shipping. | تُرد رسوم التوصيل فقط عند إرجاع الطلب كله مرة واحدة. نحن ندفع شحن الإرجاع. |
| messages: Account.returns.submit | Request return | طلب الإرجاع |
| messages: Account.returns.working | Sending… | جارٍ الإرسال… |
| messages: Account.returns.sent | Your return request has been sent. We’ll email you when we’ve checked it. | أرسلنا طلب الإرجاع. سنراسلك بعد مراجعته. |
| messages: Account.returns.number | Return {number} | طلب إرجاع {number} |
| messages: Account.returns.refundValue | Refund for this return: {amount} | المبلغ المسترد لهذا الطلب: {amount} |
| messages: Account.returns.staffNote | From us: {note} | من المتجر: {note} |
| messages: Account.returns.status.REQUESTED | Waiting for our check | في انتظار المراجعة |
| messages: Account.returns.status.APPROVED | Approved: send the items | تمت الموافقة: أرسل المنتجات |
| messages: Account.returns.status.REJECTED | Not accepted | لم يُقبل |
| messages: Account.returns.status.CANCELLED | Cancelled by you | ألغيته أنت |
| messages: Account.returns.status.RECEIVED | Items received | استلمنا المنتجات |
| messages: Account.returns.cancel | Cancel return {number} | إلغاء طلب الإرجاع {number} |
| messages: Account.returns.cancelQuestion | Cancel this return request? | هل تريد إلغاء طلب الإرجاع هذا؟ |
| messages: Account.returns.keep | Keep the request | الإبقاء على الطلب |
| messages: Account.returns.confirm | Yes, cancel it | نعم، ألغه |
| messages: Account.returns.cancelled | The return request was cancelled. | أُلغي طلب الإرجاع. |
| messages: Account.returns.owed | We owe you {amount}. We send it within {days} days. | لك عندنا {amount}. نرسله خلال {days} أيام. |
| messages: Account.returns.refundsTitle | Money sent back | المبالغ المردودة |
| messages: Account.returns.refundLine | {amount} by {method} on {date} | {amount} عبر {method} بتاريخ {date} |
| messages: Account.returns.reference | Reference: {reference} | المرجع: {reference} |
| messages: Account.returns.methods.CARD_REVERSAL | card refund | رد إلى البطاقة |
| messages: Account.returns.methods.BANK_TRANSFER | bank transfer | تحويل بنكي |
| messages: Account.returns.methods.MOBILE_WALLET | mobile wallet | محفظة إلكترونية |
| messages: Account.returns.methods.CASH | cash | نقدًا |
| messages: Account.returns.errors.nothing_selected | Choose at least one item to return. | اختر منتجًا واحدًا على الأقل. |
| messages: Account.returns.errors.quantity_unavailable | Some of those units are already in a return. Reload the page and try again. | بعض هذه القطع موجود في طلب إرجاع آخر. أعد تحميل الصفحة وحاول مجددًا. |
| messages: Account.returns.errors.whole_bundle_required | A change of mind returns complete bundles. | عند تغيير الرأي تُعاد المجموعات كاملة. |
| messages: Account.returns.errors.window_closed | The return period for that reason has ended. | انتهت مدة الإرجاع لهذا السبب. |
| messages: Account.returns.errors.not_delivered | Only a delivered order can be returned. | يمكن إرجاع الطلب بعد تسليمه فقط. |
| messages: Account.returns.errors.not_cancellable | This return can no longer be cancelled. | لم يعد من الممكن إلغاء طلب الإرجاع. |
| messages: Account.returns.errors.rateLimited | Too many attempts. Try again in a little while. | محاولات كثيرة. حاول بعد قليل. |
| messages: Account.returns.errors.generic | We couldn’t send that. Try again. | تعذر الإرسال. حاول مرة أخرى. |
| messages: Checkout.title | Checkout | إتمام الطلب |
| messages: Checkout.pausedTitle | We’re not taking orders right now. | لا نستقبل الطلبات حاليًا. |
| messages: Checkout.pausedBody | You can still browse and fill your cart. | لا يزال بإمكانك التصفح وتجهيز سلتك. |
| messages: Checkout.pausedCheckout | Your cart is saved. Please come back soon to finish your order. | سلتك محفوظة. عُد قريبًا لإكمال طلبك. |
| messages: Checkout.backToCart | Back to cart | العودة إلى السلة |
| messages: Checkout.metaDescription | Review your order and place it. Pay in cash on delivery or by card. | راجع طلبك ثم أتمّه. ادفع نقداً عند الاستلام أو بالبطاقة. |
| messages: Checkout.loading | Loading your order… | جارٍ تحميل طلبك… |
| messages: Checkout.emptyTitle | Your cart is empty | سلتك فارغة |
| messages: Checkout.emptyBody | Add something to your cart before you check out. | أضف منتجًا إلى السلة قبل إتمام الطلب. |
| messages: Checkout.continueShopping | Continue shopping | متابعة التسوق |
| messages: Checkout.problemTitle | Your cart needs a look first | سلتك تحتاج إلى مراجعة أولًا |
| messages: Checkout.problemBody | Some items changed or are no longer available. Review your cart, then come back. | تغيّر بعض المنتجات أو لم تعد متاحة. راجع سلتك ثم عد إلى هنا. |
| messages: Checkout.stepAddress | Delivery address | عنوان التوصيل |
| messages: Checkout.addressIntro | Choose where this order is delivered. | اختر المكان الذي يُوصَّل إليه هذا الطلب. |
| messages: Checkout.addressLegend | Delivery address | عنوان التوصيل |
| messages: Checkout.addressNone | You have no saved address yet. Add one to continue. | ليس لديك عنوان محفوظ بعد. أضف عنوانًا للمتابعة. |
| messages: Checkout.addAddress | Add a new address | إضافة عنوان جديد |
| messages: Checkout.addressAdded | Address added and selected. | تمت إضافة العنوان واختياره. |
| messages: Checkout.addressDefault | Default | الافتراضي |
| messages: Checkout.manageAddresses | Manage addresses | إدارة العناوين |
| messages: Checkout.stepPayment | Payment | الدفع |
| messages: Checkout.paymentCod | Cash on Delivery | الدفع عند الاستلام |
| messages: Checkout.paymentCodBody | Pay in cash when your order arrives. Nothing is charged online. | ادفع نقدًا عند وصول طلبك. لا يُخصم أي مبلغ عبر الإنترنت. |
| messages: Checkout.stepReview | Review your items | راجع منتجاتك |
| messages: Checkout.itemQty | Quantity {count} | الكمية {count} |
| messages: Checkout.bundleTag | Bundle | باقة |
| messages: Checkout.termsLabel | I have read and accept the <terms>Terms and Conditions</terms> and the <privacy>Privacy Policy</privacy>. | قرأتُ <terms>الشروط والأحكام</terms> و<privacy>سياسة الخصوصية</privacy> وأوافق عليهما. |
| messages: Checkout.termsHint | Tick the box to place your order. | ضع علامة في المربع لتأكيد طلبك. |
| messages: Checkout.placeOrder | Place order | تأكيد الطلب |
| messages: Checkout.placing | Placing your order… | جارٍ تأكيد طلبك… |
| messages: Checkout.placeOrderNote | Your order is placed only when you press this button. | لا يتم تأكيد طلبك إلا عند الضغط على هذا الزر. |
| messages: Checkout.summaryTitle | Order summary | ملخص الطلب |
| messages: Checkout.itemsRow | Items ({count}) | المنتجات ({count}) |
| messages: Checkout.discountRow | Promo code {code} | الرمز {code} |
| messages: Checkout.deliveryRow | Delivery | التوصيل |
| messages: Checkout.deliveryFree | Free | مجاني |
| messages: Checkout.deliveryPick | Choose an address to see the delivery fee. | اختر عنوانًا لعرض رسوم التوصيل. |
| messages: Checkout.deliveryNoZone | We cannot deliver to this address yet. Choose another address. | لا نوصّل إلى هذا العنوان بعد. اختر عنوانًا آخر. |
| messages: Checkout.deliveryError | The delivery fee could not be calculated. Try again in a moment. | تعذّر حساب رسوم التوصيل. حاول مرة أخرى بعد قليل. |
| messages: Checkout.errors.termsNotAccepted | Accept the terms to place your order. | وافق على الشروط لتتمكن من تأكيد طلبك. |
| messages: Checkout.errors.emailUnverified | Verify your email address before you check out. | تحقق من بريدك الإلكتروني قبل إتمام الطلب. |
| messages: Checkout.errors.addressUnavailable | That address is no longer available. Choose another one. | هذا العنوان لم يعد متاحًا. اختر عنوانًا آخر. |
| messages: Checkout.errors.cartEmpty | Your cart is empty, so no order was placed. | سلتك فارغة، لذلك لم يُنشأ أي طلب. |
| messages: Checkout.errors.cartChanged | Something in your cart changed or is no longer available, so no order was placed. Review your cart. | تغيّر شيء في سلتك أو لم يعد متاحًا، لذلك لم يُنشأ أي طلب. راجع سلتك. |
| messages: Checkout.errors.unsupportedProduct | Your cart has an item that cannot be ordered here. No order was placed. | في سلتك منتج لا يمكن طلبه هنا. لم يُنشأ أي طلب. |
| messages: Checkout.errors.promoUnavailable | The promo code no longer works, so no order was placed. Review your cart. | لم يعد الرمز الترويجي يعمل، لذلك لم يُنشأ أي طلب. راجع سلتك. |
| messages: Checkout.errors.deliveryUnavailable | We cannot work out delivery for this address. Choose another address. | لا يمكننا حساب التوصيل لهذا العنوان. اختر عنوانًا آخر. |
| messages: Checkout.errors.totalChanged | A price or the total changed since you last looked, so no order was placed. Review the new figures in your cart. | تغيّر سعر أو الإجمالي منذ آخر مراجعة، لذلك لم يُنشأ أي طلب. راجع الأرقام الجديدة في سلتك. |
| messages: Checkout.errors.outOfStock | The quantity you asked for is no longer in stock, so no order was placed. Review your cart. | لم تعد الكمية المطلوبة متوفرة، لذلك لم يُنشأ أي طلب. راجع سلتك. |
| messages: Checkout.errors.ordersPaused | We’re not taking orders right now, so no order was placed. Your cart is saved. | لا نستقبل الطلبات حاليًا، لذلك لم يُنشأ أي طلب. سلتك محفوظة. |
| messages: Checkout.errors.rateLimited | Too many attempts. Wait a little and try again. | محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى. |
| messages: Checkout.errors.unavailable | The service is temporarily unavailable. Try again shortly. | الخدمة غير متاحة مؤقتًا. حاول مرة أخرى بعد قليل. |
| messages: Checkout.errors.signedOut | Your session ended. Sign in to continue. | انتهت جلستك. سجّل الدخول للمتابعة. |
| messages: Checkout.errors.generic | Something went wrong and your order was not placed. Try again. | حدث خطأ ولم يُنشأ طلبك. حاول مرة أخرى. |
| messages: Checkout.errors.cardUnavailable | Card payment isn't available right now. Choose another way to pay or try again later. | الدفع بالبطاقة غير متاح الآن. اختر طريقة أخرى أو حاول لاحقًا. |
| messages: Checkout.errors.methodUnavailable | This way to pay is not available right now. Choose another one. | طريقة الدفع هذه غير متاحة الآن. اختر طريقة أخرى. |
| messages: Checkout.errors.codeTermsNotAccepted | Accept the terms for codes to place your order. | وافق على شروط الأكواد لتتمكن من تأكيد طلبك. |
| messages: Checkout.errors.codeLimit | You have reached the number of gift cards one person can order in a day. Order fewer, or come back tomorrow. | وصلت إلى الحد اليومي لعدد بطاقات الهدايا للشخص الواحد. قلّل العدد أو عد غدًا. |
| messages: Checkout.errors.ordersBlocked | This account can’t place orders. Please contact us. | لا يمكن لهذا الحساب إرسال طلبات. تواصل معنا. |
| messages: Checkout.errors.openOrders | Several orders for you or this phone number haven’t been paid yet. Pay this one by card, or wait until one arrives. | توجد عدة طلبات لك أو لهذا الهاتف لم تُدفع بعد. ادفع هذا الطلب بالبطاقة، أو انتظر حتى يصل أحدها. |
| messages: Checkout.errors.prepaidOnly | For a first order, please pay by card right now. | للطلب الأول، ادفع بالبطاقة حاليًا. |
| messages: Checkout.errors.firstOrderMax | This is too large to pay later on a first order. Pay by card, or order less. | هذا المبلغ كبير للدفع لاحقًا في الطلب الأول. ادفع بالبطاقة أو قلّل الطلب. |
| messages: Checkout.errors.payLaterBusy | We can’t take more unpaid orders from new customers this hour. Pay by card, or try again later. | لا يمكننا قبول المزيد من الطلبات غير المدفوعة من عملاء جدد هذه الساعة. ادفع بالبطاقة أو حاول لاحقًا. |
| messages: Checkout.confirmation.title | Order placed | تم استلام طلبك |
| messages: Checkout.confirmation.heading | Thank you, your order is placed | شكرًا لك، تم استلام طلبك |
| messages: Checkout.confirmation.number | Order number | رقم الطلب |
| messages: Checkout.confirmation.intro | We sent a confirmation to {email}. | أرسلنا تأكيدًا إلى {email}. |
| messages: Checkout.confirmation.payNote | Pay in cash when your order arrives. | ادفع نقدًا عند وصول طلبك. |
| messages: Checkout.confirmation.itemsTitle | Items | المنتجات |
| messages: Checkout.confirmation.deliveryTitle | Delivering to | التوصيل إلى |
| messages: Checkout.confirmation.paymentTitle | Payment | الدفع |
| messages: Checkout.confirmation.paymentValue | Cash on Delivery | الدفع عند الاستلام |
| messages: Checkout.confirmation.statusTitle | Status | الحالة |
| messages: Checkout.confirmation.statusPending | Received | تم الاستلام |
| messages: Checkout.confirmation.etaTitle | Estimated delivery | التوصيل المتوقع |
| messages: Checkout.confirmation.totalTitle | Total | الإجمالي |
| messages: Checkout.confirmation.subtotal | Items total | إجمالي المنتجات |
| messages: Checkout.confirmation.discount | Promo code {code} | الرمز {code} |
| messages: Checkout.confirmation.delivery | Delivery | التوصيل |
| messages: Checkout.confirmation.deliveryFree | Free | مجاني |
| messages: Checkout.confirmation.continueShopping | Continue shopping | متابعة التسوق |
| messages: Checkout.confirmation.myOrders | My orders | طلباتي |
| messages: Checkout.confirmation.paidNote | We've received your payment. Thank you. | استلمنا دفعتك. شكراً لك. |
| messages: Checkout.confirmation.paymentValueCard | Paid by card | تم الدفع بالبطاقة |
| messages: Checkout.confirmation.transferNote | One step is left: send the money. | تبقّت خطوة واحدة: تحويل المبلغ. |
| messages: Checkout.confirmation.paymentValueTransfer | Transfer | تحويل |
| messages: Checkout.paymentLegend | Payment method | طريقة الدفع |
| messages: Checkout.paymentCard | Pay by card | الدفع بالبطاقة |
| messages: Checkout.paymentCardBody | You pay on our payment partner's page. We never see or store your card number. Your items are held for {minutes} minutes while you pay. | تدفع على صفحة شريك الدفع الخاص بنا. لا نرى رقم بطاقتك ولا نحفظه. نحجز لك المنتجات لمدة {minutes} دقيقة أثناء الدفع. |
| messages: Checkout.placeOrderCard | Continue to payment | المتابعة إلى الدفع |
| messages: Checkout.placingCard | Opening the payment page… | جارٍ فتح صفحة الدفع… |
| messages: Checkout.placeOrderNoteCard | Your order is placed when you press this button. You then go to the payment page. | يُسجَّل طلبك عند الضغط على هذا الزر، ثم تنتقل إلى صفحة الدفع. |
| messages: Checkout.paymentTest | Test mode: no money is taken. Do not type a real card. Use the test card <v>{number}</v>, expiry <v>{expiry}</v>, CVV <v>{cvv}</v>, name <v>Test Account</v>. | وضع التجربة: لا يتم خصم أي مبلغ. لا تكتب بيانات بطاقة حقيقية. استخدم البطاقة التجريبية <v>{number}</v>، تاريخ الانتهاء <v>{expiry}</v>، رمز CVV <v>{cvv}</v>، الاسم <v>Test Account</v>. |
| messages: Checkout.paymentTransfer | Transfer (InstaPay, wallet or bank) | تحويل (إنستاباي أو محفظة أو بنك) |
| messages: Checkout.paymentTransferBody | You get the details after you order. We keep your items for {hours, plural, one {# hour} other {# hours}} and continue when the money arrives. | تظهر لك بيانات التحويل بعد تأكيد الطلب. نحتفظ بمنتجاتك {hours, plural, one {ساعة واحدة} two {ساعتين} few {# ساعات} many {# ساعة} other {# ساعة}} ونكمل الطلب عند وصول المبلغ. |
| messages: Checkout.paymentNone | No way to pay is available right now. Your cart is saved, so try again later. | لا تتوفر أي طريقة دفع الآن. سلتك محفوظة، فحاول لاحقًا. |
| messages: Checkout.placeOrderNoteTransfer | Your order is placed when you press this button. The next page says where to send the money. | يتم تأكيد طلبك عند الضغط على هذا الزر. تعرض الصفحة التالية بيانات التحويل. |
| messages: Checkout.codesTitle | Your codes | أكوادك |
| messages: Checkout.codesBody | Your codes appear in your order as soon as it is paid, and we email you. No address is needed. | تظهر الأكواد في طلبك فور الدفع، ونرسل إليك بريدًا. لا حاجة إلى عنوان. |
| messages: Checkout.codeTermsLabel | I have read the important terms for codes and agree to them. | قرأتُ الشروط المهمة للأكواد وأوافق عليها. |
| messages: Checkout.otherGoods | The other items in your cart are a separate order. | باقي منتجات سلتك في طلب منفصل. |
| messages: Checkout.otherCodes | The gift cards in your cart are a separate order. | بطاقات الهدايا في سلتك في طلب منفصل. |
| messages: Checkout.payLaterMax | A first order above {max} is paid by card. After it arrives, you can choose any way to pay. | يُدفع الطلب الأول الذي يزيد عن {max} بالبطاقة. وبعد وصوله يمكنك اختيار أي طريقة دفع. |
| messages: Payment.opening | Opening the payment page… | جارٍ فتح صفحة الدفع… |
| messages: Payment.payNow | Pay now | ادفع الآن |
| messages: Payment.errors.closed | The payment time has run out for this order. | انتهت مهلة الدفع لهذا الطلب. |
| messages: Payment.errors.notPayable | This order can't be paid any more. | لم يعد بالإمكان دفع هذا الطلب. |
| messages: Payment.errors.rateLimited | Too many attempts. Wait a little and try again. | محاولات كثيرة. انتظر قليلاً ثم حاول مرة أخرى. |
| messages: Payment.errors.unavailable | The payment page couldn't be opened. Try again in a moment. | تعذّر فتح صفحة الدفع. حاول بعد قليل. |
| messages: Payment.errors.signedOut | Your session ended. Sign in to continue. | انتهت جلستك. سجّل الدخول للمتابعة. |
| messages: Payment.errors.generic | Something went wrong and the payment page didn't open. Try again. | حدث خطأ ولم تُفتح صفحة الدفع. حاول مرة أخرى. |
| messages: Payment.return.title | Payment | الدفع |
| messages: Payment.return.number | Order number | رقم الطلب |
| messages: Payment.return.checking | Checking your payment… | نتحقق من دفعتك… |
| messages: Payment.return.slow | Confirming is taking longer than usual. You can leave this page: we'll email you once the payment is confirmed. Your order is also under My orders. | يستغرق التأكيد وقتاً أطول من المعتاد. يمكنك مغادرة الصفحة، وسنرسل لك رسالة بريد عند تأكيد الدفع. وطلبك موجود أيضاً في «طلباتي». |
| messages: Payment.return.viewOrder | View order | عرض الطلب |
| messages: Payment.return.continueShopping | Continue shopping | متابعة التسوق |
| messages: Payment.return.waiting.heading | Waiting for your payment | بانتظار دفعتك |
| messages: Payment.return.waiting.body | Your order is saved and your items are held for you. If you've just paid, this page updates by itself in a moment. If you haven't finished paying, press Pay now. | طلبك محفوظ ومنتجاتك محجوزة لك. إذا دفعت للتو فستتحدّث هذه الصفحة تلقائياً بعد لحظات. وإن لم تكمل الدفع فاضغط «ادفع الآن». |
| messages: Payment.return.window_closed.heading | The payment time is almost over | مهلة الدفع على وشك الانتهاء |
| messages: Payment.return.window_closed.body | There isn't enough time left to open a new payment page and your items can't be held any longer. If you've just paid, your order updates once the payment is confirmed. Otherwise the order closes by itself. | لم يعد هناك وقت كافٍ لفتح صفحة دفع جديدة ولا يمكن إبقاء المنتجات محجوزة أكثر. إذا دفعت للتو فسيتحدّث طلبك بعد تأكيد الدفع، وإلا فسيُغلق الطلب تلقائياً. |
| messages: Payment.return.closed.heading | This order was not paid | لم يتم دفع هذا الطلب |
| messages: Payment.return.closed.body | The payment time ran out or the order was cancelled. We have not received a payment for it and your items are no longer held. You can add them to your cart again. | انتهت مهلة الدفع أو أُلغي الطلب. لم نستلم دفعة له ولم تعد المنتجات محجوزة. يمكنك إضافتها إلى السلة من جديد. |
| messages: Payment.return.refund_due.heading | Your payment arrived after the order closed | وصلت دفعتك بعد إغلاق الطلب |
| messages: Payment.return.refund_due.body | We received your payment after this order was closed, so it can't go ahead. The amount is owed back to you. If you don't hear from us, quote the order number when you contact us. | استلمنا دفعتك بعد إغلاق هذا الطلب، لذلك لا يمكن إكماله. المبلغ مستحق الرد إليك. إذا لم نتواصل معك فاذكر رقم الطلب عند التواصل معنا. |
| messages: Payment.return.refunded.heading | Your payment has been refunded | تم رد المبلغ الذي دفعته |
| messages: Payment.return.refunded.body | This order was closed and we have sent your money back. The order page shows the reference. | أُغلق هذا الطلب ورددنا أموالك. تجد المرجع في صفحة الطلب. |
| messages: Payment.mock.title | Test payment page | صفحة دفع تجريبية |
| messages: Payment.mock.heading | Test payment page | صفحة دفع تجريبية |
| messages: Payment.mock.intro | This page stands in for the card gateway during development and testing. No real card is used and no money moves. | هذه الصفحة بديل لبوابة البطاقات أثناء التطوير والاختبار. لا تُستخدم أي بطاقة حقيقية ولا يتحرك أي مال. |
| messages: Payment.mock.orderLabel | Order number | رقم الطلب |
| messages: Payment.mock.amountLabel | Amount | المبلغ |
| messages: Payment.mock.pay | Pay (test) | ادفع (تجريبي) |
| messages: Payment.mock.decline | Decline (test) | ارفض (تجريبي) |
| messages: Payment.mock.working | One moment… | لحظة… |
| messages: Payment.mock.declined | The test payment was declined. Nothing was charged. You can try again. | رُفضت الدفعة التجريبية ولم يُخصم أي مبلغ. يمكنك المحاولة مرة أخرى. |
| messages: Payment.mock.failed | The test payment could not be completed. Try again. | تعذّر إكمال الدفعة التجريبية. حاول مرة أخرى. |
| messages: Payment.mock.closed | This payment attempt is no longer open. | لم تعد محاولة الدفع هذه مفتوحة. |
| messages: Payment.mock.back | Back to the order | العودة إلى الطلب |
| messages: Reviews.title | Customer reviews | تقييمات العملاء |
| messages: Reviews.writeTitle | Write a review | اكتب تقييمًا |
| messages: Reviews.yourReviewTitle | Your review | تقييمك |
| messages: Reviews.outOf | {rating} out of 5 | {rating} من 5 |
| messages: Reviews.count | {count, plural, one {# review} other {# reviews}} | {count, plural, zero {لا توجد تقييمات} one {تقييم واحد} two {تقييمان} few {# تقييمات} many {# تقييمًا} other {# تقييم}} |
| messages: Reviews.none | No reviews yet. | لا توجد تقييمات بعد. |
| messages: Reviews.summaryLabel | Rating summary | ملخص التقييم |
| messages: Reviews.distRow | {stars} stars: {count, plural, one {# review} other {# reviews}} | {stars} نجوم: {count, plural, zero {لا تقييمات} one {تقييم واحد} two {تقييمان} few {# تقييمات} many {# تقييمًا} other {# تقييم}} |
| messages: Reviews.jumpToReviews | {rating} out of 5, {count, plural, one {# review} other {# reviews}}. Go to the reviews. | {rating} من 5، {count, plural, zero {لا توجد تقييمات} one {تقييم واحد} two {تقييمان} few {# تقييمات} many {# تقييمًا} other {# تقييم}}. انتقل إلى التقييمات. |
| messages: Reviews.sortLabel | Sort reviews | ترتيب التقييمات |
| messages: Reviews.sortHelpful | Most helpful | الأكثر فائدة |
| messages: Reviews.sortNewest | Newest | الأحدث |
| messages: Reviews.sortHighest | Highest rated | الأعلى تقييمًا |
| messages: Reviews.sortLowest | Lowest rated | الأقل تقييمًا |
| messages: Reviews.verified | Verified purchase | عملية شراء موثّقة |
| messages: Reviews.edited | Edited | تم التعديل |
| messages: Reviews.by | By {name} | بواسطة {name} |
| messages: Reviews.ratedLabel | Rated {rating} out of 5 | التقييم {rating} من 5 |
| messages: Reviews.helpful | Helpful | مفيد |
| messages: Reviews.helpfulAria | Mark this review as helpful | وضع علامة «مفيد» على هذا التقييم |
| messages: Reviews.helpfulOnAria | You found this review helpful. Press to undo. | وجدت هذا التقييم مفيدًا. اضغط للتراجع. |
| messages: Reviews.helpfulCount | {count, plural, =0 {No one has found this helpful yet} one {# person found this helpful} other {# people found this helpful}} | {count, plural, =0 {لم يجد أحد هذا التقييم مفيدًا بعد} one {وجد شخص واحد هذا التقييم مفيدًا} two {وجد شخصان هذا التقييم مفيدًا} few {وجد # أشخاص هذا التقييم مفيدًا} many {وجد # شخصًا هذا التقييم مفيدًا} other {وجد # شخص هذا التقييم مفيدًا}} |
| messages: Reviews.helpfulSignIn | Sign in to mark reviews as helpful | سجّل الدخول لتحديد التقييمات المفيدة |
| messages: Reviews.ratingLegend | Your rating | تقييمك |
| messages: Reviews.ratingOption | {count, plural, one {# star} other {# stars}} | {count, plural, zero {بدون نجوم} one {نجمة واحدة} two {نجمتان} few {# نجوم} many {# نجمة} other {# نجمة}} |
| messages: Reviews.titleLabel | Headline (optional) | العنوان (اختياري) |
| messages: Reviews.bodyLabel | Your review | تقييمك |
| messages: Reviews.bodyHint | {min} to {max} characters. Be honest and specific: other shoppers rely on it. | من {min} إلى {max} حرفًا. كن صادقًا ومحددًا فغيرك يعتمد عليه. |
| messages: Reviews.counter | {count} of {max} characters | {count} من {max} حرفًا |
| messages: Reviews.post | Post review | نشر التقييم |
| messages: Reviews.saveChanges | Save changes | حفظ التغييرات |
| messages: Reviews.cancelEdit | Cancel | إلغاء |
| messages: Reviews.edit | Edit your review | عدّل تقييمك |
| messages: Reviews.delete | Delete review | حذف التقييم |
| messages: Reviews.confirmDeleteTitle | Delete your review? | هل تريد حذف تقييمك؟ |
| messages: Reviews.confirmDeleteBody | This cannot be undone. You can write a new review afterwards. | لا يمكن التراجع عن هذا. يمكنك كتابة تقييم جديد بعد ذلك. |
| messages: Reviews.confirmDelete | Delete | حذف |
| messages: Reviews.keep | Keep it | إبقاؤه |
| messages: Reviews.posted | Thank you. Your review is live. | شكرًا لك. تقييمك منشور الآن. |
| messages: Reviews.saved | Your changes are saved. | تم حفظ تغييراتك. |
| messages: Reviews.deleted | Your review was deleted. | تم حذف تقييمك. |
| messages: Reviews.hiddenNote | A moderator has hidden your review, so only you can see it. | أخفى أحد المشرفين تقييمك، لذلك لا يراه غيرك. |
| messages: Reviews.signInPrompt | Bought this product? Sign in to review it. | هل اشتريت هذا المنتج؟ سجّل الدخول لتقييمه. |
| messages: Reviews.signIn | Sign in | تسجيل الدخول |
| messages: Reviews.verifyPrompt | Verify your email address to write a review. | أكّد بريدك الإلكتروني لكتابة تقييم. |
| messages: Reviews.verifyLink | Verify email | تأكيد البريد الإلكتروني |
| messages: Reviews.buyersOnly | Reviews come from customers who received this product. Once it is delivered to you, you can write yours here. | التقييمات من عملاء استلموا هذا المنتج. بعد توصيله إليك يمكنك كتابة تقييمك هنا. |
| messages: Reviews.listLabel | Reviews | التقييمات |
| messages: Reviews.previous | Previous | السابق |
| messages: Reviews.next | Next | التالي |
| messages: Reviews.pageOf | Page {page} of {pages} | الصفحة {page} من {pages} |
| messages: Reviews.yourPublished | Your review is published below. | تقييمك منشور أدناه. |
| messages: Reviews.errors.rating_required | Choose a star rating. | اختر عدد النجوم. |
| messages: Reviews.errors.body_required | Write your review. | اكتب تقييمك. |
| messages: Reviews.errors.body_too_short | Write at least {min} characters. | اكتب {min} أحرف على الأقل. |
| messages: Reviews.errors.body_too_long | Keep your review under {max} characters. | اجعل تقييمك أقل من {max} حرف. |
| messages: Reviews.errors.title_too_long | Keep the headline under {max} characters. | اجعل العنوان أقل من {max} حرف. |
| messages: Reviews.errors.invalid_text | This contains characters that are not allowed. | يحتوي هذا على أحرف غير مسموح بها. |
| messages: Reviews.errors.rateLimited | Too many attempts. Wait a little and try again. | محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى. |
| messages: Reviews.errors.unavailable | The service is temporarily unavailable. Try again shortly. | الخدمة غير متاحة مؤقتًا. حاول مرة أخرى بعد قليل. |
| messages: Reviews.errors.product_not_found | This product can no longer be reviewed. | لم يعد بالإمكان تقييم هذا المنتج. |
| messages: Reviews.errors.review_not_found | That review no longer exists. | هذا التقييم لم يعد موجودًا. |
| messages: Reviews.errors.own_review | You cannot mark your own review as helpful. | لا يمكنك وضع علامة «مفيد» على تقييمك. |
| messages: Reviews.errors.email_unverified | Verify your email address first. | أكّد بريدك الإلكتروني أولًا. |
| messages: Reviews.errors.purchase_required | Only customers who received this product can review it. | يمكن لمن استلم هذا المنتج فقط تقييمه. |
| messages: Reviews.errors.generic | Something went wrong. Please try again. | حدث خطأ ما. حاول مرة أخرى. |
| messages: Wishlist.title | Wishlist | المفضلة |
| messages: Wishlist.metaDescription | Products you saved to come back to. | المنتجات التي حفظتها لتعود إليها. |
| messages: Wishlist.intro | Products you saved to come back to. Only you can see this list. | المنتجات التي حفظتها لتعود إليها. أنت وحدك من يرى هذه القائمة. |
| messages: Wishlist.count | {count, plural, one {# product} other {# products}} saved. You can keep up to {max}. | {count, plural, zero {لا منتجات محفوظة} one {منتج واحد محفوظ} two {منتجان محفوظان} few {# منتجات محفوظة} many {# منتجًا محفوظًا} other {# منتج محفوظ}}. يمكنك حفظ حتى {max} منتج. |
| messages: Wishlist.emptyTitle | Nothing saved yet | لم تحفظ أي منتج بعد |
| messages: Wishlist.emptyBody | Use the heart on a product to keep it here. | استخدم القلب على أي منتج لتحتفظ به هنا. |
| messages: Wishlist.browse | Browse products | تصفح المنتجات |
| messages: Wishlist.saveLabel | Save {title} to your wishlist | حفظ {title} في المفضلة |
| messages: Wishlist.saveText | Save to wishlist | حفظ في المفضلة |
| messages: Wishlist.savedText | Saved to wishlist | محفوظ في المفضلة |
| messages: Wishlist.added | Added to your wishlist. | تمت الإضافة إلى المفضلة. |
| messages: Wishlist.removed | Removed from your wishlist. | تمت الإزالة من المفضلة. |
| messages: Wishlist.full | Your wishlist is full ({max} products). Remove one to save another. | قائمة المفضلة ممتلئة ({max} منتج). أزل منتجًا لتحفظ آخر. |
| messages: Wishlist.unavailable | This product can't be saved right now. | لا يمكن حفظ هذا المنتج الآن. |
| messages: Wishlist.error | We couldn't update your wishlist. Try again. | تعذر تحديث المفضلة. حاول مرة أخرى. |
| messages: Wishlist.remove | Remove | إزالة |
| messages: Wishlist.removeLabel | Remove {title} from your wishlist | إزالة {title} من المفضلة |
| messages: Wishlist.gone | No longer available | لم يعد متاحًا |
| messages: Wishlist.goneBody | This product isn't sold any more. You can remove it from your list. | هذا المنتج لم يعد معروضًا للبيع. يمكنك إزالته من قائمتك. |
| messages: Wishlist.listLabel | Saved products | المنتجات المحفوظة |
| messages: Wishlist.alertAsk | Email me when it's back in stock | أرسلوا لي رسالة عند عودته إلى المخزون |
| messages: Wishlist.alertSet | You'll get one email when this is back in stock. | ستصلك رسالة واحدة عندما يعود هذا المنتج إلى المخزون. |
| messages: Wishlist.alertCancel | Cancel alert | إلغاء التنبيه |
| messages: Wishlist.alertAdded | Alert set. We'll email you once when it's back in stock. | تم ضبط التنبيه. سنرسل لك رسالة واحدة عند عودته إلى المخزون. |
| messages: Wishlist.alertRemoved | Alert cancelled. | تم إلغاء التنبيه. |
| messages: Wishlist.alertLimit | You already have {max} alerts waiting. Cancel one to add another. | لديك بالفعل {max} تنبيه قيد الانتظار. ألغِ تنبيهًا لتضيف آخر. |
| messages: Wishlist.alertInStock | This product is in stock now. | هذا المنتج متوفر الآن. |
| messages: Wishlist.alertUnavailable | An alert can't be set for this product. | لا يمكن ضبط تنبيه لهذا المنتج. |
| messages: Wishlist.alertError | We couldn't update your alert. Try again. | تعذر تحديث التنبيه. حاول مرة أخرى. |
| messages: Wishlist.signInHint | Sign in to save products. | سجّل الدخول لحفظ المنتجات. |
| messages: Wishlist.signIn | Sign in | تسجيل الدخول |
| messages: Invoice.print | Print or save as PDF | طباعة أو حفظ كملف PDF |
| messages: Invoice.printHint | Choose “Save as PDF” in the print window to keep a copy. | اختر «حفظ بصيغة PDF» من نافذة الطباعة للاحتفاظ بنسخة. |
| messages: Invoice.back | Back to the order | العودة إلى الطلب |
| messages: Invoice.documentsTitle | Documents | المستندات |
| messages: Invoice.view | View invoice | عرض الفاتورة |
| messages: Invoice.viewCredit | Credit note for return #{number} | إشعار دائن للمرتجع رقم {number} |
| messages: Invoice.title | Invoice | فاتورة |
| messages: Invoice.creditTitle | Credit note | إشعار دائن |
| messages: Invoice.metaTitle | Invoice | الفاتورة |
| messages: Invoice.metaDescription | The invoice for your order. | فاتورة طلبك. |
| messages: Invoice.creditMetaTitle | Credit note | إشعار دائن |
| messages: Invoice.creditMetaDescription | The credit note for your return. | الإشعار الدائن الخاص بمرتجعك. |
| messages: Invoice.notTax | This document is not a tax e-invoice. | هذا المستند ليس فاتورة ضريبية إلكترونية. |
| messages: Invoice.number | Document number | رقم المستند |
| messages: Invoice.issued | Issue date | تاريخ الإصدار |
| messages: Invoice.orderNumber | Order number | رقم الطلب |
| messages: Invoice.orderDate | Order date | تاريخ الطلب |
| messages: Invoice.seller | Seller | البائع |
| messages: Invoice.customer | Customer | العميل |
| messages: Invoice.taxNumber | Tax registration number | رقم التسجيل الضريبي |
| messages: Invoice.registerNumber | Commercial register number | رقم السجل التجاري |
| messages: Invoice.item | Item | الصنف |
| messages: Invoice.quantity | Qty | الكمية |
| messages: Invoice.amount | Amount | المبلغ |
| messages: Invoice.sku | SKU {sku} | رمز الصنف {sku} |
| messages: Invoice.bundle | Bundle | تجميعة |
| messages: Invoice.before | Before discount | قبل الخصم |
| messages: Invoice.discount | Discount | الخصم |
| messages: Invoice.vatIncluded | VAT included | شامل ضريبة القيمة المضافة |
| messages: Invoice.subtotal | Subtotal | المجموع الفرعي |
| messages: Invoice.promo | Discount code | كود الخصم |
| messages: Invoice.delivery | Delivery | التوصيل |
| messages: Invoice.total | Total | الإجمالي |
| messages: Invoice.vatGoods | VAT included (goods only) | ضريبة القيمة المضافة المشمولة (على المنتجات فقط) |
| messages: Invoice.payment | Payment method | طريقة الدفع |
| messages: Invoice.cod | Cash on Delivery | الدفع عند الاستلام |
| messages: Invoice.card | Card | بطاقة |
| messages: Invoice.forInvoice | Against invoice | مقابل الفاتورة |
| messages: Invoice.forReturn | Return number | رقم المرتجع |
| messages: Invoice.totalCredited | Total credited | إجمالي المبلغ الدائن |
| messages: Invoice.since | Returns and refunds since this invoice | المرتجعات والمبالغ المستردة منذ هذه الفاتورة |
| messages: Invoice.asOf | As of | حتى تاريخ |
| messages: Invoice.lessCredits | Invoice total less credit notes | إجمالي الفاتورة بعد خصم الإشعارات الدائنة |
| messages: Invoice.refundSent | Refund sent | تم إرسال المبلغ المسترد |
| messages: Invoice.reference | Reference | المرجع |
| messages: Admin.nav.title | Admin | الإدارة |
| messages: Admin.nav.label | Admin sections | أقسام الإدارة |
| messages: Admin.nav.open | Open the menu | افتح القائمة |
| messages: Admin.nav.close | Close the menu | أغلق القائمة |
| messages: Admin.nav.viewStore | View store | عرض المتجر |
| messages: Admin.nav.waiting | waiting: | في الانتظار: |
| messages: Admin.nav.groups.sell | Sales | المبيعات |
| messages: Admin.nav.groups.catalog | Catalog | الكتالوج |
| messages: Admin.nav.groups.people | People | العملاء |
| messages: Admin.nav.groups.content | Content | المحتوى |
| messages: Admin.nav.groups.store | Store | المتجر |
| messages: Admin.nav.roles.STAFF | Staff | موظف |
| messages: Admin.nav.roles.ADMIN | Administrator | مدير |
| messages: Admin.nav.roles.OWNER | Owner | المالك |
| messages: Admin.nav.home | Overview | نظرة عامة |
| messages: Admin.nav.visitors | Visitors | الزوار |
| messages: Admin.nav.orders | Orders | الطلبات |
| messages: Admin.nav.returns | Returns | المرتجعات |
| messages: Admin.nav.inventory | Stock | المخزون |
| messages: Admin.nav.products | Products | المنتجات |
| messages: Admin.nav.categories | Categories | الفئات |
| messages: Admin.nav.brands | Brands | العلامات التجارية |
| messages: Admin.nav.tags | Tags | الوسوم |
| messages: Admin.nav.promos | Promo codes | أكواد الخصم |
| messages: Admin.nav.shipping | Shipping | الشحن |
| messages: Admin.nav.customers | Customers | العملاء |
| messages: Admin.nav.reviews | Reviews | التقييمات |
| messages: Admin.nav.messages | Messages | الرسائل |
| messages: Admin.nav.branches | Branches | الفروع |
| messages: Admin.nav.faq | Questions | الأسئلة الشائعة |
| messages: Admin.nav.subscribers | Newsletter | النشرة البريدية |
| messages: Admin.nav.legal | Legal texts | النصوص القانونية |
| messages: Admin.nav.settings | Settings | الإعدادات |
| messages: Admin.nav.staff | Staff | فريق العمل |
| messages: Admin.nav.audit | Activity log | سجل النشاط |
| messages: Admin.nav.codes | Gift card codes | أكواد البطاقات |
| messages: Admin.nav.problems | Code problems | مشكلات الأكواد |
| messages: Admin.nav.signIn | Your sign-in and recovery codes | تسجيل دخولك ورموز الاسترداد |
| messages: Admin.common.keep | Keep it | تراجع |
| messages: Admin.common.save | Save | حفظ |
| messages: Admin.common.saving | Saving… | جارٍ الحفظ… |
| messages: Admin.common.saved | Saved. | تم الحفظ. |
| messages: Admin.common.search | Search | بحث |
| messages: Admin.common.filter | Apply | تطبيق |
| messages: Admin.common.clear | Clear | مسح |
| messages: Admin.common.all | All | الكل |
| messages: Admin.common.edit | Edit | تعديل |
| messages: Admin.common.delete | Delete | حذف |
| messages: Admin.common.quantityFor | Quantity for {title} | الكمية لـ {title} |
| messages: Admin.common.add | Add | إضافة |
| messages: Admin.common.cancel | Cancel | إلغاء |
| messages: Admin.common.back | Back | رجوع |
| messages: Admin.common.none | None | لا يوجد |
| messages: Admin.common.yes | Yes | نعم |
| messages: Admin.common.no | No | لا |
| messages: Admin.common.active | Visible | ظاهر |
| messages: Admin.common.hidden | Hidden | مخفي |
| messages: Admin.common.english | English | الإنجليزية |
| messages: Admin.common.arabic | Arabic | العربية |
| messages: Admin.common.optional | optional | اختياري |
| messages: Admin.common.actions | Actions | إجراءات |
| messages: Admin.common.results | {count, plural, =0 {Nothing found} one {# result} other {# results}} | {count, plural, =0 {لا توجد نتائج} one {نتيجة واحدة} two {نتيجتان} few {# نتائج} many {# نتيجة} other {# نتيجة}} |
| messages: Admin.common.unknown | Unknown | غير معروف |
| messages: Admin.errors.generic | Something went wrong. Nothing was changed. | حدث خطأ ما. لم يتغير شيء. |
| messages: Admin.errors.network | No connection to the server. Try again. | تعذّر الاتصال بالخادم. حاول مرة أخرى. |
| messages: Admin.errors.check_fields | Check the marked fields. | راجع الحقول المحددة. |
| messages: Admin.errors.invalid | Check this value. | راجع هذه القيمة. |
| messages: Admin.errors.required | Fill this in. | املأ هذا الحقل. |
| messages: Admin.errors.number | Enter a whole number. | أدخل رقمًا صحيحًا. |
| messages: Admin.errors.too_long | This is too long. | النص أطول من المسموح. |
| messages: Admin.errors.rate_limited | Too many tries. Wait a few minutes. | محاولات كثيرة. انتظر بضع دقائق. |
| messages: Admin.errors.signed_out | You were signed out. Sign in again. | تم تسجيل خروجك. سجّل الدخول من جديد. |
| messages: Admin.errors.step_up | Your code has expired. Reload the page and enter a new one. | انتهت صلاحية الرمز. أعد تحميل الصفحة وأدخل رمزًا جديدًا. |
| messages: Admin.errors.not_allowed | Your role can’t do this. | دورك لا يسمح بذلك. |
| messages: Admin.errors.wrong_code | That code isn’t right. Use the newest one from your app, or a recovery code you haven’t used. | الرمز غير صحيح. استخدم أحدث رمز في التطبيق، أو رمز استرداد لم تستخدمه. |
| messages: Admin.errors.already_enrolled | This is already set up. Reload the page. | تم الإعداد من قبل. أعد تحميل الصفحة. |
| messages: Admin.errors.not_enrolled | Set up your authenticator first. | أعدّ تطبيق المصادقة أولًا. |
| messages: Admin.errors.no_account | No account uses this email. | لا يوجد حساب بهذا البريد. |
| messages: Admin.errors.unverified_account | This account hasn’t verified its email yet. | لم يؤكد هذا الحساب بريده بعد. |
| messages: Admin.errors.own_role | You can’t change your own access. | لا يمكنك تغيير صلاحياتك بنفسك. |
| messages: Admin.errors.last_admin | The store needs at least one administrator. | يحتاج المتجر إلى مدير واحد على الأقل. |
| messages: Admin.errors.conflict | Something changed meanwhile. Reload the page. | تغيّر شيء في هذه الأثناء. أعد تحميل الصفحة. |
| messages: Admin.errors.no_order | That order doesn’t exist. | هذا الطلب غير موجود. |
| messages: Admin.errors.order_state | The order has moved on. Reload the page. | تغيّرت حالة الطلب. أعد تحميل الصفحة. |
| messages: Admin.errors.not_paid | This order isn’t paid yet. | لم يُدفع هذا الطلب بعد. |
| messages: Admin.errors.not_cancellable | This order can no longer be cancelled. | لم يعد إلغاء هذا الطلب ممكنًا. |
| messages: Admin.errors.return_state | This return has moved on. Reload the page. | تغيّرت حالة المرتجع. أعد تحميل الصفحة. |
| messages: Admin.errors.note_required | Tell the customer why. | وضّح السبب للعميل. |
| messages: Admin.errors.more_than_owed | That’s more than the customer is owed. | المبلغ أكبر من المستحق للعميل. |
| messages: Admin.errors.reference_used | This reference is already used. | هذا المرجع مستخدم من قبل. |
| messages: Admin.errors.reference_number | Enter the transfer’s reference, never an account or card number. | أدخل مرجع التحويل، وليس رقم حساب أو بطاقة. |
| messages: Admin.errors.amount | Enter an amount in EGP, for example 1250 or 1250.50. | أدخل مبلغًا بالجنيه، مثل 1250 أو 1250.50. |
| messages: Admin.errors.NEGATIVE_STOCK | Stock can’t go below zero. | لا يمكن أن يقل المخزون عن صفر. |
| messages: Admin.errors.BELOW_RESERVED | Some of these units are held for orders being paid. | بعض هذه القطع محجوزة لطلبات قيد الدفع. |
| messages: Admin.errors.slug | Use lowercase letters, numbers and hyphens. | استخدم حروفًا إنجليزية صغيرة وأرقامًا وشرطات. |
| messages: Admin.errors.sku | Use letters, numbers, dots, hyphens and underscores. | استخدم حروفًا إنجليزية وأرقامًا ونقاطًا وشرطات. |
| messages: Admin.errors.ean | This barcode isn’t valid. Check the digits. | الباركود غير صحيح. راجع الأرقام. |
| messages: Admin.errors.taken | Another one already uses this. | مستخدم من قبل. |
| messages: Admin.errors.compare_at | It must be higher than the price. | يجب أن يكون أعلى من السعر. |
| messages: Admin.errors.duplicate_part | A part is listed twice. Raise its quantity instead. | قطعة مكررة. زد كميتها بدلًا من ذلك. |
| messages: Admin.errors.two_parts | A bundle on sale needs at least two parts. | التجميعة المعروضة تحتاج قطعتين على الأقل. |
| messages: Admin.errors.spec | Check this specification. | راجع هذه المواصفة. |
| messages: Admin.errors.type_fixed | A product can’t change its type. | لا يمكن تغيير نوع المنتج. |
| messages: Admin.errors.in_bundle | A bundle still uses it. Change the bundle first. | ما زالت تجميعة تستخدمه. عدّل التجميعة أولًا. |
| messages: Admin.errors.no_price | One of them has no price yet. | أحدها ليس له سعر بعد. |
| messages: Admin.errors.pick_some | Select at least one product. | اختر منتجًا واحدًا على الأقل. |
| messages: Admin.errors.bad_image | That file isn’t a picture we can use. | هذا الملف ليس صورة صالحة. |
| messages: Admin.errors.image_size | That picture is larger than 5 MB. | الصورة أكبر من 5 ميجابايت. |
| messages: Admin.errors.too_many_images | A product can have 12 images. | للمنتج 12 صورة كحد أقصى. |
| messages: Admin.errors.video | Use a YouTube address. | استخدم رابط يوتيوب. |
| messages: Admin.errors.url | Use an address that starts with https:// | استخدم رابطًا يبدأ بـ https:// |
| messages: Admin.errors.own_child | A category can’t be inside itself. | لا يمكن وضع الفئة داخل نفسها. |
| messages: Admin.errors.too_deep | Categories go three levels deep at most. | ثلاثة مستويات كحد أقصى. |
| messages: Admin.errors.in_use | Something still uses it. | ما زال مستخدمًا. |
| messages: Admin.errors.csv_header | The file needs a header row with a sku column. | يحتاج الملف صف عناوين به عمود sku. |
| messages: Admin.errors.csv_rows | Import up to 2,000 rows at a time. | استورد 2000 صف كحد أقصى في المرة. |
| messages: Admin.errors.duplicate | This SKU is in the file twice. | هذا الرمز مكرر في الملف. |
| messages: Admin.errors.is_bundle | Bundles can’t be imported. | لا يمكن استيراد التجميعات. |
| messages: Admin.errors.unknown_value | This value isn’t known. | هذه القيمة غير معروفة. |
| messages: Admin.errors.promo_code | Use 3 to 32 letters, numbers, - and _. | استخدم من 3 إلى 32 حرفًا إنجليزيًا أو رقمًا أو - أو _. |
| messages: Admin.errors.promo_used | A used code can’t change. | لا يمكن تغيير كود مستخدم. |
| messages: Admin.errors.date | Choose a date and time. | اختر التاريخ والوقت. |
| messages: Admin.errors.date_order | This must come after the first one. | يجب أن يأتي هذا بعد الأول. |
| messages: Admin.errors.time | Enter a time, for example 10:00. | أدخل وقتًا، مثل 10:00. |
| messages: Admin.errors.phone | Check this phone number. | راجع رقم الهاتف. |
| messages: Admin.errors.egypt | That point is outside Egypt. | هذه النقطة خارج مصر. |
| messages: Admin.errors.too_short | Write a little more. | اكتب المزيد قليلًا. |
| messages: Admin.errors.email | Check this email address. | راجع عنوان البريد. |
| messages: Admin.errors.no_draft | Save a draft first. | احفظ مسودة أولًا. |
| messages: Admin.errors.summary_required | Say what changed, in both languages. | وضّح ما الذي تغيّر باللغتين. |
| messages: Admin.errors.notice_period | An important change needs at least 14 days’ notice. | التغيير المهم يحتاج إشعارًا قبل 14 يومًا على الأقل. |
| messages: Admin.errors.terms_update | Accept the new terms first. | وافق على الشروط الجديدة أولًا. |
| messages: Admin.errors.serial_format | Use letters, numbers, dots and dashes, one serial per line. | استخدم حروفًا إنجليزية وأرقامًا ونقاطًا وشرطات، رقم واحد في كل سطر. |
| messages: Admin.errors.serial_repeat | The same serial is written twice. | الرقم نفسه مكتوب مرتين. |
| messages: Admin.errors.serial_too_many | That’s more serials than units. | عدد الأرقام أكبر من عدد القطع. |
| messages: Admin.errors.serial_used | One of these was already sent with another order. | أحد هذه الأرقام أُرسل من قبل مع طلب آخر. |
| messages: Admin.errors.https | Use a full address that starts with https:// | استخدم عنوانًا كاملًا يبدأ بـ https:// |
| messages: Admin.errors.code_key_missing | This store has no key to encrypt codes yet. Add GIFT_CODE_KEY to the hosting settings and redeploy. | لا يوجد مفتاح لتشفير الأكواد بعد. أضف GIFT_CODE_KEY إلى إعدادات الاستضافة ثم أعد النشر. |
| messages: Admin.errors.no_codes | Paste at least one code. | ألصق كودًا واحدًا على الأقل. |
| messages: Admin.errors.too_many_codes | Upload 500 codes at most at a time. | ارفع 500 كود كحد أقصى في المرة. |
| messages: Admin.errors.code_not_free | This code is no longer free. | لم يعد هذا الكود متاحًا. |
| messages: Admin.errors.no_free_code | No free code is left for this card. Upload some first. | لا يوجد كود متاح لهذه البطاقة. ارفع أكوادًا أولًا. |
| messages: Admin.errors.problem_closed | This report is already closed. Reload the page. | هذا البلاغ مغلق بالفعل. أعد تحميل الصفحة. |
| messages: Admin.errors.nothing_paid | Nothing was paid for this code. | لم يُدفع شيء مقابل هذا الكود. |
| messages: Admin.errors.stock_gone | The items were sold meanwhile. Cancel this order and send the money back. | بيعت المنتجات في هذه الأثناء. ألغِ الطلب وأعد المبلغ. |
| messages: Admin.errors.owner_protected | The owner’s access can’t be changed. Only the owner can hand it over. | لا يمكن تغيير صلاحيات المالك. المالك وحده يستطيع نقل الملكية. |
| messages: Admin.errors.owner_needs_admin | Only an administrator who has set up a code app can become the owner. | لا يصبح مالكًا إلا مدير أعدّ تطبيق الأكواد. |
| messages: Admin.errors.owner_only | Only the owner can add, change or remove administrators. | المالك وحده يستطيع إضافة المديرين أو تغييرهم أو إزالتهم. |
| messages: Admin.errors.wrong_new_code | That isn’t the code the new phone shows now. | ليس هذا هو الرمز الظاهر الآن على الهاتف الجديد. |
| messages: Admin.twoStep.verifyTitle | Enter your code | أدخل الرمز |
| messages: Admin.twoStep.verifyBody | Open your authenticator app and type the 6-digit code. | افتح تطبيق المصادقة واكتب الرمز المكوّن من 6 أرقام. |
| messages: Admin.twoStep.enrollTitle | Protect your staff access | أمّن دخولك كموظف |
| messages: Admin.twoStep.enrollBody | Staff sign in with a code from their phone as well as a password. Set it up once. | يدخل الموظفون برمز من الهاتف إلى جانب كلمة المرور. تُعدّه مرة واحدة. |
| messages: Admin.twoStep.step1 | Install an authenticator app, such as Google Authenticator or Microsoft Authenticator. | ثبّت تطبيق مصادقة مثل Google Authenticator أو Microsoft Authenticator. |
| messages: Admin.twoStep.step2 | Scan this square with the app. | امسح هذا المربع بالتطبيق. |
| messages: Admin.twoStep.step3 | Type the 6-digit code it shows. | اكتب الرمز المكوّن من 6 أرقام الذي يظهر. |
| messages: Admin.twoStep.qrAlt | Setup code for your authenticator app | رمز الإعداد لتطبيق المصادقة |
| messages: Admin.twoStep.manual | Can’t scan it? Type this key instead | لا يمكنك المسح؟ اكتب هذا المفتاح |
| messages: Admin.twoStep.code | Code | الرمز |
| messages: Admin.twoStep.codeHint | From your app, or one of your recovery codes. | من التطبيق، أو أحد رموز الاسترداد. |
| messages: Admin.twoStep.verify | Continue | متابعة |
| messages: Admin.twoStep.confirm | Turn it on | تفعيل |
| messages: Admin.twoStep.checking | Checking… | جارٍ التحقق… |
| messages: Admin.twoStep.recoveryTitle | Keep these recovery codes | احتفظ برموز الاسترداد |
| messages: Admin.twoStep.recoveryBody | Each works once if you lose your phone. Save them somewhere safe: you won’t see them again. | كل رمز يعمل مرة واحدة إذا فقدت هاتفك. احفظها في مكان آمن: لن تراها مرة أخرى. |
| messages: Admin.twoStep.recoveryDone | I saved them | حفظتها |
| messages: Admin.twoStep.noCode | Can’t get a code? | لا يمكنك الحصول على رمز؟ |
| messages: Admin.twoStep.noCodeRecovery | Type one of your recovery codes in the same box. They look like ABCD-EFGH-JKLM-NPQR, and you saved them when you set up the app. Each works once. | اكتب أحد رموز الاسترداد في الخانة نفسها. شكلها ABCD-EFGH-JKLM-NPQR، وقد حفظتها عند إعداد التطبيق. كل رمز يعمل مرة واحدة. |
| messages: Admin.twoStep.noCodeReset | No recovery codes? Ask the owner or an administrator to reset your code app on the Staff page. | ليست لديك رموز استرداد؟ اطلب من المالك أو أحد المديرين إعادة ضبط تطبيق الرموز من صفحة «فريق العمل». |
| messages: Admin.twoStep.noCodeOwner | Are you the owner? Reset it from the computer the store is managed from. The store’s handbook says how, under “Lost phone”. | هل أنت المالك؟ أعد ضبطه من الجهاز الذي يُدار منه المتجر. الطريقة في دليل المتجر تحت عنوان «Lost phone». |
| messages: Admin.twoStep.copy | Copy | نسخ |
| messages: Admin.twoStep.copied | Copied. | تم النسخ. |
| messages: Admin.twoStep.copyFailed | Couldn’t copy. Select the codes and copy them yourself. | تعذّر النسخ. حدّد الرموز وانسخها بنفسك. |
| messages: Admin.twoStep.download | Save as a file | حفظ كملف |
| messages: Admin.twoStep.signInTitle | Your sign-in | تسجيل دخولك |
| messages: Admin.twoStep.signInBody | How you get into the back office when your phone isn’t with you, or when you have a new one. | كيف تدخل إلى لوحة الإدارة عندما لا يكون هاتفك معك، أو عندما تستخدم هاتفًا جديدًا. |
| messages: Admin.twoStep.codesTitle | Recovery codes | رموز الاسترداد |
| messages: Admin.twoStep.codesLeft | {count, plural, =0 {No recovery codes left} one {# recovery code left} other {# recovery codes left}} | {count, plural, =0 {لم يتبقَّ أي رمز استرداد} one {تبقّى رمز استرداد واحد} two {تبقّى رمزا استرداد} few {تبقّت # رموز استرداد} many {تبقّى # رمز استرداد} other {تبقّى # رمز استرداد}} |
| messages: Admin.twoStep.codesBody | A recovery code opens the back office instead of the code from your app. Keep them away from your phone. New codes replace all the old ones. | يفتح رمز الاسترداد لوحة الإدارة بدلًا من رمز التطبيق. احفظ الرموز بعيدًا عن هاتفك. الرموز الجديدة تلغي كل الرموز القديمة. |
| messages: Admin.twoStep.currentCode | A code to confirm it’s you | رمز لتأكيد هويتك |
| messages: Admin.twoStep.currentCodeHint | The next one from your app, or a recovery code. | الرمز التالي من التطبيق، أو أحد رموز الاسترداد. |
| messages: Admin.twoStep.renew | Get new codes | الحصول على رموز جديدة |
| messages: Admin.twoStep.phoneTitle | Code app | تطبيق الرموز |
| messages: Admin.twoStep.phoneBody | New phone, or lost the old one? Set up the app again here. The old phone works until you finish, and you get new recovery codes. | هاتف جديد، أو فقدت القديم؟ أعدّ التطبيق من جديد هنا. يظل الهاتف القديم يعمل حتى تنتهي، وتحصل على رموز استرداد جديدة. |
| messages: Admin.twoStep.newPhone | Set up a new phone | إعداد هاتف جديد |
| messages: Admin.twoStep.newStep3 | Type the code the new phone shows, then a code to confirm it’s you. | اكتب الرمز الذي يظهر على الهاتف الجديد، ثم رمزًا لتأكيد هويتك. |
| messages: Admin.twoStep.newCode | Code from the new phone | الرمز من الهاتف الجديد |
| messages: Admin.twoStep.newPhoneConfirm | Use this phone | استخدام هذا الهاتف |
| messages: Admin.orderStatus.PENDING | New | جديد |
| messages: Admin.orderStatus.CONFIRMED | Confirmed | مؤكد |
| messages: Admin.orderStatus.PACKED | Packed | تم التجهيز |
| messages: Admin.orderStatus.SHIPPED | Shipped | تم الشحن |
| messages: Admin.orderStatus.DELIVERED | Delivered | تم التسليم |
| messages: Admin.orderStatus.CANCELLED | Cancelled | ملغي |
| messages: Admin.orderStatus.RETURNED | Returned | مرتجع |
| messages: Admin.paymentStatus.UNPAID | Not paid | غير مدفوع |
| messages: Admin.paymentStatus.PAID | Paid | مدفوع |
| messages: Admin.paymentStatus.AWAITING | Waiting for payment | في انتظار الدفع |
| messages: Admin.paymentStatus.ABANDONED | Never paid | لم يُدفع |
| messages: Admin.paymentStatus.REFUND_DUE | Refund due | استرداد مستحق |
| messages: Admin.paymentStatus.REFUNDED | Refunded | تم الاسترداد |
| messages: Admin.method.COD | Cash on Delivery | الدفع عند الاستلام |
| messages: Admin.method.CARD | Card | بطاقة |
| messages: Admin.method.TRANSFER | Transfer | تحويل |
| messages: Admin.overview.title | Overview | نظرة عامة |
| messages: Admin.overview.ordersPaused | Orders are paused for the whole store. Turn them back on under Store settings. | الطلبات متوقفة مؤقتًا في المتجر كله. يمكنك استئنافها من إعدادات المتجر. |
| messages: Admin.overview.range | Period | الفترة |
| messages: Admin.overview.days | {days} days | {days} يومًا |
| messages: Admin.overview.revenue | Sales | المبيعات |
| messages: Admin.overview.orders | Orders | الطلبات |
| messages: Admin.overview.average | Average order | متوسط الطلب |
| messages: Admin.overview.customers | New customers | عملاء جدد |
| messages: Admin.overview.up | {percent}% more than the {days} days before | أعلى بنسبة {percent}% من الـ{days} يومًا السابقة |
| messages: Admin.overview.down | {percent}% less than the {days} days before | أقل بنسبة {percent}% من الـ{days} يومًا السابقة |
| messages: Admin.overview.same | Same as the {days} days before | مثل الـ{days} يومًا السابقة |
| messages: Admin.overview.noBefore | Nothing to compare with yet | لا يوجد ما نقارن به بعد |
| messages: Admin.overview.chartTitle | Sales per day | المبيعات اليومية |
| messages: Admin.overview.chartLabel | Bar chart of sales per day. The table below holds the same numbers. | رسم أعمدة للمبيعات اليومية. الجدول أدناه يعرض الأرقام نفسها. |
| messages: Admin.overview.showTable | Show as a table | عرض كجدول |
| messages: Admin.overview.day | Day | اليوم |
| messages: Admin.overview.needsYou | Waiting for you | في انتظارك |
| messages: Admin.overview.newOrders | {count, plural, one {# new order} other {# new orders}} | {count, plural, one {طلب جديد واحد} two {طلبان جديدان} few {# طلبات جديدة} many {# طلبًا جديدًا} other {# طلب جديد}} |
| messages: Admin.overview.openReturns | {count, plural, one {# open return} other {# open returns}} | {count, plural, one {مرتجع مفتوح واحد} two {مرتجعان مفتوحان} few {# مرتجعات مفتوحة} many {# مرتجعًا مفتوحًا} other {# مرتجع مفتوح}} |
| messages: Admin.overview.refunds | {count, plural, one {# refund to send} other {# refunds to send}} | {count, plural, one {مبلغ واحد يجب رده} two {مبلغان يجب ردهما} few {# مبالغ يجب ردها} many {# مبلغًا يجب رده} other {# مبلغ يجب رده}} |
| messages: Admin.overview.newMessages | {count, plural, one {# new message} other {# new messages}} | {count, plural, one {رسالة جديدة واحدة} two {رسالتان جديدتان} few {# رسائل جديدة} many {# رسالة جديدة} other {# رسالة جديدة}} |
| messages: Admin.overview.lowStock | {count, plural, one {# product low on stock} other {# products low on stock}} | {count, plural, one {منتج واحد أوشك على النفاد} two {منتجان أوشكا على النفاد} few {# منتجات أوشكت على النفاد} many {# منتجًا أوشك على النفاد} other {# منتج أوشك على النفاد}} |
| messages: Admin.overview.allClear | Nothing is waiting. Well done. | لا شيء في الانتظار. أحسنت. |
| messages: Admin.overview.top | Best sellers | الأكثر مبيعًا |
| messages: Admin.overview.units | {count, plural, one {# unit} other {# units}} | {count, plural, one {قطعة واحدة} two {قطعتان} few {# قطع} many {# قطعة} other {# قطعة}} |
| messages: Admin.overview.noSales | No sales in this period. | لا مبيعات في هذه الفترة. |
| messages: Admin.overview.latest | Latest orders | أحدث الطلبات |
| messages: Admin.overview.lowest | Lowest stock | أقل المخزون |
| messages: Admin.overview.openProblems | {count, plural, one {# code problem to answer} other {# code problems to answer}} | {count, plural, one {مشكلة كود واحدة تحتاج ردًا} two {مشكلتا أكواد تحتاجان ردًا} few {# مشكلات أكواد تحتاج ردًا} many {# مشكلة أكواد تحتاج ردًا} other {# مشكلة أكواد تحتاج ردًا}} |
| messages: Admin.overview.lowCodes | {count, plural, one {# gift card is running out of codes} other {# gift cards are running out of codes}} | {count, plural, one {بطاقة هدايا واحدة أوشكت أكوادها على النفاد} two {بطاقتا هدايا أوشكت أكوادهما على النفاد} few {# بطاقات هدايا أوشكت أكوادها على النفاد} many {# بطاقة هدايا أوشكت أكوادها على النفاد} other {# بطاقة هدايا أوشكت أكوادها على النفاد}} |
| messages: Admin.visitors.title | Visitors | الزوار |
| messages: Admin.visitors.body | Counted without cookies or names. A person counts once a day. Search robots and administrators are left out. | العدّ بلا ملفات ارتباط ولا أسماء. يُحسب الشخص مرة واحدة في اليوم، ولا تُحسب روبوتات البحث ولا المديرون. |
| messages: Admin.visitors.visitors | Visitors | الزوار |
| messages: Admin.visitors.views | Pages viewed | الصفحات المعروضة |
| messages: Admin.visitors.perVisitor | Pages per visitor | صفحات لكل زائر |
| messages: Admin.visitors.people | {count, plural, one {# visitor} other {# visitors}} | {count, plural, zero {لا زوار} one {زائر واحد} two {زائران} few {# زوار} many {# زائرًا} other {# زائر}} |
| messages: Admin.visitors.pageViews | {count, plural, one {# page} other {# pages}} | {count, plural, zero {لا صفحات} one {صفحة واحدة} two {صفحتان} few {# صفحات} many {# صفحة} other {# صفحة}} |
| messages: Admin.visitors.chartTitle | Visitors per day | الزوار يوميًا |
| messages: Admin.visitors.chartLabel | Visitors per day. Use the arrow keys to read each day. | الزوار يوميًا. استخدم مفاتيح الأسهم لقراءة كل يوم. |
| messages: Admin.visitors.sources | Where they come from | من أين يأتون |
| messages: Admin.visitors.direct | Typed in, bookmark or app | كتابة العنوان أو مفضلة أو تطبيق |
| messages: Admin.visitors.pages | Most viewed pages | الصفحات الأكثر مشاهدة |
| messages: Admin.visitors.otherPages | Other pages | صفحات أخرى |
| messages: Admin.visitors.checkout | Checkout | إتمام الطلب |
| messages: Admin.visitors.searches | Searched, nothing found | بحثوا ولم يجدوا |
| messages: Admin.visitors.searchesHint | Ideas for products to add or words to use. | أفكار لمنتجات تضيفها أو كلمات تستخدمها. |
| messages: Admin.visitors.empty | Nothing counted yet. | لم يُحسب شيء بعد. |
| messages: Admin.visitors.noSearches | Every search found something. | كل عمليات البحث وجدت نتائج. |
| messages: Admin.orders.title | Orders | الطلبات |
| messages: Admin.orders.searchLabel | Order number, name, email or phone | رقم الطلب أو الاسم أو البريد أو الهاتف |
| messages: Admin.orders.status | Status | الحالة |
| messages: Admin.orders.payment | Payment | الدفع |
| messages: Admin.orders.paymentAny | Any payment | أي حالة دفع |
| messages: Admin.orders.paymentUnpaid | Not paid | غير مدفوع |
| messages: Admin.orders.paymentPaid | Paid | مدفوع |
| messages: Admin.orders.paymentRefund | Refund due | استرداد مستحق |
| messages: Admin.orders.number | Order | الطلب |
| messages: Admin.orders.customer | Customer | العميل |
| messages: Admin.orders.placed | Placed | تاريخ الطلب |
| messages: Admin.orders.total | Total | الإجمالي |
| messages: Admin.orders.empty | No orders here | لا توجد طلبات هنا |
| messages: Admin.orders.emptyBody | Try another filter or search. | جرّب فلترًا أو بحثًا آخر. |
| messages: Admin.orders.select | Select order {number} | حدّد الطلب {number} |
| messages: Admin.orders.selectAll | Select all on this page | حدّد كل ما في الصفحة |
| messages: Admin.orders.selected | {count, plural, =0 {None selected} one {# order selected} other {# orders selected}} | {count, plural, =0 {لم يُحدد شيء} one {طلب واحد محدد} two {طلبان محددان} few {# طلبات محددة} many {# طلبًا محددًا} other {# طلب محدد}} |
| messages: Admin.orders.cancelSelected | Cancel selected | ألغِ المحدد |
| messages: Admin.orders.blockToo | Also stop these customers from ordering | وامنع هؤلاء العملاء من الطلب أيضًا |
| messages: Admin.orders.cancelSelectedHint | For fake orders. The items go back into stock and nobody gets an email. An order that is already paid stays. | للطلبات الوهمية. تعود المنتجات إلى المخزون ولا تصل رسالة لأحد. ويبقى الطلب المدفوع كما هو. |
| messages: Admin.orders.cancelSelectedConfirm | Cancel {count, plural, one {# order} other {# orders}}? This cannot be undone. | إلغاء {count, plural, one {طلب واحد} two {طلبين} few {# طلبات} many {# طلبًا} other {# طلب}}؟ لا يمكن التراجع. |
| messages: Admin.orders.cancelledMany | {done} cancelled, {kept} left as they were. | أُلغي {done}، وبقي {kept} كما هو. |
| messages: Admin.orders.newCustomer | New customer | عميل جديد |
| messages: Admin.order.title | Order {number} | الطلب {number} |
| messages: Admin.order.placedOn | Placed {date} | بتاريخ {date} |
| messages: Admin.order.next | Next step | الخطوة التالية |
| messages: Admin.order.done | Nothing left to do on this order. | لا يوجد ما يلزم عمله في هذا الطلب. |
| messages: Admin.order.waitingCard | Waiting for the customer to pay by card. It closes by itself if they don’t. | في انتظار دفع العميل بالبطاقة. يُغلق تلقائيًا إن لم يدفع. |
| messages: Admin.order.to.CONFIRMED | Confirm order | تأكيد الطلب |
| messages: Admin.order.to.PACKED | Mark as packed | تم التجهيز |
| messages: Admin.order.to.SHIPPED | Mark as shipped | تم الشحن |
| messages: Admin.order.to.DELIVERED | Mark as delivered | تم التسليم |
| messages: Admin.order.codDelivered | Marking it delivered records {amount} as collected in cash. | عند تسجيل التسليم يُسجَّل تحصيل {amount} نقدًا. |
| messages: Admin.order.carrier | Courier | شركة الشحن |
| messages: Admin.order.tracking | Tracking number | رقم التتبع |
| messages: Admin.order.saveTracking | Save tracking | حفظ التتبع |
| messages: Admin.order.shippedNote | The customer gets an email with these details. | يصل العميل بريد بهذه التفاصيل. |
| messages: Admin.order.cancel | Cancel order | إلغاء الطلب |
| messages: Admin.order.cancelReason | Reason, for your records | السبب، لسجلاتكم |
| messages: Admin.order.cancelQuestion | Cancel this order? The units go back into stock and the customer gets an email. | إلغاء هذا الطلب؟ تعود القطع إلى المخزون ويصل العميل بريد. |
| messages: Admin.order.refused | Parcel refused | رُفض الاستلام |
| messages: Admin.order.refusedQuestion | Did the parcel come back unopened? The units go back into stock. | هل عادت الشحنة دون فتح؟ تعود القطع إلى المخزون. |
| messages: Admin.order.updated | Order updated. | تم تحديث الطلب. |
| messages: Admin.order.items | Items | المنتجات |
| messages: Admin.order.sku | SKU {sku} | رمز {sku} |
| messages: Admin.order.qty | × {count} | × {count} |
| messages: Admin.order.subtotal | Items total | إجمالي المنتجات |
| messages: Admin.order.discount | Promo {code} | كود {code} |
| messages: Admin.order.delivery | Delivery | التوصيل |
| messages: Admin.order.vat | VAT inside the price | الضريبة ضمن السعر |
| messages: Admin.order.margin | Margin on goods | هامش الربح على المنتجات |
| messages: Admin.order.customer | Customer | العميل |
| messages: Admin.order.deliverTo | Deliver to | التوصيل إلى |
| messages: Admin.order.guestGone | Account deleted | الحساب محذوف |
| messages: Admin.order.openCustomer | Open customer | افتح صفحة العميل |
| messages: Admin.order.payment | Payment | الدفع |
| messages: Admin.order.collected | Received | المُحصَّل |
| messages: Admin.order.refunded | Sent back | المُعاد |
| messages: Admin.order.owed | Owed to the customer | مستحق للعميل |
| messages: Admin.order.documents | Documents | المستندات |
| messages: Admin.order.print | Print invoice | طباعة الفاتورة |
| messages: Admin.order.packingSlip | Print packing slip | طباعة ورقة التجهيز |
| messages: Admin.order.history | History | السجل |
| messages: Admin.order.by | by {name} | بواسطة {name} |
| messages: Admin.order.system | automatic | تلقائي |
| messages: Admin.order.theCustomer | the customer | العميل |
| messages: Admin.order.notes | Staff notes | ملاحظات الفريق |
| messages: Admin.order.noteLabel | Add a note (customers never see it) | أضف ملاحظة (لا يراها العملاء) |
| messages: Admin.order.addNote | Add note | إضافة |
| messages: Admin.order.returns | Returns | المرتجعات |
| messages: Admin.order.refundTitle | Record a refund | تسجيل استرداد |
| messages: Admin.order.refundBody | Send the money first, then record it here. The customer gets an email. | أرسل المبلغ أولًا، ثم سجّله هنا. يصل العميل بريد. |
| messages: Admin.order.amount | Amount in EGP | المبلغ بالجنيه |
| messages: Admin.order.refundMethod | Sent by | طريقة الإرسال |
| messages: Admin.order.reference | Transfer reference | مرجع التحويل |
| messages: Admin.order.forReturn | For return | للمرتجع |
| messages: Admin.order.wholeOrder | The whole order | الطلب كاملًا |
| messages: Admin.order.recordRefund | Record refund | تسجيل الاسترداد |
| messages: Admin.order.refundSaved | Refund recorded. | تم تسجيل الاسترداد. |
| messages: Admin.order.refundMethods.CARD_REVERSAL | Back to the card | إلى البطاقة |
| messages: Admin.order.refundMethods.BANK_TRANSFER | Bank transfer | تحويل بنكي |
| messages: Admin.order.refundMethods.MOBILE_WALLET | Mobile wallet | محفظة إلكترونية |
| messages: Admin.order.refundMethods.CASH | Cash | نقدًا |
| messages: Admin.order.eventNote.refused | refused at the door | رُفض عند الباب |
| messages: Admin.order.eventNote.payment_expired | payment time ran out | انتهى وقت الدفع |
| messages: Admin.order.eventNote.return_received | everything came back | عاد كل شيء |
| messages: Admin.order.eventNote.codes_delivered | codes delivered | تم تسليم الأكواد |
| messages: Admin.order.total | Total | الإجمالي |
| messages: Admin.order.serials | Serial numbers: {done} of {units} | الأرقام التسلسلية: {done} من {units} |
| messages: Admin.order.serialsLabel | Serial numbers | الأرقام التسلسلية |
| messages: Admin.order.serialsHint | Scan or type one per line. The customer sees them with the warranty date. | امسح أو اكتب رقمًا في كل سطر. يراها العميل مع تاريخ الضمان. |
| messages: Admin.order.serialsSave | Save serial numbers | حفظ الأرقام التسلسلية |
| messages: Admin.order.refundAuto | A refund you make in Paymob for this payment is recorded here by itself, usually within a minute. Record it by hand only if it does not appear. | عند رد المبلغ من لوحة Paymob يُسجَّل هنا تلقائيًا، عادةً خلال دقيقة. سجّله يدويًا فقط إذا لم يظهر. |
| messages: Admin.order.gatewayRefund | The payment service says {amount} was sent back to the card ({reference}), but it is not recorded here. | تفيد خدمة الدفع بأنه تم رد {amount} إلى البطاقة ({reference})، لكنه غير مسجل هنا. |
| messages: Admin.order.gatewayRefundOwed | Check it, then press Record refund. The amount and reference are filled in. | راجع البيانات ثم اضغط على «تسجيل الاسترداد». المبلغ والمرجع مكتوبان بالفعل. |
| messages: Admin.order.gatewayRefundOpen | Nothing is owed on this order yet. Cancel it or receive the return first, then record the refund. | لا يوجد مبلغ مستحق على هذا الطلب بعد. ألغِ الطلب أو استلم المرتجع أولًا، ثم سجّل الاسترداد. |
| messages: Admin.order.waitingTransfer | Waiting for the money. An administrator confirms it. | في انتظار المبلغ. يؤكده مدير. |
| messages: Admin.order.transferCheck | Check that {amount} is in your account first. Then write its reference here. | تأكد أولًا من وصول {amount} إلى حسابك، ثم اكتب مرجع التحويل هنا. |
| messages: Admin.order.transferReference | Reference of the transfer | مرجع التحويل |
| messages: Admin.order.transferReferenceHint | From the InstaPay, wallet or bank message. One reference pays for one order only. | من رسالة إنستاباي أو المحفظة أو البنك. كل مرجع يدفع طلبًا واحدًا فقط. |
| messages: Admin.order.transferPaid | Money received | وصل المبلغ |
| messages: Admin.order.transferPaidCodes | Money received, deliver the codes | وصل المبلغ، سلّم الأكواد |
| messages: Admin.order.codesWaiting | This order is paid, and its codes wait until you have looked at it. | هذا الطلب مدفوع، وأكواده تنتظر حتى تراجعه. |
| messages: Admin.order.deliverCodes | Deliver the codes | سلّم الأكواد |
| messages: Admin.order.codeOpened | opened {date}, shown {count, plural, one {once} other {# times}} | فُتح {date}، وعُرض {count, plural, one {مرة واحدة} two {مرتين} few {# مرات} many {# مرة} other {# مرة}} |
| messages: Admin.order.codeClosed | not opened yet | لم يُفتح بعد |
| messages: Admin.order.codeReport | Report {number} | البلاغ {number} |
| messages: Admin.returns.title | Returns | المرتجعات |
| messages: Admin.returns.open | Open | المفتوحة |
| messages: Admin.returns.all | All | الكل |
| messages: Admin.returns.number | Return | المرتجع |
| messages: Admin.returns.order | Order | الطلب |
| messages: Admin.returns.reason | Reason | السبب |
| messages: Admin.returns.refund | Refund | المبلغ |
| messages: Admin.returns.asked | Asked | تاريخ الطلب |
| messages: Admin.returns.status | Status | الحالة |
| messages: Admin.returns.empty | No returns waiting | لا مرتجعات في الانتظار |
| messages: Admin.returns.statuses.REQUESTED | To check | للمراجعة |
| messages: Admin.returns.statuses.APPROVED | Waiting for the items | في انتظار المنتجات |
| messages: Admin.returns.statuses.REJECTED | Rejected | مرفوض |
| messages: Admin.returns.statuses.CANCELLED | Cancelled | ملغي |
| messages: Admin.returns.statuses.RECEIVED | Items received | تم استلام المنتجات |
| messages: Admin.returns.reasons.CHANGE_OF_MIND | Changed their mind | غيّر رأيه |
| messages: Admin.returns.reasons.DEFECTIVE | Doesn’t work | لا يعمل |
| messages: Admin.returns.reasons.DAMAGED | Arrived damaged | وصل تالفًا |
| messages: Admin.returns.reasons.WRONG_ITEM | Not what they ordered | ليس ما طلبه |
| messages: Admin.returns.customerNote | Customer’s note | ملاحظة العميل |
| messages: Admin.returns.approve | Approve | موافقة |
| messages: Admin.returns.reject | Reject | رفض |
| messages: Admin.returns.note | Note to the customer (needed to reject) | ملاحظة للعميل (مطلوبة عند الرفض) |
| messages: Admin.returns.receive | Items arrived | وصلت المنتجات |
| messages: Admin.returns.restock | Put the units back on sale | أعد القطع إلى البيع |
| messages: Admin.returns.updated | Return updated. | تم تحديث المرتجع. |
| messages: Admin.stock.title | Stock | المخزون |
| messages: Admin.stock.paused | Orders paused | الطلب متوقف مؤقتًا |
| messages: Admin.stock.search | Name, SKU, part number or barcode | الاسم أو الرمز أو رقم القطعة أو الباركود |
| messages: Admin.stock.low | Running low | أوشك على النفاد |
| messages: Admin.stock.out | Sold out | نفد |
| messages: Admin.stock.product | Product | المنتج |
| messages: Admin.stock.onHand | On the shelf | على الرف |
| messages: Admin.stock.reserved | Held for payments | محجوز للدفع |
| messages: Admin.stock.available | Can be sold | متاح للبيع |
| messages: Admin.stock.state | State | الحالة |
| messages: Admin.stock.ok | In stock | متوفر |
| messages: Admin.stock.empty | No products here | لا توجد منتجات هنا |
| messages: Admin.stock.change | Change the stock | تعديل المخزون |
| messages: Admin.stock.delta | Units to add or remove | القطع المضافة أو المخصومة |
| messages: Admin.stock.deltaHint | Use a minus sign to remove, for example -2. | استخدم علامة السالب للخصم، مثل -2. |
| messages: Admin.stock.reason | Reason | السبب |
| messages: Admin.stock.note | Note | ملاحظة |
| messages: Admin.stock.apply | Apply change | تطبيق |
| messages: Admin.stock.applied | Stock updated. | تم تحديث المخزون. |
| messages: Admin.stock.history | History | السجل |
| messages: Admin.stock.after | After | بعد التغيير |
| messages: Admin.stock.when | When | الوقت |
| messages: Admin.stock.who | Who | من |
| messages: Admin.stock.historyEmpty | No changes yet. | لا تغييرات بعد. |
| messages: Admin.stock.reasons.RECEIVED | Goods received | استلام بضاعة |
| messages: Admin.stock.reasons.SOLD | Sold | بيع |
| messages: Admin.stock.reasons.CANCEL_RESTOCK | Order cancelled | إلغاء طلب |
| messages: Admin.stock.reasons.RETURN_RESTOCK | Returned | مرتجع |
| messages: Admin.stock.reasons.DAMAGED | Damaged or lost | تالف أو مفقود |
| messages: Admin.stock.reasons.CORRECTION | Correction | تصحيح |
| messages: Admin.stock.reasons.COUNT | Stock count | جرد |
| messages: Admin.stock.reasons.OTHER | Other | أخرى |
| messages: Admin.slip.title | Packing slip | ورقة تجهيز |
| messages: Admin.slip.picked | Picked | تم التجهيز |
| messages: Admin.slip.quantity | Quantity | الكمية |
| messages: Admin.slip.collect | Collect {amount} in cash | يُحصَّل {amount} نقدًا |
| messages: Admin.slip.paid | Paid ({method}) | مدفوع ({method}) |
| messages: Admin.products.title | Products | المنتجات |
| messages: Admin.products.search | Name, SKU, part number or barcode | الاسم أو الرمز أو رقم القطعة أو الباركود |
| messages: Admin.products.export | Export | تصدير |
| messages: Admin.products.import | Import | استيراد |
| messages: Admin.products.newProduct | New product | منتج جديد |
| messages: Admin.products.newBundle | New bundle | تجميعة جديدة |
| messages: Admin.products.newHint | Save it as a draft first; images and showcase blocks come next. | احفظه كمسودة أولًا، ثم أضف الصور وأقسام العرض. |
| messages: Admin.products.anyStatus | Any status | أي حالة |
| messages: Admin.products.type | Type | النوع |
| messages: Admin.products.anyType | Parts and bundles | القطع والتجميعات |
| messages: Admin.products.part | Parts | القطع |
| messages: Admin.products.bundle | Bundles | التجميعات |
| messages: Admin.products.anyCategory | Every category | كل الفئات |
| messages: Admin.products.empty | No products match | لا توجد منتجات مطابقة |
| messages: Admin.products.product | Product | المنتج |
| messages: Admin.products.stock | Can be sold | متاح للبيع |
| messages: Admin.products.sold | Sold | المباع |
| messages: Admin.products.pick | Select {title} | اختر {title} |
| messages: Admin.products.pickAll | Select everything on this page | اختر كل ما في الصفحة |
| messages: Admin.products.bulk | Change the selected products | تعديل المنتجات المختارة |
| messages: Admin.products.picked | {count, plural, one {# selected} other {# selected}} | {count, plural, one {منتج واحد مختار} two {منتجان مختاران} few {# منتجات مختارة} many {# منتجًا مختارًا} other {# منتج مختار}} |
| messages: Admin.products.make.ACTIVE | Publish | نشر |
| messages: Admin.products.make.DRAFT | Make draft | تحويل لمسودة |
| messages: Admin.products.make.ARCHIVED | Archive | أرشفة |
| messages: Admin.products.priceBy | Change price by | تغيير السعر بنسبة |
| messages: Admin.products.pauseOrders | Pause orders | إيقاف الطلب مؤقتًا |
| messages: Admin.products.resumeOrders | Resume orders | استئناف الطلب |
| messages: Admin.products.paused | Orders paused | الطلب متوقف مؤقتًا |
| messages: Admin.products.applyPrice | Change prices | تغيير الأسعار |
| messages: Admin.products.bulkDone | Products updated. | تم تحديث المنتجات. |
| messages: Admin.products.newGift | New gift card | بطاقة هدايا جديدة |
| messages: Admin.products.gift | Gift cards | بطاقات هدايا |
| messages: Admin.products.newGiftHint | Save it first. Then upload its codes and pictures on the same page. | احفظها أولًا، ثم ارفع أكوادها وصورها من الصفحة نفسها. |
| messages: Admin.product.basics | Basics | الأساسيات |
| messages: Admin.product.titleEn | Name in English | الاسم بالإنجليزية |
| messages: Admin.product.titleAr | Name in Arabic | الاسم بالعربية |
| messages: Admin.product.category | Category | الفئة |
| messages: Admin.product.brand | Brand | العلامة التجارية |
| messages: Admin.product.choose | Choose… | اختر… |
| messages: Admin.product.sku | SKU | رمز المنتج |
| messages: Admin.product.model | Model | الموديل |
| messages: Admin.product.mpn | Manufacturer part number | رقم القطعة من الشركة المصنّعة |
| messages: Admin.product.ean | Barcode | الباركود |
| messages: Admin.product.slug | Page address | عنوان الصفحة |
| messages: Admin.product.slugHint | The old address keeps working if you change it. | العنوان القديم يظل يعمل إذا غيّرته. |
| messages: Admin.product.parts | Parts | القطع |
| messages: Admin.product.partsHint | A bundle’s stock comes from its parts. | مخزون التجميعة يأتي من قطعها. |
| messages: Admin.product.noParts | No parts yet. | لا توجد قطع بعد. |
| messages: Admin.product.inStock | {count} in stock | {count} في المخزون |
| messages: Admin.product.quantity | Qty | الكمية |
| messages: Admin.product.moveUp | Move up: {title} | انقل لأعلى: {title} |
| messages: Admin.product.moveDown | Move down: {title} | انقل لأسفل: {title} |
| messages: Admin.product.removePart | Remove: {title} | إزالة: {title} |
| messages: Admin.product.removeItem | Remove: {title} | إزالة: {title} |
| messages: Admin.product.addPart | Add a part | أضف قطعة |
| messages: Admin.product.specs | Specifications | المواصفات |
| messages: Admin.product.specsHint | Shoppers filter by these. * is needed to publish. | يستخدمها العملاء في الفلاتر. * مطلوب للنشر. |
| messages: Admin.product.listHint | Separate with commas. | افصل بفواصل. |
| messages: Admin.product.description | Description | الوصف |
| messages: Admin.product.shortEn | Short text in English | نص قصير بالإنجليزية |
| messages: Admin.product.shortAr | Short text in Arabic | نص قصير بالعربية |
| messages: Admin.product.longEn | Full text in English | النص الكامل بالإنجليزية |
| messages: Admin.product.longAr | Full text in Arabic | النص الكامل بالعربية |
| messages: Admin.product.longHint | An empty line starts a paragraph. Start a line with - for a list and with # for a small heading. | سطر فارغ يبدأ فقرة جديدة. ابدأ السطر بـ - لقائمة وبـ # لعنوان صغير. |
| messages: Admin.product.previewEn | Preview in English | معاينة بالإنجليزية |
| messages: Admin.product.previewAr | Preview in Arabic | معاينة بالعربية |
| messages: Admin.product.shippingFacts | Warranty, stock and size | الضمان والمخزون والحجم |
| messages: Admin.product.warranty | Warranty in months | الضمان بالشهور |
| messages: Admin.product.lowStock | Warn me at this stock | نبّهني عند هذا المخزون |
| messages: Admin.product.weight | Weight in grams | الوزن بالجرام |
| messages: Admin.product.length | Length in mm | الطول بالمليمتر |
| messages: Admin.product.width | Width in mm | العرض بالمليمتر |
| messages: Admin.product.height | Height in mm | الارتفاع بالمليمتر |
| messages: Admin.product.seo | Search engines | محركات البحث |
| messages: Admin.product.seoHint | Leave empty to use the name and short text. | اتركها فارغة لاستخدام الاسم والنص القصير. |
| messages: Admin.product.seoTitleEn | Search title in English | عنوان البحث بالإنجليزية |
| messages: Admin.product.seoTitleAr | Search title in Arabic | عنوان البحث بالعربية |
| messages: Admin.product.seoDescriptionEn | Search text in English | نص البحث بالإنجليزية |
| messages: Admin.product.seoDescriptionAr | Search text in Arabic | نص البحث بالعربية |
| messages: Admin.product.publish | Publishing | النشر |
| messages: Admin.product.status | Status | الحالة |
| messages: Admin.product.ordersPaused | Pause orders | إيقاف الطلب مؤقتًا |
| messages: Admin.product.ordersPausedHint | It stays in the store, but nobody can buy it, nor a bundle with it. | يبقى ظاهرًا في المتجر، لكن لا يمكن شراؤه ولا شراء تجميعة تحتويه. |
| messages: Admin.product.statuses.DRAFT | Draft | مسودة |
| messages: Admin.product.statuses.ACTIVE | On sale | معروض للبيع |
| messages: Admin.product.statuses.ARCHIVED | Archived | مؤرشف |
| messages: Admin.product.pricing | Price | السعر |
| messages: Admin.product.priceMode | How it is priced | طريقة التسعير |
| messages: Admin.product.modeFixed | One fixed price | سعر ثابت |
| messages: Admin.product.modePercent | Parts minus a percentage | القطع ناقص نسبة |
| messages: Admin.product.modeAmount | Parts minus an amount | القطع ناقص مبلغ |
| messages: Admin.product.price | Price in EGP | السعر بالجنيه |
| messages: Admin.product.percent | Percentage off | نسبة الخصم |
| messages: Admin.product.amountOff | Amount off in EGP | مبلغ الخصم بالجنيه |
| messages: Admin.product.compareAt | Price before the offer | السعر قبل العرض |
| messages: Admin.product.compareAtHint | Shown crossed out. Use a price it really had. | يظهر مشطوبًا. استخدم سعرًا بيع به فعلًا. |
| messages: Admin.product.cost | What it costs you | تكلفته عليك |
| messages: Admin.product.costHint | Never shown to customers. | لا تظهر للعملاء أبدًا. |
| messages: Admin.product.tax | Tax | الضريبة |
| messages: Admin.product.taxes.STANDARD | VAT included (14%) | شامل الضريبة (14%) |
| messages: Admin.product.taxes.ZERO | Zero-rated | ضريبة صفرية |
| messages: Admin.product.taxes.EXEMPT | Exempt | معفى |
| messages: Admin.product.separately | Bought separately | عند الشراء منفصلة |
| messages: Admin.product.customerSaves | Customer saves | توفير العميل |
| messages: Admin.product.margin | Your margin | هامش ربحك |
| messages: Admin.product.canBuild | Can be built now | يمكن تجميعه الآن |
| messages: Admin.product.compatibility | Parts fit together | توافق القطع |
| messages: Admin.product.fits | Yes | نعم |
| messages: Admin.product.fitsNotes | Yes, with notes | نعم، مع ملاحظات |
| messages: Admin.product.clash | No, check the parts | لا، راجع القطع |
| messages: Admin.product.condition | Condition | حالة المنتج |
| messages: Admin.product.new | New | جديد |
| messages: Admin.product.refurbished | Refurbished | مُجدَّد |
| messages: Admin.product.tags | Tags | الوسوم |
| messages: Admin.product.tagsHint | Shoppers see them as links, after the key specifications, which are added by themselves. | يراها المتسوقون كروابط بعد أهم المواصفات التي تُضاف تلقائيًا. |
| messages: Admin.product.deleteProduct | Delete product | حذف المنتج |
| messages: Admin.product.deleteQuestion | Take it out of the store for good? Past orders keep it. | إزالته من المتجر نهائيًا؟ تحتفظ به الطلبات السابقة. |
| messages: Admin.product.view | View in store | عرض في المتجر |
| messages: Admin.product.images | Images | الصور |
| messages: Admin.product.noImages | No images yet. | لا توجد صور بعد. |
| messages: Admin.product.image | image {number} | الصورة {number} |
| messages: Admin.product.altEn | Description of the image in English | وصف الصورة بالإنجليزية |
| messages: Admin.product.altAr | Description of the image in Arabic | وصف الصورة بالعربية |
| messages: Admin.product.addImages | Add images | أضف صورًا |
| messages: Admin.product.uploading | Uploading… | جارٍ الرفع… |
| messages: Admin.product.saveImages | Save images | حفظ الصور |
| messages: Admin.product.mainImage | Main image | الصورة الرئيسية |
| messages: Admin.product.setMain | Make main | اجعلها رئيسية |
| messages: Admin.product.makeMain | Make main: {title} | اجعلها رئيسية: {title} |
| messages: Admin.product.fillsFrame | Show it from edge to edge | اعرضها من الحافة إلى الحافة |
| messages: Admin.product.fillsFrameHint | Edge to edge suits photos of a scene. Pictures on white look better with space around them. | العرض من الحافة إلى الحافة يناسب صور المشاهد. الصور ذات الخلفية البيضاء أجمل مع مساحة حولها. |
| messages: Admin.product.imageRules | JPEG, PNG, WebP or AVIF up to 5 MB. The first image is the main one. Use only pictures you may use. | JPEG أو PNG أو WebP أو AVIF حتى 5 ميجابايت. الصورة الأولى هي الرئيسية. استخدم فقط صورًا يحق لك استخدامها. |
| messages: Admin.product.showcase | Manufacturer showcase | عرض الشركة المصنّعة |
| messages: Admin.product.showcaseHint | Extra pictures and text under the description. | صور ونصوص إضافية أسفل الوصف. |
| messages: Admin.product.noShowcase | No showcase blocks yet. | لا توجد أقسام عرض بعد. |
| messages: Admin.product.block | block {number} | القسم {number} |
| messages: Admin.product.blockType | Kind of block | نوع القسم |
| messages: Admin.product.blocks.IMAGE | Image | صورة |
| messages: Admin.product.blocks.IMAGE_TEXT | Image with text | صورة مع نص |
| messages: Admin.product.blocks.FEATURE | Feature | ميزة |
| messages: Admin.product.blocks.VIDEO | Video | فيديو |
| messages: Admin.product.addBlock | Add a block | أضف قسمًا |
| messages: Admin.product.headingEn | Heading in English | العنوان بالإنجليزية |
| messages: Admin.product.headingAr | Heading in Arabic | العنوان بالعربية |
| messages: Admin.product.textEn | Text in English | النص بالإنجليزية |
| messages: Admin.product.textAr | Text in Arabic | النص بالعربية |
| messages: Admin.product.video | YouTube address | رابط يوتيوب |
| messages: Admin.product.videoHint | For example https://www.youtube.com/watch?v=… | مثال: https://www.youtube.com/watch?v=… |
| messages: Admin.product.pickImage | Choose an image | اختر صورة |
| messages: Admin.product.imageReady | Uploaded. Save the block to use it. | تم الرفع. احفظ القسم لاستخدامها. |
| messages: Admin.product.changeImage | Choose another image | اختر صورة أخرى |
| messages: Admin.product.imageNeeded | No image yet. | لا توجد صورة بعد. |
| messages: Admin.product.captionEn | Caption in English | التعليق بالإنجليزية |
| messages: Admin.product.captionAr | Caption in Arabic | التعليق بالعربية |
| messages: Admin.product.credit | Credit or source | المصدر |
| messages: Admin.product.license | Permission | الإذن |
| messages: Admin.product.licenseHint | For example: media kit, permission by email on 5 March. | مثال: ملف إعلامي، إذن بالبريد بتاريخ 5 مارس. |
| messages: Admin.product.priceHistory | Price history | سجل السعر |
| messages: Admin.product.inBundles | Used in bundles | مستخدم في تجميعات |
| messages: Admin.product.photoCredit | Photo credit | حقوق الصورة |
| messages: Admin.product.photoBy | Photo by {name} | الصورة من {name} |
| messages: Admin.product.photoCreditHint | For a photo made by someone else. Shoppers see it under the picture. | للصور التي التقطها شخص آخر. تظهر للمتسوقين أسفل الصورة. |
| messages: Admin.product.photo.credit | Photographer or owner | المصور أو المالك |
| messages: Admin.product.photo.sourceUrl | Link to the original | رابط الأصل |
| messages: Admin.product.photo.license | Licence, for example CC BY 4.0 | الترخيص، مثل CC BY 4.0 |
| messages: Admin.product.photo.licenseUrl | Link to the licence | رابط الترخيص |
| messages: Admin.product.codes | Codes | الأكواد |
| messages: Admin.product.codesHint | After saving, upload the codes on this page. You get an email when this few are left. | بعد الحفظ ارفع الأكواد من هذه الصفحة. يصلك بريد عندما يتبقى هذا العدد. |
| messages: Admin.product.byRegionHint | Region and number, separated by commas: us: 1000, europe: 500. | المنطقة والعدد، وبينها فواصل: us: 1000, europe: 500. |
| messages: Admin.import.title | Import products | استيراد المنتجات |
| messages: Admin.import.body | Export the list, edit it in a spreadsheet, and bring it back. Nothing changes until you have seen what would. | صدّر القائمة وعدّلها في جدول بيانات ثم أعدها. لا يتغير شيء قبل أن ترى ما سيتغير. |
| messages: Admin.import.download | Download current products | تنزيل المنتجات الحالية |
| messages: Admin.import.file | CSV file | ملف CSV |
| messages: Admin.import.check | Check the file | فحص الملف |
| messages: Admin.import.plan | {creates} new drafts, {updates} updates, {unchanged} unchanged. | {creates} مسودات جديدة، {updates} تحديثات، {unchanged} دون تغيير. |
| messages: Admin.import.done | Done: {creates} new drafts and {updates} updates. | تم: {creates} مسودات جديدة و{updates} تحديثات. |
| messages: Admin.import.errors | {count, plural, one {# problem. Fix it and check again.} other {# problems. Fix them and check again.}} | {count, plural, one {مشكلة واحدة. أصلحها وافحص مجددًا.} two {مشكلتان. أصلحهما وافحص مجددًا.} few {# مشكلات. أصلحها وافحص مجددًا.} many {# مشكلة. أصلحها وافحص مجددًا.} other {# مشكلة. أصلحها وافحص مجددًا.}} |
| messages: Admin.import.line | Line {line} | السطر {line} |
| messages: Admin.import.apply | Apply these changes | تطبيق التغييرات |
| messages: Admin.import.columns | Columns | الأعمدة |
| messages: Admin.import.columnsBody | Only sku is always needed. A missing column changes nothing. New SKUs become drafts and also need both names and a category. | العمود sku وحده مطلوب دائمًا. العمود الناقص لا يغيّر شيئًا. الرموز الجديدة تصبح مسودات وتحتاج الاسمين والفئة. |
| messages: Admin.taxonomy.quantityFor | Quantity for {title} | الكمية لـ {title} |
| messages: Admin.taxonomy.add.category | New category | فئة جديدة |
| messages: Admin.taxonomy.add.brand | New brand | علامة جديدة |
| messages: Admin.taxonomy.add.tag | New tag | وسم جديد |
| messages: Admin.taxonomy.hint.category | The store menu follows this list. A category shows once it has products. | تتبع قائمة المتجر هذا الترتيب. تظهر الفئة عندما تحتوي منتجات. |
| messages: Admin.taxonomy.hint.brand | Used in filters, product pages and the home page. | تُستخدم في الفلاتر وصفحات المنتجات والصفحة الرئيسية. |
| messages: Admin.taxonomy.hint.tag | Short labels that shoppers can filter by. | تسميات قصيرة يستخدمها العملاء في الفلترة. |
| messages: Admin.taxonomy.products | {count, plural, one {# product} other {# products}} | {count, plural, zero {لا منتجات} one {منتج واحد} two {منتجان} few {# منتجات} many {# منتجًا} other {# منتج}} |
| messages: Admin.taxonomy.nameEn | Name in English | الاسم بالإنجليزية |
| messages: Admin.taxonomy.nameAr | Name in Arabic | الاسم بالعربية |
| messages: Admin.taxonomy.slugWarning | Changing it changes the address of every page below. | تغييره يغيّر عناوين كل الصفحات التابعة. |
| messages: Admin.taxonomy.parent | Inside | داخل |
| messages: Admin.taxonomy.top | Top level | المستوى الأول |
| messages: Admin.taxonomy.website | Website | الموقع |
| messages: Admin.taxonomy.order | Position | الترتيب |
| messages: Admin.taxonomy.orderHint | Lower comes first. | الأقل يظهر أولًا. |
| messages: Admin.taxonomy.visible | Show in the store | إظهار في المتجر |
| messages: Admin.taxonomy.deleteQuestion | Delete “{name}”? | حذف «{name}»؟ |
| messages: Admin.promo.title | Promo codes | أكواد الخصم |
| messages: Admin.promo.body | One code per order. Percentage codes never discount bundles. | كود واحد لكل طلب. أكواد النسبة لا تخصم من التجميعات. |
| messages: Admin.promo.quantityFor | Quantity for {title} | الكمية لـ {title} |
| messages: Admin.promo.add | New code | كود جديد |
| messages: Admin.promo.empty | No codes yet. | لا توجد أكواد بعد. |
| messages: Admin.promo.usedNote | This code has been used, so its name and value can’t change. Turn it off and make a new one instead. | استُخدم هذا الكود، فلا يمكن تغيير اسمه أو قيمته. أوقفه وأنشئ كودًا جديدًا. |
| messages: Admin.promo.code | Code | الكود |
| messages: Admin.promo.description | Note for you | ملاحظة لك |
| messages: Admin.promo.descriptionHint | Customers never see it. | لا يراها العملاء. |
| messages: Admin.promo.kind | Discount | الخصم |
| messages: Admin.promo.percentKind | Percentage | نسبة |
| messages: Admin.promo.fixedKind | Fixed amount | مبلغ ثابت |
| messages: Admin.promo.percent | Percentage off | نسبة الخصم |
| messages: Admin.promo.amount | Amount off in EGP | مبلغ الخصم بالجنيه |
| messages: Admin.promo.minOrder | Smallest order in EGP | أقل طلب بالجنيه |
| messages: Admin.promo.maxDiscount | Largest discount in EGP | أقصى خصم بالجنيه |
| messages: Admin.promo.startsAt | Starts (Cairo time) | يبدأ (بتوقيت القاهرة) |
| messages: Admin.promo.expiresAt | Ends (Cairo time) | ينتهي (بتوقيت القاهرة) |
| messages: Admin.promo.emptyNever | Empty: no end. | فارغ: بلا نهاية. |
| messages: Admin.promo.emptyNoLimit | Empty: no limit. | فارغ: بلا حد. |
| messages: Admin.promo.usageLimit | Uses in total | إجمالي مرات الاستخدام |
| messages: Admin.promo.perUserLimit | Uses per customer | مرات الاستخدام لكل عميل |
| messages: Admin.promo.categories | Only for some categories | لفئات محددة فقط |
| messages: Admin.promo.categoriesHint | Choose none to include everything. | لا تختر شيئًا ليشمل كل الفئات. |
| messages: Admin.promo.active | Code works | الكود يعمل |
| messages: Admin.promo.uses | used {count} of {limit}, {given} given | استُخدم {count} من {limit}، بخصم {given} |
| messages: Admin.promo.until | until {date} | حتى {date} |
| messages: Admin.promo.states.live | Working | يعمل |
| messages: Admin.promo.states.off | Off | متوقف |
| messages: Admin.promo.states.expired | Ended | انتهى |
| messages: Admin.promo.states.planned | Starts later | يبدأ لاحقًا |
| messages: Admin.promo.states.used_up | Used up | استُنفد |
| messages: Admin.zones.title | Shipping | الشحن |
| messages: Admin.zones.body | Each governorate belongs to one zone with one fee. | تنتمي كل محافظة إلى منطقة واحدة برسوم واحدة. |
| messages: Admin.zones.quantityFor | Quantity for {title} | الكمية لـ {title} |
| messages: Admin.zones.add | New zone | منطقة جديدة |
| messages: Admin.zones.empty | No zones yet. Nobody can order until there is one. | لا توجد مناطق بعد. لا يمكن لأحد الطلب قبل إضافة منطقة. |
| messages: Admin.zones.uncovered | Customers here can’t order: {list} | لا يمكن للعملاء هنا الطلب: {list} |
| messages: Admin.zones.days | {min} to {max} working days | {min} إلى {max} أيام عمل |
| messages: Admin.zones.nameEn | Name in English | الاسم بالإنجليزية |
| messages: Admin.zones.nameAr | Name in Arabic | الاسم بالعربية |
| messages: Admin.zones.fee | Fee in EGP | الرسوم بالجنيه |
| messages: Admin.zones.min | From (working days) | من (أيام عمل) |
| messages: Admin.zones.max | To (working days) | إلى (أيام عمل) |
| messages: Admin.zones.governorates | Governorates | المحافظات |
| messages: Admin.zones.governoratesHint | Choosing one here moves it out of its current zone. | اختيار محافظة هنا ينقلها من منطقتها الحالية. |
| messages: Admin.zones.active | Deliver to this zone | التوصيل إلى هذه المنطقة |
| messages: Admin.zones.off | Paused | متوقفة |
| messages: Admin.zones.free | Free delivery | التوصيل المجاني |
| messages: Admin.zones.threshold | Free from this order value in EGP | مجاني بدءًا من قيمة الطلب بالجنيه |
| messages: Admin.zones.thresholdHint | Compared with the goods after discounts. Empty: never free. | تُقارن بسعر المنتجات بعد الخصم. فارغ: لا يوجد توصيل مجاني. |
| messages: Admin.customers.title | Customers | العملاء |
| messages: Admin.customers.search | Name, email or phone | الاسم أو البريد أو الهاتف |
| messages: Admin.customers.empty | No customers match | لا يوجد عملاء مطابقون |
| messages: Admin.customers.name | Name | الاسم |
| messages: Admin.customers.email | Email | البريد الإلكتروني |
| messages: Admin.customers.joined | Joined | تاريخ الانضمام |
| messages: Admin.customers.orders | Orders | الطلبات |
| messages: Admin.customers.spent | Spent | إجمالي الشراء |
| messages: Admin.customers.unverified | Not verified | غير مؤكد |
| messages: Admin.customers.since | Customer since {date} | عميل منذ {date} |
| messages: Admin.customers.contact | Contact | التواصل |
| messages: Admin.customers.phone | Phone | الهاتف |
| messages: Admin.customers.language | Language | اللغة |
| messages: Admin.customers.marketing | News emails | رسائل الأخبار |
| messages: Admin.customers.addresses | Addresses | العناوين |
| messages: Admin.customers.noOrders | No orders yet. | لا توجد طلبات بعد. |
| messages: Admin.customers.date | Date | التاريخ |
| messages: Admin.customers.status | Status | الحالة |
| messages: Admin.customers.total | Total | الإجمالي |
| messages: Admin.customers.ordering | Ordering | الطلب |
| messages: Admin.customers.orderingOn | This customer can place orders. | يمكن لهذا العميل إرسال طلبات. |
| messages: Admin.customers.orderingOff | Stopped from ordering since {date}. | ممنوع من الطلب منذ {date}. |
| messages: Admin.customers.blockOrders | Stop from ordering | امنع من الطلب |
| messages: Admin.customers.allowOrders | Allow to order again | اسمح بالطلب من جديد |
| messages: Admin.reviews.title | Reviews | التقييمات |
| messages: Admin.reviews.empty | No reviews here | لا توجد تقييمات هنا |
| messages: Admin.reviews.stars | {count} of 5 stars | {count} من 5 نجوم |
| messages: Admin.reviews.hide | Hide | إخفاء |
| messages: Admin.reviews.show | Show again | إظهار مجددًا |
| messages: Admin.messages.title | Messages | الرسائل |
| messages: Admin.messages.inbox | Inbox | الوارد |
| messages: Admin.messages.empty | Nothing here | لا شيء هنا |
| messages: Admin.messages.from | From | من |
| messages: Admin.messages.name | Name | الاسم |
| messages: Admin.messages.email | Email | البريد الإلكتروني |
| messages: Admin.messages.topic | About | الموضوع |
| messages: Admin.messages.when | Received | وقت الوصول |
| messages: Admin.messages.status | Status | الحالة |
| messages: Admin.messages.order | Order | الطلب |
| messages: Admin.messages.orderNote | The sender typed this number. Check it’s really theirs before sharing anything. | كتب المرسل هذا الرقم. تأكد أنه طلبه فعلًا قبل مشاركة أي شيء. |
| messages: Admin.messages.message | Message {number} | الرسالة {number} |
| messages: Admin.messages.reply | Reply by email | الرد بالبريد |
| messages: Admin.messages.replySubject | Your message {number} | رسالتك {number} |
| messages: Admin.messages.note | Staff note | ملاحظة الفريق |
| messages: Admin.messages.statuses.NEW | New | جديدة |
| messages: Admin.messages.statuses.OPEN | Being answered | قيد الرد |
| messages: Admin.messages.statuses.CLOSED | Closed | مغلقة |
| messages: Admin.messages.topics.ORDER | An order | طلب |
| messages: Admin.messages.topics.PRODUCT | A product | منتج |
| messages: Admin.messages.topics.RETURN | Return or warranty | إرجاع أو ضمان |
| messages: Admin.messages.topics.PAYMENT | Payment | الدفع |
| messages: Admin.messages.topics.BUSINESS | Business | أعمال |
| messages: Admin.messages.topics.OTHER | Something else | شيء آخر |
| messages: Admin.branch.title | Branches | الفروع |
| messages: Admin.branch.body | Shown on the branches page with a map. | تظهر في صفحة الفروع مع خريطة. |
| messages: Admin.branch.quantityFor | Quantity for {title} | الكمية لـ {title} |
| messages: Admin.branch.add | New branch | فرع جديد |
| messages: Admin.branch.empty | No branches yet. | لا توجد فروع بعد. |
| messages: Admin.branch.nameEn | Name in English | الاسم بالإنجليزية |
| messages: Admin.branch.nameAr | Name in Arabic | الاسم بالعربية |
| messages: Admin.branch.addressEn | Address in English | العنوان بالإنجليزية |
| messages: Admin.branch.addressAr | Address in Arabic | العنوان بالعربية |
| messages: Admin.branch.governorate | Governorate | المحافظة |
| messages: Admin.branch.phone | Phone | الهاتف |
| messages: Admin.branch.latitude | Latitude | خط العرض |
| messages: Admin.branch.longitude | Longitude | خط الطول |
| messages: Admin.branch.placeHint | Right-click the place on a map to copy both numbers. | انقر بزر الفأرة الأيمن على المكان في الخريطة لنسخ الرقمين. |
| messages: Admin.branch.hours | Opening hours | مواعيد العمل |
| messages: Admin.branch.opens | opens | يفتح |
| messages: Admin.branch.closes | closes | يغلق |
| messages: Admin.branch.closed | Closed | مغلق |
| messages: Admin.branch.order | Position | الترتيب |
| messages: Admin.branch.active | Show in the store | إظهار في المتجر |
| messages: Admin.branch.deleteQuestion | Delete this branch? | حذف هذا الفرع؟ |
| messages: Admin.branch.days.sat | Saturday | السبت |
| messages: Admin.branch.days.sun | Sunday | الأحد |
| messages: Admin.branch.days.mon | Monday | الاثنين |
| messages: Admin.branch.days.tue | Tuesday | الثلاثاء |
| messages: Admin.branch.days.wed | Wednesday | الأربعاء |
| messages: Admin.branch.days.thu | Thursday | الخميس |
| messages: Admin.branch.days.fri | Friday | الجمعة |
| messages: Admin.faq.title | Questions and answers | الأسئلة الشائعة |
| messages: Admin.faq.body | Shown on the questions page, grouped by topic. Tick the ones that also belong on product pages. | تظهر في صفحة الأسئلة حسب الموضوع. اختر ما يظهر منها أيضًا في صفحات المنتجات. |
| messages: Admin.faq.builtIn | The store shows its built-in answers. Copy them here to edit them and add your own. | يعرض المتجر الإجابات المدمجة. انسخها هنا لتعديلها وإضافة إجاباتك. |
| messages: Admin.faq.adopt | Copy and edit | نسخ وتعديل |
| messages: Admin.faq.quantityFor | Quantity for {title} | الكمية لـ {title} |
| messages: Admin.faq.add | New question | سؤال جديد |
| messages: Admin.faq.topic | Topic | الموضوع |
| messages: Admin.faq.questionEn | Question in English | السؤال بالإنجليزية |
| messages: Admin.faq.questionAr | Question in Arabic | السؤال بالعربية |
| messages: Admin.faq.answerEn | Answer in English | الإجابة بالإنجليزية |
| messages: Admin.faq.answerAr | Answer in Arabic | الإجابة بالعربية |
| messages: Admin.faq.format | **bold**, [link](/contact), and lines starting with - for a list. | **عريض** و[رابط](/contact) وأسطر تبدأ بـ - للقائمة. |
| messages: Admin.faq.active | Show in the store | إظهار في المتجر |
| messages: Admin.faq.deleteQuestion | Delete this question? | حذف هذا السؤال؟ |
| messages: Admin.faq.topics.ORDERS | Orders | الطلبات |
| messages: Admin.faq.topics.DELIVERY | Delivery | التوصيل |
| messages: Admin.faq.topics.PAYMENT | Payment | الدفع |
| messages: Admin.faq.topics.RETURNS | Returns | الإرجاع |
| messages: Admin.faq.topics.PRODUCTS | Products | المنتجات |
| messages: Admin.faq.topics.ACCOUNT | Your account | حسابك |
| messages: Admin.faq.topics.GIFT_CARDS | Gift cards | بطاقات الهدايا |
| messages: Admin.faq.onProducts | Show on product pages | إظهاره في صفحات المنتجات |
| messages: Admin.faq.onProductsHint | Questions with the topic Gift cards show on gift cards only, the others on all other products. | أسئلة موضوع «بطاقات الهدايا» تظهر في بطاقات الهدايا فقط، وغيرها في بقية المنتجات. |
| messages: Admin.faq.onProductPages | on product pages | في صفحات المنتجات |
| messages: Admin.newsletter.title | Newsletter | النشرة البريدية |
| messages: Admin.newsletter.body | {subscribers} confirmed sign-ups and {accounts} accounts agreed to news. The export holds both, without repeats. | {subscribers} اشتراكات مؤكدة و{accounts} حسابات وافقت على الأخبار. يشمل التصدير الجميع دون تكرار. |
| messages: Admin.newsletter.export | Export for sending | تصدير للإرسال |
| messages: Admin.newsletter.empty | No confirmed sign-ups yet | لا توجد اشتراكات مؤكدة بعد |
| messages: Admin.newsletter.email | Email | البريد الإلكتروني |
| messages: Admin.newsletter.language | Language | اللغة |
| messages: Admin.newsletter.confirmed | Confirmed | تاريخ التأكيد |
| messages: Admin.legal.title | Legal texts | النصوص القانونية |
| messages: Admin.legal.body | Have a lawyer check every text before you publish it. A published version can never be changed. Every new version of the terms or privacy policy asks customers to agree again. | اطلب من محامٍ مراجعة كل نص قبل نشره. لا يمكن تغيير نسخة منشورة أبدًا. كل نسخة جديدة من الشروط أو سياسة الخصوصية تطلب من العملاء الموافقة مجددًا. |
| messages: Admin.legal.types.TERMS | Terms and conditions | الشروط والأحكام |
| messages: Admin.legal.types.PRIVACY | Privacy policy | سياسة الخصوصية |
| messages: Admin.legal.types.COOKIES | Cookie policy | سياسة ملفات الارتباط |
| messages: Admin.legal.types.RETURNS | Returns and refunds | الإرجاع والاسترداد |
| messages: Admin.legal.types.SHIPPING | Shipping and delivery | الشحن والتوصيل |
| messages: Admin.legal.types.WARRANTY | Warranty | الضمان |
| messages: Admin.legal.live | Version {version} in force | النسخة {version} سارية |
| messages: Admin.legal.builtIn | Built-in draft shown | تظهر المسودة المدمجة |
| messages: Admin.legal.planned | Version {version} from {date} | النسخة {version} من {date} |
| messages: Admin.legal.draft | Draft in progress | مسودة قيد العمل |
| messages: Admin.legal.liveSince | Version {version} in force since {date} | النسخة {version} سارية منذ {date} |
| messages: Admin.legal.notPublished | Not published yet: visitors see the built-in draft, marked as a draft. | لم يُنشر بعد: يرى الزوار المسودة المدمجة موسومة كمسودة. |
| messages: Admin.legal.edit | Edit the next version | تعديل النسخة التالية |
| messages: Admin.legal.format | Use ## for headings, - or 1. for lists, **bold** and [link](/contact). {store} becomes the store name. | استخدم ## للعناوين و- أو 1. للقوائم و**عريض** و[رابط](/contact). تتحول {store} إلى اسم المتجر. |
| messages: Admin.legal.bodyEn | Text in English | النص بالإنجليزية |
| messages: Admin.legal.bodyAr | Text in Arabic | النص بالعربية |
| messages: Admin.legal.summaryEn | What changed, in English | ما الذي تغيّر، بالإنجليزية |
| messages: Admin.legal.summaryAr | What changed, in Arabic | ما الذي تغيّر، بالعربية |
| messages: Admin.legal.summaryHint | Shown on the page and in the notice email. | يظهر في الصفحة وفي رسالة الإشعار. |
| messages: Admin.legal.material | Announce it by email two weeks ahead | الإعلان بالبريد قبل أسبوعين |
| messages: Admin.legal.materialHint | For important changes. The version then applies 14 days from now at the earliest. | للتغييرات المهمة. تسري النسخة حينها بعد 14 يومًا على الأقل. |
| messages: Admin.legal.saveDraft | Save draft | حفظ المسودة |
| messages: Admin.legal.draftSaved | Draft saved. Check the changes and the preview below. | تم حفظ المسودة. راجع التغييرات والمعاينة أدناه. |
| messages: Admin.legal.effectiveAt | Applies from (Cairo time) | يسري من (بتوقيت القاهرة) |
| messages: Admin.legal.effectiveHint | A past time means now. | الوقت الماضي يعني الآن. |
| messages: Admin.legal.publish | Publish | نشر |
| messages: Admin.legal.publishQuestion | Publish this version? It can’t be edited or removed afterwards. | نشر هذه النسخة؟ لا يمكن تعديلها أو حذفها بعد ذلك. |
| messages: Admin.legal.published | Published. | تم النشر. |
| messages: Admin.legal.changes | Changes from the last version | التغييرات عن النسخة السابقة |
| messages: Admin.legal.preview | Preview | معاينة |
| messages: Admin.legal.versions | Published versions | النسخ المنشورة |
| messages: Admin.legal.version | Version {version} | النسخة {version} |
| messages: Admin.legal.inForce | In force | سارية |
| messages: Admin.legal.materialShort | Announced | مُعلنة |
| messages: Admin.legal.accepted | {count, plural, one {# acceptance} other {# acceptances}} | {count, plural, zero {لا موافقات} one {موافقة واحدة} two {موافقتان} few {# موافقات} many {# موافقة} other {# موافقة}} |
| messages: Admin.legal.reagree | Customers must agree to this version before they can manage their account again. | يجب أن يوافق العملاء على هذه النسخة قبل متابعة إدارة حساباتهم. |
| messages: Admin.settings.title | Store settings | إعدادات المتجر |
| messages: Admin.settings.body | Changes show in the store at once. | تظهر التغييرات في المتجر فورًا. |
| messages: Admin.settings.search | Google Search | بحث Google |
| messages: Admin.settings.googleCode | Code from Google Search Console | الرمز من Google Search Console |
| messages: Admin.settings.googleCodeHint | Choose “HTML tag” there and paste the whole tag or only its code. Then press Verify in Search Console. | اختر هناك "HTML tag" والصق الوسم كاملًا أو رمزه فقط، ثم اضغط Verify في Search Console. |
| messages: Admin.settings.ordering | Taking orders | استقبال الطلبات |
| messages: Admin.settings.pauseAll | Pause orders for the whole store | إيقاف الطلبات في المتجر كله مؤقتًا |
| messages: Admin.settings.pauseAllHint | People can still browse and fill their cart, but not check out. Orders already placed go on as usual. | يمكن للزوار التصفح وتجهيز السلة لكن دون إتمام الشراء. الطلبات السابقة تستمر كالمعتاد. |
| messages: Admin.settings.pauseNoteEn | Message in English | الرسالة بالإنجليزية |
| messages: Admin.settings.pauseNoteAr | Message in Arabic | الرسالة بالعربية |
| messages: Admin.settings.pauseNoteHint | Optional. For example, when you will be back. | اختيارية. مثلًا: موعد عودتكم. |
| messages: Admin.settings.contact | Contact and social media | التواصل ووسائل التواصل الاجتماعي |
| messages: Admin.settings.email | Email | البريد الإلكتروني |
| messages: Admin.settings.emailHint | Shown to customers. Messages and stock warnings are sent here. | يظهر للعملاء. تصل إليه الرسائل وتنبيهات المخزون. |
| messages: Admin.settings.phone | Phone | الهاتف |
| messages: Admin.settings.whatsapp | WhatsApp | واتساب |
| messages: Admin.settings.whatsappHint | With the country code, for example +20 10… | مع كود الدولة، مثل ‎+20 10… |
| messages: Admin.settings.addressEn | Address in English | العنوان بالإنجليزية |
| messages: Admin.settings.addressAr | Address in Arabic | العنوان بالعربية |
| messages: Admin.settings.social.facebook | Facebook | Facebook |
| messages: Admin.settings.social.instagram | Instagram | Instagram |
| messages: Admin.settings.social.x | X | X |
| messages: Admin.settings.social.youtube | YouTube | YouTube |
| messages: Admin.settings.social.tiktok | TikTok | TikTok |
| messages: Admin.settings.social.linkedin | LinkedIn | LinkedIn |
| messages: Admin.settings.seller | Seller on invoices | البائع على الفواتير |
| messages: Admin.settings.sellerHint | Copied onto each invoice when it is issued. Invoices already issued never change. | تُنسخ على كل فاتورة عند إصدارها. الفواتير الصادرة لا تتغير أبدًا. |
| messages: Admin.settings.sellerMissing | Fill in the seller details before the first delivery: an invoice issued without them stays without them. | املأ بيانات البائع قبل أول تسليم: الفاتورة الصادرة بدونها تبقى بدونها. |
| messages: Admin.settings.legalNameEn | Registered name in English | الاسم المسجل بالإنجليزية |
| messages: Admin.settings.legalNameAr | Registered name in Arabic | الاسم المسجل بالعربية |
| messages: Admin.settings.taxNumber | Tax registration number | رقم التسجيل الضريبي |
| messages: Admin.settings.registerNumber | Commercial register number | رقم السجل التجاري |
| messages: Admin.settings.topbar | Lines above the header | أسطر أعلى الصفحة |
| messages: Admin.settings.topbarHint | Up to three short facts, for example about delivery. Only promise what you can keep. | حتى ثلاث معلومات قصيرة، مثل التوصيل. لا تعِد إلا بما يمكنك الوفاء به. |
| messages: Admin.settings.icon | Icon | الأيقونة |
| messages: Admin.settings.icons.info | Info | معلومة |
| messages: Admin.settings.icons.truck | Delivery | توصيل |
| messages: Admin.settings.icons.banknote | Payment | دفع |
| messages: Admin.settings.icons.shield | Trust | ثقة |
| messages: Admin.settings.addLine | Add a line | أضف سطرًا |
| messages: Admin.settings.removeLine | Remove line {number} | إزالة السطر {number} |
| messages: Admin.settings.payments | Payment methods | طرق الدفع |
| messages: Admin.settings.paymentsHint | Switch a method off to pause it. It disappears from the checkout at once; orders already placed go on. | أوقف أي طريقة لتعليقها. تختفي من إتمام الطلب فورًا، وتستمر الطلبات السابقة. |
| messages: Admin.settings.payCod | Cash on Delivery | الدفع عند الاستلام |
| messages: Admin.settings.payCodHint | Never offered for gift cards. | لا يظهر أبدًا لبطاقات الهدايا. |
| messages: Admin.settings.payCard | Card | بطاقة |
| messages: Admin.settings.payCardHint | Paid on Paymob’s page. | الدفع على صفحة Paymob. |
| messages: Admin.settings.payCardOff | Not connected: the store has no Paymob keys, so shoppers don’t see it. | غير متصل: لا توجد مفاتيح Paymob، لذلك لا يراها المتسوقون. |
| messages: Admin.settings.payTransfer | Transfer (InstaPay, wallet or bank) | تحويل (إنستاباي أو محفظة أو بنك) |
| messages: Admin.settings.payTransferHint | The order waits until you confirm the money on the order’s page. Gift card codes are then delivered by themselves. | ينتظر الطلب حتى تؤكد وصول المبلغ من صفحة الطلب، ثم تُسلَّم أكواد البطاقات تلقائيًا. |
| messages: Admin.settings.transferNoteEn | Instructions (English) | التعليمات (بالإنجليزية) |
| messages: Admin.settings.transferNoteAr | Instructions (Arabic) | التعليمات (بالعربية) |
| messages: Admin.settings.transferNoteHint | Where to send the money, for example your InstaPay address. Shoppers see this after they order and by email. | أين يُرسل المبلغ، مثل عنوان إنستاباي الخاص بك. يراه المتسوق بعد الطلب وفي البريد. |
| messages: Admin.settings.transferNoteMissing | Say where to send the money first. | اكتب أولًا أين يُرسل المبلغ. |
| messages: Admin.settings.transferHours | Hours to wait | ساعات الانتظار |
| messages: Admin.settings.transferHoursHint | 1 to 72. Then the order closes and its items go back on sale. | من 1 إلى 72. بعدها يُغلق الطلب وتعود منتجاته للبيع. |
| messages: Admin.settings.payNothing | With everything off nobody can order. | عند إيقاف كل الطرق لن يتمكن أحد من الطلب. |
| messages: Admin.settings.giftcards | Gift cards | بطاقات الهدايا |
| messages: Admin.settings.dailyLimit | Codes per person in 24 hours | الأكواد لكل شخص خلال 24 ساعة |
| messages: Admin.settings.dailyLimitHint | Keep this low: stolen cards are spent on gift cards first. | اجعله منخفضًا: البطاقات المسروقة تُستخدم أولًا في شراء بطاقات الهدايا. |
| messages: Admin.settings.holdAbove | Check orders above (EGP) | راجع الطلبات الأعلى من (ج.م) |
| messages: Admin.settings.holdAboveHint | Larger orders wait until you press “Deliver the codes”. Empty: every paid order is delivered at once. | الطلبات الأكبر تنتظر حتى تضغط «سلّم الأكواد». فارغ: يُسلَّم كل طلب مدفوع فورًا. |
| messages: Admin.settings.codeTermsEn | Important terms (English) | الشروط المهمة (بالإنجليزية) |
| messages: Admin.settings.codeTermsAr | Important terms (Arabic) | الشروط المهمة (بالعربية) |
| messages: Admin.settings.codeTermsHint | One point per line. Empty: the built-in terms about the recording. | نقطة في كل سطر. فارغ: الشروط المدمجة الخاصة بالتسجيل. |
| messages: Admin.settings.protection | Protection against robots | الحماية من الروبوتات |
| messages: Admin.settings.protectionHint | These limits count for the whole store, so they also hold when many attackers work together. Customers who have paid or received an order are hardly affected. | تُحسب هذه الحدود للمتجر كله، فتعمل أيضًا عندما يعمل عدد من المهاجمين معًا. ولا تكاد تؤثر على من دفع أو استلم طلبًا من قبل. |
| messages: Admin.settings.underAttack | Under attack | تحت الهجوم |
| messages: Admin.settings.underAttackHint | New customers must pay by card, and fewer people can sign up in an hour. Turn it off when it is over. | على العملاء الجدد الدفع بالبطاقة، ويقل عدد التسجيلات في الساعة. أوقفه بعد انتهاء الهجوم. |
| messages: Admin.settings.openOrders | Unpaid orders at a time | الطلبات غير المدفوعة في وقت واحد |
| messages: Admin.settings.openOrdersHint | For each new customer and each delivery phone. Known customers may have three times as many. | لكل عميل جديد ولكل هاتف توصيل. ويُسمح للعملاء المعروفين بثلاثة أضعافها. |
| messages: Admin.settings.newCustomerMax | Largest first order to pay later (EGP) | أكبر طلب أول بالدفع لاحقًا (جنيه) |
| messages: Admin.settings.newCustomerMaxHint | Above this a new customer pays by card. Empty: no limit. | فوق هذا المبلغ يدفع العميل الجديد بالبطاقة. فارغ: بلا حد. |
| messages: Admin.settings.newPerHour | Unpaid orders from new customers in an hour | الطلبات غير المدفوعة من عملاء جدد في الساعة |
| messages: Admin.settings.newPerHourHint | For the whole store. You get an email when it is reached. | للمتجر كله. تصلك رسالة عند الوصول إليه. |
| messages: Admin.staff.title | Staff | فريق العمل |
| messages: Admin.staff.body | Staff run orders, stock, products and messages. Administrators also handle money, rules and people. | يدير الموظفون الطلبات والمخزون والمنتجات والرسائل. ويتولى المديرون أيضًا الأموال والقواعد والأشخاص. |
| messages: Admin.staff.quantityFor | Quantity for {title} | الكمية لـ {title} |
| messages: Admin.staff.add | Give someone access | منح صلاحية |
| messages: Admin.staff.email | Their account email | بريد الحساب |
| messages: Admin.staff.emailHint | They need a verified account first. They’ll be signed out and set up a code app next time. | يحتاج إلى حساب مؤكد أولًا. سيتم تسجيل خروجه ويُعد تطبيق الرموز في المرة التالية. |
| messages: Admin.staff.role | Role | الدور |
| messages: Admin.staff.grant | Give access | منح الصلاحية |
| messages: Admin.staff.granted | Access given. | تم منح الصلاحية. |
| messages: Admin.staff.you | That’s you | هذا أنت |
| messages: Admin.staff.notEnrolled | Hasn’t set up a code app yet | لم يُعد تطبيق الرموز بعد |
| messages: Admin.staff.enrolled | Code app set up | تطبيق الرموز جاهز |
| messages: Admin.staff.lastSeen | Last code entered {date} | آخر رمز أُدخل {date} |
| messages: Admin.staff.makeAdmin | Make administrator | ترقية لمدير |
| messages: Admin.staff.makeStaff | Make staff | تحويل لموظف |
| messages: Admin.staff.reset | Reset code app | إعادة ضبط تطبيق الرموز |
| messages: Admin.staff.resetQuestion | Their phone is lost? They’ll be signed out and set up a new one. | فقد هاتفه؟ سيتم تسجيل خروجه ويُعد هاتفًا جديدًا. |
| messages: Admin.staff.remove | Remove access | إزالة الصلاحية |
| messages: Admin.staff.removeQuestion | They lose access at once and keep their customer account. | يفقد الصلاحية فورًا ويحتفظ بحسابه كعميل. |
| messages: Admin.staff.ownerNote | Nobody else can change or remove this access. | لا يمكن لأحد آخر تغيير هذه الصلاحيات أو إزالتها. |
| messages: Admin.staff.makeOwner | Make owner | اجعله المالك |
| messages: Admin.staff.makeOwnerQuestion | They become the owner and nobody can remove them, not even you. You stay an administrator. Enter a code from your code app to confirm. | سيصبح المالك ولن يستطيع أحد إزالته، ولا أنت. وستبقى مديرًا. أدخل كودًا من تطبيق الأكواد للتأكيد. |
| messages: Admin.staff.ownerCode | Code from your app | كود من تطبيقك |
| messages: Admin.staff.ownerChanged | The store has a new owner. | أصبح للمتجر مالك جديد. |
| messages: Admin.staff.rolesTitle | What each role can do | ما يستطيع كل دور فعله |
| messages: Admin.staff.rolesBody | The rules the back office checks on every page and every action. | القواعد التي تتحقق منها لوحة الإدارة في كل صفحة وكل إجراء. |
| messages: Admin.staff.task | Task | المهمة |
| messages: Admin.staff.yes | Yes | نعم |
| messages: Admin.staff.no | No | لا |
| messages: Admin.staff.protected | Protected from other administrators | محمي من بقية المديرين |
| messages: Admin.staff.can.orders | See orders and visitor numbers, process and cancel orders | عرض الطلبات وأعداد الزوار، ومعالجة الطلبات وإلغاؤها |
| messages: Admin.staff.can.returns | Decide and receive returns | البت في المرتجعات واستلامها |
| messages: Admin.staff.can.refunds | Record refunds, confirm transfers | تسجيل المبالغ المستردة وتأكيد التحويلات |
| messages: Admin.staff.can.inventory | Change stock | تعديل المخزون |
| messages: Admin.staff.can.codes | Upload, see and withdraw gift card codes | رفع أكواد بطاقات الهدايا وعرضها وسحبها |
| messages: Admin.staff.can.problems | Answer reports about codes | الرد على بلاغات الأكواد |
| messages: Admin.staff.can.catalog | Edit products, categories, brands and tags | تعديل المنتجات والفئات والعلامات والوسوم |
| messages: Admin.staff.can.catalog_import | Import products from a file | استيراد المنتجات من ملف |
| messages: Admin.staff.can.customers | See customers, stop one from ordering | عرض العملاء ومنع عميل من الطلب |
| messages: Admin.staff.can.reviews | Hide or show reviews | إخفاء التقييمات أو إظهارها |
| messages: Admin.staff.can.messages | Answer messages | الرد على الرسائل |
| messages: Admin.staff.can.content | Edit branches and common questions | تعديل الفروع والأسئلة الشائعة |
| messages: Admin.staff.can.promos | Manage promo codes | إدارة أكواد الخصم |
| messages: Admin.staff.can.shipping | Set delivery zones and fees | تحديد مناطق التوصيل ورسومه |
| messages: Admin.staff.can.settings | Change store settings, payment methods and protection; newsletter list | تغيير إعدادات المتجر وطرق الدفع والحماية، وقائمة النشرة |
| messages: Admin.staff.can.legal | Edit and publish legal texts | تعديل النصوص القانونية ونشرها |
| messages: Admin.staff.can.staff | Give staff access and remove it | منح صلاحيات الموظفين وإزالتها |
| messages: Admin.staff.can.audit | Read the activity log | قراءة سجل النشاط |
| messages: Admin.staff.adminNote | Only the owner can change an administrator. | المالك وحده يستطيع تغيير صلاحيات مدير. |
| messages: Admin.staff.administrators | Add, change and remove administrators; hand the store over | إضافة المديرين وتغييرهم وإزالتهم، ونقل ملكية المتجر |
| messages: Admin.audit.title | Activity log | سجل النشاط |
| messages: Admin.audit.body | {count, plural, one {# entry} other {# entries}}. Nobody can change or delete them. | {count, plural, one {سجل واحد} two {سجلان} few {# سجلات} many {# سجلًا} other {# سجل}}. لا يمكن لأحد تغييرها أو حذفها. |
| messages: Admin.audit.when | When | الوقت |
| messages: Admin.audit.who | Who | من |
| messages: Admin.audit.what | What | ماذا |
| messages: Admin.audit.on | On | على |
| messages: Admin.audit.details | Details | التفاصيل |
| messages: Admin.codes.title | Gift card codes | أكواد بطاقات الهدايا |
| messages: Admin.codes.body | Codes are encrypted. Every look at a code is written in the activity log. | الأكواد مشفّرة. كل عرض لكود يُكتب في سجل النشاط. |
| messages: Admin.codes.stock | Codes left | الأكواد المتبقية |
| messages: Admin.codes.card | Gift card | البطاقة |
| messages: Admin.codes.find | Find a code | ابحث عن كود |
| messages: Admin.codes.search | Reference, last characters or order number | المرجع أو آخر الأحرف أو رقم الطلب |
| messages: Admin.codes.status | Status | الحالة |
| messages: Admin.codes.allStatuses | All statuses | كل الحالات |
| messages: Admin.codes.statuses.AVAILABLE | Free | متاح |
| messages: Admin.codes.statuses.SOLD | Sold | مباع |
| messages: Admin.codes.statuses.WITHDRAWN | Withdrawn | مسحوب |
| messages: Admin.codes.reference | Reference | المرجع |
| messages: Admin.codes.ends | ends in | ينتهي بـ |
| messages: Admin.codes.addedOn | Added | أُضيف |
| messages: Admin.codes.order | Order {number} | الطلب {number} |
| messages: Admin.codes.empty | No codes found | لا توجد أكواد |
| messages: Admin.codes.noCards | No gift cards yet | لا توجد بطاقات هدايا بعد |
| messages: Admin.codes.noCardsBody | Add a product of the type “Gift card”, then upload its codes on its page. | أضف منتجًا من نوع «بطاقة هدايا»، ثم ارفع أكواده من صفحته. |
| messages: Admin.codes.show | Show | عرض |
| messages: Admin.codes.hide | Hide | إخفاء |
| messages: Admin.codes.showLabel | Show code {reference} | عرض الكود {reference} |
| messages: Admin.codes.hideLabel | Hide code {reference} | إخفاء الكود {reference} |
| messages: Admin.codes.withdraw | Withdraw | سحب |
| messages: Admin.codes.withdrawLabel | Withdraw code {reference} | سحب الكود {reference} |
| messages: Admin.codes.withdrawReason | Why is it taken out of sale? | لماذا يُسحب من البيع؟ |
| messages: Admin.codes.keep | Keep it | أبقه |
| messages: Admin.codes.upload | Add codes | أضف أكوادًا |
| messages: Admin.codes.list | Codes, one per line | الأكواد، كود في كل سطر |
| messages: Admin.codes.listHint | Put a reference after a comma if a code has its own: XXXX-YYYY, INV-1042. Up to {max} at a time. | اكتب مرجعًا بعد فاصلة إذا كان للكود مرجع خاص: XXXX-YYYY, INV-1042. حتى {max} في المرة. |
| messages: Admin.codes.batch | Reference for the rest | مرجع باقي الأكواد |
| messages: Admin.codes.batchHint | Codes without their own reference are numbered: {example} and so on. | تُرقّم الأكواد التي بلا مرجع: {example} وهكذا. |
| messages: Admin.codes.save | {count, plural, =0 {Add codes} one {Add # code} other {Add # codes}} | {count, plural, =0 {أضف الأكواد} one {أضف كودًا واحدًا} two {أضف كودين} few {أضف # أكواد} many {أضف # كودًا} other {أضف # كود}} |
| messages: Admin.codes.file | Choose a file | اختر ملفًا |
| messages: Admin.codes.added | {count, plural, one {# code is} other {# codes are}} on sale now. | {count, plural, one {كود واحد معروض للبيع الآن.} two {كودان معروضان للبيع الآن.} few {# أكواد معروضة للبيع الآن.} many {# كودًا معروضًا للبيع الآن.} other {# كود معروض للبيع الآن.}} |
| messages: Admin.codes.nothingStored | Nothing was stored. Fix these lines first: | لم يُحفظ شيء. صحّح هذه الأسطر أولًا: |
| messages: Admin.codes.line | Line {line} | السطر {line} |
| messages: Admin.codes.problems.code_length | a code has 4 to 200 characters | يتكون الكود من 4 إلى 200 حرف |
| messages: Admin.codes.problems.reference_length | the reference is longer than 80 characters | المرجع أطول من 80 حرفًا |
| messages: Admin.codes.problems.duplicate_code | the same code is twice in your list | الكود مكرر في قائمتك |
| messages: Admin.codes.problems.duplicate_reference | the same reference is twice in your list | المرجع مكرر في قائمتك |
| messages: Admin.codes.problems.known_code | this code is already in the store | هذا الكود موجود في المتجر |
| messages: Admin.codes.problems.known_reference | this card already has a code with this reference | لهذه البطاقة كود بهذا المرجع |
| messages: Admin.codes.keyMissing | Codes cannot be stored yet: GIFT_CODE_KEY is missing in the hosting settings. | لا يمكن حفظ الأكواد بعد: GIFT_CODE_KEY غير موجود في إعدادات الاستضافة. |
| messages: Admin.codes.all | All codes of this card | كل أكواد هذه البطاقة |
| messages: Admin.problems.title | Code problems | مشكلات الأكواد |
| messages: Admin.problems.open | Open | مفتوحة |
| messages: Admin.problems.all | All | الكل |
| messages: Admin.problems.empty | No reports | لا توجد بلاغات |
| messages: Admin.problems.number | Report | البلاغ |
| messages: Admin.problems.order | Order | الطلب |
| messages: Admin.problems.card | Gift card | البطاقة |
| messages: Admin.problems.reason | Problem | المشكلة |
| messages: Admin.problems.reportedOn | Reported | تاريخ البلاغ |
| messages: Admin.problems.status | Status | الحالة |
| messages: Admin.problems.statuses.OPEN | To answer | يحتاج ردًا |
| messages: Admin.problems.statuses.WAITING | Waiting for the video | في انتظار الفيديو |
| messages: Admin.problems.statuses.REPLACED | Replaced | تم الاستبدال |
| messages: Admin.problems.statuses.REFUNDED | Refunded | تم رد المبلغ |
| messages: Admin.problems.statuses.REJECTED | Rejected | مرفوض |
| messages: Admin.problems.report | Report {number} | البلاغ {number} |
| messages: Admin.problems.never | never | لم يحدث |
| messages: Admin.problems.write | Email the customer | راسل العميل |
| messages: Admin.problems.watch | Watch the recording | شاهد التسجيل |
| messages: Admin.problems.linkNote | The customer typed this address. Open it only if it looks right: | كتب العميل هذا العنوان. افتحه فقط إذا بدا سليمًا: |
| messages: Admin.problems.noVideo | No link to a recording. Look in your mail for this report number. | لا يوجد رابط للتسجيل. ابحث في بريدك عن رقم هذا البلاغ. |
| messages: Admin.problems.facts | The code | الكود |
| messages: Admin.problems.reference | Reference | المرجع |
| messages: Admin.problems.paid | Paid for it | المدفوع مقابله |
| messages: Admin.problems.soldOn | Sold | بيع في |
| messages: Admin.problems.openedOn | First opened | فُتح أول مرة |
| messages: Admin.problems.views | Times shown | مرات العرض |
| messages: Admin.problems.replacedBy | Replaced by | البديل |
| messages: Admin.problems.decide | Your decision | قرارك |
| messages: Admin.problems.closedOn | Closed {date}. | أُغلق {date}. |
| messages: Admin.problems.lastReply | What you told the customer | ما أخبرت به العميل |
| messages: Admin.problems.buyer | Customer | العميل |
| messages: Admin.problems.openOrder | Order {number} | الطلب {number} |
| messages: Admin.problems.openCustomer | Open the customer | افتح صفحة العميل |
| messages: Admin.problems.reply | Message to the customer | رسالة إلى العميل |
| messages: Admin.problems.replyHint | Added to the email. Needed when you reject. | تُضاف إلى البريد. مطلوبة عند الرفض. |
| messages: Admin.problems.askVideo | Ask for the recording | اطلب التسجيل |
| messages: Admin.problems.replace | Send another code | أرسل كودًا آخر |
| messages: Admin.problems.replaceWith | Send another code ({count} free) | أرسل كودًا آخر (المتاح {count}) |
| messages: Admin.problems.replaceQuestion | The customer gets a new code at once, and this report is closed. | يحصل العميل على كود جديد فورًا، ويُغلق هذا البلاغ. |
| messages: Admin.problems.refund | Refund | رد المبلغ |
| messages: Admin.problems.refundAmount | Refund {amount} | رد {amount} |
| messages: Admin.problems.refundQuestion | You will owe the customer {amount}. Send it, then record it on the order. | سيصبح {amount} مستحقًا للعميل. حوّله ثم سجّله في صفحة الطلب. |
| messages: Admin.problems.reject | Reject | رفض |
| messages: Admin.problems.rejectQuestion | The customer is told why, and this report is closed. | يُخبر العميل بالسبب، ويُغلق هذا البلاغ. |
| messages: Admin.problems.saved | Done. The customer was told by email. | تم، وأُبلغ العميل بالبريد. |
| messages: Legal.version | Version {version}, in force since {date} | النسخة {version}، سارية منذ {date} |
| messages: Legal.draft | This is a draft. It still needs a legal review and doesn’t bind anyone yet. | هذه مسودة. ما زالت تحتاج إلى مراجعة قانونية ولا تُلزم أحدًا بعد. |
| messages: Legal.coming | A new version applies from {date} | تسري نسخة جديدة من {date} |
| messages: Legal.changed | What changed: | ما الذي تغيّر: |
| messages: Legal.contents | On this page | في هذه الصفحة |
| messages: Legal.updateTitle | We’ve updated our terms | حدّثنا شروطنا |
| messages: Legal.updateBody | Please read what changed. You need to accept the new version to keep managing your account. | يُرجى قراءة ما تغيّر. تحتاج إلى الموافقة على النسخة الجديدة لمتابعة إدارة حسابك. |
| messages: Legal.read | Read the full text | قراءة النص الكامل |
| messages: Legal.openPage | Open the page | فتح الصفحة |
| messages: Legal.accept | I accept the new version | أوافق على النسخة الجديدة |
| messages: Legal.failed | That didn’t work. Please try again. | لم ينجح ذلك. حاول مرة أخرى. |
| messages: Legal.refuse | Don’t agree? You can still <orders>see your orders</orders>, or <data>download your data and delete your account</data>. | لا توافق؟ ما زال بإمكانك <orders>رؤية طلباتك</orders> أو <data>تنزيل بياناتك وحذف حسابك</data>. |
| messages: Legal.notice | Our terms or privacy policy changed. Please read what’s new and accept it to keep managing your account. | تغيّرت شروطنا أو سياسة الخصوصية. يُرجى قراءة الجديد والموافقة عليه لمتابعة إدارة حسابك. |
| messages: Legal.noticeAction | Review and accept | المراجعة والموافقة |
| messages: Contact.title | Contact us | تواصل معنا |
| messages: Contact.intro | Ask about an order, a part or a build. We answer by email. | اسأل عن طلب أو قطعة أو تجميعة. نرد عبر البريد الإلكتروني. |
| messages: Contact.name | Your name | اسمك |
| messages: Contact.email | Email | البريد الإلكتروني |
| messages: Contact.topic | What is it about? | ما الموضوع؟ |
| messages: Contact.choose | Choose a topic | اختر موضوعًا |
| messages: Contact.order | Order number (optional) | رقم الطلب (اختياري) |
| messages: Contact.message | Message | الرسالة |
| messages: Contact.privacy | We use these details only to answer you. Never send card numbers or passwords. | نستخدم هذه البيانات للرد عليك فقط. لا ترسل أبدًا أرقام بطاقات أو كلمات مرور. |
| messages: Contact.send | Send message | إرسال الرسالة |
| messages: Contact.sending | Sending… | جارٍ الإرسال… |
| messages: Contact.sentTitle | Message sent | تم إرسال الرسالة |
| messages: Contact.sentBody | Your message number is {number}. We’ve sent a confirmation to your email. | رقم رسالتك هو {number}. أرسلنا تأكيدًا إلى بريدك الإلكتروني. |
| messages: Contact.sentPlain | Thank you. We’ll answer by email. | شكرًا لك. سنرد عبر البريد الإلكتروني. |
| messages: Contact.other | Other ways to reach us | طرق أخرى للتواصل |
| messages: Contact.phone | Phone | الهاتف |
| messages: Contact.whatsapp | WhatsApp | واتساب |
| messages: Contact.address | Address | العنوان |
| messages: Contact.topics.ORDER | An order | طلب |
| messages: Contact.topics.PRODUCT | A product | منتج |
| messages: Contact.topics.RETURN | A return or warranty | إرجاع أو ضمان |
| messages: Contact.topics.PAYMENT | Payment | الدفع |
| messages: Contact.topics.BUSINESS | Business or partnership | أعمال أو شراكة |
| messages: Contact.topics.OTHER | Something else | شيء آخر |
| messages: Contact.errors.required | Fill this in. | املأ هذا الحقل. |
| messages: Contact.errors.too_short | Write a little more, at least 10 characters. | اكتب المزيد، 10 أحرف على الأقل. |
| messages: Contact.errors.too_long | This is too long. | هذا النص طويل جدًا. |
| messages: Contact.errors.email | Enter a valid email address. | أدخل بريدًا إلكترونيًا صحيحًا. |
| messages: Contact.errors.topic | Choose a topic. | اختر موضوعًا. |
| messages: Contact.errors.number | Use only the digits of the order number. | استخدم أرقام رقم الطلب فقط. |
| messages: Contact.errors.rate_limited | Too many messages. Please try again later. | رسائل كثيرة. حاول مرة أخرى لاحقًا. |
| messages: Contact.errors.generic | That didn’t work. Please try again. | لم ينجح ذلك. حاول مرة أخرى. |
| messages: Faq.title | Questions and answers | الأسئلة الشائعة |
| messages: Faq.intro | Short answers about ordering, delivery, payment and returns. | إجابات قصيرة عن الطلب والتوصيل والدفع والإرجاع. |
| messages: Faq.more | Didn’t find your answer? | لم تجد إجابتك؟ |
| messages: Faq.contact | Contact us | تواصل معنا |
| messages: Faq.topics.ORDERS | Orders | الطلبات |
| messages: Faq.topics.DELIVERY | Delivery | التوصيل |
| messages: Faq.topics.PAYMENT | Payment | الدفع |
| messages: Faq.topics.RETURNS | Returns | الإرجاع |
| messages: Faq.topics.PRODUCTS | Products | المنتجات |
| messages: Faq.topics.ACCOUNT | Your account | حسابك |
| messages: Faq.topics.GIFT_CARDS | Gift cards | بطاقات الهدايا |
| messages: Branches.title | Branches | الفروع |
| messages: Branches.intro | Addresses, opening hours and directions. | العناوين ومواعيد العمل والاتجاهات. |
| messages: Branches.none | We don’t have a branch open to visitors yet. You can order online. | لا يوجد لدينا فرع مفتوح للزوار بعد. يمكنك الطلب عبر الموقع. |
| messages: Branches.open | Open now | مفتوح الآن |
| messages: Branches.closedNow | Closed now | مغلق الآن |
| messages: Branches.closed | Closed | مغلق |
| messages: Branches.directions | Get directions | عرض الاتجاهات |
| messages: Branches.hours | Opening hours | مواعيد العمل |
| messages: Branches.map | Map of our branches | خريطة فروعنا |
| messages: Branches.mapNote | The map comes from OpenStreetMap, which will see your IP address when it loads. | تأتي الخريطة من OpenStreetMap، وسيظهر لها عنوان IP الخاص بك عند تحميلها. |
| messages: Branches.showMap | Show the map | عرض الخريطة |
| messages: Branches.days.sat | Saturday | السبت |
| messages: Branches.days.sun | Sunday | الأحد |
| messages: Branches.days.mon | Monday | الاثنين |
| messages: Branches.days.tue | Tuesday | الثلاثاء |
| messages: Branches.days.wed | Wednesday | الأربعاء |
| messages: Branches.days.thu | Thursday | الخميس |
| messages: Branches.days.fri | Friday | الجمعة |
| messages: About.title | About us | من نحن |
| messages: About.heading | PC parts that fit together | قطع كمبيوتر تناسب بعضها |
| messages: About.lead | An online store for PC hardware in Egypt, in Arabic and English, built so you can choose the right part the first time. | متجر إلكتروني لقطع الكمبيوتر في مصر، بالعربية والإنجليزية، مصمم لتختار القطعة الصحيحة من أول مرة. |
| messages: About.points.fit.title | Checked builds | تجميعات مفحوصة |
| messages: About.points.fit.body | Every build is checked for socket, size, memory and power before you buy. | تُفحص كل تجميعة من حيث المقبس والحجم والذاكرة والطاقة قبل الشراء. |
| messages: About.points.specs.title | Specs you can compare | مواصفات قابلة للمقارنة |
| messages: About.points.specs.body | Each part lists the same specs in the same order, so you can put them side by side. | تعرض كل قطعة المواصفات نفسها بالترتيب نفسه، لتقارنها جنبًا إلى جنب. |
| messages: About.points.returns.title | Clear returns | إرجاع واضح |
| messages: About.points.returns.body | Ask for a return from your account and follow each step until the refund. | اطلب الإرجاع من حسابك وتابع كل خطوة حتى استرداد المبلغ. |
| messages: About.points.privacy.title | Your data stays yours | بياناتك ملكك |
| messages: About.points.privacy.body | Download everything we hold about you or delete your account at any time. | نزّل كل ما نحتفظ به عنك أو احذف حسابك في أي وقت. |
| messages: About.build | Build a PC | جمّع جهازك |
| messages: About.contact | Contact us | تواصل معنا |
| messages: About.pictures.title | Product pictures | صور المنتجات |
| messages: About.pictures.body | Pictures marked “Icecat” come from the free Open Icecat catalogue and belong to their brands. They are shown as the brands made them, only smaller or trimmed to fit. Other pictures are our own drawings. | الصور التي تحمل اسم «Icecat» مأخوذة من كتالوج Open Icecat المجاني وهي ملك لعلاماتها التجارية. نعرضها كما أعدّتها العلامات، بحجم أصغر أو مقصوصة لتناسب المكان فقط. أما الصور الأخرى فهي رسومات من إعدادنا. |
| messages: About.pictures.warranty | They are provided “as is”, without warranty of any kind. | تُقدَّم هذه الصور «كما هي» دون أي ضمان من أي نوع. |
| messages: About.pictures.license | Read the Open Content License | اقرأ رخصة المحتوى المفتوح (Open Content License) |
| messages: Newsletter.title | Get news and offers | احصل على الأخبار والعروض |
| messages: Newsletter.join | Sign up | اشتراك |
| messages: Newsletter.hint | You can stop at any time. | يمكنك الإيقاف في أي وقت. |
| messages: Newsletter.sent | Check your inbox and confirm your address. | راجع بريدك وأكّد عنوانك. |
| messages: Newsletter.email | Enter a valid email address. | أدخل بريدًا إلكترونيًا صحيحًا. |
| messages: Newsletter.error | That didn’t work. Please try again later. | لم ينجح ذلك. حاول مرة أخرى لاحقًا. |
| messages: Newsletter.pageTitle | Newsletter | النشرة البريدية |
| messages: Newsletter.askBody | Confirm that you want our news and offers by email. | أكّد أنك تريد أخبارنا وعروضنا عبر البريد الإلكتروني. |
| messages: Newsletter.confirm | Yes, sign me up | نعم، اشترك |
| messages: Newsletter.stop | Stop these emails | إيقاف هذه الرسائل |
| messages: Newsletter.confirmed | You’re signed up. | تم اشتراكك. |
| messages: Newsletter.stopped | You won’t get these emails any more. | لن تصلك هذه الرسائل بعد الآن. |
| messages: Newsletter.unknown | This link doesn’t work any more. Sign up again at the bottom of any page. | لم يعد هذا الرابط يعمل. اشترك مجددًا من أسفل أي صفحة. |
| messages: Builder.title | PC Builder | جمّع جهازك |
| messages: Builder.intro | Pick your parts and see right away whether they fit together. | اختر القطع واعرف فورًا هل تناسب بعضها. |
| messages: Builder.roles.cpu | Processor | المعالج |
| messages: Builder.roles.motherboard | Motherboard | اللوحة الأم |
| messages: Builder.roles.ram | Memory | الذاكرة |
| messages: Builder.roles.gpu | Graphics card | كارت الشاشة |
| messages: Builder.roles.psu | Power supply | مزود الطاقة |
| messages: Builder.roles.case | Case | الكيس |
| messages: Builder.roles.cooler | CPU cooler | مبرد المعالج |
| messages: Builder.roles.storage | Storage | التخزين |
| messages: Builder.roles.monitor | Monitor | الشاشة |
| messages: Builder.roles.keyboard | Keyboard | الكيبورد |
| messages: Builder.roles.mouse | Mouse | الماوس |
| messages: Builder.roles.headset | Headset | السماعة |
| messages: Builder.optional | optional | اختياري |
| messages: Builder.choose | Choose | اختر |
| messages: Builder.change | Change | تغيير |
| messages: Builder.addAnother | Add another | إضافة قطعة أخرى |
| messages: Builder.quantityFor | Quantity for {title} | الكمية لـ {title} |
| messages: Builder.add | Add | إضافة |
| messages: Builder.remove | Remove {title} | إزالة {title} |
| messages: Builder.quantity | Quantity of {title} | كمية {title} |
| messages: Builder.outOfStock | Out of stock | غير متوفر |
| messages: Builder.ordersPaused | Orders paused | الطلب متوقف مؤقتًا |
| messages: Builder.fewLeft | Only {count} left | متبقٍ {count} فقط |
| messages: Builder.summary | Your build | تجميعتك |
| messages: Builder.status.empty | Choose at least two parts to check them. | اختر قطعتين على الأقل لفحصهما. |
| messages: Builder.status.ok | Everything you’ve chosen fits | كل ما اخترته متوافق |
| messages: Builder.status.notes | Fits, with something to check | متوافق، مع ملاحظة تستحق المراجعة |
| messages: Builder.status.problem | Some parts don’t fit together | بعض القطع غير متوافقة |
| messages: Builder.draw | Estimated power use | استهلاك الطاقة التقديري |
| messages: Builder.psu | Power supply to look for | مزود الطاقة المناسب |
| messages: Builder.lacking | Still needed to start a PC: {list}. | ما زال ينقصك لتشغيل الجهاز: {list}. |
| messages: Builder.total | {count, plural, =0 {Nothing yet} one {# item} other {# items}} | {count, plural, =0 {لا شيء بعد} one {عنصر واحد} two {عنصران} few {# عناصر} many {# عنصرًا} other {# عنصر}} |
| messages: Builder.addAll | Add all to cart | أضف الكل إلى السلة |
| messages: Builder.copy | Copy link | نسخ الرابط |
| messages: Builder.copied | Link copied. Anyone with it can open this build. | تم نسخ الرابط. يمكن لأي شخص لديه الرابط فتح هذه التجميعة. |
| messages: Builder.copyFailed | Copy the address from your browser instead. | انسخ العنوان من المتصفح بدلًا من ذلك. |
| messages: Builder.clear | Start over | ابدأ من جديد |
| messages: Builder.allAdded | All parts are in your cart. | كل القطع في سلتك. |
| messages: Builder.someFailed | These didn’t go in the cart as you chose them: {list}. | لم تُضف هذه القطع إلى السلة كما اخترتها: {list}. |
| messages: Builder.viewCart | View cart | عرض السلة |
| messages: Builder.missing | {count, plural, one {# part from this link is} other {# parts from this link are}} no longer available. | {count, plural, one {قطعة واحدة} two {قطعتان} few {# قطع} many {# قطعة} other {# قطعة}} من هذا الرابط لم تعد متاحة. |
| messages: Builder.disclaimer | We check socket, size, memory, slots and power from the listed specs. | نفحص المقبس والحجم والذاكرة والمنافذ والطاقة من المواصفات المذكورة. |
| messages: Builder.close | Close | إغلاق |
| messages: Builder.pickerHint | Choose a part to add it to your build. | اختر قطعة لإضافتها إلى تجميعتك. |
| messages: Builder.search | Search this list | ابحث في القائمة |
| messages: Builder.onlyFitting | Only parts that fit | القطع المتوافقة فقط |
| messages: Builder.loading | Loading parts… | جارٍ تحميل القطع… |
| messages: Builder.found | {count, plural, =0 {No results} one {# result} other {# results}} | {count, plural, =0 {لا توجد قطع} one {قطعة واحدة} two {قطعتان} few {# قطع} many {# قطعة} other {# قطعة}} |
| messages: Builder.loadFailed | The list didn’t load. | لم يتم تحميل القائمة. |
| messages: Builder.retry | Try again | حاول مرة أخرى |
| messages: Builder.noneFit | Nothing here fits the parts you’ve chosen. | لا شيء هنا يناسب القطع التي اخترتها. |
| messages: Builder.noneFound | Nothing matches. | لا توجد نتائج مطابقة. |
| messages: Builder.showAll | Show parts that don’t fit | عرض القطع غير المتوافقة |
| messages: Builder.extras | Extras | إضافات |
| messages: Builder.extrasHint | Monitor, keyboard, mouse or headset | شاشة أو كيبورد أو ماوس أو سماعة |
| messages: Builder.extrasChosen | {count, plural, one {# extra} other {# extras}}, {total} | {count, plural, one {إضافة واحدة} two {إضافتان} few {# إضافات} many {# إضافة} other {# إضافة}}، {total} |
| messages: GiftCards.codesOf | Codes for {title} | أكواد {title} |
| messages: GiftCards.yourCode | Your code | الكود الخاص بك |
| messages: GiftCards.codeNumber | Code {number} | الكود {number} |
| messages: GiftCards.notOpened | Not opened yet | لم يُفتح بعد |
| messages: GiftCards.openedNow | Opened just now | فُتح الآن |
| messages: GiftCards.openedAt | First opened {date} | فُتح أول مرة {date} |
| messages: GiftCards.replacementFor | replacement for report {number} | بديل عن البلاغ {number} |
| messages: GiftCards.show | Show code | عرض الكود |
| messages: GiftCards.hide | Hide | إخفاء |
| messages: GiftCards.copy | Copy | نسخ |
| messages: GiftCards.copied | Copied | تم النسخ |
| messages: GiftCards.copyFailed | Your browser did not allow copying. Select the code and copy it yourself. | لم يسمح المتصفح بالنسخ. حدّد الكود وانسخه بنفسك. |
| messages: GiftCards.redeem | Redeem it | استخدم الكود |
| messages: GiftCards.report | Report a problem | أبلغ عن مشكلة |
| messages: GiftCards.terms.title | Important terms | شروط مهمة |
| messages: GiftCards.terms.recording | Any claim about a code needs one continuous, unedited recording of your full screen. | أي مطالبة تخص كودًا تحتاج إلى تسجيل واحد متصل وغير معدّل لشاشتك كاملة. |
| messages: GiftCards.terms.start | Start recording before you first show the code, and keep going until the result of redeeming it is on screen. | ابدأ التسجيل قبل عرض الكود لأول مرة، واستمر حتى تظهر نتيجة استخدامه على الشاشة. |
| messages: GiftCards.terms.noVideo | Without this recording we cannot offer a refund, a replacement or a dispute. | بدون هذا التسجيل لا يمكننا قبول استرداد أو استبدال أو اعتراض. |
| messages: GiftCards.before.title | Before you open the code | قبل أن تفتح الكود |
| messages: GiftCards.before.body | Start recording your whole screen now. If the code does not work, this recording is how we help you. | ابدأ الآن تسجيل شاشتك كاملة. إذا لم يعمل الكود، فهذا التسجيل هو ما يمكّننا من مساعدتك. |
| messages: GiftCards.before.recording | My whole screen is being recorded. | يجري الآن تسجيل شاشتي كاملة. |
| messages: GiftCards.before.close | Close | إغلاق |
| messages: GiftCards.checking.title | We are checking your payment | نراجع دفعتك |
| messages: GiftCards.checking.body | Your codes are kept for you. We email you as soon as they are here, usually the same day. | الأكواد محجوزة لك. سنرسل إليك بريدًا فور ظهورها هنا، وعادةً في اليوم نفسه. |
| messages: GiftCards.reasons.ALREADY_USED | It was already used | مستخدم من قبل |
| messages: GiftCards.reasons.INVALID | It is not valid | غير صالح |
| messages: GiftCards.reasons.WRONG_REGION | It is for another region | يخص منطقة أخرى |
| messages: GiftCards.reasons.WRONG_VALUE | The amount is wrong | القيمة غير صحيحة |
| messages: GiftCards.reasons.OTHER | Something else | سبب آخر |
| messages: GiftCards.form.title | What went wrong? | ما المشكلة؟ |
| messages: GiftCards.form.reason | Problem | المشكلة |
| messages: GiftCards.form.details | What happened, and the exact message you saw | ماذا حدث، ونص الرسالة التي ظهرت لك |
| messages: GiftCards.form.video | Link to your recording (optional) | رابط التسجيل (اختياري) |
| messages: GiftCards.form.videoHint | Google Drive, YouTube (unlisted) or similar. You can also email the video after you send this. | جوجل درايف أو يوتيوب (غير مدرج) أو ما يشبههما. يمكنك أيضًا إرسال الفيديو بالبريد بعد الإرسال. |
| messages: GiftCards.form.send | Send report | أرسل البلاغ |
| messages: GiftCards.form.cancel | Cancel | إلغاء |
| messages: GiftCards.problem.number | Report {number} | البلاغ {number} |
| messages: GiftCards.problem.status.OPEN | We are looking at it | قيد المراجعة |
| messages: GiftCards.problem.status.WAITING | We need your recording | نحتاج إلى التسجيل |
| messages: GiftCards.problem.status.REPLACED | Replaced | تم الاستبدال |
| messages: GiftCards.problem.status.REFUNDED | Refund on its way | المبلغ في طريقه إليك |
| messages: GiftCards.problem.status.REJECTED | Closed | مغلق |
| messages: GiftCards.problem.body.OPEN | We answer by email and here. | سنرد عليك بالبريد وهنا. |
| messages: GiftCards.problem.body.WAITING | Send us the recording and we continue right away. | أرسل إلينا التسجيل لنكمل المراجعة فورًا. |
| messages: GiftCards.problem.body.REPLACED | A new code is in this order. | ستجد كودًا جديدًا في هذا الطلب. |
| messages: GiftCards.problem.body.REFUNDED | We are sending back {amount}. | سنعيد إليك {amount}. |
| messages: GiftCards.problem.body.REJECTED | We could not accept this claim. | لم نتمكن من قبول هذه المطالبة. |
| messages: GiftCards.problem.reply | Our answer: | ردّنا: |
| messages: GiftCards.problem.sendVideo | Email the recording, or a link to it, with “Report {number}” in the subject: | أرسل التسجيل أو رابطه بالبريد واكتب «البلاغ {number}» في العنوان: |
| messages: GiftCards.problem.mailSubject | Report {number} | البلاغ {number} |
| messages: GiftCards.errors.generic | Something went wrong. Try again. | حدث خطأ. حاول مرة أخرى. |
| messages: GiftCards.errors.rate_limited | Too many attempts. Wait a little and try again. | محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى. |
| messages: GiftCards.errors.signed_out | Your session ended. Sign in again. | انتهت جلستك. سجّل الدخول من جديد. |
| messages: GiftCards.errors.not_opened | Open the code first. | افتح الكود أولًا. |
| messages: GiftCards.errors.already_open | You already reported this code. We are on it. | سبق أن أبلغت عن هذا الكود، ونحن نراجعه. |
| messages: GiftCards.errors.details | Tell us a little more, at least 10 characters. | اكتب تفاصيل أكثر قليلًا، 10 أحرف على الأقل. |
| messages: GiftCards.errors.link | Use a link that starts with https:// | استخدم رابطًا يبدأ بـ https:// |
| messages: GiftCards.picker.region | Region | المنطقة |
| messages: GiftCards.picker.amount | Amount | القيمة |
| messages: GiftCards.picker.soldOut | sold out | نفد |
| messages: GiftCards.picker.check | <b>{amount}</b> for accounts in: <b>{region}</b>. Check the region of your account before you buy. | <b>{amount}</b> لحسابات: <b>{region}</b>. تأكد من منطقة حسابك قبل الشراء. |
| messages: GiftCards.picker.checkGlobal | <b>{amount}</b> for accounts in every country. | <b>{amount}</b> لحسابات كل البلاد. |
| messages: GiftCards.gives.one | You get <b><points></points></b>. | تحصل على <b><points></points></b>. |
| messages: GiftCards.gives.either | You get <b><points></points></b> or <b><other></other></b>, in the game you choose. | تحصل على <b><points></points></b> أو <b><other></other></b> حسب اللعبة التي تختارها. |
| messages: GiftCards.gives.about | You get about <b><points></points></b>. | تحصل على حوالي <b><points></points></b>. |
| messages: GiftCards.gives.roblox | For an account in the currency of the card. Roblox sets the number and shows it before you buy. | لحساب بعملة البطاقة. يحدد Roblox العدد ويعرضه قبل الشراء. |
| messages: GiftCards.gives.byRegion | Robux you get, by the region of your account | عدد Robux حسب منطقة حسابك |
| messages: GiftCards.gives.robloxGlobal | Roblox turns the card into the money of your account and sells Robux at the prices of your country. It shows the number before you buy. | يحوّل Roblox البطاقة إلى عملة حسابك ويبيع Robux بأسعار بلدك، ويعرض العدد قبل الشراء. |
| messages: Transfer.title | Send {amount} to finish your order | حوّل {amount} لإتمام طلبك |
| messages: Transfer.reference | Write your order number, {number}, with the transfer. | اكتب رقم طلبك {number} مع التحويل. |
| messages: Transfer.until | We keep your items until {date}. | نحتفظ بمنتجاتك حتى {date}. |
| messages: Transfer.chat | Send the proof on WhatsApp | أرسل إثبات التحويل على واتساب |
| messages: Transfer.message | Hello, I sent {amount} for order {number}. | مرحبًا، حوّلت {amount} للطلب رقم {number}. |

## Brand copy

| Where | English | Arabic (draft) |
| --- | --- | --- |
| brand: tagline | PC parts, laptops and bundles. | قطع الكمبيوتر واللابتوب والتجميعات. |
| brand: seo.title | PC hardware store in Egypt | متجر قطع الكمبيوتر في مصر |
| brand: seo.description | Shop CPUs, graphics cards, motherboards, memory, storage, laptops and PC bundles in Egypt. Compare parts and check that they fit together. | تسوّق المعالجات وكروت الشاشة واللوحات الأم والذاكرة والتخزين واللابتوب وتجميعات الكمبيوتر في مصر. قارن القطع وتأكد من توافقها معًا. |

## Search synonyms (the Arabic words that find a product type, brand or unit; one row per group)

Wrong or missing entries here mean a shopper who types that word gets no results or the wrong ones. Plurals, spelling
variants and Egyptian colloquial forms are the most valuable additions.

| Where | English | Arabic (draft) |
| --- | --- | --- |
| search synonyms: gpu | gpu, graphics card, graphic card, video card, vga | كارت شاشة، كرت شاشة، كروت شاشة، كروت الشاشة، كارت جرافيك، كرت جرافيك، كروت جرافيك، جرافيك، كارت فيجا، كرت فيجا |
| search synonyms: cpu | cpu, processor, processors | معالج، معالجات، المعالج، المعالجات، بروسيسور، بروسسور |
| search synonyms: motherboard | motherboard, motherboards, mobo, mainboard | لوحة أم، لوحة الأم، لوحات أم، لوحات الأم، اللوحة الأم، اللوحات الأم، مازر بورد، مازربورد، ماذر بورد، ماذربورد، مذربورد |
| search synonyms: ram | ram, memory, memories | رام، ذاكرة، ذاكرة عشوائية، ذاكرة رام، الذاكرة العشوائية، ميموري |
| search synonyms: storage | storage, hard drive, hard disk, hdd | هارد، هارد ديسك، هارد درايف، هاردسك، تخزين، وحدات تخزين، وحدة تخزين |
| search synonyms: ssd | ssd, solid state, solid state drive | اس اس دي |
| search synonyms: nvme | nvme | ان في ام اي |
| search synonyms: psu | psu, power supply, power supplies | مصدر طاقة، مصادر طاقة، مصدر الطاقة، مصادر الطاقة، باور، باور سبلاي، باور سابلاي، بور سبلاي، باور سوبلاي |
| search synonyms: case | case, pc case, computer case | صندوق كمبيوتر، صناديق كمبيوتر، صندوق الكمبيوتر، صناديق الكمبيوتر، كيس، كيسة، كيس كمبيوتر |
| search synonyms: liquid-cooler | liquid cooler, water cooler, aio | مبرد مائي، كولر مائي، تبريد مائي، ليكويد |
| search synonyms: cooler | cooler, coolers, cooling, fan, fans | مبرد، مبردات، تبريد، كولر، مروحة، مراوح، فان |
| search synonyms: monitor | monitor, monitors, display, screen | شاشة، شاشات، مونيتور، مونيتر |
| search synonyms: laptop | laptop, laptops, notebook, notebooks | لابتوب، لابتوبات، لاب توب، لاب |
| search synonyms: ultrabook | ultrabook, ultrabooks | ألترابوك، الترا بوك |
| search synonyms: keyboard | keyboard, keyboards | كيبورد، كيبوردات، كي بورد، لوحة مفاتيح، لوحات مفاتيح |
| search synonyms: mouse | mouse, mice | ماوس، ماوسات، فأرة، فأرات، فارة |
| search synonyms: mouse-pad | mouse pad, mousepad | ماوس باد، ماوسباد |
| search synonyms: headset | headset, headsets, headphone, headphones | هيدسيت، هيدفون، سماعة، سماعات، سماعة رأس، سماعات رأس |
| search synonyms: controller | controller, controllers, gamepad, gamepads, joystick | ذراع، أذرع، دراع، دراعات، يد تحكم، جويستيك، كونترولر |
| search synonyms: webcam | webcam, webcams, web cam, camera | كاميرا ويب، كاميرات الويب، ويب كام، ويبكام، كاميرا |
| search synonyms: microphone | microphone, mic | ميكروفون، مايكروفون، مايك، ميك |
| search synonyms: router | router, routers | راوتر، راوترات، روتر |
| search synonyms: switch | network switch, switch, switches | سويتش، سوتش |
| search synonyms: wifi | wifi, wi fi | واي فاي، وايفاي |
| search synonyms: thermal-paste | thermal paste, thermal compound | معجون حراري |
| search synonyms: bundle | bundle, bundles, pc build, pc builds | تجميعة، تجميعات، جهاز كامل |
| search synonyms: workstation | workstation, workstations | محطة عمل، محطات عمل |
| search synonyms: gaming | gaming, gamer, game, games | ألعاب، للألعاب، جيمنج، جيمينج، قيمنج |
| search synonyms: office | office | مكتب، مكتبي، أوفيس |
| search synonyms: gb | gb | جيجا |
| search synonyms: tb | tb, terabyte | تيرا، تيرابايت |
| search synonyms: hz | hz | هرتز |
| search synonyms: watt | watt, watts, w | واط |
| search synonyms: brand-nvidia | nvidia | انفيديا، إنفيديا، نفيديا |
| search synonyms: brand-geforce | geforce | جيفورس، جي فورس |
| search synonyms: brand-rtx | rtx | ار تي اكس |
| search synonyms: brand-radeon | radeon | ريديون، راديون |
| search synonyms: brand-amd | amd | ايه ام دي، اي ام دي |
| search synonyms: brand-ryzen | ryzen | ريزن، رايزن، ريزين |
| search synonyms: brand-intel | intel | انتل، إنتل |
| search synonyms: brand-asus | asus | ايسوس، اسوس، أسوس، ايزوس |
| search synonyms: brand-msi | msi | ام اس اي |
| search synonyms: brand-gigabyte | gigabyte | جيجابايت، جيجابيت |
| search synonyms: brand-corsair | corsair | كورسير، كورسايير |
| search synonyms: brand-kingston | kingston | كينجستون، كنجستون، كينغستون |
| search synonyms: brand-samsung | samsung | سامسونج، سامسونغ |
| search synonyms: brand-wd | wd, western digital | ويسترن ديجيتال، دبليو دي |
| search synonyms: brand-cooler-master | cooler master, coolermaster | كولر ماستر |
| search synonyms: brand-nzxt | nzxt | ان زد اكس تي |
| search synonyms: brand-logitech | logitech | لوجيتك، لوجيتيك، لوجيتش |
| search synonyms: brand-lenovo | lenovo | لينوفو، لينوفا |
| search synonyms: brand-lg | lg | ال جي |
| search synonyms: brand-tp-link | tp link, tplink | تي بي لينك، تيبي لينك، تب لينك |
| search synonyms: brand-hyperx | hyperx, hyper x | هايبر اكس |
| search synonyms: brand-redragon | redragon | ريدراجون، ريدراغون، ريد دراجون |
| search synonyms: brand-noctua | noctua | نوكتوا |
| search synonyms: brand-deepcool | deepcool | ديب كول، ديبكول |
| search synonyms: brand-lian-li | lian li, lianli | ليان لي |
| search synonyms: brand-thinkpad | thinkpad | ثينك باد، ثينكباد |

## Category names

| Where | English | Arabic (draft) |
| --- | --- | --- |

## Seed catalog: category names, descriptions and tags

| Where | English | Arabic (draft) |
| --- | --- | --- |
| seed category: components | Components | المكونات |
| seed category: components/cpus | CPUs | المعالجات |
| seed category: components/graphics-cards | Graphics Cards | كروت الشاشة |
| seed category: components/motherboards | Motherboards | اللوحات الأم |
| seed category: components/motherboards/amd-motherboards | AMD Motherboards | لوحات AMD الأم |
| seed category: components/motherboards/intel-motherboards | Intel Motherboards | لوحات Intel الأم |
| seed category: components/memory | Memory (RAM) | الذاكرة العشوائية |
| seed category: components/storage | Storage | وحدات التخزين |
| seed category: components/storage/nvme-ssds | NVMe SSDs | أقراص NVMe |
| seed category: components/storage/sata-ssds | SATA SSDs | أقراص SATA |
| seed category: components/storage/hard-drives | Hard Drives | الأقراص الصلبة |
| seed category: components/power-supplies | Power Supplies | مصادر الطاقة |
| seed category: components/cases | Cases | صناديق الكمبيوتر |
| seed category: components/cooling | Cooling | التبريد |
| seed category: components/cooling/air-coolers | Air Coolers | مبردات هوائية |
| seed category: components/cooling/liquid-coolers | Liquid Coolers | مبردات مائية |
| seed category: components/cooling/case-fans | Case Fans | مراوح الصندوق |
| seed category: pc-bundles | PC Bundles | تجميعات الكمبيوتر |
| seed category: pc-bundles/gaming-pcs | Gaming PCs | أجهزة الألعاب |
| seed category: pc-bundles/workstations | Workstations | محطات العمل |
| seed category: pc-bundles/office-pcs | Office PCs | أجهزة المكتب |
| seed category: pc-bundles/budget-builds | Budget Builds | تجميعات اقتصادية |
| seed category: laptops | Laptops | اللابتوب |
| seed category: laptops/gaming-laptops | Gaming Laptops | لابتوب الألعاب |
| seed category: laptops/ultrabooks | Ultrabooks | ألترابوك |
| seed category: laptops/business-laptops | Business Laptops | لابتوب الأعمال |
| seed category: monitors | Monitors | الشاشات |
| seed category: monitors/gaming-monitors | Gaming Monitors | شاشات الألعاب |
| seed category: monitors/ultrawide-monitors | Ultrawide Monitors | شاشات عريضة |
| seed category: monitors/office-monitors | Office Monitors | شاشات المكتب |
| seed category: monitors/4k-monitors | 4K Monitors | شاشات 4K |
| seed category: peripherals | Peripherals | الملحقات الطرفية |
| seed category: peripherals/keyboards | Keyboards | لوحات المفاتيح |
| seed category: peripherals/mice | Mice | الفأرات |
| seed category: peripherals/headsets | Headsets | سماعات الرأس |
| seed category: peripherals/controllers | Controllers | أذرع التحكم |
| seed category: peripherals/webcams | Webcams | كاميرات الويب |
| seed category: networking | Networking | الشبكات |
| seed category: networking/routers | Routers | الراوترات |
| seed category: networking/wifi-adapters | Wi-Fi Adapters | كروت الواي فاي |
| seed category: networking/network-switches | Network Switches | سويتشات الشبكة |
| seed category: audio-streaming | Audio & Streaming | الصوتيات والبث |
| seed category: audio-streaming/microphones | Microphones | الميكروفونات |
| seed category: accessories | Accessories | الإكسسوارات |
| seed category: accessories/thermal-paste | Thermal Paste | معجون حراري |
| seed category: accessories/mouse-pads | Mouse Pads | ماوس باد |
| seed category description: components | Everything inside the PC: processors, graphics cards, motherboards, memory, storage, power, cases and cooling. | كل ما بداخل الكمبيوتر: المعالجات وكروت الشاشة واللوحات الأم والذاكرة والتخزين والطاقة والصناديق والتبريد. |
| seed category description: pc-bundles | Curated sets of compatible parts sold together at one price. | مجموعات مختارة من القطع المتوافقة تُباع معاً بسعر واحد. |
| tag: featured | Featured | مميز |
| tag: gaming | Gaming | ألعاب |
| tag: budget | Budget | اقتصادي |
| tag: high-end | High-end | فئة عليا |
| tag: workstation | Workstation | محطات عمل |
| tag: creator | Content creation | صناعة المحتوى |
| tag: office | Office | مكتبي |
| tag: streaming | Streaming | بث |
| tag: rgb | RGB | إضاءة RGB |
| tag: wireless | Wireless | لاسلكي |
| tag: quiet | Quiet | هادئ |
| tag: compact | Compact | صغير الحجم |
| tag: wifi | Wi-Fi | واي فاي |
| tag: previous-gen | Previous generation | الجيل السابق |

## Seed catalog: spec labels and options

| Where | English | Arabic (draft) |
| --- | --- | --- |
| spec label | Socket | المقبس |
| spec label | Cores | عدد الأنوية |
| spec label | Threads | عدد الخيوط |
| spec label | Base clock (P-core) | السرعة الأساسية |
| spec label | Max boost clock | أقصى سرعة |
| spec label | TDP | الطاقة الحرارية TDP |
| spec label | Cache (L3 / Smart Cache) | الذاكرة المخبأة |
| spec label | Integrated graphics | رسوميات مدمجة |
| spec label | Cooler included in the box | المبرد مرفق بالعلبة |
| spec label | Architecture | المعمارية |
| spec label | Supported memory | الذاكرة المدعومة |
| spec label | GPU maker | مصنّع المعالج الرسومي |
| spec label | GPU | المعالج الرسومي |
| spec label | Video memory | ذاكرة الفيديو |
| spec label | Memory type | نوع الذاكرة |
| spec label | Memory bus | عرض ناقل الذاكرة |
| spec label | Board power | استهلاك الطاقة |
| spec label | Recommended PSU | مصدر الطاقة الموصى به |
| spec label | Card length | طول الكارت |
| spec label | Slot width | عدد الفتحات |
| spec label | Power connector | وصلة الطاقة |
| spec label | Interface | الواجهة |
| spec label | Chipset | الشيبسيت |
| spec label | Form factor | الحجم |
| spec label | Memory slots | عدد فتحات الذاكرة |
| spec label | Max memory | أقصى ذاكرة |
| spec label | M.2 slots | فتحات M.2 |
| spec label | SATA ports | منافذ SATA |
| spec label | Built-in Wi-Fi | واي فاي مدمج |
| spec label | Kit capacity | سعة الطقم |
| spec label | Modules in the kit | عدد الشرائح في الطقم |
| spec label | Speed | السرعة |
| spec label | CAS latency | زمن الاستجابة CL |
| spec label | Voltage | الجهد |
| spec label | Memory profiles | ملفات الذاكرة |
| spec label | RGB lighting | إضاءة RGB |
| spec label | Drive type | نوع القرص |
| spec label | Form factor | الشكل |
| spec label | Capacity | السعة |
| spec label | Sequential read | سرعة القراءة |
| spec label | Sequential write | سرعة الكتابة |
| spec label | PCIe generation | جيل PCIe |
| spec label | Endurance | العمر الافتراضي |
| spec label | Spindle speed | سرعة الدوران |
| spec label | Cache | الكاش |
| spec label | Wattage | القدرة |
| spec label | Efficiency | الكفاءة |
| spec label | Cabling | الكابلات |
| spec option | Non-modular | غير قابلة للفك |
| spec option | Semi-modular | نصف قابلة للفك |
| spec option | Fully modular | قابلة للفك بالكامل |
| spec label | Native 12V-2x6 (PCIe 5) cable | كابل 12V-2x6 أصلي |
| spec label | Type | النوع |
| spec option | Mid Tower | ميد تاور |
| spec option | Mini Tower | ميني تاور |
| spec option | Small form factor | حجم صغير |
| spec label | Motherboard support | اللوحات المدعومة |
| spec label | Max GPU length | أقصى طول للكارت |
| spec label | Max CPU cooler height | أقصى ارتفاع للمبرد |
| spec label | Power supply support | مصادر الطاقة المدعومة |
| spec label | Radiator sizes (mm) | مقاسات الراديتر (مم) |
| spec label | Cooler type | نوع المبرد |
| spec option | Air | هوائي |
| spec option | Liquid | مائي |
| spec label | Supported sockets | المقابس المدعومة |
| spec label | Height (air coolers) | الارتفاع (للهوائي) |
| spec label | Radiator size (liquid coolers) | مقاس الراديتر (للمائي) |
| spec label | Fans included | عدد المراوح |
| spec label | Manufacturer cooling rating | قدرة التبريد المعلنة |
| spec label | Fan size | مقاس المروحة |
| spec label | Max speed | أقصى سرعة |
| spec label | Connector | الوصلة |
| spec label | Fans in the pack | عدد المراوح بالعبوة |
| spec label | Processor | المعالج |
| spec label | Graphics | كارت الشاشة |
| spec label | Memory | الذاكرة |
| spec label | Storage | التخزين |
| spec label | Screen size | حجم الشاشة |
| spec label | Resolution | الدقة |
| spec label | Refresh rate | معدل التحديث |
| spec label | Panel | نوع الشاشة |
| spec label | Battery | البطارية |
| spec label | Panel | نوع اللوحة |
| spec label | Response time | زمن الاستجابة |
| spec label | Curved | منحنية |
| spec label | Adaptive sync | المزامنة التكيفية |
| spec label | USB-C input | مدخل USB-C |
| spec label | Layout | التخطيط |
| spec label | Switch type | نوع المفاتيح |
| spec label | Connectivity | الاتصال |
| spec label | Backlight | الإضاءة الخلفية |
| spec label | Max DPI | أقصى DPI |
| spec label | Buttons | عدد الأزرار |
| spec label | Sensor | الحساس |
| spec label | Driver size | حجم السماعة |
| spec label | Microphone | الميكروفون |
| spec label | Frame rate | معدل الإطارات |
| spec label | Autofocus | تركيز تلقائي |
| spec label | Built-in microphone | ميكروفون مدمج |
| spec label | Works with | يعمل مع |
| spec label | Drift-resistant sticks | عصي مقاومة للانحراف |
| spec option | Hall effect | تأثير هول |
| spec label | Back buttons | أزرار خلفية |
| spec label | 3.5 mm headset jack | منفذ سماعة 3.5 مم |
| spec label | Wi-Fi standard | معيار الواي فاي |
| spec label | Combined wireless speed | السرعة اللاسلكية المجمعة |
| spec label | Bands | النطاقات |
| spec label | LAN ports | منافذ LAN |
| spec label | Bluetooth | بلوتوث |
| spec label | Ports | عدد المنافذ |
| spec label | Port speed | سرعة المنفذ |
| spec label | Managed | قابل للإدارة |
| spec label | Connection | الاتصال |
| spec label | Pickup patterns | أنماط الالتقاط |
| spec label | Amount | الكمية |
| spec label | Electrically conductive | موصل للكهرباء |
| spec label | Surface | السطح |
| spec label | Best for | مناسب لـ |
| spec option | Gaming | الألعاب |
| spec option | Workstation | محطة عمل |
| spec option | Office and home | المكتب والمنزل |
| spec label | Target resolution | الدقة المستهدفة |

## Seed data: governorates and shipping zones

| Where | English | Arabic (draft) |
| --- | --- | --- |
| governorate: cairo | Cairo | القاهرة |
| governorate: giza | Giza | الجيزة |
| governorate: alexandria | Alexandria | الإسكندرية |
| governorate: qalyubia | Qalyubia | القليوبية |
| governorate: port-said | Port Said | بورسعيد |
| governorate: suez | Suez | السويس |
| governorate: dakahlia | Dakahlia | الدقهلية |
| governorate: sharqia | Sharqia | الشرقية |
| governorate: gharbia | Gharbia | الغربية |
| governorate: monufia | Monufia | المنوفية |
| governorate: beheira | Beheira | البحيرة |
| governorate: kafr-el-sheikh | Kafr El Sheikh | كفر الشيخ |
| governorate: damietta | Damietta | دمياط |
| governorate: ismailia | Ismailia | الإسماعيلية |
| governorate: fayoum | Fayoum | الفيوم |
| governorate: beni-suef | Beni Suef | بني سويف |
| governorate: minya | Minya | المنيا |
| governorate: asyut | Asyut | أسيوط |
| governorate: sohag | Sohag | سوهاج |
| governorate: qena | Qena | قنا |
| governorate: luxor | Luxor | الأقصر |
| governorate: aswan | Aswan | أسوان |
| governorate: red-sea | Red Sea | البحر الأحمر |
| governorate: new-valley | New Valley | الوادي الجديد |
| governorate: matrouh | Matrouh | مطروح |
| governorate: north-sinai | North Sinai | شمال سيناء |
| governorate: south-sinai | South Sinai | جنوب سيناء |
| shipping zone: greater-cairo | Greater Cairo | القاهرة الكبرى |
| shipping zone: alexandria | Alexandria | الإسكندرية |
| shipping zone: delta | Nile Delta | الدلتا |
| shipping zone: canal | Suez Canal | القناة |
| shipping zone: upper-egypt | Upper Egypt | الصعيد |
| shipping zone: red-sea-sinai-frontier | Red Sea, Sinai and Frontier | البحر الأحمر وسيناء والمحافظات الحدودية |

## Seed catalog: bundles

| Where | English | Arabic (draft) |
| --- | --- | --- |
| bundle BND-BUDGET-1080P: title | Budget Gaming PC: Ryzen 5 5600 + RTX 4060 | تجميعة ألعاب اقتصادية: Ryzen 5 5600 مع RTX 4060 |
| bundle BND-BUDGET-1080P: short | Everything for a 1080p gaming PC on a sensible budget. | كل ما تحتاجه لجهاز ألعاب بدقة 1080p بميزانية معقولة. |
| bundle BND-BUDGET-1080P: description | A balanced AM4 build: a Ryzen 5 5600 (boxed cooler included), a B550 board, 16 GB of DDR4, an RTX 4060, a 1 TB NVMe drive and a 650 W power supply in a compact Micro-ATX case. Parts-in-box: components ship separately packed (no assembly). Each part keeps its own warranty. | تجميعة AM4 متوازنة: معالج Ryzen 5 5600 (المبرد داخل العلبة) ولوحة B550 وذاكرة DDR4 بسعة 16 جيجا وكارت RTX 4060 وقرص NVMe بسعة 1 تيرا ومصدر طاقة 650 واط في صندوق Micro-ATX صغير. القطع تُشحن منفصلة بدون تركيب، ولكل قطعة ضمانها الخاص. |
| bundle BND-MIDRANGE-1440P: title | Mid-Range Gaming PC: Ryzen 5 7600 + RTX 5060 Ti 16GB | تجميعة ألعاب متوسطة: Ryzen 5 7600 مع RTX 5060 Ti سعة 16 جيجا |
| bundle BND-MIDRANGE-1440P: short | A modern AM5 and DDR5 platform with 16 GB of video memory for 1440p. | منصة AM5 وDDR5 حديثة مع 16 جيجا ذاكرة فيديو للعب بدقة 1440p. |
| bundle BND-MIDRANGE-1440P: description | A current-generation build centred on a Ryzen 5 7600 and a 16 GB RTX 5060 Ti, with 32 GB of DDR5-6000, a fast 1 TB NVMe drive, an air cooler and a 750 W Gold power supply in an airflow case. Parts-in-box: components ship separately packed (no assembly). Each part keeps its own warranty. | تجميعة من الجيل الحالي تدور حول معالج Ryzen 5 7600 وكارت RTX 5060 Ti بسعة 16 جيجا مع ذاكرة DDR5-6000 بسعة 32 جيجا وقرص NVMe سريع بسعة 1 تيرا ومبرد هوائي ومصدر طاقة 750 واط Gold في صندوق جيد التهوية. القطع تُشحن منفصلة بدون تركيب، ولكل قطعة ضمانها الخاص. |
| bundle BND-PERFORMANCE-INTEL-1440P: title | Performance Gaming PC: Core i5-14400F + RX 9070 XT | تجميعة ألعاب عالية الأداء: Core i5-14400F مع RX 9070 XT |
| bundle BND-PERFORMANCE-INTEL-1440P: short | Intel and Radeon for high-refresh 1440p, on a DDR4 platform that keeps the price down. | إنتل مع رايدن للعب بمعدل تحديث عالٍ بدقة 1440p على منصة DDR4 تحافظ على السعر. |
| bundle BND-PERFORMANCE-INTEL-1440P: description | A Core i5-14400F (boxed cooler included) on a Micro-ATX B760 board with 32 GB of DDR4, paired with a 16 GB RX 9070 XT, a 1 TB NVMe drive and an 850 W Gold power supply in a roomy case. Parts-in-box: components ship separately packed (no assembly). Each part keeps its own warranty. | معالج Core i5-14400F (المبرد داخل العلبة) على لوحة B760 بحجم Micro-ATX مع ذاكرة DDR4 بسعة 32 جيجا، مع كارت RX 9070 XT بسعة 16 جيجا وقرص NVMe بسعة 1 تيرا ومصدر طاقة 850 واط Gold في صندوق واسع. القطع تُشحن منفصلة بدون تركيب، ولكل قطعة ضمانها الخاص. |
| bundle BND-HIGHEND-4K: title | High-End Gaming PC: Ryzen 7 7800X3D + RTX 5080 | تجميعة ألعاب فاخرة: Ryzen 7 7800X3D مع RTX 5080 |
| bundle BND-HIGHEND-4K: short | Top gaming CPU, a 16 GB RTX 5080 and a 360 mm liquid cooler for 4K. | أفضل معالج للألعاب مع كارت RTX 5080 بسعة 16 جيجا ومبرد مائي 360 مم للعب بدقة 4K. |
| bundle BND-HIGHEND-4K: description | A no-compromise gaming build: the Ryzen 7 7800X3D, an RTX 5080 Founders Edition, 32 GB of low-latency DDR5-6000, a 2 TB PCIe 4.0 drive, a 360 mm liquid cooler and a 1000 W Gold power supply. Parts-in-box: components ship separately packed (no assembly). Each part keeps its own warranty. | تجميعة ألعاب بلا تنازلات: معالج Ryzen 7 7800X3D وكارت RTX 5080 Founders Edition وذاكرة DDR5-6000 منخفضة زمن الاستجابة بسعة 32 جيجا وقرص PCIe 4.0 بسعة 2 تيرا ومبرد مائي 360 مم ومصدر طاقة 1000 واط Gold. القطع تُشحن منفصلة بدون تركيب، ولكل قطعة ضمانها الخاص. |
| bundle BND-WORKSTATION-CREATOR: title | Creator Workstation: Ryzen 9 9950X + 64GB + RTX 5070 | محطة عمل للمبدعين: Ryzen 9 9950X مع 64 جيجا وRTX 5070 |
| bundle BND-WORKSTATION-CREATOR: short | 16 cores, 64 GB of memory and two fast NVMe drives for rendering and editing. | 16 نواة وذاكرة 64 جيجا وقرصا NVMe سريعان للريندر والمونتاج. |
| bundle BND-WORKSTATION-CREATOR: description | Built for rendering, compiling and editing: a Ryzen 9 9950X with a dual-tower air cooler, 64 GB of DDR5, an RTX 5070, a 2 TB system drive plus a 1 TB scratch drive and an 850 W Gold power supply. Parts-in-box: components ship separately packed (no assembly). Each part keeps its own warranty. | مبنية للريندر والبرمجة والمونتاج: معالج Ryzen 9 9950X مع مبرد هوائي ببرجين وذاكرة DDR5 بسعة 64 جيجا وكارت RTX 5070 وقرص نظام بسعة 2 تيرا مع قرص عمل بسعة 1 تيرا ومصدر طاقة 850 واط Gold. القطع تُشحن منفصلة بدون تركيب، ولكل قطعة ضمانها الخاص. |
| bundle BND-OFFICE-HOME: title | Office & Home PC: Ryzen 5 7600 with Integrated Graphics | تجميعة مكتب ومنزل: Ryzen 5 7600 برسوميات مدمجة |
| bundle BND-OFFICE-HOME: short | A quiet, efficient PC for work, study and everyday use. No graphics card needed. | جهاز هادئ وموفر للطاقة للعمل والدراسة والاستخدام اليومي. لا يحتاج كارت شاشة. |
| bundle BND-OFFICE-HOME: description | A Ryzen 5 7600 with built-in graphics and its boxed cooler, 16 GB of DDR5, a 1 TB NVMe drive and a 550 W power supply in a compact Micro-ATX case. Parts-in-box: components ship separately packed (no assembly). Each part keeps its own warranty. | معالج Ryzen 5 7600 برسوميات مدمجة ومبرده داخل العلبة، مع ذاكرة DDR5 بسعة 16 جيجا وقرص NVMe بسعة 1 تيرا ومصدر طاقة 550 واط في صندوق Micro-ATX صغير. القطع تُشحن منفصلة بدون تركيب، ولكل قطعة ضمانها الخاص. |

## Seed catalog: products (titles and descriptions)

| Where | English | Arabic (draft) |
| --- | --- | --- |
| CPU-AMD-R5-5600: title | AMD Ryzen 5 5600 Processor | معالج AMD Ryzen 5 5600 |
| CPU-AMD-R5-5600: short | 6 cores and 12 threads on the AM4 socket: the value pick for a first gaming PC. | 6 أنوية و12 خيطاً بمقبس AM4: الاختيار الاقتصادي لأول جهاز ألعاب. |
| CPU-AMD-R9-5900X: title | AMD Ryzen 9 5900X Processor | معالج AMD Ryzen 9 5900X |
| CPU-AMD-R9-5900X: short | 12 cores for AM4: the strong upgrade that keeps your board and memory. Cooler not included. | 12 نواة لمقبس AM4: ترقية قوية تحتفظ معها باللوحة والذاكرة. بدون مبرد. |
| CPU-AMD-R9-5900X: description | The big step up for an AM4 computer. Keep the board and the DDR4 memory and get twelve cores for editing, compiling and games.  # Highlights - 12 cores and 24 threads - Up to 4.8 GHz - 64 MB of L3 cache - 105 W, cooler not included - Needs a graphics card | النقلة الكبيرة لجهاز AM4. احتفظ باللوحة وذاكرة DDR4 واحصل على اثني عشر نواة للمونتاج والبرمجة والألعاب.  # أبرز المميزات - عدد 12 نواة و24 خيطًا - حتى 4.8 جيجاهرتز - ذاكرة مخبأة L3 بسعة 64 ميجا - طاقة 105 واط والمبرد غير مرفق - يحتاج إلى كارت شاشة |
| CPU-AMD-R7-7700X: title | AMD Ryzen 7 7700X Processor | معالج AMD Ryzen 7 7700X |
| CPU-AMD-R7-7700X: short | 8 fast cores on AM5 for games and work. Cooler not included. | 8 أنوية سريعة بمقبس AM5 للألعاب والعمل. بدون مبرد. |
| CPU-AMD-R7-7700X: description | High clock speeds on the current AM5 platform, so there is room to upgrade later. Strong in games and everyday work.  # Highlights - 8 cores and 16 threads - Up to 5.4 GHz - 32 MB of L3 cache - 105 W, cooler not included - Basic graphics built in | ترددات عالية على منصة AM5 الحالية، مع إمكانية الترقية لاحقًا. قوي في الألعاب والعمل اليومي.  # أبرز المميزات - عدد 8 أنوية و16 خيطًا - حتى 5.4 جيجاهرتز - ذاكرة مخبأة L3 بسعة 32 ميجا - طاقة 105 واط والمبرد غير مرفق - رسوميات أساسية مدمجة |
| CPU-AMD-R5-7600: title | AMD Ryzen 5 7600 Processor | معالج AMD Ryzen 5 7600 |
| CPU-AMD-R5-7600: short | 6-core Zen 4 on AM5 with DDR5 support and basic integrated graphics. | معالج Zen 4 بـ 6 أنوية على AM5 مع دعم DDR5 ورسوميات مدمجة أساسية. |
| CPU-AMD-R7-7800X3D: title | AMD Ryzen 7 7800X3D Processor | معالج AMD Ryzen 7 7800X3D |
| CPU-AMD-R7-7800X3D: short | 8 cores with 96 MB of 3D V-Cache, a top choice for gaming. Cooler not included. | 8 أنوية مع ذاكرة 3D V-Cache بسعة 96 ميجابايت، من أفضل الخيارات للألعاب. بدون مبرد. |
| CPU-AMD-R7-7800X3D: description | The Ryzen 7 7800X3D stacks extra L3 cache on the die, which helps most in cache-hungry games. It runs on AM5 with DDR5 memory and ships without a cooler, so pair it with an air or liquid cooler. | يضيف معالج Ryzen 7 7800X3D ذاكرة مخبأة إضافية فوق الشريحة، وهو ما يفيد أكثر في الألعاب التي تعتمد على الكاش. يعمل على AM5 مع ذاكرة DDR5 ويأتي بدون مبرد، لذا يلزم مبرد هوائي أو مائي. |
| CPU-AMD-R7-9700X: title | AMD Ryzen 7 9700X Processor | معالج AMD Ryzen 7 9700X |
| CPU-AMD-R7-9700X: short | 8-core Zen 5 on AM5 with a 65 W TDP. Cooler not included. | معالج Zen 5 بـ 8 أنوية على AM5 بطاقة حرارية 65 واط. بدون مبرد. |
| CPU-AMD-R9-9950X: title | AMD Ryzen 9 9950X Processor | معالج AMD Ryzen 9 9950X |
| CPU-AMD-R9-9950X: short | 16 cores and 32 threads for rendering, compiling and heavy multitasking. Cooler not included. | 16 نواة و32 خيطاً للريندر والبرمجة والمهام الثقيلة. بدون مبرد. |
| CPU-INT-I5-12400F: title | Intel Core i5-12400F Processor | معالج Intel Core i5-12400F |
| CPU-INT-I5-12400F: short | 6 performance cores on LGA1700 with a boxed cooler. No integrated graphics. | 6 أنوية أداء على LGA1700 مع مبرد داخل العلبة. بدون رسوميات مدمجة. |
| CPU-INT-I5-14400F: title | Intel Core i5-14400F Processor | معالج Intel Core i5-14400F |
| CPU-INT-I5-14400F: short | 10 cores (6 performance + 4 efficiency) on LGA1700 with a boxed cooler. | 10 أنوية (6 أداء + 4 كفاءة) على LGA1700 مع مبرد داخل العلبة. |
| CPU-INT-I7-14700K: title | Intel Core i7-14700K Processor | معالج Intel Core i7-14700K |
| CPU-INT-I7-14700K: short | 20 cores (8 performance + 12 efficiency), unlocked for overclocking. Cooler not included. | 20 نواة (8 أداء + 12 كفاءة) مفتوح للأوفركلوك. بدون مبرد. |
| CPU-INT-I9-14900K: title | Intel Core i9-14900K Processor | معالج Intel Core i9-14900K |
| CPU-INT-I9-14900K: short | 24 cores (8 performance + 16 efficiency) with up to 6.0 GHz boost. Cooler not included. | 24 نواة (8 أداء + 16 كفاءة) بسرعة تصل إلى 6.0 جيجاهرتز. بدون مبرد. |
| GPU-ASUS-DUAL-RTX4060-O8G: title | ASUS Dual GeForce RTX 4060 OC Edition 8GB | كارت شاشة ASUS Dual GeForce RTX 4060 OC بسعة 8 جيجا |
| GPU-ASUS-DUAL-RTX4060-O8G: short | Efficient 1080p graphics card with DLSS 3 and an 8 GB buffer. | كارت شاشة اقتصادي في الطاقة للعب بدقة 1080p مع DLSS 3 وذاكرة 8 جيجا. |
| GPU-ASUS-DUAL-RTX4060-O8G: description | A compact card for smooth 1080p gaming. At 227 mm it fits most cases, and with 115 W it is easy on the power supply and on the electricity bill.  # Highlights - GeForce RTX 4060 with 8 GB of GDDR6 memory - Ray tracing and DLSS 3 with frame generation - Two fans in a 2.5-slot design - Needs one 8-pin power cable and a 550 W power supply | كارت صغير الحجم للعب بسلاسة على دقة 1080p. طوله 227 مم فيناسب معظم الكيسات، واستهلاكه 115 واط فقط فلا يرهق مزود الطاقة ولا فاتورة الكهرباء.  # أبرز المميزات - كارت GeForce RTX 4060 بذاكرة 8 جيجا من نوع GDDR6 - تتبّع الأشعة وتقنية DLSS 3 مع توليد الإطارات - مروحتان في تصميم بعرض 2.5 فتحة - يحتاج كابل طاقة واحدًا 8-pin ومزود طاقة 550 واط |
| GPU-ASUS-PROART-RTX4060-O8G: title | ASUS ProArt GeForce RTX 4060 OC Edition 8GB | كارت شاشة ASUS ProArt GeForce RTX 4060 OC بسعة 8 جيجا |
| GPU-ASUS-PROART-RTX4060-O8G: short | A calm, dark RTX 4060 without lights, made for creative workstations. | كارت RTX 4060 داكن وهادئ بدون إضاءة، لأجهزة صناع المحتوى. |
| GPU-ASUS-PROART-RTX4060-O8G: description | The RTX 4060 for people who edit, draw and render. A quiet design without lights that looks right on a work desk.  # Highlights - GeForce RTX 4060 with 8 GB of GDDR6 memory - Three fans in a 2.5-slot design, 300 mm long - Three DisplayPort outputs and one HDMI - Needs one 8-pin power cable and a 550 W power supply | كارت RTX 4060 لمن يعمل في المونتاج والرسم والتصميم. شكل هادئ بدون إضاءة يناسب مكتب العمل.  # أبرز المميزات - معالج GeForce RTX 4060 بذاكرة 8 جيجا GDDR6 - ثلاث مراوح بسمك 2.5 فتحة وطول 300 مم - ثلاثة مخارج DisplayPort ومخرج HDMI واحد - يحتاج كابل طاقة واحد 8 سنون ومصدر طاقة 550 واط |
| GPU-MSI-RTX5060-VENTUS2X-8G: title | MSI GeForce RTX 5060 Ventus 2X OC 8GB | كارت شاشة MSI GeForce RTX 5060 Ventus 2X OC بسعة 8 جيجا |
| GPU-MSI-RTX5060-VENTUS2X-8G: short | Current-generation 1080p card with GDDR7 memory and DLSS 4. | كارت من الجيل الحالي للعب بدقة 1080p بذاكرة GDDR7 ودعم DLSS 4. |
| GPU-MSI-RTX5060-VENTUS2X-8G: description | The newer generation for 1080p, with faster GDDR7 memory in a card that is only two slots wide. A good match for a compact gaming PC.  # Highlights - GeForce RTX 5060 with 8 GB of GDDR7 memory - Ray tracing and DLSS 4 with multi frame generation - Two fans, two slots, 247 mm long - Needs one 8-pin power cable and a 550 W power supply | الجيل الأحدث للعب على دقة 1080p، بذاكرة GDDR7 أسرع في كارت بعرض فتحتين فقط. مناسب لجهاز ألعاب صغير الحجم.  # أبرز المميزات - كارت GeForce RTX 5060 بذاكرة 8 جيجا من نوع GDDR7 - تتبّع الأشعة وتقنية DLSS 4 مع توليد إطارات متعددة - مروحتان، بعرض فتحتين وطول 247 مم - يحتاج كابل طاقة واحدًا 8-pin ومزود طاقة 550 واط |
| GPU-GIGABYTE-RTX5060TI-WF-16G: title | Gigabyte GeForce RTX 5060 Ti WINDFORCE OC 16GB | كارت شاشة Gigabyte GeForce RTX 5060 Ti WINDFORCE OC بسعة 16 جيجا |
| GPU-GIGABYTE-RTX5060TI-WF-16G: short | 16 GB of GDDR7 for 1440p gaming and newer texture-heavy games. | ذاكرة GDDR7 بسعة 16 جيجا للعب بدقة 1440p والألعاب الحديثة كثيفة الخامات. |
| GPU-GIGABYTE-RTX5060TI-WF-16G: description | A 16 GB RTX 5060 Ti gives 1440p players headroom that 8 GB cards lack in modern titles. Power draw is moderate, so a quality 650 W unit is plenty. | يمنح كارت RTX 5060 Ti بسعة 16 جيجا مساحة إضافية للاعبي 1440p لا تتوفر في الكروت ذات 8 جيجا في الألعاب الحديثة. استهلاكه للطاقة متوسط، ويكفيه مصدر طاقة جيد بقدرة 650 واط. |
| GPU-ASUS-PRIME-RTX5070-O12G: title | ASUS Prime GeForce RTX 5070 OC Edition 12GB | كارت شاشة ASUS Prime GeForce RTX 5070 OC بسعة 12 جيجا |
| GPU-ASUS-PRIME-RTX5070-O12G: short | 12 GB GDDR7 card aimed at smooth 1440p gaming and light creator work. | كارت بذاكرة GDDR7 بسعة 12 جيجا للعب سلس بدقة 1440p وأعمال الإبداع الخفيفة. |
| GPU-ASUS-PRIME-RTX5070-O12G: description | Made for 1440p at high settings. Three fans keep it cool, and at 2.5 slots it still leaves room for the rest of the build.  # Highlights - GeForce RTX 5070 with 12 GB of GDDR7 memory - Ray tracing and DLSS 4 with multi frame generation - Three fans, 304 mm long: check the length your case allows - Needs a 12V-2x6 power cable and a 650 W power supply | مصمم للعب على دقة 1440p بإعدادات عالية. ثلاث مراوح تحافظ على برودته، وعرضه 2.5 فتحة يترك مساحة لباقي القطع.  # أبرز المميزات - كارت GeForce RTX 5070 بذاكرة 12 جيجا من نوع GDDR7 - تتبّع الأشعة وتقنية DLSS 4 مع توليد إطارات متعددة - ثلاث مراوح وطول 304 مم: تأكد من الطول الذي تسمح به الكيسة - يحتاج كابل طاقة 12V-2x6 ومزود طاقة 650 واط |
| GPU-MSI-RTX5070TI-GAMINGTRIO-16G: title | MSI GeForce RTX 5070 Ti 16G Gaming Trio OC | كارت شاشة MSI GeForce RTX 5070 Ti 16G Gaming Trio OC |
| GPU-MSI-RTX5070TI-GAMINGTRIO-16G: short | High-refresh 1440p and entry 4K with 16 GB of GDDR7 and a triple-fan cooler. | أداء عالٍ بدقة 1440p ودقة 4K للمبتدئين مع 16 جيجا GDDR7 ومبرد بثلاث مراوح. |
| GPU-MSI-RTX5070TI-GAMINGTRIO-16G: description | For high frame rates at 1440p and comfortable 4K gaming. The large three-fan cooler gives the chip plenty of room to stay cool and quiet.  # Highlights - GeForce RTX 5070 Ti with 16 GB of GDDR7 memory - Ray tracing and DLSS 4 with multi frame generation - Three slots wide and 338 mm long: measure your case first - Needs a 12V-2x6 power cable and a 750 W power supply | لمعدلات إطارات عالية على دقة 1440p ولعب مريح على 4K. مبرد كبير بثلاث مراوح يمنح المعالج الرسومي مساحة كافية ليبقى باردًا وهادئًا.  # أبرز المميزات - كارت GeForce RTX 5070 Ti بذاكرة 16 جيجا من نوع GDDR7 - تتبّع الأشعة وتقنية DLSS 4 مع توليد إطارات متعددة - بعرض ثلاث فتحات وطول 338 مم: قِس الكيسة أولًا - يحتاج كابل طاقة 12V-2x6 ومزود طاقة 750 واط |
| GPU-NVIDIA-RTX5080-FE: title | NVIDIA GeForce RTX 5080 Founders Edition 16GB | كارت شاشة NVIDIA GeForce RTX 5080 Founders Edition بسعة 16 جيجا |
| GPU-NVIDIA-RTX5080-FE: short | NVIDIA's own dual-slot RTX 5080 with 16 GB of GDDR7 for 4K gaming. | كارت RTX 5080 من إنتاج NVIDIA بفتحتين وذاكرة GDDR7 بسعة 16 جيجا للعب بدقة 4K. |
| GPU-NVIDIA-RTX5080-FE: description | The Founders Edition keeps the RTX 5080 to two slots and about 30 cm of length, which fits cases that struggle with large partner cards. It needs a 12V-2x6 power cable and a quality 850 W (or larger) power supply. | تحافظ نسخة Founders Edition على كارت RTX 5080 بفتحتين وطول نحو 30 سم، فيناسب الصناديق التي يصعب عليها استيعاب كروت الشركاء الكبيرة. يحتاج كابل طاقة 12V-2x6 ومصدر طاقة جيداً بقدرة 850 واط أو أكثر. |
| GPU-GIGABYTE-RX7600-GAMING-OC-8G: title | Gigabyte Radeon RX 7600 Gaming OC 8GB | كارت شاشة Gigabyte Radeon RX 7600 Gaming OC بسعة 8 جيجا |
| GPU-GIGABYTE-RX7600-GAMING-OC-8G: short | Entry 1080p card from AMD with FreeSync support and an 8 GB buffer. | كارت اقتصادي من AMD للعب بدقة 1080p مع دعم FreeSync وذاكرة 8 جيجا. |
| GPU-GIGABYTE-RX7600-GAMING-OC-8G: description | A value card for 1080p gaming on the AMD side. Three fans on a two-slot card keep it calm even in long sessions.  # Highlights - Radeon RX 7600 with 8 GB of GDDR6 memory - Works with AMD FSR upscaling - Three fans, two slots, 282 mm long - Needs one 8-pin power cable and a 550 W power supply | كارت بقيمة ممتازة للعب على دقة 1080p من AMD. ثلاث مراوح في كارت بعرض فتحتين تحافظ على هدوئه حتى في جلسات اللعب الطويلة.  # أبرز المميزات - كارت Radeon RX 7600 بذاكرة 8 جيجا من نوع GDDR6 - يدعم تقنية AMD FSR لرفع الدقة - ثلاث مراوح، بعرض فتحتين وطول 282 مم - يحتاج كابل طاقة واحدًا 8-pin ومزود طاقة 550 واط |
| GPU-GIGABYTE-RX9070XT-GAMING-OC-16G: title | Gigabyte Radeon RX 9070 XT Gaming OC 16GB | كارت شاشة Gigabyte Radeon RX 9070 XT Gaming OC بسعة 16 جيجا |
| GPU-GIGABYTE-RX9070XT-GAMING-OC-16G: short | 16 GB RDNA 4 card built for high-refresh 1440p and capable 4K gaming. | كارت RDNA 4 بسعة 16 جيجا للعب بمعدل تحديث عالٍ بدقة 1440p ودقة 4K. |
| GPU-GIGABYTE-RX9070XT-GAMING-OC-16G: description | Strong 1440p and 4K performance with memory to spare. It uses two regular 8-pin cables, so most good power supplies work without an adapter.  # Highlights - Radeon RX 9070 XT with 16 GB of GDDR6 memory - Improved ray tracing and FSR 4 upscaling - Three slots wide and 340 mm long: measure your case first - Needs two 8-pin power cables and a 750 W power supply | أداء قوي على دقتي 1440p و4K مع ذاكرة وفيرة. يعمل بكابلين 8-pin عاديين، فيناسب معظم مزودات الطاقة الجيدة بدون محوّل.  # أبرز المميزات - كارت Radeon RX 9070 XT بذاكرة 16 جيجا من نوع GDDR6 - أداء أفضل في تتبّع الأشعة وتقنية FSR 4 لرفع الدقة - بعرض ثلاث فتحات وطول 340 مم: قِس الكيسة أولًا - يحتاج كابلين 8-pin ومزود طاقة 750 واط |
| GPU-INTEL-ARC-B580-LE-12G: title | Intel Arc B580 Limited Edition 12GB | كارت شاشة Intel Arc B580 Limited Edition بسعة 12 جيجا |
| GPU-INTEL-ARC-B580-LE-12G: short | 12 GB of memory at an entry price, a strong option for 1080p and light 1440p. | ذاكرة 12 جيجا بسعر اقتصادي، خيار قوي للعب بدقة 1080p و1440p الخفيف. |
| MB-GIGABYTE-B550M-DS3H: title | Gigabyte B550M DS3H Motherboard (AM4) | لوحة أم Gigabyte B550M DS3H (AM4) |
| MB-GIGABYTE-B550M-DS3H: short | Compact AM4 board with DDR4 and PCIe 4.0: the budget base for Ryzen 5000. | لوحة صغيرة بمقبس AM4 وذاكرة DDR4 وPCIe 4.0: أساس اقتصادي لمعالجات Ryzen 5000. |
| MB-GIGABYTE-B550M-DS3H: description | An affordable base for a Ryzen build on AM4. It takes inexpensive DDR4 memory and still has four slots for a later upgrade.  # Highlights - Socket AM4 with the B550 chipset - Four DDR4 slots, up to 128 GB - Two M.2 slots and four SATA ports - Micro-ATX. No built-in Wi-Fi: use a cable or add a card | أساس اقتصادي لتجميعة Ryzen على مقبس AM4. تستخدم ذاكرة DDR4 منخفضة التكلفة، وبها أربع فتحات للترقية لاحقًا.  # أبرز المميزات - مقبس AM4 بشريحة B550 - أربع فتحات DDR4 حتى 128 جيجا - فتحتا M.2 وأربعة منافذ SATA - مقاس Micro-ATX. بدون واي فاي مدمج: استخدم كابلًا أو أضف كارت |
| MB-GIGABYTE-B550-AORUS-ELITE-V2: title | Gigabyte B550 AORUS ELITE V2 Motherboard (AM4) | لوحة أم Gigabyte B550 AORUS ELITE V2 (AM4) |
| MB-GIGABYTE-B550-AORUS-ELITE-V2: short | Full-size AM4 board with strong power delivery and 2.5 gigabit network. | لوحة AM4 كاملة الحجم بدوائر طاقة قوية وشبكة 2.5 جيجابت. |
| MB-GIGABYTE-B550-AORUS-ELITE-V2: description | A solid base for Ryzen 5000. Room for fast storage and a 2.5 gigabit network port, without paying for Wi-Fi you may not need.  # Highlights - AM4 socket, B550 chipset, ATX - Four DDR4 slots, up to 128 GB - Two M.2 slots, one with PCIe 4.0 - 2.5 gigabit network - Four SATA ports | أساس متين لمعالجات Ryzen 5000. مساحة لتخزين سريع ومنفذ شبكة 2.5 جيجابت، بدون دفع ثمن واي فاي قد لا تحتاجه.  # أبرز المميزات - مقبس AM4 وشيبسيت B550 بمقاس ATX - أربع فتحات DDR4 حتى 128 جيجا - فتحتا M.2 إحداهما PCIe 4.0 - شبكة 2.5 جيجابت - أربعة منافذ SATA |
| MB-MSI-PRO-B650M-A-WIFI: title | MSI PRO B650M-A WIFI Motherboard (AM5) | لوحة أم MSI PRO B650M-A WIFI (AM5) |
| MB-MSI-PRO-B650M-A-WIFI: short | Micro-ATX AM5 board with DDR5 and built-in Wi-Fi for compact builds. | لوحة Micro-ATX بمقبس AM5 وذاكرة DDR5 وواي فاي مدمج للتجميعات الصغيرة. |
| MB-MSI-PRO-B650M-A-WIFI: description | A sensible AM5 board in a compact size. You get DDR5, built-in Wi-Fi and a platform made for processor upgrades later on.  # Highlights - Socket AM5 with the B650 chipset - Four DDR5 slots, up to 192 GB - Two M.2 slots and four SATA ports - Micro-ATX with built-in Wi-Fi | لوحة AM5 عملية بحجم صغير. تحصل على ذاكرة DDR5 وواي فاي مدمج ومنصة تسمح بترقية المعالج لاحقًا.  # أبرز المميزات - مقبس AM5 بشريحة B650 - أربع فتحات DDR5 حتى 192 جيجا - فتحتا M.2 وأربعة منافذ SATA - مقاس Micro-ATX مع واي فاي مدمج |
| MB-MSI-MAG-B650-TOMAHAWK-WIFI: title | MSI MAG B650 TOMAHAWK WIFI Motherboard (AM5) | لوحة أم MSI MAG B650 TOMAHAWK WIFI (AM5) |
| MB-MSI-MAG-B650-TOMAHAWK-WIFI: short | Full-size AM5 board with strong power delivery, Wi-Fi 6E and DDR5. | لوحة كاملة الحجم بمقبس AM5 وتغذية طاقة قوية وواي فاي 6E وذاكرة DDR5. |
| MB-MSI-MAG-B650-TOMAHAWK-WIFI: description | A full-size AM5 board that can carry the faster Ryzen processors. Large heatsinks keep the power stages cool, and six SATA ports leave room for many drives.  # Highlights - Socket AM5 with the B650 chipset - Four DDR5 slots, up to 192 GB - Two M.2 slots and six SATA ports - ATX with built-in Wi-Fi | لوحة AM5 كاملة الحجم تتحمل معالجات Ryzen الأسرع. مشتتات كبيرة تبرّد دوائر الطاقة، وستة منافذ SATA تتسع لأقراص كثيرة.  # أبرز المميزات - مقبس AM5 بشريحة B650 - أربع فتحات DDR5 حتى 192 جيجا - فتحتا M.2 وستة منافذ SATA - مقاس ATX مع واي فاي مدمج |
| MB-ASUS-TUF-B650-PLUS-WIFI: title | ASUS TUF Gaming B650-PLUS WiFi Motherboard (AM5) | لوحة أم ASUS TUF Gaming B650-PLUS WiFi (AM5) |
| MB-ASUS-TUF-B650-PLUS-WIFI: short | Durable ATX AM5 board with DDR5, PCIe 5.0 and Wi-Fi 6. | لوحة ATX متينة بمقبس AM5 وذاكرة DDR5 وPCIe 5.0 وواي فاي 6. |
| MB-ASUS-TUF-B650-PLUS-WIFI: description | A sturdy AM5 board for a gaming PC that should last. The layout is roomy, the heatsinks are generous and Wi-Fi is already on board.  # Highlights - Socket AM5 with the B650 chipset - Four DDR5 slots, up to 192 GB - Two M.2 slots and four SATA ports - ATX with built-in Wi-Fi | لوحة AM5 متينة لجهاز ألعاب يدوم طويلًا. تصميمها واسع ومشتتاتها كبيرة، والواي فاي مدمج فيها.  # أبرز المميزات - مقبس AM5 بشريحة B650 - أربع فتحات DDR5 حتى 192 جيجا - فتحتا M.2 وأربعة منافذ SATA - مقاس ATX مع واي فاي مدمج |
| MB-MSI-PRO-B760M-A-WIFI-DDR4: title | MSI PRO B760M-A WIFI DDR4 Motherboard (LGA1700) | لوحة أم MSI PRO B760M-A WIFI DDR4 (LGA1700) |
| MB-MSI-PRO-B760M-A-WIFI-DDR4: short | Micro-ATX LGA1700 board using DDR4, a cost-saving base for 12th to 14th gen Intel. | لوحة Micro-ATX بمقبس LGA1700 وذاكرة DDR4، أساس موفّر لمعالجات إنتل من الجيل 12 إلى 14. |
| MB-MSI-PRO-B760M-A-WIFI-DDR4: description | The way to a modern Intel build with DDR4 memory, new or from your old PC. Compact, with Wi-Fi built in.  # Highlights - Socket LGA1700 with the B760 chipset - Four DDR4 slots, up to 128 GB - Two M.2 slots and four SATA ports - Micro-ATX with built-in Wi-Fi | طريقك إلى تجميعة Intel حديثة بذاكرة DDR4، جديدة أو من جهازك القديم. صغيرة الحجم مع واي فاي مدمج.  # أبرز المميزات - مقبس LGA1700 بشريحة B760 - أربع فتحات DDR4 حتى 128 جيجا - فتحتا M.2 وأربعة منافذ SATA - مقاس Micro-ATX مع واي فاي مدمج |
| MB-ASUS-TUF-B760-PLUS-WIFI-D4: title | ASUS TUF Gaming B760-PLUS WiFi D4 Motherboard (LGA1700) | لوحة أم ASUS TUF Gaming B760-PLUS WiFi D4 (LGA1700) |
| MB-ASUS-TUF-B760-PLUS-WIFI-D4: short | ATX LGA1700 board with DDR4, Wi-Fi 6 and a sturdy power design. | لوحة ATX بمقبس LGA1700 وذاكرة DDR4 وواي فاي 6 وتصميم طاقة متين. |
| MB-ASUS-TUF-B760-PLUS-WIFI-D4: description | A full-size Intel board that keeps memory costs down with DDR4. Solid cooling and a spacious layout make it easy to build with.  # Highlights - Socket LGA1700 with the B760 chipset - Four DDR4 slots, up to 128 GB - Two M.2 slots and four SATA ports - ATX with built-in Wi-Fi | لوحة Intel كاملة الحجم تقلل تكلفة الذاكرة باستخدام DDR4. تبريد جيد وتصميم واسع يسهّلان التجميع.  # أبرز المميزات - مقبس LGA1700 بشريحة B760 - أربع فتحات DDR4 حتى 128 جيجا - فتحتا M.2 وأربعة منافذ SATA - مقاس ATX مع واي فاي مدمج |
| MB-GIGABYTE-Z790-AORUS-ELITE-AX: title | Gigabyte Z790 AORUS ELITE AX Motherboard (LGA1700) | لوحة أم Gigabyte Z790 AORUS ELITE AX (LGA1700) |
| MB-GIGABYTE-Z790-AORUS-ELITE-AX: short | Overclocking-ready Z790 board with DDR5, three M.2 slots and Wi-Fi 6E. | لوحة Z790 جاهزة للأوفركلوك مع DDR5 وثلاث فتحات M.2 وواي فاي 6E. |
| MB-GIGABYTE-Z790-AORUS-ELITE-AX: description | The board for an unlocked Intel processor. The Z790 chipset allows overclocking, and three M.2 slots leave room for fast storage.  # Highlights - Socket LGA1700 with the Z790 chipset - Four DDR5 slots, up to 192 GB - Three M.2 slots and six SATA ports - ATX with built-in Wi-Fi | لوحة لمعالجات Intel المفتوحة. شريحة Z790 تتيح كسر السرعة، وثلاث فتحات M.2 تتسع لأقراص تخزين سريعة.  # أبرز المميزات - مقبس LGA1700 بشريحة Z790 - أربع فتحات DDR5 حتى 192 جيجا - ثلاث فتحات M.2 وستة منافذ SATA - مقاس ATX مع واي فاي مدمج |
| RAM-KINGSTON-FURY-D5-32G-6000: title | Kingston FURY Beast DDR5 32GB (2x16GB) 6000MT/s CL40 | ذاكرة Kingston FURY Beast DDR5 سعة 32 جيجا (2x16) بسرعة 6000 |
| RAM-KINGSTON-FURY-D5-32G-6000: short | A 32 GB DDR5-6000 kit, the sweet spot for current AM5 and Intel platforms. | طقم DDR5-6000 بسعة 32 جيجا، الخيار المتوازن للمنصات الحديثة من AMD وإنتل. |
| RAM-KINGSTON-FURY-D5-32G-6000: description | 32 GB at 6000 MT/s is a comfortable amount for gaming and creative work, at a speed that suits current Ryzen and Intel processors.  # Highlights - Two modules of 16 GB, for dual channel - 6000 MT/s at CL40 - One-click speed profile (XMP 3.0) - Low heatsink without lighting, fits under large coolers | سعة 32 جيجا بسرعة 6000 MT/s كافية ومريحة للألعاب وأعمال التصميم، وبسرعة تناسب معالجات Ryzen وIntel الحالية.  # أبرز المميزات - قطعتان بسعة 16 جيجا للعمل بقناتين - سرعة 6000 MT/s بتوقيت CL40 - تفعيل السرعة بضغطة واحدة (XMP 3.0) - مشتت منخفض بدون إضاءة يناسب المبردات الكبيرة |
| RAM-KINGSTON-FURY-D5-16G-5600: title | Kingston FURY Beast DDR5 16GB (2x8GB) 5600MT/s CL40 | ذاكرة Kingston FURY Beast DDR5 سعة 16 جيجا (2x8) بسرعة 5600 |
| RAM-KINGSTON-FURY-D5-16G-5600: short | A 16 GB DDR5-5600 kit for everyday and office PCs on a DDR5 platform. | طقم DDR5-5600 بسعة 16 جيجا لأجهزة الاستخدام اليومي والمكتب على منصة DDR5. |
| RAM-KINGSTON-FURY-D5-16G-5600: description | A good start for a DDR5 build on a budget. Two modules run in dual channel, and more can be added later if your board has free slots.  # Highlights - Two modules of 8 GB, for dual channel - 5600 MT/s at CL40 - One-click speed profile (XMP 3.0) - Low heatsink without lighting, fits under large coolers | بداية جيدة لتجميعة DDR5 بميزانية محدودة. قطعتان تعملان بقناتين، ويمكن إضافة المزيد لاحقًا إذا كانت باللوحة فتحات فارغة.  # أبرز المميزات - قطعتان بسعة 8 جيجا للعمل بقناتين - سرعة 5600 MT/s بتوقيت CL40 - تفعيل السرعة بضغطة واحدة (XMP 3.0) - مشتت منخفض بدون إضاءة يناسب المبردات الكبيرة |
| RAM-KINGSTON-RENEGADE-D5-32G-6400: title | Kingston FURY Renegade DDR5 32GB (2x16GB) 6400MT/s CL32 | ذاكرة Kingston FURY Renegade DDR5 سعة 32 جيجا (2x16) بسرعة 6400 |
| RAM-KINGSTON-RENEGADE-D5-32G-6400: short | Fast, low-latency DDR5 for enthusiasts who tune their memory. | ذاكرة DDR5 سريعة منخفضة زمن الاستجابة لمحبي ضبط الذاكرة. |
| RAM-KINGSTON-RENEGADE-D5-32G-6400: description | Fast memory with tight timings for people who want the most from their processor. CL32 at 6400 MT/s means less waiting on every request.  # Highlights - Two modules of 16 GB, for dual channel - 6400 MT/s at CL32 - One-click speed profile (XMP 3.0) - Aluminium heatsink in silver and black, without lighting | ذاكرة سريعة بتوقيتات منخفضة لمن يريد أقصى أداء من المعالج. توقيت CL32 مع سرعة 6400 MT/s يعني انتظارًا أقل في كل طلب.  # أبرز المميزات - قطعتان بسعة 16 جيجا للعمل بقناتين - سرعة 6400 MT/s بتوقيت CL32 - تفعيل السرعة بضغطة واحدة (XMP 3.0) - مشتت ألومنيوم بالفضي والأسود بدون إضاءة |
| RAM-CORSAIR-VENGEANCE-D5-32G-6000: title | Corsair VENGEANCE DDR5 32GB (2x16GB) 6000MT/s CL30 | ذاكرة Corsair VENGEANCE DDR5 سعة 32 جيجا (2x16) بسرعة 6000 |
| RAM-CORSAIR-VENGEANCE-D5-32G-6000: short | Low-latency DDR5-6000 that suits gaming PCs on AM5 and Intel boards. | ذاكرة DDR5-6000 بزمن استجابة منخفض تناسب أجهزة الألعاب على لوحات AM5 وإنتل. |
| RAM-CORSAIR-VENGEANCE-D5-64G-5600: title | Corsair VENGEANCE DDR5 64GB (2x32GB) 5600MT/s CL40 | ذاكرة Corsair VENGEANCE DDR5 سعة 64 جيجا (2x32) بسرعة 5600 |
| RAM-CORSAIR-VENGEANCE-D5-64G-5600: short | 64 GB in two modules for video editing, virtual machines and large projects. | 64 جيجا في شريحتين لمونتاج الفيديو والأجهزة الافتراضية والمشاريع الكبيرة. |
| RAM-KINGSTON-FURY-D4-16G-3200: title | Kingston FURY Beast DDR4 16GB (2x8GB) 3200MT/s CL16 | ذاكرة Kingston FURY Beast DDR4 سعة 16 جيجا (2x8) بسرعة 3200 |
| RAM-KINGSTON-FURY-D4-16G-3200: short | A dependable 16 GB DDR4-3200 kit for AM4 and DDR4 Intel builds. | طقم DDR4-3200 بسعة 16 جيجا موثوق لتجميعات AM4 وإنتل بذاكرة DDR4. |
| RAM-KINGSTON-FURY-D4-16G-3200: description | Reliable DDR4 for an AM4 or DDR4 Intel board, and a simple upgrade for an older PC that runs out of memory.  # Highlights - Two modules of 8 GB, for dual channel - 3200 MT/s at CL16 - One-click speed profile (XMP 2.0) - Low heatsink without lighting, fits under large coolers | ذاكرة DDR4 موثوقة للوحات AM4 أو لوحات Intel بذاكرة DDR4، وترقية سهلة لجهاز قديم تنفد ذاكرته.  # أبرز المميزات - قطعتان بسعة 8 جيجا للعمل بقناتين - سرعة 3200 MT/s بتوقيت CL16 - تفعيل السرعة بضغطة واحدة (XMP 2.0) - مشتت منخفض بدون إضاءة يناسب المبردات الكبيرة |
| RAM-XPG-SPECTRIX-D60G-16G-3600: title | XPG SPECTRIX D60G RGB DDR4 16GB (2x8GB) 3600MT/s CL18 | ذاكرة XPG SPECTRIX D60G RGB DDR4 سعة 16 جيجا (2x8) بسرعة 3600 |
| RAM-XPG-SPECTRIX-D60G-16G-3600: short | Fast DDR4-3600 kit with RGB lighting across the whole module. | طقم DDR4-3600 سريع بإضاءة RGB على كامل الشريحة. |
| RAM-XPG-SPECTRIX-D60G-16G-3600: description | A good match for Ryzen 5000, and the brightest part of the case. Turn on XMP in the BIOS to reach full speed.  # Highlights - 16 GB as 2 x 8 GB - DDR4 at 3600 MT/s, CL18 - RGB lighting across the whole module - XMP 2.0 | مناسبة لمعالجات Ryzen 5000 وتضيء الصندوق كله. فعّل XMP من البيوس للوصول إلى السرعة الكاملة.  # أبرز المميزات - سعة 16 جيجا على شكل 2 × 8 جيجا - ذاكرة DDR4 بسرعة 3600 وزمن CL18 - إضاءة RGB على كامل الشريحة - ملف XMP 2.0 |
| RAM-CORSAIR-LPX-D4-32G-3200: title | Corsair VENGEANCE LPX DDR4 32GB (2x16GB) 3200MT/s CL16 | ذاكرة Corsair VENGEANCE LPX DDR4 سعة 32 جيجا (2x16) بسرعة 3200 |
| RAM-CORSAIR-LPX-D4-32G-3200: short | Low-profile 32 GB DDR4 that fits under large air coolers. | ذاكرة DDR4 بسعة 32 جيجا منخفضة الارتفاع تناسب تحت المبردات الهوائية الكبيرة. |
| SSD-SAMSUNG-990EVO-1TB: title | Samsung 990 EVO 1TB NVMe M.2 SSD | هارد SSD سامسونج 990 EVO سعة 1 تيرا NVMe M.2 |
| SSD-SAMSUNG-990EVO-1TB: short | Fast and efficient 1 TB NVMe drive for gaming PCs and laptops. | قرص NVMe سريع وموفر للطاقة بسعة 1 تيرا لأجهزة الألعاب واللابتوب. |
| SSD-SAMSUNG-990EVO-1TB: description | A quick everyday drive for Windows, programs and games. It installs directly on the motherboard, with no cables.  # Highlights - 1 TB in the M.2 2280 format - Reads up to 5,000 MB/s and writes up to 4,200 MB/s - Rated for 600 TB written - 60 months warranty | قرص سريع للاستخدام اليومي: ويندوز والبرامج والألعاب. يُركّب مباشرة على اللوحة الأم بدون كابلات.  # أبرز المميزات - سعة 1 تيرا بمقاس M.2 2280 - قراءة حتى 5,000 ميجابايت/ث وكتابة حتى 4,200 ميجابايت/ث - عمر كتابة 600 تيرابايت - ضمان 60 شهرًا |
| SSD-SAMSUNG-990PRO-2TB: title | Samsung 990 PRO 2TB NVMe M.2 SSD | هارد SSD سامسونج 990 PRO سعة 2 تيرا NVMe M.2 |
| SSD-SAMSUNG-990PRO-2TB: short | PCIe 4.0 flagship with 2 TB of capacity for editing and large game libraries. | قرص PCIe 4.0 رائد بسعة 2 تيرا للمونتاج ومكتبات الألعاب الكبيرة. |
| SSD-SAMSUNG-990PRO-2TB: description | One of the fastest PCIe 4.0 drives, with room for a large game library and heavy projects. A strong choice for video editing and big files.  # Highlights - 2 TB in the M.2 2280 format - Reads up to 7,450 MB/s and writes up to 6,900 MB/s - Rated for 1,200 TB written - 60 months warranty | من أسرع أقراص PCIe 4.0، بمساحة تتسع لمكتبة ألعاب كبيرة ومشاريع ثقيلة. اختيار قوي للمونتاج والملفات الضخمة.  # أبرز المميزات - سعة 2 تيرا بمقاس M.2 2280 - قراءة حتى 7,450 ميجابايت/ث وكتابة حتى 6,900 ميجابايت/ث - عمر كتابة 1,200 تيرابايت - ضمان 60 شهرًا |
| SSD-GIGABYTE-AORUS-GEN4-1TB: title | Gigabyte AORUS NVMe Gen4 SSD 1TB with Copper Heatsink | هارد SSD جيجابايت AORUS NVMe Gen4 SSD 1TB بمشتت نحاسي |
| SSD-GIGABYTE-AORUS-GEN4-1TB: short | PCIe 4.0 drive wrapped in a full copper heatsink. | قرص PCIe 4.0 مغلف بمشتت حراري من النحاس بالكامل. |
| SSD-GIGABYTE-AORUS-GEN4-1TB: description | Fast storage that keeps its cool: copper covers both sides of the drive. Check that nothing sits too close above the slot, it is 11 mm high.  # Highlights - 1 TB, M.2 2280 - Reads up to 5,000 MB/s, writes up to 4,400 MB/s - PCIe 4.0 x4 - Full copper heatsink | تخزين سريع لا يسخن بسهولة: النحاس يغطي وجهي القرص. تأكد من وجود مساحة فوق الفتحة لأن ارتفاعه 11 مم.  # أبرز المميزات - سعة 1 تيرا بمقاس M.2 2280 - قراءة حتى 5,000 ميجابايت/ث وكتابة حتى 4,400 ميجابايت/ث - واجهة PCIe 4.0 x4 - مشتت نحاسي كامل |
| SSD-WD-BLUE-SN580-1TB: title | WD Blue SN580 1TB NVMe M.2 SSD | هارد SSD WD Blue SN580 سعة 1 تيرا NVMe M.2 |
| SSD-WD-BLUE-SN580-1TB: short | Everyday PCIe 4.0 SSD with solid speed at a friendly price. | قرص PCIe 4.0 للاستخدام اليومي بسرعة جيدة وسعر مناسب. |
| SSD-WD-BLACK-SN850X-1TB: title | WD_BLACK SN850X 1TB NVMe M.2 SSD | هارد SSD WD_BLACK SN850X سعة 1 تيرا NVMe M.2 |
| SSD-WD-BLACK-SN850X-1TB: short | High-speed PCIe 4.0 drive built for gaming load times. | قرص PCIe 4.0 عالي السرعة مصمم لتقليل أوقات تحميل الألعاب. |
| SSD-KINGSTON-NV3-1TB: title | Kingston NV3 1TB NVMe M.2 SSD | هارد SSD كينجستون NV3 سعة 1 تيرا NVMe M.2 |
| SSD-KINGSTON-NV3-1TB: short | Budget PCIe 4.0 NVMe drive for upgrading from SATA or a hard drive. | قرص PCIe 4.0 NVMe اقتصادي للترقية من SATA أو القرص الصلب. |
| SSD-KINGSTON-NV3-1TB: description | PCIe 4.0 speed at a friendly price. An easy step up from a hard drive or a SATA SSD: the PC starts faster and games load sooner.  # Highlights - 1 TB in the M.2 2280 format - Reads up to 6,000 MB/s and writes up to 4,000 MB/s - Rated for 320 TB written - 36 months warranty | سرعة PCIe 4.0 بسعر مناسب. نقلة سهلة من القرص الصلب أو SATA SSD: يبدأ الجهاز أسرع وتُحمَّل الألعاب في وقت أقل.  # أبرز المميزات - سعة 1 تيرا بمقاس M.2 2280 - قراءة حتى 6,000 ميجابايت/ث وكتابة حتى 4,000 ميجابايت/ث - عمر كتابة 320 تيرابايت - ضمان 36 شهرًا |
| SSD-SAMSUNG-870EVO-1TB: title | Samsung 870 EVO 1TB 2.5-inch SATA SSD | هارد SSD سامسونج 870 EVO سعة 1 تيرا SATA مقاس 2.5 |
| SSD-SAMSUNG-870EVO-1TB: short | The classic reliable SATA SSD for upgrading older PCs and laptops. | قرص SATA موثوق لترقية الأجهزة واللابتوبات القديمة. |
| SSD-SAMSUNG-870EVO-1TB: description | The simplest way to make an older laptop or desktop feel new. It fits wherever a 2.5-inch drive fits and uses a normal SATA cable.  # Highlights - 1 TB in the 2.5-inch format - Reads up to 560 MB/s and writes up to 530 MB/s - Rated for 600 TB written - 60 months warranty | أبسط طريقة لإعادة النشاط إلى لابتوب أو كمبيوتر قديم. يناسب أي مكان لقرص 2.5 بوصة ويعمل بكابل SATA عادي.  # أبرز المميزات - سعة 1 تيرا بمقاس 2.5 بوصة - قراءة حتى 560 ميجابايت/ث وكتابة حتى 530 ميجابايت/ث - عمر كتابة 600 تيرابايت - ضمان 60 شهرًا |
| HDD-WD-BLUE-2TB-7200: title | WD Blue 2TB 3.5-inch Hard Drive (7200 RPM) | هارد WD Blue سعة 2 تيرا مقاس 3.5 (7200 لفة) |
| HDD-WD-BLUE-2TB-7200: short | Spacious desktop hard drive for backups and media libraries. | قرص صلب واسع للكمبيوتر المكتبي للنسخ الاحتياطي ومكتبات الوسائط. |
| PSU-CM-MWE-BRONZE-550-V2: title | Cooler Master MWE Bronze 550 V2 Power Supply | مصدر طاقة Cooler Master MWE Bronze 550 V2 |
| PSU-CM-MWE-BRONZE-550-V2: short | 550 W 80+ Bronze unit for office and entry-level builds. | مصدر طاقة 550 واط بشهادة 80+ Bronze لأجهزة المكتب والتجميعات الاقتصادية. |
| PSU-CORSAIR-CX650: title | Corsair CX650 650W 80+ Bronze Power Supply | مصدر طاقة Corsair CX650 بقدرة 650 واط 80+ Bronze |
| PSU-CORSAIR-CX650: short | Dependable 650 W supply for mainstream gaming PCs. | مصدر طاقة موثوق بقدرة 650 واط لأجهزة الألعاب المتوسطة. |
| PSU-CM-MWE-GOLD-750-V2: title | Cooler Master MWE Gold 750 V2 Fully Modular Power Supply | مصدر طاقة Cooler Master MWE Gold 750 V2 قابل للفك بالكامل |
| PSU-CM-MWE-GOLD-750-V2: short | 750 W 80+ Gold with fully modular cables for tidy builds. | مصدر طاقة 750 واط بشهادة 80+ Gold وكابلات قابلة للفك لتجميع منظم. |
| PSU-CM-G800-GOLD: title | Cooler Master G800 Gold 800W 80+ Gold Power Supply | مصدر طاقة Cooler Master G800 Gold بقدرة 800 واط وشهادة 80+ Gold |
| PSU-CM-G800-GOLD: short | 800 W of 80+ Gold power with fixed cables, at a sensible price. | قدرة 800 واط بشهادة 80+ Gold وكابلات ثابتة بسعر معقول. |
| PSU-CM-G800-GOLD: description | Efficient power for a gaming PC with one strong graphics card. The cables are fixed, which keeps the price down.  # Highlights - 800 W - 80+ Gold - 120 mm fan - Two processor connectors and four 6+2-pin graphics connectors | قدرة بكفاءة عالية لجهاز ألعاب بكارت شاشة قوي. الكابلات ثابتة مما يخفض السعر.  # أبرز المميزات - القدرة 800 واط - شهادة 80+ Gold - مروحة 120 مم - وصلتان للمعالج وأربع وصلات 6+2 لكارت الشاشة |
| PSU-CORSAIR-RM750E: title | Corsair RM750e 750W 80+ Gold Fully Modular Power Supply | مصدر طاقة Corsair RM750e بقدرة 750 واط 80+ Gold |
| PSU-CORSAIR-RM750E: short | Quiet fully modular 750 W Gold supply with a 12V-2x6 cable for modern graphics cards. | مصدر طاقة هادئ 750 واط Gold قابل للفك بالكامل مع كابل 12V-2x6 لكروت الشاشة الحديثة. |
| PSU-MSI-MAG-A850GL-PCIE5: title | MSI MAG A850GL PCIE5 850W 80+ Gold Power Supply | مصدر طاقة MSI MAG A850GL PCIE5 بقدرة 850 واط 80+ Gold |
| PSU-MSI-MAG-A850GL-PCIE5: short | 850 W Gold with a native PCIe 5 cable for power-hungry graphics cards. | مصدر طاقة 850 واط Gold مع كابل PCIe 5 أصلي لكروت الشاشة عالية الاستهلاك. |
| PSU-MSI-MAG-A850GL-PCIE5: description | Enough power for a strong gaming PC, with the new cable for current graphics cards in the box. You plug in only the cables you need.  # Highlights - 850 W with 80+ Gold efficiency - Native 12V-2x6 cable for recent graphics cards - Fully modular cables - 120 months warranty | طاقة كافية لجهاز ألعاب قوي، مع الكابل الجديد لكروت الشاشة الحديثة داخل العلبة. توصّل الكابلات التي تحتاجها فقط.  # أبرز المميزات - قدرة 850 واط بكفاءة 80+ Gold - كابل 12V-2x6 أصلي لكروت الشاشة الحديثة - كابلات قابلة للفصل بالكامل - ضمان 120 شهرًا |
| PSU-MSI-MPG-A1000G-PCIE5: title | MSI MPG A1000G PCIE5 1000W 80+ Gold Power Supply | مصدر طاقة MSI MPG A1000G PCIE5 بقدرة 1000 واط 80+ Gold |
| PSU-MSI-MPG-A1000G-PCIE5: short | 1000 W of headroom for flagship graphics cards and overclocked CPUs. | قدرة 1000 واط مريحة لكروت الشاشة الرائدة والمعالجات المرفوعة السرعة. |
| PSU-MSI-MPG-A1000G-PCIE5: description | Headroom for the largest graphics cards and for upgrades to come. A supply that is not pushed to its limit also runs quieter.  # Highlights - 1000 W with 80+ Gold efficiency - Native 12V-2x6 cable for recent graphics cards - Fully modular cables - 120 months warranty | قدرة احتياطية لأكبر كروت الشاشة وللترقيات القادمة. المزود الذي لا يعمل عند أقصى قدرته يكون أهدأ أيضًا.  # أبرز المميزات - قدرة 1000 واط بكفاءة 80+ Gold - كابل 12V-2x6 أصلي لكروت الشاشة الحديثة - كابلات قابلة للفصل بالكامل - ضمان 120 شهرًا |
| CASE-NZXT-H5-FLOW: title | NZXT H5 Flow ATX Mid-Tower Case | صندوق كمبيوتر NZXT H5 Flow ATX ميد تاور |
| CASE-NZXT-H5-FLOW: short | Airflow-focused mid tower with a perforated front panel and simple cable management. | صندوق ميد تاور يركز على تدفق الهواء بواجهة مثقبة وتنظيم كابلات سهل. |
| CASE-CORSAIR-4000D-AIRFLOW: title | Corsair 4000D Airflow Mid-Tower Case | صندوق كمبيوتر Corsair 4000D Airflow ميد تاور |
| CASE-CORSAIR-4000D-AIRFLOW: short | A proven mid tower with room for a 360 mm radiator and long graphics cards. | ميد تاور مجرّب بمساحة لراديتر 360 مم وكروت شاشة طويلة. |
| CASE-CM-TD500-MESH-BLACK: title | Cooler Master MasterBox TD500 Mesh Mid-Tower Case (Black) | صندوق كمبيوتر Cooler Master MasterBox TD500 Mesh ميد تاور (أسود) |
| CASE-CM-TD500-MESH-BLACK: short | Open mesh front, faceted glass side and three ARGB fans in the box. | واجهة شبكية وجانب زجاجي بأوجه وثلاث مراوح ARGB داخل العلبة. |
| CASE-CM-TD500-MESH-BLACK: description | A case that breathes. Air goes straight through the mesh front, and the faceted glass side shows off the build.  # Highlights - Up to three 120 mm fans in front, three ARGB fans included - Graphics cards up to 410 mm and coolers up to 165 mm high - Radiators up to 360 mm in front or on top - ATX, Micro-ATX and Mini-ITX boards | صندوق جيد التهوية. يمر الهواء مباشرة من الواجهة الشبكية، والجانب الزجاجي يعرض التجميعة.  # أبرز المميزات - حتى ثلاث مراوح 120 مم في الأمام، وثلاث مراوح ARGB مرفقة - كروت شاشة حتى 410 مم ومبردات بارتفاع حتى 165 مم - راديتر حتى 360 مم في الأمام أو في الأعلى - لوحات ATX وMicro-ATX وMini-ITX |
| CASE-CM-TD500-MESH-WHITE: title | Cooler Master MasterBox TD500 Mesh White Mid-Tower Case | صندوق كمبيوتر Cooler Master MasterBox TD500 Mesh أبيض ميد تاور |
| CASE-CM-TD500-MESH-WHITE: short | The TD500 Mesh in white, with three ARGB fans in the box. | صندوق TD500 Mesh باللون الأبيض مع ثلاث مراوح ARGB داخل العلبة. |
| CASE-CM-TD500-MESH-WHITE: description | A case that breathes. Air goes straight through the mesh front, and the faceted glass side shows off the build.  # Highlights - Up to three 120 mm fans in front, three ARGB fans included - Graphics cards up to 410 mm and coolers up to 165 mm high - Radiators up to 360 mm in front or on top - ATX, Micro-ATX and Mini-ITX boards | صندوق جيد التهوية. يمر الهواء مباشرة من الواجهة الشبكية، والجانب الزجاجي يعرض التجميعة.  # أبرز المميزات - حتى ثلاث مراوح 120 مم في الأمام، وثلاث مراوح ARGB مرفقة - كروت شاشة حتى 410 مم ومبردات بارتفاع حتى 165 مم - راديتر حتى 360 مم في الأمام أو في الأعلى - لوحات ATX وMicro-ATX وMini-ITX |
| CASE-LIANLI-LANCOOL-216: title | Lian Li LANCOOL 216 Mid-Tower Case | صندوق كمبيوتر Lian Li LANCOOL 216 ميد تاور |
| CASE-LIANLI-LANCOOL-216: short | Spacious high-airflow case that fits very long graphics cards and tall coolers. | صندوق واسع بتدفق هواء عالٍ يتسع لأطول كروت الشاشة والمبردات المرتفعة. |
| CASE-CM-MASTERBOX-Q300L: title | Cooler Master MasterBox Q300L Micro-ATX Case | صندوق كمبيوتر Cooler Master MasterBox Q300L Micro-ATX |
| CASE-CM-MASTERBOX-Q300L: short | Small, affordable Micro-ATX tower for budget and office builds. | صندوق Micro-ATX صغير واقتصادي لتجميعات الميزانية والمكتب. |
| CASE-CM-NR200P: title | Cooler Master NR200P Mini-ITX Case | صندوق كمبيوتر Cooler Master NR200P Mini-ITX |
| CASE-CM-NR200P: short | Compact Mini-ITX case that takes SFX power supplies and a full-size graphics card. | صندوق Mini-ITX صغير يستوعب مصادر طاقة SFX وكارت شاشة كامل الحجم. |
| COOL-DEEPCOOL-AK400: title | DeepCool AK400 CPU Air Cooler | مبرد معالج هوائي DeepCool AK400 |
| COOL-DEEPCOOL-AK400: short | Single-tower air cooler that handles mainstream CPUs quietly at a low price. | مبرد هوائي ببرج واحد يبرد المعالجات المتوسطة بهدوء وبسعر منخفض. |
| COOL-CM-HYPER-212-BLACK: title | Cooler Master Hyper 212 Black Edition Air Cooler | مبرد معالج هوائي Cooler Master Hyper 212 Black Edition |
| COOL-CM-HYPER-212-BLACK: short | The long-running budget favourite with a direct-contact heat pipe design. | المبرد الاقتصادي المفضل منذ سنوات بتصميم أنابيب حرارية بتلامس مباشر. |
| COOL-NOCTUA-NH-D15: title | Noctua NH-D15 Dual-Tower CPU Cooler | مبرد معالج Noctua NH-D15 ببرجين |
| COOL-NOCTUA-NH-D15: short | Dual-tower air cooler with two fans, known for near-liquid performance and low noise. | مبرد هوائي ببرجين ومروحتين، معروف بأداء قريب من المائي وضوضاء منخفضة. |
| COOL-CM-MASTERLIQUID-ML240L-V2: title | Cooler Master MasterLiquid ML240L V2 RGB 240mm AIO | مبرد مائي Cooler Master MasterLiquid ML240L V2 RGB مقاس 240 مم |
| COOL-CM-MASTERLIQUID-ML240L-V2: short | 240 mm all-in-one liquid cooler with RGB lighting. | مبرد مائي متكامل بمقاس 240 مم مع إضاءة RGB. |
| COOL-XIGMATEK-LKX-ARCTIC-240: title | XIGMATEK Liquid Killer X Arctic 240 ARGB Liquid Cooler (White) | مبرد مائي XIGMATEK Liquid Killer X Arctic 240 ARGB (أبيض) |
| COOL-XIGMATEK-LKX-ARCTIC-240: short | White 240 mm liquid cooler with lighting on the pump and both fans. | مبرد مائي أبيض مقاس 240 مم بإضاءة على المضخة والمروحتين. |
| COOL-XIGMATEK-LKX-ARCTIC-240: description | A clean white look for a white build, with enough cooling for a mid-range gaming processor.  # Highlights - 240 mm radiator - Two 120 mm ARGB fans - Lit pump head and tubes - For AM4, AM5 and LGA1700 | مظهر أبيض نظيف لتجميعة بيضاء، وتبريد يكفي معالج ألعاب متوسط.  # أبرز المميزات - راديتر 240 مم - مروحتان ARGB مقاس 120 مم - إضاءة على المضخة والأنابيب - لمقابس AM4 وAM5 وLGA1700 |
| COOL-CM-MASTERLIQUID-ML360L-V2: title | Cooler Master MasterLiquid ML360L ARGB V2 360mm AIO | مبرد مائي Cooler Master MasterLiquid ML360L ARGB V2 مقاس 360 مم |
| COOL-CM-MASTERLIQUID-ML360L-V2: short | 360 mm all-in-one liquid cooler for high-power CPUs, with addressable RGB fans. | مبرد مائي متكامل بمقاس 360 مم للمعالجات عالية الاستهلاك مع مراوح RGB قابلة للتحكم. |
| FAN-NOCTUA-NF-A12X25-PWM: title | Noctua NF-A12x25 PWM 120mm Fan | مروحة Noctua NF-A12x25 PWM مقاس 120 مم |
| FAN-NOCTUA-NF-A12X25-PWM: short | Premium quiet 120 mm fan with strong airflow and static pressure. | مروحة 120 مم هادئة ممتازة بتدفق هواء وضغط ساكن قويين. |
| FAN-NOCTUA-NF-P12-REDUX-1700: title | Noctua NF-P12 redux-1700 PWM 120mm Fan | مروحة Noctua NF-P12 redux-1700 PWM مقاس 120 مم |
| FAN-NOCTUA-NF-P12-REDUX-1700: short | Affordable, quiet 120 mm PWM fan for cases and radiators. | مروحة 120 مم PWM هادئة واقتصادية للصناديق والراديتر. |
| LAP-LENOVO-LOQ-15IRX9: title | Lenovo LOQ 15IRX9 Gaming Laptop (Core i5, RTX 4050) | لابتوب ألعاب Lenovo LOQ 15IRX9 (Core i5 وRTX 4050) |
| LAP-LENOVO-LOQ-15IRX9: short | Entry gaming laptop with a 144 Hz screen and an RTX 4050 for 1080p play. | لابتوب ألعاب اقتصادي بشاشة 144 هرتز وكارت RTX 4050 للعب بدقة 1080p. |
| LAP-LENOVO-LOQ-15IRX9: description | A first gaming laptop that spends the money where games need it: a real RTX 4050 and a smooth 144 Hz screen. Good for current games at 1080p.  # Highlights - Intel Core i5-12450HX processor - NVIDIA GeForce RTX 4050 with 6 GB - 15.6" Full HD IPS screen at 144 Hz - 16 GB of memory and a 512 GB SSD - 60 Wh battery: bring the charger for long sessions | لابتوب ألعاب أول يضع المال حيث تحتاجه الألعاب: كارت RTX 4050 حقيقي وشاشة سلسة بتردد 144 هرتز. مناسب للألعاب الحديثة على دقة 1080p.  # أبرز المميزات - معالج Intel Core i5-12450HX - كارت NVIDIA GeForce RTX 4050 بذاكرة 6 جيجا - شاشة 15.6 بوصة Full HD بلوحة IPS وتردد 144 هرتز - ذاكرة 16 جيجا وقرص SSD بسعة 512 جيجا - بطارية 60 واط ساعة: خذ الشاحن معك في الجلسات الطويلة |
| LAP-ASUS-TUF-A15-FA507NV: title | ASUS TUF Gaming A15 FA507NV (Ryzen 7, RTX 4060) | لابتوب ASUS TUF Gaming A15 FA507NV (Ryzen 7 وRTX 4060) |
| LAP-ASUS-TUF-A15-FA507NV: short | Durable 15.6-inch gaming laptop with a Ryzen 7 and an RTX 4060. | لابتوب ألعاب متين بشاشة 15.6 بوصة ومعالج Ryzen 7 وكارت RTX 4060. |
| LAP-ASUS-TUF-A15-FA507NV: description | A gaming laptop with a full RTX 4060 and a fast 144 Hz screen, in a body built to travel. Ready for current games at 1080p.  # Highlights - AMD Ryzen 7 7735HS processor - NVIDIA GeForce RTX 4060 with 8 GB - 15.6" Full HD IPS screen at 144 Hz - 16 GB of memory and a 512 GB SSD - 48 Wh battery: bring the charger for long sessions | لابتوب ألعاب بكارت RTX 4060 وشاشة سريعة 144 هرتز، بهيكل متين يتحمل التنقل. جاهز للألعاب الحديثة على دقة 1080p.  # أبرز المميزات - معالج AMD Ryzen 7 7735HS - كارت NVIDIA GeForce RTX 4060 بذاكرة 8 جيجا - شاشة 15.6 بوصة Full HD بلوحة IPS وتردد 144 هرتز - ذاكرة 16 جيجا وقرص SSD بسعة 512 جيجا - بطارية 48 واط ساعة: خذ الشاحن معك في الجلسات الطويلة |
| LAP-ASUS-ZENBOOK-14-OLED-UX3405MA: title | ASUS Zenbook 14 OLED UX3405MA (Core Ultra 7) | لابتوب ASUS Zenbook 14 OLED UX3405MA (Core Ultra 7) |
| LAP-ASUS-ZENBOOK-14-OLED-UX3405MA: short | Light 14-inch ultrabook with a sharp 120 Hz OLED screen. | ألترابوك خفيف بشاشة 14 بوصة OLED حادة بمعدل 120 هرتز. |
| LAP-ASUS-ZENBOOK-14-OLED-UX3405MA: description | A slim laptop with a beautiful screen. OLED shows true black and rich color, and the 75 Wh battery is made for a day away from the desk.  # Highlights - Intel Core Ultra 7 155H processor - 14" OLED screen, 2880 x 1800 at 120 Hz - 16 GB of memory and a 1 TB SSD - 75 Wh battery | لابتوب نحيف بشاشة رائعة. لوحة OLED تعرض أسود حقيقيًا وألوانًا غنية، وبطارية 75 واط ساعة مناسبة ليوم بعيد عن المكتب.  # أبرز المميزات - معالج Intel Core Ultra 7 155H - شاشة OLED مقاس 14 بوصة بدقة 2880 × 1800 وتردد 120 هرتز - ذاكرة 16 جيجا وقرص SSD بسعة 1 تيرا - بطارية 75 واط ساعة |
| LAP-LENOVO-THINKPAD-E14-G5: title | Lenovo ThinkPad E14 Gen 5 (Core i5, 16GB) | لابتوب Lenovo ThinkPad E14 Gen 5 (Core i5 وذاكرة 16 جيجا) |
| LAP-LENOVO-THINKPAD-E14-G5: short | Business laptop with a 14-inch Full HD display and a reliable keyboard. | لابتوب أعمال بشاشة 14 بوصة Full HD ولوحة مفاتيح مريحة وموثوقة. |
| LAP-LENOVO-THINKPAD-E14-G5: description | A work laptop that gets the basics right: a comfortable keyboard, a matte 14-inch screen and enough memory for many open windows.  # Highlights - Intel Core i5-1335U processor - 14" Full HD IPS screen at 60 Hz - 16 GB of memory and a 512 GB SSD - 57 Wh battery | لابتوب عمل يتقن الأساسيات: لوحة مفاتيح مريحة وشاشة 14 بوصة غير لامعة وذاكرة تكفي لنوافذ كثيرة مفتوحة.  # أبرز المميزات - معالج Intel Core i5-1335U - شاشة 14 بوصة Full HD بلوحة IPS وتردد 60 هرتز - ذاكرة 16 جيجا وقرص SSD بسعة 512 جيجا - بطارية 57 واط ساعة |
| MON-LG-27GP850-B: title | LG UltraGear 27GP850-B 27" QHD 165Hz Nano IPS Gaming Monitor | شاشة ألعاب LG UltraGear 27GP850-B مقاس 27 بوصة QHD بتردد 165 هرتز |
| MON-LG-27GP850-B: short | 27-inch QHD Nano IPS with a fast 165 Hz refresh for competitive gaming. | شاشة Nano IPS مقاس 27 بوصة بدقة QHD وتردد سريع 165 هرتز للألعاب التنافسية. |
| MON-LG-27GP850-B: description | Fast and colorful at the same time. The Nano IPS panel shows vivid color, and 165 Hz keeps quick games clear and responsive.  # Highlights - 27" at 2560 x 1440 - 165 Hz with a 1 ms response time - FreeSync Premium and G-SYNC Compatible - Flat IPS panel with wide viewing angles | سريعة وغنية بالألوان في الوقت نفسه. لوحة Nano IPS تعرض ألوانًا زاهية، وتردد 165 هرتز يبقي الألعاب السريعة واضحة ومتجاوبة.  # أبرز المميزات - مقاس 27 بوصة بدقة 2560 × 1440 - تردد 165 هرتز وزمن استجابة 1 مللي ثانية - تدعم FreeSync Premium ومتوافقة مع G-SYNC - لوحة IPS مسطحة بزوايا رؤية واسعة |
| MON-GIGABYTE-M27Q: title | Gigabyte M27Q 27" QHD 170Hz IPS Gaming Monitor | شاشة ألعاب Gigabyte M27Q مقاس 27 بوصة QHD بتردد 170 هرتز |
| MON-GIGABYTE-M27Q: short | 27-inch QHD IPS with a built-in KVM switch and a high refresh rate. | شاشة IPS مقاس 27 بوصة QHD مع مفتاح KVM مدمج وتردد تحديث عالٍ. |
| MON-GIGABYTE-M27Q: description | A sharp 1440p screen for gaming that is just as good at work during the day. 170 Hz makes every movement look smooth.  # Highlights - 27" at 2560 x 1440 - 170 Hz with a 0.5 ms response time - FreeSync Premium against torn frames - Flat IPS panel with wide viewing angles | شاشة 1440p واضحة للألعاب ومناسبة للعمل خلال اليوم أيضًا. تردد 170 هرتز يجعل كل حركة سلسة.  # أبرز المميزات - مقاس 27 بوصة بدقة 2560 × 1440 - تردد 170 هرتز وزمن استجابة 0.5 مللي ثانية - تقنية FreeSync Premium لمنع تقطّع الصورة - لوحة IPS مسطحة بزوايا رؤية واسعة |
| MON-ALIENWARE-AW2521HFLA: title | Alienware AW2521HFLA 25" Full HD 240Hz IPS Gaming Monitor | شاشة ألعاب Alienware AW2521HFLA مقاس 25 بوصة Full HD بتردد 240 هرتز |
| MON-ALIENWARE-AW2521HFLA: short | Fast 240 Hz IPS screen in white, for competitive games. | شاشة IPS بيضاء وسريعة بتردد 240 هرتز للألعاب التنافسية. |
| MON-ALIENWARE-AW2521HFLA: description | Made for shooters and other fast games: 240 pictures a second, a quick IPS panel and a stand that moves the way you need.  # Highlights - 24.5-inch visible size at 1920 x 1080 - 240 Hz with a 1 ms response time - FreeSync Premium and G-SYNC Compatible - Stand with height, tilt and rotation - Two HDMI and one DisplayPort | لألعاب التصويب والألعاب السريعة: 240 صورة في الثانية ولوحة IPS سريعة وحامل يتحرك كما تريد.  # أبرز المميزات - مقاس مرئي 24.5 بوصة بدقة 1920 × 1080 - تردد 240 هرتز وزمن استجابة 1 مللي ثانية - تدعم FreeSync Premium ومتوافقة مع G-SYNC - حامل بارتفاع وميل ودوران قابل للتعديل - منفذا HDMI ومنفذ DisplayPort واحد |
| MON-SAMSUNG-ODYSSEY-G5-34: title | Samsung Odyssey G5 34" Ultrawide 165Hz Curved Gaming Monitor | شاشة سامسونج Odyssey G5 مقاس 34 بوصة عريضة منحنية بتردد 165 هرتز |
| MON-SAMSUNG-ODYSSEY-G5-34: short | 34-inch 1000R curved ultrawide for immersive gaming and multitasking. | شاشة عريضة منحنية 1000R مقاس 34 بوصة للألعاب الغامرة وتعدد المهام. |
| MON-SAMSUNG-ODYSSEY-G5-34: description | An ultrawide, curved screen that fills your view. Games feel closer, and at work two full windows fit side by side.  # Highlights - 34" ultrawide at 3440 x 1440 - 165 Hz with a 1 ms response time - Curved VA panel with deep contrast - FreeSync Premium against torn frames | شاشة عريضة منحنية تملأ مجال رؤيتك. تشعر بأنك داخل اللعبة، وفي العمل تتسع لنافذتين كاملتين جنبًا إلى جنب.  # أبرز المميزات - مقاس 34 بوصة عريضة بدقة 3440 × 1440 - تردد 165 هرتز وزمن استجابة 1 مللي ثانية - لوحة VA منحنية بتباين عميق - تقنية FreeSync Premium لمنع تقطّع الصورة |
| MON-LG-24MR400-B: title | LG 24MR400-B 24" Full HD 100Hz IPS Monitor | شاشة LG 24MR400-B مقاس 24 بوصة Full HD بتردد 100 هرتز |
| MON-LG-24MR400-B: short | Affordable 24-inch IPS monitor for home and office, with a smooth 100 Hz refresh. | شاشة IPS اقتصادية مقاس 24 بوصة للمنزل والمكتب بتردد سلس 100 هرتز. |
| MON-LG-24MR400-B: description | An honest screen for home, study and office. 100 Hz makes scrolling noticeably smoother than on a basic 60 Hz monitor.  # Highlights - 24" at 1920 x 1080 - 100 Hz with a 5 ms response time - IPS panel with wide viewing angles - FreeSync against torn frames | شاشة عملية للمنزل والدراسة والمكتب. تردد 100 هرتز يجعل التصفح أكثر سلاسة بوضوح من شاشات 60 هرتز العادية.  # أبرز المميزات - مقاس 24 بوصة بدقة 1920 × 1080 - تردد 100 هرتز وزمن استجابة 5 مللي ثانية - لوحة IPS بزوايا رؤية واسعة - تقنية FreeSync لمنع تقطّع الصورة |
| MON-LG-27UP850N-W: title | LG 27UP850N-W 27" 4K UHD IPS Monitor with USB-C | شاشة LG 27UP850N-W مقاس 27 بوصة 4K UHD IPS مع USB-C |
| MON-LG-27UP850N-W: short | Sharp 4K IPS display with USB-C charging, a good fit for creators and laptop users. | شاشة 4K IPS حادة مع شحن USB-C، مناسبة للمبدعين ومستخدمي اللابتوب. |
| MON-LG-27UP850N-W: description | Sharp 4K for text, photos and design. One USB-C cable carries the picture from your laptop, which keeps the desk tidy.  # Highlights - 27" at 3840 x 2160 - USB-C input for laptops - IPS panel with wide viewing angles - 60 Hz, with FreeSync | دقة 4K واضحة للنصوص والصور والتصميم. كابل USB-C واحد ينقل الصورة من اللابتوب فيبقى المكتب مرتبًا.  # أبرز المميزات - مقاس 27 بوصة بدقة 3840 × 2160 - مدخل USB-C للابتوب - لوحة IPS بزوايا رؤية واسعة - تردد 60 هرتز مع FreeSync |
| KB-REDRAGON-K552-KUMARA: title | Redragon K552 Kumara Mechanical Gaming Keyboard (TKL) | كيبورد ميكانيكال Redragon K552 Kumara للألعاب (TKL) |
| KB-REDRAGON-K552-KUMARA: short | Compact tenkeyless mechanical keyboard that has become a budget classic. | كيبورد ميكانيكال مدمج بدون لوحة أرقام، أصبح اختياراً اقتصادياً كلاسيكياً. |
| KB-LOGITECH-MX-KEYS-S: title | Logitech MX Keys S Wireless Keyboard | كيبورد لاسلكي Logitech MX Keys S |
| KB-LOGITECH-MX-KEYS-S: short | Low-profile wireless keyboard for productivity, with smart backlighting. | كيبورد لاسلكي منخفض الارتفاع للإنتاجية مع إضاءة خلفية ذكية. |
| MOUSE-LOGITECH-G502-HERO: title | Logitech G502 HERO Gaming Mouse | ماوس ألعاب Logitech G502 HERO |
| MOUSE-LOGITECH-G502-HERO: short | Popular wired gaming mouse with a 25,600 DPI sensor and tunable weights. | ماوس ألعاب سلكي شهير بحساس 25600 DPI وأوزان قابلة للتعديل. |
| MOUSE-LOGITECH-G305-LIGHTSPEED: title | Logitech G305 LIGHTSPEED Wireless Gaming Mouse | ماوس ألعاب لاسلكي Logitech G305 LIGHTSPEED |
| MOUSE-LOGITECH-G305-LIGHTSPEED: short | Light wireless gaming mouse with a fast 2.4 GHz connection and long battery life. | ماوس ألعاب لاسلكي خفيف باتصال 2.4 جيجاهرتز سريع وعمر بطارية طويل. |
| MOUSE-LOGITECH-SUPERLIGHT-2-BLACK: title | Logitech G PRO X SUPERLIGHT 2 Wireless Gaming Mouse (Black) | ماوس ألعاب لاسلكي Logitech G PRO X SUPERLIGHT 2 (أسود) |
| MOUSE-LOGITECH-SUPERLIGHT-2-BLACK: short | 60 g wireless mouse for competitive games, in black. | ماوس لاسلكي وزنه 60 جرامًا للألعاب التنافسية، باللون الأسود. |
| MOUSE-LOGITECH-SUPERLIGHT-2-BLACK: description | Light, exact and made for fast games. At 60 g it follows your hand, and one charge lasts for days of play.  # Highlights - HERO 2 sensor, up to 44,000 DPI - 60 g - Up to 8,000 reports a second - Up to 95 hours on one charge - Five programmable buttons | خفيف ودقيق وللألعاب السريعة. وزنه 60 جرامًا فيتبع يدك، والشحنة الواحدة تكفي أيامًا من اللعب.  # أبرز المميزات - حساس HERO 2 حتى 44,000 DPI - الوزن 60 جرامًا - حتى 8,000 إشارة في الثانية - حتى 95 ساعة بالشحنة الواحدة - خمسة أزرار قابلة للبرمجة |
| MOUSE-LOGITECH-SUPERLIGHT-2-WHITE: title | Logitech G PRO X SUPERLIGHT 2 Wireless Gaming Mouse (White) | ماوس ألعاب لاسلكي Logitech G PRO X SUPERLIGHT 2 (أبيض) |
| MOUSE-LOGITECH-SUPERLIGHT-2-WHITE: short | 60 g wireless mouse for competitive games, in white. | ماوس لاسلكي وزنه 60 جرامًا للألعاب التنافسية، باللون الأبيض. |
| MOUSE-LOGITECH-SUPERLIGHT-2-WHITE: description | Light, exact and made for fast games. At 60 g it follows your hand, and one charge lasts for days of play.  # Highlights - HERO 2 sensor, up to 44,000 DPI - 60 g - Up to 8,000 reports a second - Up to 95 hours on one charge - Five programmable buttons | خفيف ودقيق وللألعاب السريعة. وزنه 60 جرامًا فيتبع يدك، والشحنة الواحدة تكفي أيامًا من اللعب.  # أبرز المميزات - حساس HERO 2 حتى 44,000 DPI - الوزن 60 جرامًا - حتى 8,000 إشارة في الثانية - حتى 95 ساعة بالشحنة الواحدة - خمسة أزرار قابلة للبرمجة |
| HS-HYPERX-CLOUD-II: title | HyperX Cloud II Gaming Headset | سماعة ألعاب HyperX Cloud II |
| HS-HYPERX-CLOUD-II: short | Comfortable wired gaming headset with 53 mm drivers and a detachable microphone. | سماعة ألعاب سلكية مريحة بسماعات 53 مم وميكروفون قابل للفصل. |
| HS-HYPERX-CLOUD-II: description | A classic among gaming headsets, known for its comfort. Soft pads and an aluminium frame make long evenings easy, and the microphone comes off when you only listen.  # Highlights - 53 mm drivers - Detachable microphone - 3.5 mm plug, or USB through the sound card in the box - 24 months warranty | من السماعات الكلاسيكية للألعاب والمعروفة براحتها. وسائد ناعمة وهيكل ألومنيوم يناسبان الجلسات الطويلة، والميكروفون يُفصل عندما تكتفي بالاستماع.  # أبرز المميزات - سماعات داخلية 53 مم - ميكروفون قابل للفصل - وصلة 3.5 مم، أو USB عبر كارت الصوت المرفق - ضمان 24 شهرًا |
| CAM-LOGITECH-C920-HD-PRO: title | Logitech C920 HD Pro Webcam | كاميرا ويب Logitech C920 HD Pro |
| CAM-LOGITECH-C920-HD-PRO: short | Full HD 1080p webcam with autofocus and stereo microphones for calls and streaming. | كاميرا ويب Full HD بدقة 1080p مع تركيز تلقائي وميكروفونات ستيريو للمكالمات والبث. |
| MOUSE-REDRAGON-M711-COBRA: title | Redragon M711 Cobra Gaming Mouse | ماوس ألعاب Redragon M711 Cobra |
| MOUSE-REDRAGON-M711-COBRA: short | Wired RGB gaming mouse with seven programmable buttons at a small price. | ماوس ألعاب سلكي بإضاءة RGB وسبعة أزرار قابلة للبرمجة بسعر بسيط. |
| MOUSE-REDRAGON-M711-COBRA: description | A lot of mouse for little money: a comfortable shape, RGB lighting and enough buttons for most games.  # Highlights - Up to 10,000 DPI, with five steps you can set - Seven programmable buttons - RGB lighting - USB cable, nothing to charge | ماوس يقدم الكثير بسعر قليل: شكل مريح وإضاءة RGB وأزرار تكفي معظم الألعاب.  # أبرز المميزات - حساسية حتى 10,000 DPI مع خمس درجات تضبطها بنفسك - سبعة أزرار قابلة للبرمجة - إضاءة RGB - كابل USB ولا يحتاج إلى شحن |
| MOUSE-REDRAGON-M908-IMPACT: title | Redragon M908 Impact MMO Gaming Mouse | ماوس ألعاب MMO من Redragon M908 Impact |
| MOUSE-REDRAGON-M908-IMPACT: short | Wired mouse for MMO games with 12 buttons under your thumb and adjustable weight. | ماوس سلكي لألعاب MMO بعدد 12 زرًا تحت الإبهام ووزن قابل للتعديل. |
| MOUSE-REDRAGON-M908-IMPACT: description | Made for games with long lists of skills. Twelve buttons sit under your thumb, and small weights let you decide how heavy it feels.  # Highlights - 18 programmable buttons, 12 of them on the side - Up to 12,400 DPI with a PixArt 3327 sensor - Eight weights of 2.4 g to add or take out - Five profiles stored in the mouse | مصمم للألعاب ذات المهارات الكثيرة. اثنا عشر زرًا تحت الإبهام، وأثقال صغيرة تحدد بها وزنه.  # أبرز المميزات - عدد 18 زرًا قابلًا للبرمجة، منها 12 على الجانب - حساسية حتى 12,400 DPI بحساس PixArt 3327 - ثمانية أثقال وزن كل منها 2.4 جرام تضيفها أو تزيلها - خمسة ملفات إعدادات محفوظة في الماوس |
| MOUSE-REDRAGON-M656-GAINER: title | Redragon M656 Gainer Wireless Gaming Mouse | ماوس ألعاب لاسلكي Redragon M656 Gainer |
| MOUSE-REDRAGON-M656-GAINER: short | Simple 2.4 GHz wireless mouse for games and everyday work. | ماوس لاسلكي بسيط باتصال 2.4 جيجاهرتز للألعاب والعمل اليومي. |
| MOUSE-REDRAGON-M656-GAINER: description | A wireless mouse without the high price. Good for the desk during the day and for relaxed games in the evening.  # Highlights - 2.4 GHz wireless with a small USB receiver - Up to 4,000 DPI in five steps - Seven programmable buttons - 87 g without the battery | ماوس لاسلكي بسعر معقول. مناسب للمكتب نهارًا وللألعاب الهادئة مساءً.  # أبرز المميزات - اتصال لاسلكي 2.4 جيجاهرتز بمستقبل USB صغير - حساسية حتى 4,000 DPI على خمس درجات - سبعة أزرار قابلة للبرمجة - الوزن 87 جرامًا بدون البطارية |
| MOUSE-REDRAGON-M916-PRO: title | Redragon M916 K1NG Pro Lightweight Wireless Gaming Mouse | ماوس ألعاب لاسلكي خفيف Redragon M916 K1NG Pro |
| MOUSE-REDRAGON-M916-PRO: short | A 49 g mouse with a top sensor and three ways to connect. | ماوس وزنه 49 جرامًا بحساس متقدم وثلاث طرق للاتصال. |
| MOUSE-REDRAGON-M916-PRO: description | For fast shooters, where every gram counts. At 49 g it moves almost by itself, and the sensor keeps up with quick turns.  # Highlights - PixArt PAW3395 sensor, up to 26,000 DPI - 49 g - 2.4 GHz, Bluetooth or USB-C cable - 400 mAh battery you can charge - Five programmable buttons | لألعاب التصويب السريعة حيث يهم كل جرام. وزنه 49 جرامًا فيتحرك بسهولة، والحساس يلاحق الحركات السريعة.  # أبرز المميزات - حساس PixArt PAW3395 حتى 26,000 DPI - الوزن 49 جرامًا - اتصال 2.4 جيجاهرتز أو بلوتوث أو كابل USB-C - بطارية 400 مللي أمبير قابلة للشحن - خمسة أزرار قابلة للبرمجة |
| HS-REDRAGON-H510-ZEUS-X: title | Redragon H510 Zeus X RGB Gaming Headset | سماعة ألعاب Redragon H510 Zeus X RGB |
| HS-REDRAGON-H510-ZEUS-X: short | Wired headset with large 53 mm drivers and controls on the cable. | سماعة سلكية بسماعات كبيرة 53 مم وأزرار تحكم على السلك. |
| HS-REDRAGON-H510-ZEUS-X: description | A solid headset for long evenings, with big drivers and soft ear pads. Volume, microphone and lighting are on the cable, so you never leave the game.  # Highlights - 53 mm drivers - Volume, mute and lighting controls on the cable - RGB lighting - USB and 3.5 mm | سماعة متينة للسهرات الطويلة، بسماعات كبيرة ووسائد ناعمة. الصوت والميكروفون والإضاءة على السلك فلا تترك اللعبة.  # أبرز المميزات - سماعات قطرها 53 مم - أزرار للصوت والكتم والإضاءة على السلك - إضاءة RGB - توصيل USB و3.5 مم |
| HS-REDRAGON-H260-HYLAS: title | Redragon H260 Hylas RGB Gaming Headset | سماعة ألعاب Redragon H260 Hylas RGB |
| HS-REDRAGON-H260-HYLAS: short | Affordable wired headset for PC, consoles and phones with a 3.5 mm jack. | سماعة سلكية اقتصادية للكمبيوتر وأجهزة الألعاب والهواتف ذات منفذ 3.5 مم. |
| HS-REDRAGON-H260-HYLAS: description | A first gaming headset that works with almost everything. Sound goes through the 3.5 mm jack; USB is only for the lighting.  # Highlights - 50 mm drivers - Adjustable microphone - For PC, PlayStation, Xbox, Nintendo Switch and phones with a 3.5 mm jack - RGB lighting | سماعة ألعاب أولى تعمل مع كل شيء تقريبًا. الصوت عبر منفذ 3.5 مم، وUSB للإضاءة فقط.  # أبرز المميزات - سماعات قطرها 50 مم - ميكروفون قابل للتعديل - للكمبيوتر وبلايستيشن وإكس بوكس ونينتندو سويتش والهواتف ذات منفذ 3.5 مم - إضاءة RGB |
| HS-REDRAGON-H350-PANDORA: title | Redragon H350 Pandora RGB Gaming Headset | سماعة ألعاب Redragon H350 Pandora RGB |
| HS-REDRAGON-H350-PANDORA: short | Wired RGB headset with a microphone you can take off. | سماعة سلكية بإضاءة RGB وميكروفون يمكنك فصله. |
| HS-REDRAGON-H350-PANDORA: description | Colorful outside, clear inside. Take the microphone off and it is a headset for music and films.  # Highlights - 50 mm drivers - Detachable microphone with a foam cover - Volume, microphone and lighting controls on the cable - 3.5 mm for sound, USB for power | ملونة من الخارج وواضحة من الداخل. افصل الميكروفون لتصبح سماعة للموسيقى والأفلام.  # أبرز المميزات - سماعات قطرها 50 مم - ميكروفون قابل للفصل بغطاء إسفنجي - أزرار للصوت والميكروفون والإضاءة على السلك - 3.5 مم للصوت وUSB للطاقة |
| HS-REDRAGON-H376-AURORA: title | Redragon H376 Aurora USB Gaming Headset | سماعة ألعاب Redragon H376 Aurora USB |
| HS-REDRAGON-H376-AURORA: short | Light 240 g USB headset with three sound modes on the cable. | سماعة USB خفيفة وزنها 240 جرامًا بثلاثة أوضاع للصوت على السلك. |
| HS-REDRAGON-H376-AURORA: description | Light enough to forget. One USB plug, and a small control on the cable switches the sound between games, music and films.  # Highlights - 40 mm drivers - 240 g - Three sound modes: games, music and films - Volume and mute on the cable - USB | خفيفة حتى تنسى أنك ترتديها. وصلة USB واحدة، وزر على السلك يبدل الصوت بين الألعاب والموسيقى والأفلام.  # أبرز المميزات - سماعات قطرها 40 مم - الوزن 240 جرامًا - ثلاثة أوضاع للصوت: ألعاب وموسيقى وأفلام - التحكم في الصوت والكتم على السلك - توصيل USB |
| HS-REDRAGON-H848-IRE: title | Redragon H848 Ire Wireless Gaming Headset | سماعة ألعاب لاسلكية Redragon H848 Ire |
| HS-REDRAGON-H848-IRE: short | Wireless headset for the PC, the phone and the console, with a detachable microphone. | سماعة لاسلكية للكمبيوتر والهاتف وأجهزة الألعاب مع ميكروفون قابل للفصل. |
| HS-REDRAGON-H848-IRE: description | One headset for everything. Play over the fast 2.4 GHz link, take calls over Bluetooth, or plug in the cable when the battery is empty.  # Highlights - 2.4 GHz, Bluetooth or USB-C cable - 40 mm drivers - Detachable microphone - Fabric ear cushions | سماعة واحدة لكل شيء. العب عبر اتصال 2.4 جيجاهرتز السريع، ورد على المكالمات عبر البلوتوث، أو وصّل السلك عند نفاد البطارية.  # أبرز المميزات - اتصال 2.4 جيجاهرتز أو بلوتوث أو كابل USB-C - سماعات قطرها 40 مم - ميكروفون قابل للفصل - وسائد أذن من القماش |
| HS-REDRAGON-H888-LUCE-BLACK: title | Redragon H888 Luce Wireless Gaming Headset (Black) | سماعة ألعاب لاسلكية Redragon H888 Luce (أسود) |
| HS-REDRAGON-H888-LUCE-BLACK: short | Light 168 g headset with three ways to connect, in black. | سماعة خفيفة وزنها 168 جرامًا بثلاث طرق للاتصال، باللون الأسود. |
| HS-REDRAGON-H888-LUCE-BLACK: description | You hardly notice it is there. 168 g, soft ear pads and no cable unless you want one.  # Highlights - 2.4 GHz for games, Bluetooth 5.3 for the phone, 3.5 mm cable for everything else - 40 mm drivers with virtual 7.1 surround sound - 168 g - Detachable microphone | بالكاد تشعر بوجودها. وزنها 168 جرامًا بوسائد ناعمة وبدون سلك إلا إذا أردت.  # أبرز المميزات - اتصال 2.4 جيجاهرتز للألعاب وبلوتوث 5.3 للهاتف وسلك 3.5 مم لأي جهاز آخر - سماعات 40 مم مع صوت محيطي افتراضي 7.1 - الوزن 168 جرامًا - ميكروفون قابل للفصل |
| HS-REDRAGON-H888-LUCE-WHITE: title | Redragon H888 Luce Wireless Gaming Headset (White) | سماعة ألعاب لاسلكية Redragon H888 Luce (أبيض) |
| HS-REDRAGON-H888-LUCE-WHITE: short | Light 168 g headset with three ways to connect, in white. | سماعة خفيفة وزنها 168 جرامًا بثلاث طرق للاتصال، باللون الأبيض. |
| HS-REDRAGON-H888-LUCE-WHITE: description | You hardly notice it is there. 168 g, soft ear pads and no cable unless you want one.  # Highlights - 2.4 GHz for games, Bluetooth 5.3 for the phone, 3.5 mm cable for everything else - 40 mm drivers with virtual 7.1 surround sound - 168 g - Detachable microphone | بالكاد تشعر بوجودها. وزنها 168 جرامًا بوسائد ناعمة وبدون سلك إلا إذا أردت.  # أبرز المميزات - اتصال 2.4 جيجاهرتز للألعاب وبلوتوث 5.3 للهاتف وسلك 3.5 مم لأي جهاز آخر - سماعات 40 مم مع صوت محيطي افتراضي 7.1 - الوزن 168 جرامًا - ميكروفون قابل للفصل |
| KB-REDRAGON-K617-FIZZ: title | Redragon K617 Fizz 60% Mechanical Gaming Keyboard | كيبورد ميكانيكال Redragon K617 Fizz للألعاب (60%) |
| KB-REDRAGON-K617-FIZZ: short | Tiny 61-key RGB keyboard that leaves more room for the mouse. | كيبورد صغير بإضاءة RGB وعدد 61 مفتاحًا يترك مساحة أكبر للماوس. |
| KB-REDRAGON-K617-FIZZ: description | No number pad and no function row, so the mouse gets the space. The switches come out without soldering if you want to try others.  # Highlights - 60% layout with 61 keys - Red switches: smooth and without a click - Switches can be swapped - RGB lighting - USB-C cable that comes off | بدون لوحة أرقام وبدون صف الوظائف، فتبقى المساحة للماوس. ويمكن تغيير المفاتيح بدون لحام إذا أردت تجربة غيرها.  # أبرز المميزات - تصميم 60% بعدد 61 مفتاحًا - مفاتيح حمراء سلسة وبدون نقرة - المفاتيح قابلة للتبديل - إضاءة RGB - كابل USB-C قابل للفصل |
| KB-REDRAGON-K616-FIZZ-PRO: title | Redragon K616 Fizz Pro 60% Wireless Mechanical Keyboard | كيبورد ميكانيكال لاسلكي Redragon K616 Fizz Pro (60%) |
| KB-REDRAGON-K616-FIZZ-PRO: short | Compact RGB keyboard that works by 2.4 GHz, Bluetooth or cable. | كيبورد مدمج بإضاءة RGB يعمل باتصال 2.4 جيجاهرتز أو بلوتوث أو بالسلك. |
| KB-REDRAGON-K616-FIZZ-PRO: description | The small Fizz without the cable. Use it with the PC, then switch to a tablet or a phone over Bluetooth.  # Highlights - 60% layout with 61 keys - 2.4 GHz, Bluetooth or USB-C cable - Red switches that can be swapped - RGB lighting | كيبورد Fizz الصغير بدون سلك. استخدمه مع الكمبيوتر ثم انتقل إلى التابلت أو الهاتف عبر البلوتوث.  # أبرز المميزات - تصميم 60% بعدد 61 مفتاحًا - اتصال 2.4 جيجاهرتز أو بلوتوث أو كابل USB-C - مفاتيح حمراء قابلة للتبديل - إضاءة RGB |
| KB-REDRAGON-K608-VALHEIM: title | Redragon K608 Valheim Full-Size Mechanical Gaming Keyboard | كيبورد ميكانيكال كامل Redragon K608 Valheim للألعاب |
| KB-REDRAGON-K608-VALHEIM: short | Full-size mechanical keyboard with English and Arabic letters. | كيبورد ميكانيكال بالحجم الكامل وبحروف عربية وإنجليزية. |
| KB-REDRAGON-K608-VALHEIM: description | Every key you expect, including the number pad, for games and for work. The keys carry both alphabets.  # Highlights - Full size with 104 keys - English and Arabic letters - Red switches that can be swapped - Fixed rainbow lighting | كل المفاتيح التي تتوقعها مع لوحة الأرقام، للألعاب والعمل. والمفاتيح تحمل الحروف العربية والإنجليزية.  # أبرز المميزات - الحجم الكامل بعدد 104 مفاتيح - حروف عربية وإنجليزية - مفاتيح حمراء قابلة للتبديل - إضاءة ثابتة بألوان قوس قزح |
| MIC-REDRAGON-GM200-QUASAR: title | Redragon GM200 Quasar USB Microphone | ميكروفون USB من Redragon GM200 Quasar |
| MIC-REDRAGON-GM200-QUASAR: short | Plug-and-play USB microphone for calls, games and first streams. | ميكروفون USB يعمل فور توصيله للمكالمات والألعاب وبدايات البث. |
| MIC-REDRAGON-GM200-QUASAR: description | Clearer than the microphone of a headset, and ready in a minute: plug it in and talk.  # Highlights - USB, no driver needed - Picks up sound from all directions - 50 Hz to 16 kHz - Braided cable | أوضح من ميكروفون السماعة وجاهز في دقيقة: وصّله وتحدث.  # أبرز المميزات - توصيل USB بدون تعريف - يلتقط الصوت من كل الاتجاهات - من 50 هرتز إلى 16 كيلوهرتز - كابل مضفر |
| CAM-REDRAGON-GW900-APEX: title | Redragon GW900 Apex Full HD Webcam | كاميرا ويب Full HD من Redragon GW900 Apex |
| CAM-REDRAGON-GW900-APEX: short | 1080p webcam with autofocus, two microphones and a small tripod. | كاميرا ويب بدقة 1080p مع تركيز تلقائي وميكروفونين وحامل صغير. |
| CAM-REDRAGON-GW900-APEX: description | Look sharp in meetings and streams. It stands on the screen or on its own small tripod.  # Highlights - Full HD 1080p at 30 frames per second - Autofocus - Two built-in microphones - Tripod in the box - 1.8 m USB cable | صورة واضحة في الاجتماعات والبث. توضع فوق الشاشة أو على حاملها الصغير.  # أبرز المميزات - دقة Full HD 1080p بمعدل 30 إطارًا في الثانية - تركيز تلقائي - ميكروفونان مدمجان - الحامل داخل العلبة - كابل USB بطول 1.8 متر |
| ACC-REDRAGON-P012: title | Redragon P012 Cloth Gaming Mouse Pad | ماوس باد قماشي Redragon P012 للألعاب |
| ACC-REDRAGON-P012: short | Cloth mouse pad, 3 mm thick, that fits a small desk. | ماوس باد قماشي بسمك 3 مم يناسب المكتب الصغير. |
| ACC-REDRAGON-P012: description | A smoother surface than the bare desk, at a small price. Works with optical and laser mice.  # Highlights - 325 x 260 mm - 3 mm thick - Cloth surface | سطح أنعم من المكتب نفسه وبسعر بسيط. يعمل مع الماوس الضوئي والليزر.  # أبرز المميزات - المقاس 325 × 260 مم - السمك 3 مم - سطح قماشي |
| PAD-SONY-DUALSENSE-WHITE: title | Sony DualSense Wireless Controller for PS5 (White) | ذراع تحكم Sony DualSense لاسلكي لجهاز PS5 (أبيض) |
| PAD-SONY-DUALSENSE-WHITE: short | The PlayStation 5 controller, with vibration you can feel and triggers that push back. | ذراع بلايستيشن 5 باهتزاز دقيق وأزرار خلفية تقاوم الضغط. |
| PAD-SONY-DUALSENSE-WHITE: description | Made for the PlayStation 5. You feel rain, gravel and engines in your hands, and the triggers get heavier when you draw a bow.  # Highlights - Precise vibration and triggers with changing resistance - Built-in microphone and a 3.5 mm headset jack - 1,560 mAh battery, charged by USB-C - Also works with PC, Android and iOS | مصمم لجهاز بلايستيشن 5. تشعر بالمطر والحصى والمحركات بين يديك، وتزداد مقاومة الأزرار الخلفية عند شد القوس.  # أبرز المميزات - اهتزاز دقيق وأزرار خلفية بمقاومة متغيرة - ميكروفون مدمج ومنفذ سماعة 3.5 مم - بطارية 1,560 مللي أمبير تُشحن عبر USB-C - يعمل أيضًا مع الكمبيوتر وأندرويد وiOS |
| PAD-SONY-DUALSENSE-BLACK: title | Sony DualSense Wireless Controller for PS5 (Midnight Black) | ذراع تحكم Sony DualSense لاسلكي لجهاز PS5 (أسود) |
| PAD-SONY-DUALSENSE-BLACK: short | The PlayStation 5 controller in black. | ذراع بلايستيشن 5 باللون الأسود. |
| PAD-SONY-DUALSENSE-BLACK: description | Made for the PlayStation 5. You feel rain, gravel and engines in your hands, and the triggers get heavier when you draw a bow.  # Highlights - Precise vibration and triggers with changing resistance - Built-in microphone and a 3.5 mm headset jack - 1,560 mAh battery, charged by USB-C - Also works with PC, Android and iOS | مصمم لجهاز بلايستيشن 5. تشعر بالمطر والحصى والمحركات بين يديك، وتزداد مقاومة الأزرار الخلفية عند شد القوس.  # أبرز المميزات - اهتزاز دقيق وأزرار خلفية بمقاومة متغيرة - ميكروفون مدمج ومنفذ سماعة 3.5 مم - بطارية 1,560 مللي أمبير تُشحن عبر USB-C - يعمل أيضًا مع الكمبيوتر وأندرويد وiOS |
| PAD-SONY-DUALSHOCK-4-BLACK: title | Sony DualShock 4 Wireless Controller for PS4 (Black) | ذراع تحكم Sony DualShock 4 لاسلكي لجهاز PS4 (أسود) |
| PAD-SONY-DUALSHOCK-4-BLACK: short | The original PlayStation 4 controller, with a touchpad and a light bar. | ذراع بلايستيشن 4 الأصلي بلوحة لمس وشريط ضوئي. |
| PAD-SONY-DUALSHOCK-4-BLACK: description | The controller the PlayStation 4 came with. For a second player, or to replace a worn one.  # Highlights - Bluetooth - Touchpad and light bar - 1,000 mAh battery - 3.5 mm headset jack - 210 g | الذراع الذي جاء مع بلايستيشن 4. للاعب ثانٍ أو بديل لذراع قديم.  # أبرز المميزات - اتصال بلوتوث - لوحة لمس وشريط ضوئي - بطارية 1,000 مللي أمبير - منفذ سماعة 3.5 مم - الوزن 210 جرامات |
| PAD-XBOX-WIRELESS-BLACK: title | Xbox Wireless Controller with USB-C Cable (Carbon Black) | ذراع تحكم لاسلكي Xbox Wireless Controller مع كابل USB-C (أسود) |
| PAD-XBOX-WIRELESS-BLACK: short | For Xbox, Windows and phones, with a cable in the box. | لأجهزة Xbox وويندوز والهواتف، والكابل داخل العلبة. |
| PAD-XBOX-WIRELESS-BLACK: description | One controller for the console, the PC and the phone. Runs on AA batteries, or on the 2.7 m cable in the box.  # Highlights - Xbox Wireless, Bluetooth and USB-C - Up to 40 hours on AA batteries - 2.7 m USB-C cable included - 3.5 mm headset jack - Share button | ذراع واحد لجهاز الألعاب والكمبيوتر والهاتف. يعمل ببطاريات AA أو بالكابل المرفق بطول 2.7 متر.  # أبرز المميزات - اتصال Xbox Wireless وبلوتوث وUSB-C - حتى 40 ساعة ببطاريات AA - كابل USB-C بطول 2.7 متر مرفق - منفذ سماعة 3.5 مم - زر المشاركة |
| PAD-REDRAGON-G807-SATURN: title | Redragon G807 Saturn Wired Controller | ذراع تحكم سلكي Redragon G807 Saturn |
| PAD-REDRAGON-G807-SATURN: short | Plug it in and play: a simple wired controller for the PC. | وصّله والعب: ذراع سلكي بسيط للكمبيوتر. |
| PAD-REDRAGON-G807-SATURN: description | No battery, no pairing and no delay. A familiar layout for racing, football and platform games.  # Highlights - USB cable - Two vibration motors - Turbo button - For PC, PlayStation 3 and Android | بدون بطارية وبدون إقران وبدون تأخير. شكل مألوف لألعاب السباق وكرة القدم والمنصات.  # أبرز المميزات - كابل USB - محركا اهتزاز - زر توربو - للكمبيوتر وبلايستيشن 3 وأندرويد |
| PAD-REDRAGON-G808-HARROW-PRO: title | Redragon G808 Harrow Pro Wireless Controller | ذراع تحكم لاسلكي Redragon G808 Harrow Pro |
| PAD-REDRAGON-G808-HARROW-PRO: short | Wireless through a small USB receiver, for the PC and older consoles. | لاسلكي بمستقبل USB صغير للكمبيوتر والأجهزة الأقدم. |
| PAD-REDRAGON-G808-HARROW-PRO: description | Play from the sofa: plug in the receiver and start. The battery charges by cable.  # Highlights - 2.4 GHz wireless with a USB receiver - Built-in battery you can charge - Two vibration motors - For PC, PlayStation 3 and Android | العب من الأريكة: وصّل المستقبل وابدأ. وتُشحن البطارية بالكابل.  # أبرز المميزات - اتصال لاسلكي 2.4 جيجاهرتز بمستقبل USB - بطارية مدمجة قابلة للشحن - محركا اهتزاز - للكمبيوتر وبلايستيشن 3 وأندرويد |
| PAD-REDRAGON-G818-JUNO: title | Redragon G818 Juno Bluetooth Controller for PS4 and PC | ذراع تحكم بلوتوث Redragon G818 Juno لجهاز PS4 والكمبيوتر |
| PAD-REDRAGON-G818-JUNO: short | A PS4-style controller with touchpad and motion sensor, for less. | ذراع بأسلوب PS4 مع لوحة لمس وحساس حركة بسعر أقل. |
| PAD-REDRAGON-G818-JUNO: description | A second controller for the PS4 that also works with the PC and the phone.  # Highlights - Bluetooth or USB-C cable - Touchpad and 6-axis motion sensor - 600 mAh battery - Two vibration motors - 3.5 mm headset jack | ذراع ثانٍ لجهاز PS4 يعمل أيضًا مع الكمبيوتر والهاتف.  # أبرز المميزات - بلوتوث أو كابل USB-C - لوحة لمس وحساس حركة 6 محاور - بطارية 600 مللي أمبير - محركا اهتزاز - منفذ سماعة 3.5 مم |
| PAD-REDRAGON-G820-DARKFLAME: title | Redragon G820 DarkFlame Wireless Controller | ذراع تحكم لاسلكي Redragon G820 DarkFlame |
| PAD-REDRAGON-G820-DARKFLAME: short | Magnetic sticks that resist drift, and three ways to connect. | عصي مغناطيسية تقاوم الانحراف وثلاث طرق للاتصال. |
| PAD-REDRAGON-G820-DARKFLAME: description | Magnetic sticks have no parts that rub, so they stay exact for longer. Connect it the way that suits the device.  # Highlights - Hall effect sticks - 2.4 GHz, Bluetooth or USB-C - 600 mAh battery - Turbo and adjustable vibration - RGB lighting | العصي المغناطيسية ليس بها أجزاء تحتك ببعضها، فتبقى دقيقة لفترة أطول. وصّله بالطريقة التي تناسب جهازك.  # أبرز المميزات - عصي بتقنية تأثير هول - اتصال 2.4 جيجاهرتز أو بلوتوث أو USB-C - بطارية 600 مللي أمبير - توربو واهتزاز قابل للتعديل - إضاءة RGB |
| PAD-GAMESIR-G7-SE: title | GameSir G7 SE Wired Controller for Xbox and PC | ذراع تحكم سلكي GameSir G7 SE لأجهزة Xbox والكمبيوتر |
| PAD-GAMESIR-G7-SE: short | Licensed for Xbox, with magnetic sticks and triggers and two back buttons. | مرخص لأجهزة Xbox بعصي وأزرار خلفية مغناطيسية وزرين في الخلف. |
| PAD-GAMESIR-G7-SE: description | Licensed for Xbox and just as good on the PC. Magnets instead of contacts in the sticks and the triggers keep drift away.  # Highlights - Hall effect sticks and triggers - Two back buttons with locks - 3 m USB-C cable that comes off - Four vibration motors - 3.5 mm headset jack | مرخص لأجهزة Xbox وممتاز على الكمبيوتر أيضًا. المغناطيس بدل التلامس في العصي والأزرار الخلفية يبعد الانحراف.  # أبرز المميزات - عصي وأزرار خلفية بتقنية تأثير هول - زران خلفيان بقفل - كابل USB-C بطول 3 أمتار قابل للفصل - أربعة محركات اهتزاز - منفذ سماعة 3.5 مم |
| PAD-GAMESIR-G7-PRO: title | GameSir G7 Pro Controller with Charging Dock | ذراع تحكم GameSir G7 Pro مع قاعدة شحن |
| PAD-GAMESIR-G7-PRO: short | Wired on Xbox, wireless on the PC and the phone, with a dock to charge it. | سلكي على Xbox ولاسلكي على الكمبيوتر والهاتف، مع قاعدة لشحنه. |
| PAD-GAMESIR-G7-PRO: description | The one to keep on the desk. Put it on the dock after the game and it is charged for the next one.  # Highlights - TMR magnetic sticks - Hall effect triggers with stops - Wired on Xbox; 2.4 GHz and Bluetooth on PC and Android - Charging dock included - Back buttons you can program | الذراع الذي يبقى على المكتب. ضعه على القاعدة بعد اللعب ليكون مشحونًا للمرة التالية.  # أبرز المميزات - عصي مغناطيسية بتقنية TMR - أزرار خلفية بتقنية تأثير هول مع حدود للضغط - سلكي على Xbox، و2.4 جيجاهرتز وبلوتوث على الكمبيوتر وأندرويد - قاعدة الشحن مرفقة - أزرار خلفية قابلة للبرمجة |
| PAD-GAMESIR-NOVA-2-LITE: title | GameSir Nova 2 Lite Wireless Controller | ذراع تحكم لاسلكي GameSir Nova 2 Lite |
| PAD-GAMESIR-NOVA-2-LITE: short | Magnetic sticks and triggers for the PC, the Switch and the phone. | عصي وأزرار خلفية مغناطيسية للكمبيوتر وسويتش والهاتف. |
| PAD-GAMESIR-NOVA-2-LITE: description | Much of what expensive controllers offer, at an everyday price.  # Highlights - Hall effect sticks and triggers - 2.4 GHz, Bluetooth or cable - Two back buttons - 600 mAh battery - 225 g | الكثير مما تقدمه الأذرع الغالية بسعر مناسب.  # أبرز المميزات - عصي وأزرار خلفية بتقنية تأثير هول - اتصال 2.4 جيجاهرتز أو بلوتوث أو كابل - زران خلفيان - بطارية 600 مللي أمبير - الوزن 225 جرامًا |
| PAD-GAMESIR-X5-LITE: title | GameSir X5 Lite USB-C Controller for Android Phones | ذراع تحكم GameSir X5 Lite بمنفذ USB-C لهواتف أندرويد |
| PAD-GAMESIR-X5-LITE: short | Holds your phone in the middle and turns it into a handheld console. | يثبت هاتفك في المنتصف ويحوله إلى جهاز ألعاب محمول. |
| PAD-GAMESIR-X5-LITE: description | Real sticks for mobile games. The phone plugs straight in, so nothing has to be paired or charged.  # Highlights - For Android phones with USB-C - Fits devices from 105 to 213 mm - Hall effect sticks - Charge the phone while you play - About 135 g | عصي حقيقية لألعاب الهاتف. يتصل الهاتف مباشرة فلا إقران ولا شحن.  # أبرز المميزات - لهواتف أندرويد بمنفذ USB-C - يناسب الأجهزة من 105 إلى 213 مم - عصي بتقنية تأثير هول - اشحن الهاتف أثناء اللعب - الوزن حوالي 135 جرامًا |
| PAD-8BITDO-ULTIMATE-C: title | 8BitDo Ultimate C 2.4G Wireless Controller | ذراع تحكم لاسلكي 8BitDo Ultimate C 2.4G |
| PAD-8BITDO-ULTIMATE-C: short | Colorful, light on the budget, and ready as soon as the receiver is in. | ملون واقتصادي وجاهز فور توصيل المستقبل. |
| PAD-8BITDO-ULTIMATE-C: description | A friendly controller for the PC: put in the receiver and play.  # Highlights - 2.4 GHz wireless or USB cable - 480 mAh battery for up to 25 hours - Vibration and turbo - For Windows 10 and Android 9 or newer | ذراع بسيط للكمبيوتر: وصّل المستقبل والعب.  # أبرز المميزات - اتصال لاسلكي 2.4 جيجاهرتز أو كابل USB - بطارية 480 مللي أمبير تكفي حتى 25 ساعة - اهتزاز وتوربو - لنظام Windows 10 وAndroid 9 أو أحدث |
| NET-TPLINK-ARCHER-AX55: title | TP-Link Archer AX55 AX3000 Wi-Fi 6 Router | راوتر TP-Link Archer AX55 AX3000 واي فاي 6 |
| NET-TPLINK-ARCHER-AX55: short | Dual-band Wi-Fi 6 router with Gigabit ports for fast home networks. | راوتر واي فاي 6 ثنائي النطاق بمنافذ جيجابت لشبكات منزلية سريعة. |
| NET-TPLINK-ARCHER-AX55: description | Wi-Fi 6 for a busy home. It handles phones, laptops and TVs at the same time without slowing everyone down.  # Highlights - Wi-Fi 6 (AX3000) on two bands - Up to 3,000 Mbps in total - Four LAN ports for wired devices - Four antennas for wide coverage | واي فاي 6 لمنزل مليء بالأجهزة. يخدم الهواتف واللابتوب والتلفزيونات في الوقت نفسه بدون إبطاء الجميع.  # أبرز المميزات - واي فاي 6 (AX3000) على نطاقين - سرعة إجمالية حتى 3,000 ميجابت/ث - أربعة منافذ LAN للأجهزة السلكية - أربعة هوائيات لتغطية واسعة |
| NET-TPLINK-ARCHER-TX20E: title | TP-Link Archer TX20E AX1800 Wi-Fi 6 PCIe Adapter | كارت واي فاي TP-Link Archer TX20E AX1800 واي فاي 6 PCIe |
| NET-TPLINK-ARCHER-TX20E: short | PCIe Wi-Fi 6 card with Bluetooth to add wireless to a desktop PC. | كارت واي فاي 6 بواجهة PCIe مع بلوتوث لإضافة الاتصال اللاسلكي لجهاز مكتبي. |
| NET-TPLINK-ARCHER-TX20E: description | Adds Wi-Fi 6 and Bluetooth to a desktop PC without either. The two antennas stand outside the case, where reception is better.  # Highlights - Wi-Fi 6 (AX1800), up to 1,800 Mbps in total - Bluetooth for headphones and controllers - Fits a free PCIe slot - Two external antennas | يضيف واي فاي 6 وبلوتوث إلى كمبيوتر مكتبي لا يحتوي عليهما. الهوائيان خارج الكيسة حيث يكون الاستقبال أفضل.  # أبرز المميزات - واي فاي 6 (AX1800) بسرعة إجمالية حتى 1,800 ميجابت/ث - بلوتوث للسماعات وأذرع التحكم - يُركّب في فتحة PCIe فارغة - هوائيان خارجيان |
| NET-TPLINK-TL-SG108: title | TP-Link TL-SG108 8-Port Gigabit Desktop Switch | سويتش TP-Link TL-SG108 بـ 8 منافذ جيجابت |
| NET-TPLINK-TL-SG108: short | Plug-and-play 8-port Gigabit switch for home offices and small setups. | سويتش جيجابت بـ 8 منافذ جاهز للاستخدام فوراً للمكاتب المنزلية والتجهيزات الصغيرة. |
| NET-TPLINK-TL-SG108: description | Turns one network socket into more. Plug it in and it works: no setup, no fan, no noise.  # Highlights - Eight Gigabit ports - No settings needed - Fanless metal case - 36 months warranty | يحوّل منفذ الشبكة الواحد إلى عدة منافذ. وصّله ويعمل فورًا: بدون إعداد وبدون مروحة أو ضوضاء.  # أبرز المميزات - ثمانية منافذ جيجابت - لا يحتاج إلى أي إعدادات - هيكل معدني بدون مروحة - ضمان 36 شهرًا |
| MIC-HYPERX-QUADCAST-S: title | HyperX QuadCast S USB Condenser Microphone | ميكروفون HyperX QuadCast S USB كوندنسر |
| MIC-HYPERX-QUADCAST-S: short | USB condenser microphone with four pickup patterns and RGB lighting for streaming. | ميكروفون كوندنسر USB بأربعة أنماط التقاط وإضاءة RGB للبث. |
| MIC-HYPERX-QUADCAST-S: description | A USB microphone that has everything for streaming, podcasts and calls in one piece. Plug it in, pick a pickup pattern and start talking.  # Highlights - Four pickup patterns: stereo, omnidirectional, cardioid and bidirectional - Tap the top to mute, and the light shows it - Shock mount and pop filter built in - RGB lighting you can change | ميكروفون USB يجمع كل ما تحتاجه للبث والبودكاست والمكالمات في قطعة واحدة. وصّله واختر نمط الالتقاط وابدأ الكلام.  # أبرز المميزات - أربعة أنماط التقاط: ستيريو، وفي كل الاتجاهات، وأمامي، وثنائي الاتجاه - المس أعلاه لكتم الصوت، والإضاءة توضح ذلك - حامل مانع للاهتزاز وفلتر للأنفاس مدمجان - إضاءة RGB قابلة للتغيير |
| MIC-LOGITECH-BLUE-YETI: title | Logitech Blue Yeti USB Microphone | ميكروفون Logitech Blue Yeti USB |
| MIC-LOGITECH-BLUE-YETI: short | Well-known USB microphone with multiple pickup patterns for podcasts and calls. | ميكروفون USB معروف بأنماط التقاط متعددة للبودكاست والمكالمات. |
| ACC-NOCTUA-NT-H1-3G5: title | Noctua NT-H1 Thermal Compound (3.5g) | معجون حراري Noctua NT-H1 (3.5 جم) |
| ACC-NOCTUA-NT-H1-3G5: short | High-quality, non-conductive thermal paste enough for several CPU installs. | معجون حراري عالي الجودة غير موصل للكهرباء يكفي لعدة تركيبات للمعالج. |
| ACC-LOGITECH-G640: title | Logitech G640 Large Cloth Gaming Mouse Pad | ماوس باد Logitech G640 كبير قماشي للألعاب |
| ACC-LOGITECH-G640: short | Large cloth mouse pad with a consistent surface for precise tracking. | ماوس باد قماشي كبير بسطح ثابت لتتبع دقيق. |

<!-- prettier-ignore-end -->
