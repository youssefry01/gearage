import type { FAQ_TOPICS } from "@/domain/store-content";

/** Answers that come with the store. Staff can copy them into the database and edit them (admin area, Questions). */
export const defaultFaq: readonly {
  seedKey: string;
  topic: (typeof FAQ_TOPICS)[number];
  questionEn: string;
  questionAr: string;
  answerEn: string;
  answerAr: string;
}[] = [
  {
    seedKey: "order-account",
    topic: "ORDERS",
    questionEn: "Do I need an account to order?",
    questionAr: "هل أحتاج إلى حساب للطلب؟",
    answerEn:
      "Yes, with a verified email. You can fill your cart first; it moves to your account when you sign in.",
    answerAr:
      "نعم، ببريد إلكتروني مؤكد. يمكنك ملء العربة أولًا، وستنتقل إلى حسابك عند تسجيل الدخول.",
  },
  {
    seedKey: "order-cancel",
    topic: "ORDERS",
    questionEn: "Can I cancel or change my order?",
    questionAr: "هل يمكنني إلغاء الطلب أو تغييره؟",
    answerEn:
      "You can cancel it from [its page](/account/orders) until we confirm it. To change something, cancel and order again, or [contact us](/contact).",
    answerAr:
      "يمكنك إلغاؤه من [صفحته](/account/orders) حتى نؤكده. لتغيير شيء، ألغِ الطلب واطلب من جديد أو [تواصل معنا](/contact).",
  },
  {
    seedKey: "delivery-cost",
    topic: "DELIVERY",
    questionEn: "How much is delivery?",
    questionAr: "كم تكلفة التوصيل؟",
    answerEn:
      "It depends on your governorate. Choose it in the cart to see the fee and the estimated time.",
    answerAr: "تعتمد على محافظتك. اخترها في العربة لترى التكلفة والمدة التقديرية.",
  },
  {
    seedKey: "delivery-track",
    topic: "DELIVERY",
    questionEn: "Where is my order?",
    questionAr: "أين طلبي؟",
    answerEn:
      "Open it in [your orders](/account/orders). When it ships, the courier and tracking number appear there and in an email.",
    answerAr:
      "افتحه من [طلباتك](/account/orders). عند الشحن يظهر اسم شركة الشحن ورقم التتبع هناك وفي رسالة بريد.",
  },
  {
    seedKey: "payment-methods",
    topic: "PAYMENT",
    questionEn: "How can I pay?",
    questionAr: "كيف يمكنني الدفع؟",
    answerEn:
      "Cash when the order arrives, or by card where checkout offers it. We never see your card number.",
    answerAr:
      "نقدًا عند وصول الطلب، أو بالبطاقة عندما تظهر عند إتمام الطلب. لا نرى رقم بطاقتك أبدًا.",
  },
  {
    seedKey: "payment-failed",
    topic: "PAYMENT",
    questionEn: "My card was declined. What now?",
    questionAr: "رُفضت بطاقتي. ماذا أفعل؟",
    answerEn:
      "Your order waits for a short time. Open it and press “Pay now” to try again or use another card. If it isn’t paid, it closes by itself and nothing is charged.",
    answerAr:
      "ينتظر طلبك لفترة قصيرة. افتحه واضغط «ادفع الآن» للمحاولة مجددًا أو لاستخدام بطاقة أخرى. وإن لم يُدفع يُغلق تلقائيًا.",
  },
  {
    seedKey: "return-how",
    topic: "RETURNS",
    questionEn: "How do I return something?",
    questionAr: "كيف أعيد منتجًا؟",
    answerEn:
      "Open the delivered order and press “Return items”. You have 14 days if you changed your mind and 30 days if something is wrong. [Read the policy](/returns-refunds).",
    answerAr:
      "افتح الطلب المستلم واضغط «إرجاع منتجات». أمامك 14 يومًا إذا غيّرت رأيك و30 يومًا إذا كانت هناك مشكلة. [اقرأ السياسة](/returns-refunds).",
  },
  {
    seedKey: "return-money",
    topic: "RETURNS",
    questionEn: "When do I get my money back?",
    questionAr: "متى أسترد نقودي؟",
    answerEn: "Within 7 days after the items reach us. You get an email when we send it.",
    answerAr: "خلال 7 أيام من وصول المنتجات إلينا. يصلك بريد عند إرسال المبلغ.",
  },
  {
    seedKey: "product-compatible",
    topic: "PRODUCTS",
    questionEn: "Will these parts work together?",
    questionAr: "هل تتوافق هذه القطع معًا؟",
    answerEn:
      "Use the [PC builder](/pc-builder). It checks the socket, memory type, sizes and power as you choose. Our ready bundles have already passed the same checks.",
    answerAr:
      "استخدم [أداة تجميع الكمبيوتر](/pc-builder). فهي تفحص المقبس ونوع الذاكرة والمقاسات والطاقة أثناء اختيارك. وتجميعاتنا الجاهزة اجتازت الفحوص نفسها.",
  },
  {
    seedKey: "product-stock",
    topic: "PRODUCTS",
    questionEn: "Something is sold out. Can you tell me when it’s back?",
    questionAr: "منتج نفد. هل يمكنكم إبلاغي عند توفره؟",
    answerEn: "Yes. Press “Email me when it’s back in stock” on its page and you’ll get one email.",
    answerAr: "نعم. اضغط «أرسلوا لي رسالة عند عودته إلى المخزون» في صفحته وستصلك رسالة واحدة.",
  },
  {
    seedKey: "account-password",
    topic: "ACCOUNT",
    questionEn: "I forgot my password.",
    questionAr: "نسيت كلمة المرور.",
    answerEn:
      "Use [Forgot password](/forgot-password). We email you a link that works for a short time.",
    answerAr: "استخدم [نسيت كلمة المرور](/forgot-password). نرسل لك رابطًا يعمل لفترة قصيرة.",
  },
  {
    seedKey: "account-delete",
    topic: "ACCOUNT",
    questionEn: "How do I delete my account?",
    questionAr: "كيف أحذف حسابي؟",
    answerEn: "Go to [Your data](/account/data). You can download everything first.",
    answerAr: "اذهب إلى [بياناتك](/account/data). يمكنك تنزيل كل شيء أولًا.",
  },
];
