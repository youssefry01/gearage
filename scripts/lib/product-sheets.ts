import type { Localized } from "../../prisma/seed/types";

/**
 * Feature sheets for products whose makers offer pictures of single features in the open part of Icecat. The words are this
 * store's own. Pictures are named by Icecat's own number, so a new order there cannot put one beside the wrong words.
 */
export type SheetRow = {
  picture: string;
  /** `cover` fills its half and may lose a little at the edges; `contain` shows all of it on `background`. */
  fit: "cover" | "contain";
  background?: string;
  /** Cuts off a plain border that is part of the file. */
  trim?: boolean;
  title: Localized;
  body: Localized;
};
export type Sheet = {
  rows: readonly SheetRow[];
  cards: readonly { title: Localized; body: Localized }[];
};

const t = (en: string, ar: string): Localized => ({ en, ar });
const DARK = "#0D1114";

export const SHEETS: Readonly<Record<string, Sheet>> = {
  "MIC-HYPERX-QUADCAST-S": {
    rows: [
      {
        picture: "52605654",
        fit: "cover",
        title: t("Light that is part of the show", "إضاءة تصبح جزءًا من العرض"),
        body: t(
          "The whole body glows in colors and patterns you choose in HyperX's free software, so it looks good on camera too.",
          "يضيء الجسم كله بألوان وأنماط تختارها من برنامج HyperX المجاني، فيبدو رائعًا أمام الكاميرا أيضًا.",
        ),
      },
      {
        picture: "52605651",
        fit: "contain",
        background: "#FFFFFF",
        title: t("Bumps stay out of the recording", "الاهتزازات تبقى خارج التسجيل"),
        body: t(
          "The microphone hangs in elastic bands. Typing, or a knock against the desk, reaches your listeners far less.",
          "الميكروفون معلّق بأربطة مرنة، فلا يصل صوت الكتابة أو الاصطدام بالمكتب إلى مستمعيك إلا قليلًا.",
        ),
      },
      {
        picture: "52605650",
        fit: "contain",
        background: "#FFFFFF",
        title: t("One tap and you are muted", "لمسة واحدة لكتم الصوت"),
        body: t(
          "Touch the top to mute. The light goes out, so you always see at a glance whether others can hear you.",
          "المس الجزء العلوي لكتم الصوت. تنطفئ الإضاءة، فتعرف بنظرة واحدة هل يسمعك الآخرون أم لا.",
        ),
      },
      {
        picture: "52605655",
        fit: "cover",
        title: t("Ready for your desk", "جاهز لمكتبك"),
        body: t(
          "It connects over USB to a PC, a Mac or a PlayStation and works with the usual programs for streaming, recording and calls.",
          "يتصل عبر USB بالكمبيوتر أو الماك أو البلايستيشن، ويعمل مع برامج البث والتسجيل والمكالمات المعتادة.",
        ),
      },
    ],
    cards: [
      {
        title: t("Four pickup patterns", "أربعة أنماط التقاط"),
        body: t(
          "Speak alone, face to face, in a group or in stereo: turn the dial on the back to match.",
          "تحدّث منفردًا أو وجهًا لوجه أو مع مجموعة أو بصوت ستيريو: أدر المقبض الخلفي حسب حاجتك.",
        ),
      },
      {
        title: t("Volume at your fingertips", "التحكم في متناول يدك"),
        body: t(
          "A dial at the bottom sets how sensitive the microphone is, without opening a program.",
          "مقبض في الأسفل يضبط حساسية الميكروفون بدون فتح أي برنامج.",
        ),
      },
      {
        title: t("Hear yourself", "اسمع صوتك"),
        body: t(
          "Plug headphones into the back and hear your own voice without delay.",
          "وصّل السماعات من الخلف واسمع صوتك بدون تأخير.",
        ),
      },
    ],
  },
  "SSD-SAMSUNG-990PRO-2TB": {
    rows: [
      {
        picture: "104875730",
        fit: "cover",
        title: t("Made for heavy work and play", "مصمم للعمل الشاق واللعب"),
        body: t(
          "Large games, long videos and big projects open without the usual wait.",
          "الألعاب الكبيرة والفيديوهات الطويلة والمشاريع الضخمة تُفتح بدون الانتظار المعتاد.",
        ),
      },
      {
        picture: "79155638",
        fit: "contain",
        background: DARK,
        title: t("Close to the limit of PCIe 4.0", "قريب من أقصى سرعة PCIe 4.0"),
        body: t(
          "It reads up to 7,450 MB/s and writes up to 6,900 MB/s, about as fast as this connection allows.",
          "يقرأ حتى 7,450 ميجابايت/ث ويكتب حتى 6,900 ميجابايت/ث، وهي تقريبًا أقصى سرعة يسمح بها هذا المنفذ.",
        ),
      },
      {
        picture: "79155639",
        fit: "contain",
        background: DARK,
        title: t("More speed for every watt", "سرعة أكبر لكل واط"),
        body: t(
          "Samsung measured over 50% more performance per watt than the 980 PRO. In a laptop that is easier on the battery.",
          "قاست سامسونج أداءً لكل واط أعلى بأكثر من 50% مقارنة بقرص 980 PRO، وهو ما يخفف الحمل عن بطارية اللابتوب.",
        ),
      },
      {
        picture: "79155640",
        fit: "contain",
        background: "#000000",
        title: t("Keeps its cool", "يحافظ على برودته"),
        body: t(
          "A nickel coating on the controller and a heat-spreading label carry warmth away, so it stays fast in long transfers.",
          "طبقة نيكل على وحدة التحكم وملصق موزّع للحرارة يبعدان الحرارة، فيبقى سريعًا في عمليات النقل الطويلة.",
        ),
      },
      {
        picture: "76950401",
        fit: "cover",
        title: t("Less loading, more playing", "تحميل أقل ولعب أكثر"),
        body: t(
          "Games and levels load quickly on a PC. Check the size limits before you put it in a console.",
          "تُحمَّل الألعاب والمراحل بسرعة على الكمبيوتر. راجع حدود المقاس قبل تركيبه في جهاز ألعاب.",
        ),
      },
      {
        picture: "79155641",
        fit: "contain",
        background: "#000000",
        title: t("Free software to look after it", "برنامج مجاني للعناية به"),
        body: t(
          "Samsung Magician shows the drive's health, installs its updates and can encrypt your data.",
          "يعرض برنامج Samsung Magician حالة القرص ويثبّت تحديثاته ويمكنه تشفير بياناتك.",
        ),
      },
    ],
    cards: [],
  },
  "SSD-SAMSUNG-990EVO-1TB": {
    rows: [
      {
        picture: "79190922",
        fit: "cover",
        trim: true,
        title: t("Memory from the maker itself", "ذاكرة من الشركة المصنّعة نفسها"),
        body: t(
          "Samsung makes the flash memory in this drive itself, and backs it with 60 months of warranty.",
          "تصنع سامسونج ذاكرة الفلاش في هذا القرص بنفسها، وتدعمه بضمان 60 شهرًا.",
        ),
      },
      {
        picture: "79190919",
        fit: "cover",
        title: t("Heat is spread, not trapped", "حرارة موزّعة لا محبوسة"),
        body: t(
          "The label on the back is a heat spreader. The drive also slows down gently before it could get too hot.",
          "الملصق الخلفي موزّع للحرارة، كما يهدّئ القرص سرعته تدريجيًا قبل أن يسخن أكثر من اللازم.",
        ),
      },
      {
        picture: "79190921",
        fit: "contain",
        background: "#FFFFFF",
        title: t("Move your old drive over", "انقل قرصك القديم بسهولة"),
        body: t(
          "Samsung's free Magician software copies your data to the new drive and keeps it up to date.",
          "ينقل برنامج Magician المجاني من سامسونج بياناتك إلى القرص الجديد ويبقيه محدّثًا.",
        ),
      },
    ],
    cards: [],
  },
};
