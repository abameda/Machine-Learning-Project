import { createContext, useContext, type ReactNode } from "react";
import type { ChoiceInput, Experiment, InputSpec } from "./api";

export type Lang = "en" | "ar";

/**
 * All interface text, in English and Egyptian Arabic.
 * The API describes experiments in English (its labels double as data); the Arabic
 * versions of those labels live here, keyed by input name or experiment key.
 */
const en = {
  dir: "ltr" as "ltr" | "rtl",
  /** The switch button shows the language you would switch *to*. */
  switchTo: "عربي",
  switchLang: "ar" as Lang,
  switchTitle: "اعرض الموقع بالعربي المصري",

  backToGallery: "Model Lab, back to gallery",
  sections: "Sections",
  team: "Team",
  teamTitle: "The team",
  loading: "Loading models…",
  serverDown: "The model server is not responding. Start it with start-demo.cmd.",
  serverUnreachable: "Could not reach the model server.",
  madeBy: "Made by",
  author: "Abdelhmeed Elshorbagy",
  external: "↗",
  nav: {
    titanic: "Titanic survival",
    "diamonds-linear": "Diamond price · linear",
    "diamonds-poly": "Diamond price · polynomial",
  } as Record<string, string>,

  // Gallery
  galleryEyebrow: "A machine learning project in three experiments",
  galleryTitle: ["Ask a model.", "Change one thing.", "See what moves."],
  blurb: {
    titanic: {
      question: "Given a passenger's ticket, age and family aboard, how likely were they to survive?",
      model: "Logistic regression",
      data: "Titanic · 891 passengers",
    },
    "diamonds-linear": {
      question: "What is a diamond worth, if every feature adds a fixed amount to the price?",
      model: "Multiple linear regression",
      data: "Diamonds · 53,920 stones",
    },
    "diamonds-poly": {
      question: "Does the price improve when features can bend and interact?",
      model: "Polynomial regression, degree 2",
      data: "Diamonds · 53,920 stones",
    },
  } as Record<string, { question: string; model: string; data: string }>,
  testAccuracy: "test accuracy",
  testR2: "test R²",
  openExperiment: "Open experiment →",

  // Workspace
  inputs: "Inputs",
  newSample: "New sample",
  probabilityCurve: "Probability curve",
  fittedCurve: "Fitted curve",
  actualVsPredicted: "Actual vs predicted",
  howItWorks: "How it works",
  sweep: "Sweep",
  heldOutDiamonds: (n: number) => `${n} held-out diamonds`,
  thisPrediction: "this prediction",
  baselineKey: "baseline",
  heldCarat: "x, y, z scale with carat; other inputs held at your values",
  heldOther: "other inputs held at your values",
  trainingPassengers: "training passengers (survived on top)",
  trainingDiamonds: "training diamonds",
  yourInput: "your input",

  // Controls
  scaleDims: "Scale x, y, z with carat (keeps the stone's proportions)",
  was: "was",
  decrease: (label: string) => `Decrease ${label}`,
  increase: (label: string) => `Increase ${label}`,

  // Result
  prediction: "Prediction",
  chanceOfSurvival: "Chance of survival",
  predictedSurvive: "Predicted to survive",
  predictedNotSurvive: "Predicted not to survive",
  survived: "survived",
  didNotSurvive: "did not survive",
  now: "Now",
  fixInput: "Fix the highlighted input to update",
  actual: "Actual",
  rowHeldOut: (row: number) => `(row ${row}, held-out set)`,
  baseline: "Baseline",
  difference: "Difference",
  pinBaseline: "Pin baseline",
  whatIf: "What if?",
  whatIfHint: "Pin this prediction, then change one input to see the difference.",
  changedInputs: "Changed inputs",
  changeAny: "Change any input to compare against the baseline.",
  arrow: "→",
  backToBaseline: "Back to baseline",
  unpin: "Unpin",
  barSurvived: "Survived",
  barNotSurvived: "Did not survive",
  survivedPercent: (n: number) => `Survived ${n} percent`,
  pts: "pts",

  // How it works
  features: "Features",
  inputsBecome: (n: number, cols: ReactNode) => <>{n} inputs become {cols}</>,
  modelColumns: (n: number) => `${n} model columns`,
  expandedTo: (terms: ReactNode) => <>, expanded to {terms}</>,
  polyTerms: (n: number) => `${n} polynomial terms`,
  target: "Target",
  preprocessing: "Preprocessing",
  source: (nb: ReactNode, n: string) => (
    <>
      Source: {nb}. Rebuilt as a scikit-learn pipeline; predictions match the notebook on all {n} test rows.
    </>
  ),
  measured: "Measured on the held-out set",
  accuracy: "Accuracy",
  precisionSurvived: "Precision (survived)",
  recallSurvived: "Recall (survived)",
  confusionCaption: (n: number) => `Confusion matrix, ${n} passengers`,
  predDied: "Pred. died",
  predSurvived: "Pred. survived",
  died: "Died",
  survivedRow: "Survived",
  r2Test: "R² test",
  r2Train: "R² train",
  mae: "Mean abs. error",
  rmse: "RMSE",
  diamondCounts: (test: string, train: string) => `${test} test diamonds, ${train} training.`,
  polyNote: " The notebook prints the error as “MSE: 401.64”; that figure is the mean absolute error.",
  linearNote: " Linear prices can dip below $0 for very small stones, as in the notebook.",

  // Charts
  holdoutAria: "Actual versus predicted price for held-out diamonds",
  predictedPrice: "Predicted price",
  actualPrice: "Actual price (held-out test set)",
  perfectPrediction: "perfect prediction",
  thisDiamond: "This diamond",
  curveAria: (target: string, x: string) => `${target} as ${x} varies`,
  pSurvived: "P(survived)",
  threshold: "Decision threshold: 50%",

  // Team
  teamEyebrow: "The people behind the experiments",
  teamPhotoAlt: "The Model Lab team",
  wholeTeam: "The whole team",
  teamPhotos: "Team photos",
  loadingPhotos: "Loading photos",
  photosMissing: (folder: ReactNode, example: ReactNode) => (
    <>
      Drop photos into the {folder} folder, named after the person ({example}), then refresh this page.
    </>
  ),
  prevPhoto: "Previous photo",
  nextPhoto: "Next photo",
  playSlideshow: "Play slideshow",
  pauseSlideshow: "Pause slideshow",
  members: [
    "Abdelhmeed Elshorbagy",
    "Abdelrhman Ahmed Eid",
    "Abdelrhman Diab",
    "Mohamed Ehab",
    "Taha Ahmed",
    "Rafet Osama",
    "Saeed Essam",
    "Amr Mansour",
  ],

  // Text that comes from the API
  expTitle: (e: Experiment) => e.title,
  targetLabel: (e: Experiment) => e.targetLabel,
  steps: (e: Experiment) => e.preprocessing,
  label: (s: InputSpec) => s.label,
  unit: (s: InputSpec) => (s.kind === "number" ? s.unit : ""),
  hint: (s: InputSpec) => s.hint,
  option: (s: ChoiceInput, i: number) => s.optionLabels[i],
};

export type Text = typeof en;

const AR_EXP: Record<string, { title: string; target: string; steps: string[] }> = {
  titanic: {
    title: "مين نجا من تيتانيك؟",
    target: "احتمال النجاة",
    steps: [
      "حُذفت الأعمدة Cabin وPassengerId وName وTicket",
      "استُكملت القيم المفقودة في Age بالوسيط (28)، وفي Embarked بالمنوال (S)",
      "ترميز One-hot للمتغيرين Sex وEmbarked مع حذف المستوى الأول (female وC)",
      "تقسيم البيانات بنسبة 70/30 بين التدريب والاختبار، random_state=101",
      "LogisticRegression() بالإعدادات الافتراضية (lbfgs، 100 تكرار، دون تحجيم)",
    ],
  },
  "diamonds-linear": {
    title: "تسعير ألماظة بخط مستقيم",
    target: "السعر المتوقع",
    steps: [
      "حُذف عمود الفهرس و20 صفًا تساوي فيها x أو y أو z صفرًا",
      "ترميز One-hot للمتغيرات cut وcolor وclarity مع حذف المستوى الأول (Fair وD وI1)",
      "تقسيم البيانات بنسبة 70/30 بين التدريب والاختبار، random_state=101",
      "LinearRegression() على 23 متغيرًا دون تحجيم",
    ],
  },
  "diamonds-poly": {
    title: "تسعير ألماظة بالمنحنيات",
    target: "السعر المتوقع",
    steps: [
      "حُذف عمود الفهرس و20 صفًا تساوي فيها x أو y أو z صفرًا",
      "ترميز One-hot للمتغيرات cut وcolor وclarity مع حذف المستوى الأول (Fair وD وI1)",
      "تقسيم البيانات بنسبة 70/30 بين التدريب والاختبار، random_state=101",
      "StandardScaler مُدرَّب على بيانات التدريب فقط",
      "PolynomialFeatures(degree=2): تتحول المتغيرات الـ23 إلى 300 حد (المربعات وحواصل الضرب الثنائية)",
      "LinearRegression() على الحدود الموسَّعة",
    ],
  },
};

const AR_INPUT: Record<string, { label: string; unit?: string; hint?: string; options?: string[] }> = {
  Sex: { label: "الجنس", options: ["أنثى", "ذكر"] },
  Pclass: { label: "درجة التذكرة", options: ["الأولى", "الثانية", "الثالثة"] },
  Age: { label: "العمر", unit: "سنة", hint: "استُكملت الأعمار المفقودة بالوسيط (28)" },
  Fare: { label: "سعر التذكرة" },
  SibSp: { label: "الإخوة / الأزواج على متن السفينة" },
  Parch: { label: "الآباء / الأبناء على متن السفينة" },
  Embarked: { label: "ميناء الصعود", options: ["شيربورغ", "كوينزتاون", "ساوثهامبتون"] },
  carat: { label: "القيراط", unit: "قيراط" },
  cut: { label: "جودة القطع", options: ["مقبول", "جيد", "جيد جدًا", "ممتاز", "مثالي"] },
  color: { label: "اللون", hint: "J الأسوأ وD الأفضل" },
  clarity: { label: "النقاء", hint: "I1 الأسوأ وIF الأفضل" },
  depth: { label: "نسبة العمق" },
  table: { label: "نسبة السطح (table)" },
  x: { label: "الطول (x)", unit: "مم" },
  y: { label: "العرض (y)", unit: "مم" },
  z: { label: "العمق (z)", unit: "مم" },
};

const ar: Text = {
  dir: "rtl",
  switchTo: "English",
  switchLang: "en",
  switchTitle: "Show the site in English",

  backToGallery: "Model Lab، ارجع للمعرض",
  sections: "الأقسام",
  team: "الفريق",
  teamTitle: "الفريق",
  loading: "بنحمّل الموديلات…",
  serverDown: "سيرفر الموديل مش بيرد. شغّله من start-demo.cmd.",
  serverUnreachable: "مش قادرين نوصل لسيرفر الموديل.",
  madeBy: "اتعمل بإيد",
  author: "عبد الحميد الشوربجي",
  external: "↖",
  nav: {
    titanic: "النجاة من تيتانيك",
    "diamonds-linear": "سعر الماس · خطي",
    "diamonds-poly": "سعر الماس · متعدد الحدود",
  },

  galleryEyebrow: "مشروع تعلّم آلي في ثلاث تجارب",
  galleryTitle: ["اسأل موديل.", "غيّر حاجة واحدة.", "وشوف إيه اللي هيتحرك."],
  blurb: {
    titanic: {
      question: "لو عرفنا تذكرة الراكب وسنّه وأهله اللي معاه، كان احتمال ينجو قد إيه؟",
      model: "انحدار لوجستي",
      data: "تيتانيك · 891 راكبًا",
    },
    "diamonds-linear": {
      question: "الألماظة تسوى كام، لو كل خاصية بتزوّد السعر بمبلغ ثابت؟",
      model: "انحدار خطي متعدد",
      data: "ألماظ · 53,920 حجر",
    },
    "diamonds-poly": {
      question: "التوقع بيتحسن لو الخصائص تقدر تنحني وتأثر في بعض؟",
      model: "انحدار متعدد الحدود من الدرجة الثانية",
      data: "ألماظ · 53,920 حجر",
    },
  },
  testAccuracy: "الدقة على بيانات الاختبار",
  testR2: "R² على بيانات الاختبار",
  openExperiment: "افتح التجربة ←",

  inputs: "المدخلات",
  newSample: "عينة جديدة",
  probabilityCurve: "منحنى الاحتمال",
  fittedCurve: "المنحنى المُلاءَم",
  actualVsPredicted: "القيم الفعلية مقابل المتوقعة",
  howItWorks: "آلية العمل",
  sweep: "المتغير",
  heldOutDiamonds: (n) => `${n} ماسة من مجموعة الاختبار`,
  thisPrediction: "هذا التنبؤ",
  baselineKey: "خط الأساس",
  heldCarat: "تتغير x وy وz مع القيراط، وتبقى بقية المدخلات ثابتة عند قيمك",
  heldOther: "تبقى بقية المدخلات ثابتة عند قيمك",
  trainingPassengers: "ركاب بيانات التدريب (الناجون في الأعلى)",
  trainingDiamonds: "ماسات بيانات التدريب",
  yourInput: "مدخلاتك",

  scaleDims: "غيّر x وy وz مع القيراط (عشان الحجر يفضل بنفس نسبه)",
  was: "كان",
  decrease: (label) => `قلّل ${label}`,
  increase: (label) => `زوّد ${label}`,

  prediction: "التنبؤ",
  chanceOfSurvival: "احتمال النجاة",
  predictedSurvive: "التنبؤ: ينجو",
  predictedNotSurvive: "التنبؤ: لا ينجو",
  survived: "نجا",
  didNotSurvive: "لم ينجُ",
  now: "الحالي",
  fixInput: "صلّح المدخل المتعلّم عليه عشان التوقع يتحدّث",
  actual: "القيمة الفعلية",
  rowHeldOut: (row) => `(الصف ${row}، من مجموعة الاختبار)`,
  baseline: "خط الأساس",
  difference: "الفرق",
  pinBaseline: "ثبّت خط الأساس",
  whatIf: "طب لو؟",
  whatIfHint: "ثبّت التوقع ده، وبعدين غيّر مدخل واحد وشوف الفرق.",
  changedInputs: "المدخلات اللي اتغيرت",
  changeAny: "غيّر أي مدخل عشان تقارن بخط الأساس.",
  arrow: "←",
  backToBaseline: "ارجع لخط الأساس",
  unpin: "شيل التثبيت",
  barSurvived: "نجا",
  barNotSurvived: "لم ينجُ",
  survivedPercent: (n) => `احتمال النجاة ${n} بالمئة`,
  pts: "نقطة",

  features: "المتغيرات",
  inputsBecome: (n, cols) => <>تتحول {n} مدخلات إلى {cols}</>,
  modelColumns: (n) => `${n} عمودًا في النموذج`,
  expandedTo: (terms) => <>، ثم تتوسع إلى {terms}</>,
  polyTerms: (n) => `${n} حد متعدد الحدود`,
  target: "المتغير المستهدف",
  preprocessing: "المعالجة المسبقة",
  source: (nb, n) => (
    <>
      المصدر: {nb}. أُعيد بناؤه بوصفه pipeline في scikit-learn، وتتطابق تنبؤاته مع الدفتر (notebook) في جميع صفوف الاختبار البالغ عددها {n}.
    </>
  ),
  measured: "النتائج على مجموعة الاختبار",
  accuracy: "الدقة (Accuracy)",
  precisionSurvived: "الضبط (Precision) للناجين",
  recallSurvived: "الاستدعاء (Recall) للناجين",
  confusionCaption: (n) => `مصفوفة الالتباس، ${n} راكبًا`,
  predDied: "المتوقع: توفي",
  predSurvived: "المتوقع: نجا",
  died: "توفي",
  survivedRow: "نجا",
  r2Test: "R² للاختبار",
  r2Train: "R² للتدريب",
  mae: "متوسط الخطأ المطلق",
  rmse: "RMSE",
  diamondCounts: (test, train) => `${test} ماسة للاختبار، و${train} للتدريب.`,
  polyNote: " يطبع الدفتر الخطأ بصيغة “MSE: 401.64”، غير أن هذا الرقم هو في الحقيقة متوسط الخطأ المطلق.",
  linearNote: " قد تنخفض الأسعار في النموذج الخطي إلى ما دون $0 للأحجار الصغيرة جدًا، كما في الدفتر.",

  holdoutAria: "السعر الفعلي مقابل السعر المتوقع لماسات مجموعة الاختبار",
  predictedPrice: "السعر المتوقع",
  actualPrice: "السعر الفعلي (مجموعة الاختبار)",
  perfectPrediction: "التنبؤ المثالي",
  thisDiamond: "هذه الماسة",
  curveAria: (target, x) => `${target} بتغيّر ${x}`,
  pSurvived: "احتمال النجاة",
  threshold: "عتبة القرار: 50%",

  teamEyebrow: "الناس اللي ورا التجارب",
  teamPhotoAlt: "فريق Model Lab",
  wholeTeam: "الفريق كله",
  teamPhotos: "صور الفريق",
  loadingPhotos: "بنحمّل الصور",
  photosMissing: (folder, example) => (
    <>
      حط الصور في فولدر {folder}، وسمّي كل صورة باسم صاحبها ({example})، وبعدين حدّث الصفحة.
    </>
  ),
  prevPhoto: "الصورة اللي فاتت",
  nextPhoto: "الصورة اللي بعدها",
  playSlideshow: "شغّل العرض",
  pauseSlideshow: "وقّف العرض",
  members: [
    "عبد الحميد الشوربجي",
    "عبد الرحمن أحمد عيد",
    "عبد الرحمن دياب",
    "محمد إيهاب",
    "طه أحمد",
    "رأفت أسامة",
    "سعيد عصام",
    "عمرو منصور",
  ],

  expTitle: (e) => AR_EXP[e.key]?.title ?? e.title,
  targetLabel: (e) => AR_EXP[e.key]?.target ?? e.targetLabel,
  steps: (e) => AR_EXP[e.key]?.steps ?? e.preprocessing,
  label: (s) => AR_INPUT[s.name]?.label ?? s.label,
  unit: (s) => (s.kind === "number" ? AR_INPUT[s.name]?.unit ?? s.unit : ""),
  hint: (s) => (s.hint ? AR_INPUT[s.name]?.hint ?? s.hint : ""),
  option: (s, i) => AR_INPUT[s.name]?.options?.[i] ?? s.optionLabels[i],
};

export const TEXT: Record<Lang, Text> = { en, ar };

const STORAGE_KEY = "modellab-lang";

/** Remembered choice, else Arabic. Storage can be unavailable (private mode), so every access is guarded. */
export function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "ar") return saved;
  } catch {
    /* fall through */
  }
  return "ar";
}

export function saveLang(lang: Lang) {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* not persisted; the choice still applies for this visit */
  }
}

export const I18n = createContext<{ lang: Lang; t: Text; setLang: (lang: Lang) => void }>({
  lang: "en",
  t: en,
  setLang: () => {},
});

export const useI18n = () => useContext(I18n);
export const useT = () => useContext(I18n).t;
