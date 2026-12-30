import type { SpecDef } from "@/domain/specs";
import type { Localized, SeedBrand, SeedCategory } from "../types";

/**
 * Sample gift cards (ADR 0059): one product per brand, region and amount. PRICES ARE ILLUSTRATIVE, and which amounts exist in a
 * region changes: check both before selling. How a card is redeemed follows the official help pages (docs/SEEDING.md).
 */
const t = (en: string, ar: string): Localized => ({ en, ar });

export const giftCategories: readonly SeedCategory[] = [
  {
    path: "gift-cards",
    name: t("Gift Cards", "بطاقات الهدايا"),
    description: t(
      "Game and store credit by code. Pick the region of your account; the code appears in your order after payment.",
      "رصيد للألعاب والمتاجر على شكل كود. اختر منطقة حسابك، ويظهر الكود في طلبك بعد الدفع.",
    ),
  },
  { path: "gift-cards/valorant", name: t("Valorant", "Valorant") },
  { path: "gift-cards/league-of-legends", name: t("League of Legends", "League of Legends") },
  { path: "gift-cards/riot-games", name: t("Riot Games", "Riot Games") },
  { path: "gift-cards/steam", name: t("Steam", "Steam") },
  { path: "gift-cards/roblox", name: t("Roblox", "Roblox") },
  { path: "gift-cards/playstation", name: t("PlayStation", "PlayStation") },
];

export const giftBrands: readonly SeedBrand[] = [
  { slug: "valorant", name: "Valorant", website: "https://playvalorant.com" },
  {
    slug: "league-of-legends",
    name: "League of Legends",
    website: "https://www.leagueoflegends.com",
  },
  { slug: "riot-games", name: "Riot Games", website: "https://www.riotgames.com" },
  { slug: "steam", name: "Steam", website: "https://store.steampowered.com" },
  { slug: "roblox", name: "Roblox", website: "https://www.roblox.com" },
  { slug: "playstation", name: "PlayStation", website: "https://www.playstation.com" },
];

/** Every region staff can choose, also those without a sample card. */
export const REGIONS = [
  ["global", "Global", "عالمي"],
  ["us", "United States", "الولايات المتحدة"],
  ["europe", "Europe", "أوروبا"],
  ["uk", "United Kingdom", "المملكة المتحدة"],
  ["turkey", "Turkey", "تركيا"],
  ["mena", "Middle East and North Africa", "الشرق الأوسط وشمال أفريقيا"],
  ["egypt", "Egypt", "مصر"],
  ["saudi-arabia", "Saudi Arabia", "السعودية"],
  ["uae", "United Arab Emirates", "الإمارات"],
  ["kuwait", "Kuwait", "الكويت"],
  ["qatar", "Qatar", "قطر"],
  ["bahrain", "Bahrain", "البحرين"],
  ["oman", "Oman", "عُمان"],
  ["germany", "Germany", "ألمانيا"],
  ["france", "France", "فرنسا"],
  ["spain", "Spain", "إسبانيا"],
  ["italy", "Italy", "إيطاليا"],
  ["poland", "Poland", "بولندا"],
  ["canada", "Canada", "كندا"],
  ["brazil", "Brazil", "البرازيل"],
  ["mexico", "Mexico", "المكسيك"],
  ["india", "India", "الهند"],
  ["japan", "Japan", "اليابان"],
  ["south-korea", "South Korea", "كوريا الجنوبية"],
  ["southeast-asia", "Southeast Asia", "جنوب شرق آسيا"],
  ["australia", "Australia", "أستراليا"],
] as const;

const CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "TRY",
  "AED",
  "SAR",
  "EGP",
  "KWD",
  "QAR",
  "CAD",
  "AUD",
  "BRL",
  "INR",
  "JPY",
  "KRW",
  "PLN",
] as const;
const POINTS = [
  ["VP", "Valorant Points"],
  ["RP", "Riot Points"],
  ["Robux", "Robux"],
] as const;

/** `region`, `amount` and `currency` make the choices on the product page (src/domain/gift-variants.ts). */
export const giftSpecs: readonly SpecDef[] = [
  {
    key: "region",
    type: "ENUM",
    labelEn: "Region",
    labelAr: "المنطقة",
    required: true,
    filterable: true,
    facet: "CHECKBOX",
    options: REGIONS.map(([value, labelEn, labelAr]) => ({ value, labelEn, labelAr })),
  },
  {
    key: "amount",
    type: "NUMBER",
    labelEn: "Amount",
    labelAr: "القيمة",
    required: true,
    filterable: true,
    facet: "RANGE",
    minValue: 0.01,
    maxValue: 1_000_000,
  },
  {
    key: "currency",
    type: "ENUM",
    labelEn: "Currency of the card",
    labelAr: "عملة البطاقة",
    required: true,
    filterable: true,
    facet: "CHECKBOX",
    options: [
      ...CURRENCIES.map((c) => ({ value: c, labelEn: c, labelAr: c })),
      ...POINTS.map(([value, label]) => ({ value, labelEn: label, labelAr: label })),
    ],
  },
  {
    key: "works_for",
    type: "STRING_LIST",
    labelEn: "Works for",
    labelAr: "يعمل مع",
    required: false,
    filterable: false,
    facet: "NONE",
  },
];

type Region = (typeof REGIONS)[number][0];
type Currency = (typeof CURRENCIES)[number];
export type GiftFamily = {
  /** Brand slug and the last part of the category. */
  brand: string;
  /** Start of the SKU. */
  code: string;
  worksFor: readonly string[];
  short: Localized;
  /** What to know, and how to redeem. */
  about: Localized;
  cards: readonly (readonly [Region, Currency, readonly number[]])[];
};

const riotRedeem = {
  en: `# How to redeem
- Sign in at shop.riotgames.com/redeem with your Riot account.
- Enter the code and confirm.
- Or open the store in the game and choose “Prepaid Cards & Codes”.`,
  ar: `# طريقة الاستخدام
- سجّل الدخول بحساب Riot على shop.riotgames.com/redeem.
- أدخل الكود وأكّد.
- أو افتح المتجر داخل اللعبة واختر «Prepaid Cards & Codes».`,
};

export const giftFamilies: readonly GiftFamily[] = [
  {
    brand: "valorant",
    code: "VAL",
    worksFor: ["Valorant"],
    short: t(
      "Credit for Valorant Points, for skins, the Battle Pass and agents.",
      "رصيد لشراء نقاط Valorant للأزياء وBattle Pass والشخصيات.",
    ),
    about: t(
      `# Good to know
- For Valorant on PC only. It cannot be used in League of Legends or another game.
- The region of the card must be the region of your Riot account. A code of another region does not work.
- Each code works once.

${riotRedeem.en}`,
      `# معلومات مهمة
- للعبة Valorant على الكمبيوتر فقط، ولا يعمل في League of Legends أو أي لعبة أخرى.
- يجب أن تطابق منطقة البطاقة منطقة حساب Riot الخاص بك. لا يعمل كود منطقة أخرى.
- يعمل كل كود مرة واحدة.

${riotRedeem.ar}`,
    ),
    cards: [
      ["europe", "EUR", [10, 20, 50]],
      ["us", "USD", [10, 25, 50]],
    ],
  },
  {
    brand: "league-of-legends",
    code: "LOL",
    worksFor: ["League of Legends", "Teamfight Tactics"],
    short: t(
      "Credit for Riot Points, for champions, skins and passes in League of Legends.",
      "رصيد لشراء Riot Points للأبطال والأزياء والبطاقات الموسمية في League of Legends.",
    ),
    about: t(
      `# Good to know
- For League of Legends and Teamfight Tactics on PC. It cannot be used in Valorant.
- The region of the card must be the region of your Riot account. A code of another region does not work.
- Each code works once.

${riotRedeem.en}`,
      `# معلومات مهمة
- للعبتي League of Legends وTeamfight Tactics على الكمبيوتر، ولا يعمل في Valorant.
- يجب أن تطابق منطقة البطاقة منطقة حساب Riot الخاص بك. لا يعمل كود منطقة أخرى.
- يعمل كل كود مرة واحدة.

${riotRedeem.ar}`,
    ),
    cards: [
      ["europe", "EUR", [10, 20, 50]],
      ["us", "USD", [10, 25, 50]],
    ],
  },
  {
    brand: "riot-games",
    code: "RIOT",
    worksFor: ["Valorant", "League of Legends", "Teamfight Tactics"],
    short: t(
      "One card for the Riot game you choose: Valorant or League of Legends.",
      "بطاقة واحدة للعبة Riot التي تختارها: Valorant أو League of Legends.",
    ),
    about: t(
      `# Good to know
- You choose the game when you redeem: Valorant, League of Legends or Teamfight Tactics on PC.
- The whole amount goes to that one game. It cannot be split or moved later.
- The region of the card must be the region of your Riot account.

${riotRedeem.en}`,
      `# معلومات مهمة
- تختار اللعبة عند استخدام الكود: Valorant أو League of Legends أو Teamfight Tactics على الكمبيوتر.
- يذهب المبلغ كاملًا إلى هذه اللعبة، ولا يمكن تقسيمه أو نقله لاحقًا.
- يجب أن تطابق منطقة البطاقة منطقة حساب Riot الخاص بك.

${riotRedeem.ar}`,
    ),
    cards: [["europe", "EUR", [10, 25, 50]]],
  },
  {
    brand: "steam",
    code: "STEAM",
    worksFor: ["Steam Wallet"],
    short: t(
      "Money for your Steam Wallet, for games, DLC and items.",
      "رصيد لمحفظة Steam لشراء الألعاب والإضافات والعناصر.",
    ),
    about: t(
      `# Good to know
- The amount is added to your Steam Wallet and stays there until you spend it.
- Steam converts the card to the currency of your wallet when you redeem it. The rate is Steam’s.
- Choose the currency of your own wallet when you can, so nothing has to be converted.

# How to redeem
- Sign in at store.steampowered.com/account/redeemwalletcode.
- Enter the code and press Continue.`,
      `# معلومات مهمة
- يُضاف المبلغ إلى محفظة Steam ويبقى فيها حتى تنفقه.
- يحوّل Steam قيمة البطاقة إلى عملة محفظتك عند استخدامها، بسعر الصرف الخاص به.
- اختر عملة محفظتك إن أمكن، حتى لا يلزم أي تحويل.

# طريقة الاستخدام
- سجّل الدخول على store.steampowered.com/account/redeemwalletcode.
- أدخل الكود واضغط Continue.`,
    ),
    cards: [
      ["us", "USD", [10, 20, 50, 100]],
      ["europe", "EUR", [20, 50, 100]],
      ["uae", "AED", [50, 100]],
    ],
  },
  {
    brand: "roblox",
    code: "RBX",
    worksFor: ["Roblox"],
    short: t(
      "Credit for Robux or a subscription on your Roblox account.",
      "رصيد لشراء Robux أو اشتراك على حساب Roblox الخاص بك.",
    ),
    about: t(
      `# Good to know
- The number of Robux you get depends on the country of the card and on Roblox’s prices of the day. Roblox shows it before you confirm.
- Redeem on the website, not in the app: that is where Roblox adds the gift card bonus.
- Some cards only work in their own country. Choose the region of your account.

# How to redeem
- Sign in at roblox.com/redeem.
- Enter the code and press Redeem.
- Spend the credit on Robux or a subscription.`,
      `# معلومات مهمة
- يختلف عدد Robux حسب بلد البطاقة وأسعار Roblox في ذلك اليوم. يعرضه Roblox قبل التأكيد.
- استخدم الكود من الموقع وليس التطبيق، فهناك يضيف Roblox مكافأة بطاقات الهدايا.
- تعمل بعض البطاقات في بلدها فقط. اختر منطقة حسابك.

# طريقة الاستخدام
- سجّل الدخول على roblox.com/redeem.
- أدخل الكود واضغط Redeem.
- أنفق الرصيد على Robux أو اشتراك.`,
    ),
    cards: [
      ["us", "USD", [10, 25, 50]],
      ["europe", "EUR", [10, 25, 50]],
      ["uk", "GBP", [10, 25]],
    ],
  },
  {
    brand: "playstation",
    code: "PSN",
    worksFor: ["PlayStation Store"],
    short: t(
      "Money for your PlayStation wallet, for games, add-ons and PlayStation Plus.",
      "رصيد لمحفظة PlayStation لشراء الألعاب والإضافات وPlayStation Plus.",
    ),
    about: t(
      `# Good to know
- A code only works in the PlayStation Store of its own country. The country of an account cannot be changed later.
- Check the country of your account first: Settings, Users and Accounts, Account.
- Each code has 12 characters and works once.

# How to redeem
- Open PlayStation Store on the console, the PlayStation App or the website.
- Choose “Redeem Code” in the menu.
- Enter the 12 characters and confirm.`,
      `# معلومات مهمة
- يعمل الكود في متجر PlayStation الخاص ببلده فقط، ولا يمكن تغيير بلد الحساب لاحقًا.
- تأكد من بلد حسابك أولًا: الإعدادات، ثم المستخدمون والحسابات، ثم الحساب.
- يتكون الكود من 12 خانة ويعمل مرة واحدة.

# طريقة الاستخدام
- افتح PlayStation Store على الجهاز أو في تطبيق PlayStation أو على الموقع.
- اختر «استرداد الرمز» من القائمة.
- أدخل الخانات الاثنتي عشرة وأكّد.`,
    ),
    cards: [
      ["us", "USD", [10, 25, 50, 100]],
      ["uae", "USD", [10, 20, 50]],
      ["saudi-arabia", "USD", [10, 20, 50]],
      ["uk", "GBP", [10, 25, 50]],
    ],
  },
];

/** Sample pounds for one unit of the card's money, with a small margin. */
const EGP_PER: Partial<Record<Currency, number>> = { USD: 53, EUR: 58, GBP: 68, AED: 14.5 };
const REGION_CODE: Partial<Record<Region, string>> = {
  us: "US",
  europe: "EU",
  uk: "UK",
  uae: "AE",
  "saudi-arabia": "SA",
};
/** In a sentence from right to left a sign before the number ends up on the wrong side. */
const ARABIC_MONEY: Partial<Record<Currency, string>> = {
  USD: "دولار",
  EUR: "يورو",
  GBP: "جنيه إسترليني",
  AED: "درهم",
};
const SIGN: Partial<Record<Currency, string>> = { USD: "$", EUR: "€", GBP: "£" };

export type GiftCard = {
  sku: string;
  slug: string;
  brand: string;
  brandName: string;
  category: string;
  region: Region;
  regionName: Localized;
  amount: number;
  currency: Currency;
  /** "$10" or "AED 50", as printed on the card. */
  label: string;
  title: Localized;
  family: GiftFamily;
  priceEgp: number;
  costEgp: number;
};

export const giftCards: readonly GiftCard[] = giftFamilies.flatMap((family) =>
  family.cards.flatMap(([region, currency, amounts]) =>
    amounts.map((amount): GiftCard => {
      const brandName = giftBrands.find((b) => b.slug === family.brand)!.name;
      const [, en, ar] = REGIONS.find(([value]) => value === region)!;
      const sign = SIGN[currency];
      const label = sign ? `${sign}${amount}` : `${currency} ${amount}`;
      const rate = EGP_PER[currency]!;
      return {
        sku: `GC-${family.code}-${REGION_CODE[region]}-${amount}`,
        slug: `${family.brand}-gift-card-${currency.toLowerCase()}-${amount}-${region}`,
        brand: family.brand,
        brandName,
        category: `gift-cards/${family.brand}`,
        region,
        regionName: t(en, ar),
        amount,
        currency,
        label,
        title: t(
          `${brandName} Gift Card ${label} (${en})`,
          `بطاقة هدايا ${brandName} بقيمة ${amount} ${ARABIC_MONEY[currency]} (${ar})`,
        ),
        family,
        priceEgp: Math.round((amount * rate) / 5) * 5,
        costEgp: Math.round(amount * rate * 0.94),
      };
    }),
  ),
);

export const giftPicture = (card: Pick<GiftCard, "sku">): string =>
  `${card.sku.toLowerCase()}.webp`;
