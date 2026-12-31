import type { SpecDef } from "@/domain/specs";
import type { Localized, SeedBrand, SeedCategory } from "../types";

/**
 * Sample gift cards (ADR 0059): one product per brand, region and amount. PRICES ARE A SAMPLE of 31 December 2026, and which amounts exist in a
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

const points = (key: string, unit: string | null, labelEn: string, labelAr: string): SpecDef => ({
  key,
  type: "NUMBER",
  unit,
  labelEn,
  labelAr,
  required: false,
  filterable: false,
  facet: "NONE",
  minValue: 1,
  maxValue: 1_000_000,
});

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
  // What the card gives inside the game (src/domain/gift-yield.ts).
  points("vp", "VP", "Valorant Points", "نقاط Valorant"),
  points("rp", "RP", "Riot Points", "نقاط Riot"),
  points("robux", null, "Robux, about", "Robux تقريبًا"),
  {
    key: "robux_by_region",
    type: "STRING_LIST",
    labelEn: "Robux by region of the account",
    labelAr: "Robux حسب منطقة الحساب",
    required: false,
    filterable: false,
    facet: "NONE",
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
type Currency = (typeof CURRENCIES)[number] | "Robux";
export type GiftFamily = {
  /** Brand slug and the last part of the category. */
  brand: string;
  /** Start of the SKU. */
  code: string;
  worksFor: readonly string[];
  short: Localized;
  /** What to know, and how to redeem. */
  about: Localized;
  /** What a card gives in the game. */
  gives?: (region: Region, currency: Currency, amount: number) => CardYield;
  cards: readonly (readonly [Region, Currency, readonly number[]])[];
};

export type CardYield = { vp?: number; rp?: number; robux?: number; robux_by_region?: string[] };

/**
 * Riot publishes no list per card. These are the numbers shops print on the cards (December 2026), the same for euros and
 * dollars. League of Legends cards give less than the nearest bundle in the game, whose price is not a round one.
 */
const VP: Readonly<Record<number, number>> = { 10: 1000, 20: 2050, 25: 2565, 50: 5350 };
const RP: Readonly<Record<number, number>> = { 10: 1240, 20: 2540, 25: 3190, 50: 6500 };

/** Robux bundles on Roblox's website with tax, December 2026, the largest first. Credit buys them one after another. */
const ROBUX_BUNDLES = {
  USD: [
    [5250, 49.99],
    [3625, 34.99],
    [2000, 19.99],
    [1500, 14.99],
    [1000, 9.99],
    [500, 4.99],
    [270, 2.99],
  ],
  EUR: [
    [5250, 59.99],
    [2000, 23.99],
    [1500, 17.99],
    [1000, 11.99],
    [500, 5.99],
    [270, 3.49],
  ],
  GBP: [
    [5250, 49.99],
    [2000, 19.99],
    [1500, 14.99],
    [1000, 9.99],
    [500, 4.99],
  ],
} as const;
type RobuxMoney = keyof typeof ROBUX_BUNDLES;
/** One dollar in the account's money. Roblox renews its rate once a month. */
const PER_DOLLAR: Readonly<Record<RobuxMoney, number>> = { USD: 1, EUR: 0.9365, GBP: 0.784 };

export function robuxFor(credit: number, money: RobuxMoney): number {
  let [left, robux] = [credit, 0];
  for (const [size, price] of ROBUX_BUNDLES[money]) {
    const times = Math.floor(left / price);
    robux += times * size;
    left -= times * price;
  }
  return robux;
}

function robloxGives(region: Region, currency: Currency, amount: number): CardYield {
  if (currency === "Robux") return {};
  if (region !== "global") return { robux: robuxFor(amount, currency as RobuxMoney) };
  const of = (money: RobuxMoney) => robuxFor(amount * PER_DOLLAR[money], money);
  return { robux_by_region: [`us: ${of("USD")}`, `uk: ${of("GBP")}`, `europe: ${of("EUR")}`] };
}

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
- €10 or $10 gives 1,000 VP, 20 gives 2,050, 25 gives 2,565 and 50 gives 5,350. Riot shows the number before you confirm.
- Each code works once.

${riotRedeem.en}`,
      `# معلومات مهمة
- للعبة Valorant على الكمبيوتر فقط، ولا يعمل في League of Legends أو أي لعبة أخرى.
- يجب أن تطابق منطقة البطاقة منطقة حساب Riot الخاص بك. لا يعمل كود منطقة أخرى.
- بطاقة 10 يورو أو 10 دولار تعطي 1,000 نقطة VP، وبطاقة 20 تعطي 2,050، وبطاقة 25 تعطي 2,565، وبطاقة 50 تعطي 5,350. يعرض Riot العدد قبل التأكيد.
- يعمل كل كود مرة واحدة.

${riotRedeem.ar}`,
    ),
    gives: (_region, _currency, amount) => ({ vp: VP[amount] }),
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
- €10 or $10 gives 1,240 RP, 20 gives 2,540, 25 gives 3,190 and 50 gives 6,500. Riot shows the number before you confirm.
- Each code works once.

${riotRedeem.en}`,
      `# معلومات مهمة
- للعبتي League of Legends وTeamfight Tactics على الكمبيوتر، ولا يعمل في Valorant.
- يجب أن تطابق منطقة البطاقة منطقة حساب Riot الخاص بك. لا يعمل كود منطقة أخرى.
- بطاقة 10 يورو أو 10 دولار تعطي 1,240 نقطة RP، وبطاقة 20 تعطي 2,540، وبطاقة 25 تعطي 3,190، وبطاقة 50 تعطي 6,500. يعرض Riot العدد قبل التأكيد.
- يعمل كل كود مرة واحدة.

${riotRedeem.ar}`,
    ),
    gives: (_region, _currency, amount) => ({ rp: RP[amount] }),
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
- €10 gives 1,000 VP or 1,240 RP, €25 gives 2,565 VP or 3,190 RP, €50 gives 5,350 VP or 6,500 RP.
- The whole amount goes to that one game. It cannot be split or moved later.
- The region of the card must be the region of your Riot account.

${riotRedeem.en}`,
      `# معلومات مهمة
- تختار اللعبة عند استخدام الكود: Valorant أو League of Legends أو Teamfight Tactics على الكمبيوتر.
- بطاقة 10 يورو تعطي 1,000 نقطة VP أو 1,240 نقطة RP، وبطاقة 25 تعطي 2,565 أو 3,190، وبطاقة 50 تعطي 5,350 أو 6,500.
- يذهب المبلغ كاملًا إلى هذه اللعبة، ولا يمكن تقسيمه أو نقله لاحقًا.
- يجب أن تطابق منطقة البطاقة منطقة حساب Riot الخاص بك.

${riotRedeem.ar}`,
    ),
    gives: (_region, _currency, amount) => ({ vp: VP[amount], rp: RP[amount] }),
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
- The Global card is in dollars, for wallets in another currency.

# How to redeem
- Sign in at store.steampowered.com/account/redeemwalletcode.
- Enter the code and press Continue.`,
      `# معلومات مهمة
- يُضاف المبلغ إلى محفظة Steam ويبقى فيها حتى تنفقه.
- يحوّل Steam قيمة البطاقة إلى عملة محفظتك عند استخدامها، بسعر الصرف الخاص به.
- اختر عملة محفظتك إن أمكن، حتى لا يلزم أي تحويل.
- البطاقة العالمية بالدولار، وهي للمحافظ بعملات أخرى.

# طريقة الاستخدام
- سجّل الدخول على store.steampowered.com/account/redeemwalletcode.
- أدخل الكود واضغط Continue.`,
    ),
    cards: [
      ["global", "USD", [10, 20, 50, 100]],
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
- A card in money is added as Roblox credit, in the currency of your account. Roblox converts it without a fee.
- How many Robux that buys depends on Roblox’s prices in your country. Our numbers are from December 2026; Roblox shows the current one before you buy.
- Buy the Robux on the website, not in the app: the website gives more for the same credit.
- A card in the currency of your account loses nothing to conversion. The Global card in dollars works in every country.
- A Global card in Robux adds exactly that number, wherever your account is.

# How to redeem
- Sign in at roblox.com/redeem.
- Enter the code and press Redeem.
- Spend the credit on Robux or a subscription.`,
      `# معلومات مهمة
- تُضاف البطاقة النقدية كرصيد Roblox بعملة حسابك، ويحوّلها Roblox دون رسوم.
- يعتمد عدد Robux على أسعار Roblox في بلدك. أرقامنا من ديسمبر 2026، ويعرض Roblox العدد الحالي قبل الشراء.
- اشترِ Robux من الموقع وليس من التطبيق، فالموقع يعطي عددًا أكبر مقابل الرصيد نفسه.
- بطاقة بعملة حسابك لا تخسر شيئًا في التحويل. أما البطاقة العالمية بالدولار فتعمل في كل البلاد.
- البطاقة العالمية بعدد Robux تضيف هذا العدد تمامًا أينما كان حسابك.

# طريقة الاستخدام
- سجّل الدخول على roblox.com/redeem.
- أدخل الكود واضغط Redeem.
- أنفق الرصيد على Robux أو اشتراك.`,
    ),
    gives: robloxGives,
    cards: [
      ["global", "USD", [10, 25, 50]],
      ["global", "Robux", [800, 2000, 4500, 10_000]],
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

/**
 * What Egyptian card shops ask for one unit of the card's money (31 December 2026): about a fifth above the bank rate, because the
 * codes are bought abroad.
 */
const EGP_PER: Partial<Record<Currency, number>> = {
  USD: 64,
  EUR: 69,
  GBP: 85,
  AED: 17.5,
};
/** The same for cards in Robux, where a larger one costs less per Robux. */
const ROBUX_EGP: Readonly<Record<number, number>> = {
  800: 650,
  2000: 1400,
  4500: 3100,
  10_000: 6300,
};
const REGION_CODE: Partial<Record<Region, string>> = {
  global: "GL",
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
  Robux: "روبوكس",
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
  /** "$10", "AED 50" or "800 Robux", as printed on the card. */
  label: string;
  title: Localized;
  gives: CardYield;
  /** "1,000 VP or 1,240 RP", for the picture; empty when the card gives money, a number of its own, or one that depends on the account. */
  printed: string;
  family: GiftFamily;
  priceEgp: number;
  costEgp: number;
};

const digits = (n: number) => n.toLocaleString("en-US");

/** What a card gives, for its title. In Arabic a word stands between the number and VP, or the two would change places. */
function pointsOf({ vp, rp, robux }: CardYield): Localized {
  const list = [
    vp && t(`${digits(vp)} VP`, `${digits(vp)} نقطة VP`),
    rp && t(`${digits(rp)} RP`, `${digits(rp)} نقطة RP`),
    robux && t(`about ${digits(robux)} Robux`, `حوالي ${digits(robux)} روبوكس`),
  ].filter((x): x is Localized => typeof x === "object");
  return t(list.map((x) => x.en).join(" or "), list.map((x) => x.ar).join(" أو "));
}

export const giftCards: readonly GiftCard[] = giftFamilies.flatMap((family) =>
  family.cards.flatMap(([region, currency, amounts]) =>
    amounts.map((amount): GiftCard => {
      const brandName = giftBrands.find((b) => b.slug === family.brand)!.name;
      const [, en, ar] = REGIONS.find(([value]) => value === region)!;
      const sign = SIGN[currency];
      const label = sign
        ? `${sign}${amount}`
        : currency === "Robux"
          ? `${digits(amount)} Robux`
          : `${currency} ${amount}`;
      const gives = family.gives?.(region, currency, amount) ?? {};
      const gets = pointsOf(gives);
      const price = currency === "Robux" ? ROBUX_EGP[amount]! : amount * EGP_PER[currency]!;
      return {
        sku: `GC-${family.code}-${REGION_CODE[region]}-${currency === "Robux" ? "R" : ""}${amount}`,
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
          `${brandName} Gift Card ${label}${gets.en ? ` - ${gets.en}` : ""} (${en})`,
          `بطاقة هدايا ${brandName} بقيمة ${digits(amount)} ${ARABIC_MONEY[currency]}${gets.ar ? ` - ${gets.ar}` : ""} (${ar})`,
        ),
        gives,
        printed: gives.robux ? "" : gets.en,
        family,
        priceEgp: Math.round(price / 5) * 5,
        costEgp: Math.round(price * 0.94),
      };
    }),
  ),
);

export const giftPicture = (card: Pick<GiftCard, "sku">): string =>
  `${card.sku.toLowerCase()}.webp`;
