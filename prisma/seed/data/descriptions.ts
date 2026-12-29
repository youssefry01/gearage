import type { Localized } from "../types";

/**
 * Long descriptions for products, written for this store from the specifications in the catalog (no maker's text). An empty
 * line starts a paragraph and "- " a list item (`src/domain/text-blocks`). A product with its own `description` keeps it.
 */
type Text = readonly [intro: string, ...points: string[]];
const HEADING = { en: "Highlights", ar: "أبرز المميزات" };
const text = (locale: "en" | "ar", [intro, ...points]: Text) =>
  `${intro}\n\n# ${HEADING[locale]}\n${points.map((p) => `- ${p}`).join("\n")}`;
const d = (en: Text, ar: Text): Localized => ({ en: text("en", en), ar: text("ar", ar) });

export const descriptions: Readonly<Record<string, Localized>> = {
  "GPU-ASUS-DUAL-RTX4060-O8G": d(
    [
      "A compact card for smooth 1080p gaming. At 227 mm it fits most cases, and with 115 W it is easy on the power supply and on the electricity bill.",
      "GeForce RTX 4060 with 8 GB of GDDR6 memory",
      "Ray tracing and DLSS 3 with frame generation",
      "Two fans in a 2.5-slot design",
      "Needs one 8-pin power cable and a 550 W power supply",
    ],
    [
      "كارت صغير الحجم للعب بسلاسة على دقة 1080p. طوله 227 مم فيناسب معظم الكيسات، واستهلاكه 115 واط فقط فلا يرهق مزود الطاقة ولا فاتورة الكهرباء.",
      "كارت GeForce RTX 4060 بذاكرة 8 جيجا من نوع GDDR6",
      "تتبّع الأشعة وتقنية DLSS 3 مع توليد الإطارات",
      "مروحتان في تصميم بعرض 2.5 فتحة",
      "يحتاج كابل طاقة واحدًا 8-pin ومزود طاقة 550 واط",
    ],
  ),
  "GPU-MSI-RTX5060-VENTUS2X-8G": d(
    [
      "The newer generation for 1080p, with faster GDDR7 memory in a card that is only two slots wide. A good match for a compact gaming PC.",
      "GeForce RTX 5060 with 8 GB of GDDR7 memory",
      "Ray tracing and DLSS 4 with multi frame generation",
      "Two fans, two slots, 247 mm long",
      "Needs one 8-pin power cable and a 550 W power supply",
    ],
    [
      "الجيل الأحدث للعب على دقة 1080p، بذاكرة GDDR7 أسرع في كارت بعرض فتحتين فقط. مناسب لجهاز ألعاب صغير الحجم.",
      "كارت GeForce RTX 5060 بذاكرة 8 جيجا من نوع GDDR7",
      "تتبّع الأشعة وتقنية DLSS 4 مع توليد إطارات متعددة",
      "مروحتان، بعرض فتحتين وطول 247 مم",
      "يحتاج كابل طاقة واحدًا 8-pin ومزود طاقة 550 واط",
    ],
  ),
  "GPU-ASUS-PRIME-RTX5070-O12G": d(
    [
      "Made for 1440p at high settings. Three fans keep it cool, and at 2.5 slots it still leaves room for the rest of the build.",
      "GeForce RTX 5070 with 12 GB of GDDR7 memory",
      "Ray tracing and DLSS 4 with multi frame generation",
      "Three fans, 304 mm long: check the length your case allows",
      "Needs a 12V-2x6 power cable and a 650 W power supply",
    ],
    [
      "مصمم للعب على دقة 1440p بإعدادات عالية. ثلاث مراوح تحافظ على برودته، وعرضه 2.5 فتحة يترك مساحة لباقي القطع.",
      "كارت GeForce RTX 5070 بذاكرة 12 جيجا من نوع GDDR7",
      "تتبّع الأشعة وتقنية DLSS 4 مع توليد إطارات متعددة",
      "ثلاث مراوح وطول 304 مم: تأكد من الطول الذي تسمح به الكيسة",
      "يحتاج كابل طاقة 12V-2x6 ومزود طاقة 650 واط",
    ],
  ),
  "GPU-MSI-RTX5070TI-GAMINGTRIO-16G": d(
    [
      "For high frame rates at 1440p and comfortable 4K gaming. The large three-fan cooler gives the chip plenty of room to stay cool and quiet.",
      "GeForce RTX 5070 Ti with 16 GB of GDDR7 memory",
      "Ray tracing and DLSS 4 with multi frame generation",
      "Three slots wide and 338 mm long: measure your case first",
      "Needs a 12V-2x6 power cable and a 750 W power supply",
    ],
    [
      "لمعدلات إطارات عالية على دقة 1440p ولعب مريح على 4K. مبرد كبير بثلاث مراوح يمنح المعالج الرسومي مساحة كافية ليبقى باردًا وهادئًا.",
      "كارت GeForce RTX 5070 Ti بذاكرة 16 جيجا من نوع GDDR7",
      "تتبّع الأشعة وتقنية DLSS 4 مع توليد إطارات متعددة",
      "بعرض ثلاث فتحات وطول 338 مم: قِس الكيسة أولًا",
      "يحتاج كابل طاقة 12V-2x6 ومزود طاقة 750 واط",
    ],
  ),
  "GPU-GIGABYTE-RX7600-GAMING-OC-8G": d(
    [
      "A value card for 1080p gaming on the AMD side. Three fans on a two-slot card keep it calm even in long sessions.",
      "Radeon RX 7600 with 8 GB of GDDR6 memory",
      "Works with AMD FSR upscaling",
      "Three fans, two slots, 282 mm long",
      "Needs one 8-pin power cable and a 550 W power supply",
    ],
    [
      "كارت بقيمة ممتازة للعب على دقة 1080p من AMD. ثلاث مراوح في كارت بعرض فتحتين تحافظ على هدوئه حتى في جلسات اللعب الطويلة.",
      "كارت Radeon RX 7600 بذاكرة 8 جيجا من نوع GDDR6",
      "يدعم تقنية AMD FSR لرفع الدقة",
      "ثلاث مراوح، بعرض فتحتين وطول 282 مم",
      "يحتاج كابل طاقة واحدًا 8-pin ومزود طاقة 550 واط",
    ],
  ),
  "GPU-GIGABYTE-RX9070XT-GAMING-OC-16G": d(
    [
      "Strong 1440p and 4K performance with memory to spare. It uses two regular 8-pin cables, so most good power supplies work without an adapter.",
      "Radeon RX 9070 XT with 16 GB of GDDR6 memory",
      "Improved ray tracing and FSR 4 upscaling",
      "Three slots wide and 340 mm long: measure your case first",
      "Needs two 8-pin power cables and a 750 W power supply",
    ],
    [
      "أداء قوي على دقتي 1440p و4K مع ذاكرة وفيرة. يعمل بكابلين 8-pin عاديين، فيناسب معظم مزودات الطاقة الجيدة بدون محوّل.",
      "كارت Radeon RX 9070 XT بذاكرة 16 جيجا من نوع GDDR6",
      "أداء أفضل في تتبّع الأشعة وتقنية FSR 4 لرفع الدقة",
      "بعرض ثلاث فتحات وطول 340 مم: قِس الكيسة أولًا",
      "يحتاج كابلين 8-pin ومزود طاقة 750 واط",
    ],
  ),
  "MB-GIGABYTE-B550M-DS3H": d(
    [
      "An affordable base for a Ryzen build on AM4. It takes inexpensive DDR4 memory and still has four slots for a later upgrade.",
      "Socket AM4 with the B550 chipset",
      "Four DDR4 slots, up to 128 GB",
      "Two M.2 slots and four SATA ports",
      "Micro-ATX. No built-in Wi-Fi: use a cable or add a card",
    ],
    [
      "أساس اقتصادي لتجميعة Ryzen على مقبس AM4. تستخدم ذاكرة DDR4 منخفضة التكلفة، وبها أربع فتحات للترقية لاحقًا.",
      "مقبس AM4 بشريحة B550",
      "أربع فتحات DDR4 حتى 128 جيجا",
      "فتحتا M.2 وأربعة منافذ SATA",
      "مقاس Micro-ATX. بدون واي فاي مدمج: استخدم كابلًا أو أضف كارت",
    ],
  ),
  "MB-MSI-PRO-B650M-A-WIFI": d(
    [
      "A sensible AM5 board in a compact size. You get DDR5, built-in Wi-Fi and a platform made for processor upgrades later on.",
      "Socket AM5 with the B650 chipset",
      "Four DDR5 slots, up to 192 GB",
      "Two M.2 slots and four SATA ports",
      "Micro-ATX with built-in Wi-Fi",
    ],
    [
      "لوحة AM5 عملية بحجم صغير. تحصل على ذاكرة DDR5 وواي فاي مدمج ومنصة تسمح بترقية المعالج لاحقًا.",
      "مقبس AM5 بشريحة B650",
      "أربع فتحات DDR5 حتى 192 جيجا",
      "فتحتا M.2 وأربعة منافذ SATA",
      "مقاس Micro-ATX مع واي فاي مدمج",
    ],
  ),
  "MB-MSI-MAG-B650-TOMAHAWK-WIFI": d(
    [
      "A full-size AM5 board that can carry the faster Ryzen processors. Large heatsinks keep the power stages cool, and six SATA ports leave room for many drives.",
      "Socket AM5 with the B650 chipset",
      "Four DDR5 slots, up to 192 GB",
      "Two M.2 slots and six SATA ports",
      "ATX with built-in Wi-Fi",
    ],
    [
      "لوحة AM5 كاملة الحجم تتحمل معالجات Ryzen الأسرع. مشتتات كبيرة تبرّد دوائر الطاقة، وستة منافذ SATA تتسع لأقراص كثيرة.",
      "مقبس AM5 بشريحة B650",
      "أربع فتحات DDR5 حتى 192 جيجا",
      "فتحتا M.2 وستة منافذ SATA",
      "مقاس ATX مع واي فاي مدمج",
    ],
  ),
  "MB-ASUS-TUF-B650-PLUS-WIFI": d(
    [
      "A sturdy AM5 board for a gaming PC that should last. The layout is roomy, the heatsinks are generous and Wi-Fi is already on board.",
      "Socket AM5 with the B650 chipset",
      "Four DDR5 slots, up to 192 GB",
      "Two M.2 slots and four SATA ports",
      "ATX with built-in Wi-Fi",
    ],
    [
      "لوحة AM5 متينة لجهاز ألعاب يدوم طويلًا. تصميمها واسع ومشتتاتها كبيرة، والواي فاي مدمج فيها.",
      "مقبس AM5 بشريحة B650",
      "أربع فتحات DDR5 حتى 192 جيجا",
      "فتحتا M.2 وأربعة منافذ SATA",
      "مقاس ATX مع واي فاي مدمج",
    ],
  ),
  "MB-MSI-PRO-B760M-A-WIFI-DDR4": d(
    [
      "The way to a modern Intel build with DDR4 memory, new or from your old PC. Compact, with Wi-Fi built in.",
      "Socket LGA1700 with the B760 chipset",
      "Four DDR4 slots, up to 128 GB",
      "Two M.2 slots and four SATA ports",
      "Micro-ATX with built-in Wi-Fi",
    ],
    [
      "طريقك إلى تجميعة Intel حديثة بذاكرة DDR4، جديدة أو من جهازك القديم. صغيرة الحجم مع واي فاي مدمج.",
      "مقبس LGA1700 بشريحة B760",
      "أربع فتحات DDR4 حتى 128 جيجا",
      "فتحتا M.2 وأربعة منافذ SATA",
      "مقاس Micro-ATX مع واي فاي مدمج",
    ],
  ),
  "MB-ASUS-TUF-B760-PLUS-WIFI-D4": d(
    [
      "A full-size Intel board that keeps memory costs down with DDR4. Solid cooling and a spacious layout make it easy to build with.",
      "Socket LGA1700 with the B760 chipset",
      "Four DDR4 slots, up to 128 GB",
      "Two M.2 slots and four SATA ports",
      "ATX with built-in Wi-Fi",
    ],
    [
      "لوحة Intel كاملة الحجم تقلل تكلفة الذاكرة باستخدام DDR4. تبريد جيد وتصميم واسع يسهّلان التجميع.",
      "مقبس LGA1700 بشريحة B760",
      "أربع فتحات DDR4 حتى 128 جيجا",
      "فتحتا M.2 وأربعة منافذ SATA",
      "مقاس ATX مع واي فاي مدمج",
    ],
  ),
  "MB-GIGABYTE-Z790-AORUS-ELITE-AX": d(
    [
      "The board for an unlocked Intel processor. The Z790 chipset allows overclocking, and three M.2 slots leave room for fast storage.",
      "Socket LGA1700 with the Z790 chipset",
      "Four DDR5 slots, up to 192 GB",
      "Three M.2 slots and six SATA ports",
      "ATX with built-in Wi-Fi",
    ],
    [
      "لوحة لمعالجات Intel المفتوحة. شريحة Z790 تتيح كسر السرعة، وثلاث فتحات M.2 تتسع لأقراص تخزين سريعة.",
      "مقبس LGA1700 بشريحة Z790",
      "أربع فتحات DDR5 حتى 192 جيجا",
      "ثلاث فتحات M.2 وستة منافذ SATA",
      "مقاس ATX مع واي فاي مدمج",
    ],
  ),
  "RAM-KINGSTON-FURY-D5-32G-6000": d(
    [
      "32 GB at 6000 MT/s is a comfortable amount for gaming and creative work, at a speed that suits current Ryzen and Intel processors.",
      "Two modules of 16 GB, for dual channel",
      "6000 MT/s at CL40",
      "One-click speed profile (XMP 3.0)",
      "Low heatsink without lighting, fits under large coolers",
    ],
    [
      "سعة 32 جيجا بسرعة 6000 MT/s كافية ومريحة للألعاب وأعمال التصميم، وبسرعة تناسب معالجات Ryzen وIntel الحالية.",
      "قطعتان بسعة 16 جيجا للعمل بقناتين",
      "سرعة 6000 MT/s بتوقيت CL40",
      "تفعيل السرعة بضغطة واحدة (XMP 3.0)",
      "مشتت منخفض بدون إضاءة يناسب المبردات الكبيرة",
    ],
  ),
  "RAM-KINGSTON-FURY-D5-16G-5600": d(
    [
      "A good start for a DDR5 build on a budget. Two modules run in dual channel, and more can be added later if your board has free slots.",
      "Two modules of 8 GB, for dual channel",
      "5600 MT/s at CL40",
      "One-click speed profile (XMP 3.0)",
      "Low heatsink without lighting, fits under large coolers",
    ],
    [
      "بداية جيدة لتجميعة DDR5 بميزانية محدودة. قطعتان تعملان بقناتين، ويمكن إضافة المزيد لاحقًا إذا كانت باللوحة فتحات فارغة.",
      "قطعتان بسعة 8 جيجا للعمل بقناتين",
      "سرعة 5600 MT/s بتوقيت CL40",
      "تفعيل السرعة بضغطة واحدة (XMP 3.0)",
      "مشتت منخفض بدون إضاءة يناسب المبردات الكبيرة",
    ],
  ),
  "RAM-KINGSTON-RENEGADE-D5-32G-6400": d(
    [
      "Fast memory with tight timings for people who want the most from their processor. CL32 at 6400 MT/s means less waiting on every request.",
      "Two modules of 16 GB, for dual channel",
      "6400 MT/s at CL32",
      "One-click speed profile (XMP 3.0)",
      "Aluminium heatsink in silver and black, without lighting",
    ],
    [
      "ذاكرة سريعة بتوقيتات منخفضة لمن يريد أقصى أداء من المعالج. توقيت CL32 مع سرعة 6400 MT/s يعني انتظارًا أقل في كل طلب.",
      "قطعتان بسعة 16 جيجا للعمل بقناتين",
      "سرعة 6400 MT/s بتوقيت CL32",
      "تفعيل السرعة بضغطة واحدة (XMP 3.0)",
      "مشتت ألومنيوم بالفضي والأسود بدون إضاءة",
    ],
  ),
  "RAM-KINGSTON-FURY-D4-16G-3200": d(
    [
      "Reliable DDR4 for an AM4 or DDR4 Intel board, and a simple upgrade for an older PC that runs out of memory.",
      "Two modules of 8 GB, for dual channel",
      "3200 MT/s at CL16",
      "One-click speed profile (XMP 2.0)",
      "Low heatsink without lighting, fits under large coolers",
    ],
    [
      "ذاكرة DDR4 موثوقة للوحات AM4 أو لوحات Intel بذاكرة DDR4، وترقية سهلة لجهاز قديم تنفد ذاكرته.",
      "قطعتان بسعة 8 جيجا للعمل بقناتين",
      "سرعة 3200 MT/s بتوقيت CL16",
      "تفعيل السرعة بضغطة واحدة (XMP 2.0)",
      "مشتت منخفض بدون إضاءة يناسب المبردات الكبيرة",
    ],
  ),
  "SSD-SAMSUNG-990EVO-1TB": d(
    [
      "A quick everyday drive for Windows, programs and games. It installs directly on the motherboard, with no cables.",
      "1 TB in the M.2 2280 format",
      "Reads up to 5,000 MB/s and writes up to 4,200 MB/s",
      "Rated for 600 TB written",
      "60 months warranty",
    ],
    [
      "قرص سريع للاستخدام اليومي: ويندوز والبرامج والألعاب. يُركّب مباشرة على اللوحة الأم بدون كابلات.",
      "سعة 1 تيرا بمقاس M.2 2280",
      "قراءة حتى 5,000 ميجابايت/ث وكتابة حتى 4,200 ميجابايت/ث",
      "عمر كتابة 600 تيرابايت",
      "ضمان 60 شهرًا",
    ],
  ),
  "SSD-SAMSUNG-990PRO-2TB": d(
    [
      "One of the fastest PCIe 4.0 drives, with room for a large game library and heavy projects. A strong choice for video editing and big files.",
      "2 TB in the M.2 2280 format",
      "Reads up to 7,450 MB/s and writes up to 6,900 MB/s",
      "Rated for 1,200 TB written",
      "60 months warranty",
    ],
    [
      "من أسرع أقراص PCIe 4.0، بمساحة تتسع لمكتبة ألعاب كبيرة ومشاريع ثقيلة. اختيار قوي للمونتاج والملفات الضخمة.",
      "سعة 2 تيرا بمقاس M.2 2280",
      "قراءة حتى 7,450 ميجابايت/ث وكتابة حتى 6,900 ميجابايت/ث",
      "عمر كتابة 1,200 تيرابايت",
      "ضمان 60 شهرًا",
    ],
  ),
  "SSD-KINGSTON-NV3-1TB": d(
    [
      "PCIe 4.0 speed at a friendly price. An easy step up from a hard drive or a SATA SSD: the PC starts faster and games load sooner.",
      "1 TB in the M.2 2280 format",
      "Reads up to 6,000 MB/s and writes up to 4,000 MB/s",
      "Rated for 320 TB written",
      "36 months warranty",
    ],
    [
      "سرعة PCIe 4.0 بسعر مناسب. نقلة سهلة من القرص الصلب أو SATA SSD: يبدأ الجهاز أسرع وتُحمَّل الألعاب في وقت أقل.",
      "سعة 1 تيرا بمقاس M.2 2280",
      "قراءة حتى 6,000 ميجابايت/ث وكتابة حتى 4,000 ميجابايت/ث",
      "عمر كتابة 320 تيرابايت",
      "ضمان 36 شهرًا",
    ],
  ),
  "SSD-SAMSUNG-870EVO-1TB": d(
    [
      "The simplest way to make an older laptop or desktop feel new. It fits wherever a 2.5-inch drive fits and uses a normal SATA cable.",
      "1 TB in the 2.5-inch format",
      "Reads up to 560 MB/s and writes up to 530 MB/s",
      "Rated for 600 TB written",
      "60 months warranty",
    ],
    [
      "أبسط طريقة لإعادة النشاط إلى لابتوب أو كمبيوتر قديم. يناسب أي مكان لقرص 2.5 بوصة ويعمل بكابل SATA عادي.",
      "سعة 1 تيرا بمقاس 2.5 بوصة",
      "قراءة حتى 560 ميجابايت/ث وكتابة حتى 530 ميجابايت/ث",
      "عمر كتابة 600 تيرابايت",
      "ضمان 60 شهرًا",
    ],
  ),
  "PSU-MSI-MAG-A850GL-PCIE5": d(
    [
      "Enough power for a strong gaming PC, with the new cable for current graphics cards in the box. You plug in only the cables you need.",
      "850 W with 80+ Gold efficiency",
      "Native 12V-2x6 cable for recent graphics cards",
      "Fully modular cables",
      "120 months warranty",
    ],
    [
      "طاقة كافية لجهاز ألعاب قوي، مع الكابل الجديد لكروت الشاشة الحديثة داخل العلبة. توصّل الكابلات التي تحتاجها فقط.",
      "قدرة 850 واط بكفاءة 80+ Gold",
      "كابل 12V-2x6 أصلي لكروت الشاشة الحديثة",
      "كابلات قابلة للفصل بالكامل",
      "ضمان 120 شهرًا",
    ],
  ),
  "PSU-MSI-MPG-A1000G-PCIE5": d(
    [
      "Headroom for the largest graphics cards and for upgrades to come. A supply that is not pushed to its limit also runs quieter.",
      "1000 W with 80+ Gold efficiency",
      "Native 12V-2x6 cable for recent graphics cards",
      "Fully modular cables",
      "120 months warranty",
    ],
    [
      "قدرة احتياطية لأكبر كروت الشاشة وللترقيات القادمة. المزود الذي لا يعمل عند أقصى قدرته يكون أهدأ أيضًا.",
      "قدرة 1000 واط بكفاءة 80+ Gold",
      "كابل 12V-2x6 أصلي لكروت الشاشة الحديثة",
      "كابلات قابلة للفصل بالكامل",
      "ضمان 120 شهرًا",
    ],
  ),
  "LAP-ASUS-TUF-A15-FA507NV": d(
    [
      "A gaming laptop with a full RTX 4060 and a fast 144 Hz screen, in a body built to travel. Ready for current games at 1080p.",
      "AMD Ryzen 7 7735HS processor",
      "NVIDIA GeForce RTX 4060 with 8 GB",
      '15.6" Full HD IPS screen at 144 Hz',
      "16 GB of memory and a 512 GB SSD",
      "48 Wh battery: bring the charger for long sessions",
    ],
    [
      "لابتوب ألعاب بكارت RTX 4060 وشاشة سريعة 144 هرتز، بهيكل متين يتحمل التنقل. جاهز للألعاب الحديثة على دقة 1080p.",
      "معالج AMD Ryzen 7 7735HS",
      "كارت NVIDIA GeForce RTX 4060 بذاكرة 8 جيجا",
      "شاشة 15.6 بوصة Full HD بلوحة IPS وتردد 144 هرتز",
      "ذاكرة 16 جيجا وقرص SSD بسعة 512 جيجا",
      "بطارية 48 واط ساعة: خذ الشاحن معك في الجلسات الطويلة",
    ],
  ),
  "LAP-ASUS-ZENBOOK-14-OLED-UX3405MA": d(
    [
      "A slim laptop with a beautiful screen. OLED shows true black and rich color, and the 75 Wh battery is made for a day away from the desk.",
      "Intel Core Ultra 7 155H processor",
      '14" OLED screen, 2880 x 1800 at 120 Hz',
      "16 GB of memory and a 1 TB SSD",
      "75 Wh battery",
    ],
    [
      "لابتوب نحيف بشاشة رائعة. لوحة OLED تعرض أسود حقيقيًا وألوانًا غنية، وبطارية 75 واط ساعة مناسبة ليوم بعيد عن المكتب.",
      "معالج Intel Core Ultra 7 155H",
      "شاشة OLED مقاس 14 بوصة بدقة 2880 × 1800 وتردد 120 هرتز",
      "ذاكرة 16 جيجا وقرص SSD بسعة 1 تيرا",
      "بطارية 75 واط ساعة",
    ],
  ),
  "LAP-LENOVO-THINKPAD-E14-G5": d(
    [
      "A work laptop that gets the basics right: a comfortable keyboard, a matte 14-inch screen and enough memory for many open windows.",
      "Intel Core i5-1335U processor",
      '14" Full HD IPS screen at 60 Hz',
      "16 GB of memory and a 512 GB SSD",
      "57 Wh battery",
    ],
    [
      "لابتوب عمل يتقن الأساسيات: لوحة مفاتيح مريحة وشاشة 14 بوصة غير لامعة وذاكرة تكفي لنوافذ كثيرة مفتوحة.",
      "معالج Intel Core i5-1335U",
      "شاشة 14 بوصة Full HD بلوحة IPS وتردد 60 هرتز",
      "ذاكرة 16 جيجا وقرص SSD بسعة 512 جيجا",
      "بطارية 57 واط ساعة",
    ],
  ),
  "MON-LG-27GP850-B": d(
    [
      "Fast and colorful at the same time. The Nano IPS panel shows vivid color, and 165 Hz keeps quick games clear and responsive.",
      '27" at 2560 x 1440',
      "165 Hz with a 1 ms response time",
      "FreeSync Premium and G-SYNC Compatible",
      "Flat IPS panel with wide viewing angles",
    ],
    [
      "سريعة وغنية بالألوان في الوقت نفسه. لوحة Nano IPS تعرض ألوانًا زاهية، وتردد 165 هرتز يبقي الألعاب السريعة واضحة ومتجاوبة.",
      "مقاس 27 بوصة بدقة 2560 × 1440",
      "تردد 165 هرتز وزمن استجابة 1 مللي ثانية",
      "تدعم FreeSync Premium ومتوافقة مع G-SYNC",
      "لوحة IPS مسطحة بزوايا رؤية واسعة",
    ],
  ),
  "MON-GIGABYTE-M27Q": d(
    [
      "A sharp 1440p screen for gaming that is just as good at work during the day. 170 Hz makes every movement look smooth.",
      '27" at 2560 x 1440',
      "170 Hz with a 0.5 ms response time",
      "FreeSync Premium against torn frames",
      "Flat IPS panel with wide viewing angles",
    ],
    [
      "شاشة 1440p واضحة للألعاب ومناسبة للعمل خلال اليوم أيضًا. تردد 170 هرتز يجعل كل حركة سلسة.",
      "مقاس 27 بوصة بدقة 2560 × 1440",
      "تردد 170 هرتز وزمن استجابة 0.5 مللي ثانية",
      "تقنية FreeSync Premium لمنع تقطّع الصورة",
      "لوحة IPS مسطحة بزوايا رؤية واسعة",
    ],
  ),
  "MON-SAMSUNG-ODYSSEY-G5-34": d(
    [
      "An ultrawide, curved screen that fills your view. Games feel closer, and at work two full windows fit side by side.",
      '34" ultrawide at 3440 x 1440',
      "165 Hz with a 1 ms response time",
      "Curved VA panel with deep contrast",
      "FreeSync Premium against torn frames",
    ],
    [
      "شاشة عريضة منحنية تملأ مجال رؤيتك. تشعر بأنك داخل اللعبة، وفي العمل تتسع لنافذتين كاملتين جنبًا إلى جنب.",
      "مقاس 34 بوصة عريضة بدقة 3440 × 1440",
      "تردد 165 هرتز وزمن استجابة 1 مللي ثانية",
      "لوحة VA منحنية بتباين عميق",
      "تقنية FreeSync Premium لمنع تقطّع الصورة",
    ],
  ),
  "MON-LG-24MR400-B": d(
    [
      "An honest screen for home, study and office. 100 Hz makes scrolling noticeably smoother than on a basic 60 Hz monitor.",
      '24" at 1920 x 1080',
      "100 Hz with a 5 ms response time",
      "IPS panel with wide viewing angles",
      "FreeSync against torn frames",
    ],
    [
      "شاشة عملية للمنزل والدراسة والمكتب. تردد 100 هرتز يجعل التصفح أكثر سلاسة بوضوح من شاشات 60 هرتز العادية.",
      "مقاس 24 بوصة بدقة 1920 × 1080",
      "تردد 100 هرتز وزمن استجابة 5 مللي ثانية",
      "لوحة IPS بزوايا رؤية واسعة",
      "تقنية FreeSync لمنع تقطّع الصورة",
    ],
  ),
  "MON-LG-27UP850N-W": d(
    [
      "Sharp 4K for text, photos and design. One USB-C cable carries the picture from your laptop, which keeps the desk tidy.",
      '27" at 3840 x 2160',
      "USB-C input for laptops",
      "IPS panel with wide viewing angles",
      "60 Hz, with FreeSync",
    ],
    [
      "دقة 4K واضحة للنصوص والصور والتصميم. كابل USB-C واحد ينقل الصورة من اللابتوب فيبقى المكتب مرتبًا.",
      "مقاس 27 بوصة بدقة 3840 × 2160",
      "مدخل USB-C للابتوب",
      "لوحة IPS بزوايا رؤية واسعة",
      "تردد 60 هرتز مع FreeSync",
    ],
  ),
  "HS-HYPERX-CLOUD-II": d(
    [
      "A classic among gaming headsets, known for its comfort. Soft pads and an aluminium frame make long evenings easy, and the microphone comes off when you only listen.",
      "53 mm drivers",
      "Detachable microphone",
      "3.5 mm plug, or USB through the sound card in the box",
      "24 months warranty",
    ],
    [
      "من السماعات الكلاسيكية للألعاب والمعروفة براحتها. وسائد ناعمة وهيكل ألومنيوم يناسبان الجلسات الطويلة، والميكروفون يُفصل عندما تكتفي بالاستماع.",
      "سماعات داخلية 53 مم",
      "ميكروفون قابل للفصل",
      "وصلة 3.5 مم، أو USB عبر كارت الصوت المرفق",
      "ضمان 24 شهرًا",
    ],
  ),
  "NET-TPLINK-ARCHER-AX55": d(
    [
      "Wi-Fi 6 for a busy home. It handles phones, laptops and TVs at the same time without slowing everyone down.",
      "Wi-Fi 6 (AX3000) on two bands",
      "Up to 3,000 Mbps in total",
      "Four LAN ports for wired devices",
      "Four antennas for wide coverage",
    ],
    [
      "واي فاي 6 لمنزل مليء بالأجهزة. يخدم الهواتف واللابتوب والتلفزيونات في الوقت نفسه بدون إبطاء الجميع.",
      "واي فاي 6 (AX3000) على نطاقين",
      "سرعة إجمالية حتى 3,000 ميجابت/ث",
      "أربعة منافذ LAN للأجهزة السلكية",
      "أربعة هوائيات لتغطية واسعة",
    ],
  ),
  "NET-TPLINK-ARCHER-TX20E": d(
    [
      "Adds Wi-Fi 6 and Bluetooth to a desktop PC without either. The two antennas stand outside the case, where reception is better.",
      "Wi-Fi 6 (AX1800), up to 1,800 Mbps in total",
      "Bluetooth for headphones and controllers",
      "Fits a free PCIe slot",
      "Two external antennas",
    ],
    [
      "يضيف واي فاي 6 وبلوتوث إلى كمبيوتر مكتبي لا يحتوي عليهما. الهوائيان خارج الكيسة حيث يكون الاستقبال أفضل.",
      "واي فاي 6 (AX1800) بسرعة إجمالية حتى 1,800 ميجابت/ث",
      "بلوتوث للسماعات وأذرع التحكم",
      "يُركّب في فتحة PCIe فارغة",
      "هوائيان خارجيان",
    ],
  ),
  "NET-TPLINK-TL-SG108": d(
    [
      "Turns one network socket into more. Plug it in and it works: no setup, no fan, no noise.",
      "Eight Gigabit ports",
      "No settings needed",
      "Fanless metal case",
      "36 months warranty",
    ],
    [
      "يحوّل منفذ الشبكة الواحد إلى عدة منافذ. وصّله ويعمل فورًا: بدون إعداد وبدون مروحة أو ضوضاء.",
      "ثمانية منافذ جيجابت",
      "لا يحتاج إلى أي إعدادات",
      "هيكل معدني بدون مروحة",
      "ضمان 36 شهرًا",
    ],
  ),
  "MIC-HYPERX-QUADCAST-S": d(
    [
      "A USB microphone that has everything for streaming, podcasts and calls in one piece. Plug it in, pick a pickup pattern and start talking.",
      "Four pickup patterns: stereo, omnidirectional, cardioid and bidirectional",
      "Tap the top to mute, and the light shows it",
      "Shock mount and pop filter built in",
      "RGB lighting you can change",
    ],
    [
      "ميكروفون USB يجمع كل ما تحتاجه للبث والبودكاست والمكالمات في قطعة واحدة. وصّله واختر نمط الالتقاط وابدأ الكلام.",
      "أربعة أنماط التقاط: ستيريو، وفي كل الاتجاهات، وأمامي، وثنائي الاتجاه",
      "المس أعلاه لكتم الصوت، والإضاءة توضح ذلك",
      "حامل مانع للاهتزاز وفلتر للأنفاس مدمجان",
      "إضاءة RGB قابلة للتغيير",
    ],
  ),
};
