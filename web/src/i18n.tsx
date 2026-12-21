import { createContext, useContext, type ReactNode } from "react";
import type { ChoiceInput, Experiment, InputSpec } from "./api";

export type Lang = "en" | "ar";

const money = (v: number) => `${v < 0 ? "−" : ""}$${Math.abs(Math.round(v)).toLocaleString("en-US")}`;
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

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

  brand: "Kalam Data",
  signLabel: "Kalam Data (كلام داتا): a hanging café sign with a glass of tea on top",
  backToGallery: "Kalam Data, back to gallery",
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
    "diamonds-simple": "One line",
    "diamonds-linear": "Linear",
    "diamonds-poly": "Polynomial",
    "depression-logreg": "Logistic",
    "depression-tree": "Tree",
    "depression-knn": "KNN",
    "depression-nb": "Bayes",
    "depression-svm": "SVM",
  } as Record<string, string>,

  // Gallery
  galleryEyebrow: "A machine learning project in eight experiments",
  galleryTitle: ["Ask a model.", "Change one thing.", "See what moves."],
  blurb: {
    "diamonds-simple": {
      question: "How far can a diamond's weight alone take you towards its price?",
      model: "Simple linear regression",
      data: "Diamonds · 50,388 stones",
    },
    "depression-logreg": {
      question: "From a student's health, relationships and studies, how likely is depression?",
      model: "Logistic regression",
      data: "Students · 4,464 surveyed",
    },
    "depression-tree": {
      question: "Can three yes/no questions tell whether a student is depressed?",
      model: "Decision tree, depth 3",
      data: "Students · 4,464 surveyed",
    },
    "depression-knn": {
      question: "What did the five most similar students report?",
      model: "K-nearest neighbours, k = 5",
      data: "Students · 4,464 surveyed",
    },
    "depression-nb": {
      question: "What if every answer counted as independent evidence?",
      model: "Gaussian naive Bayes",
      data: "Students · 4,464 surveyed",
    },
    "depression-svm": {
      question: "Where is the widest boundary between depressed and not?",
      model: "Support vector machine",
      data: "Students · 4,464 surveyed",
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
  heroSub: "Eight models trained on real data: diamond prices and student depression. Change one input and watch the prediction move.",
  heroCta: "Start with one line",
  probeFor: (c: string) => `for a ${c} carat diamond`,
  probePinned: (c: string, p: string) => `Pinned: ${c} ct at ${p}`,
  probeHint: "The simple model's line over 500 real diamonds. Point at the chart to weigh a stone; click to pin it.",
  probeAria: "Diamond weight in carats; the model's price follows",
  chapterDiamonds: "What is this diamond worth?",
  chapterDiamondsLede: "Three regressions on 53,920 stones, from weight alone to nine features that bend and interact.",
  chapterStudents: "Is this student at risk?",
  chapterStudentsLede: "Five classifiers on 4,464 surveyed students, each drawing the line between depressed and not in its own way.",
  arrowGo: "→",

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
  trainingStudents: "training students (depressed on top)",
  trainingDiamonds: "training diamonds",
  yourInput: "your input",

  // Controls
  scaleDims: "Scale x, y, z with carat (keeps the stone's proportions)",
  was: "was",
  decrease: (label: string) => `Decrease ${label}`,
  increase: (label: string) => `Increase ${label}`,

  // Result
  prediction: "Prediction",
  predictedYes: "Predicted: depressed",
  predictedNo: "Predicted: not depressed",
  actualYes: "depressed",
  actualNo: "not depressed",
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
  barYes: "Depressed",
  barNo: "Not depressed",
  yesPercent: (n: number) => `Depressed ${n} percent`,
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
  precisionYes: "Precision (depressed)",
  recallYes: "Recall (depressed)",
  confusionCaption: (n: number) => `Confusion matrix, ${n} students`,
  predNo: "Pred. not depressed",
  predYes: "Pred. depressed",
  rowNo: "Not depressed",
  rowYes: "Depressed",
  r2Test: "R² test",
  r2Train: "R² train",
  mae: "Mean abs. error",
  rmse: "RMSE",
  diamondCounts: (test: string, train: string) => `${test} test diamonds, ${train} training.`,
  studentCounts: (test: string, train: string) => `${test} test students, ${train} training.`,
  notes: {
    "diamonds-simple": (e: Experiment) =>
      ` One straight line: price = ${money(e.extras.intercept!)} + ${money(e.extras.coefficients!.carat)} × carat. ` +
      "The most expensive stones were removed as outliers first, so the line never sees them.",
    "diamonds-linear": () => " Linear prices can dip below $0 for very small stones, as in the notebook.",
    "diamonds-poly": () => " The notebook prints the error as “MSE: 401.64”; that figure is the mean absolute error.",
    "depression-knn": () =>
      " k was picked by its score on this same test set, so the test accuracy is slightly optimistic.",
    "depression-svm": (e: Experiment) =>
      ` The notebook also retrained without Health condition: accuracy fell to ${pct(e.metrics.without_health.accuracy)}` +
      ` and only ${pct(e.metrics.without_health.recall_1)} of depressed students were caught.`,
  } as Record<string, (e: Experiment) => string>,
  healthNote:
    " Every student with a Critical health condition in this data is depressed, and every one with Good health is not, so Health condition does most of the work.",

  // Charts
  holdoutAria: "Actual versus predicted price for held-out diamonds",
  predictedPrice: "Predicted price",
  actualPrice: "Actual price (held-out test set)",
  perfectPrediction: "perfect prediction",
  thisDiamond: "This diamond",
  curveAria: (target: string, x: string) => `${target} as ${x} varies`,
  pYes: "P(depressed)",
  threshold: "Decision threshold: 50%",

  // Team
  teamEyebrow: "The people behind the experiments",
  teamPhotoAlt: "The Kalam Data team",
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

const DEP_DUMMIES_AR = "ترميز One-hot للمتغيرات الفئوية الثمانية مع حذف المستوى الأول من كل منها";
const DEP_MAP_AR = "تحويل Depression إلى 1 (Yes) و0 (No)";
const DEP_SCALE_AR =
  "StandardScaler على Age وCurrent_semester وCost_without_study (دون CGPA)، مُدرَّب على بيانات التدريب فقط";
const DEP_STEPS_AR = [
  DEP_DUMMIES_AR,
  DEP_MAP_AR,
  "تقسيم البيانات بنسبة 70/30 بين التدريب والاختبار، random_state=101 (دون stratify)",
  DEP_SCALE_AR,
];

const AR_EXP: Record<string, { title: string; target: string; steps: string[] }> = {
  "diamonds-simple": {
    title: "تسعير ألماظة بوزنها",
    target: "السعر المتوقع",
    steps: [
      "حُذف عمود الفهرس و20 صفًا تساوي فيها x أو y أو z صفرًا",
      "حُذفت 3,532 قيمة شاذة في السعر (6.6%) بقاعدة 1.5 × IQR: استُبعدت الأسعار الأعلى من $11,885",
      "الإبقاء على متغير واحد فقط هو القيراط (carat)",
      "تقسيم البيانات بنسبة 70/30 بين التدريب والاختبار، random_state=101",
      "LinearRegression(): خط مستقيم واحد، السعر = الثابت + الميل × القيراط",
    ],
  },
  "depression-logreg": {
    title: "الطالب ده مكتئب؟ إجابة لوجستية",
    target: "احتمال الاكتئاب",
    steps: [
      DEP_DUMMIES_AR,
      DEP_MAP_AR,
      "تقسيم البيانات بنسبة 70/30 بين التدريب والاختبار مع الحفاظ على نسب Depression (stratify)، random_state=101",
      DEP_SCALE_AR,
      "LogisticRegression() بالإعدادات الافتراضية",
    ],
  },
  "depression-tree": {
    title: "الطالب ده مكتئب؟ تلات أسئلة آه أو لأ",
    target: "احتمال الاكتئاب",
    steps: [
      ...DEP_STEPS_AR,
      "DecisionTreeClassifier(criterion='entropy', max_depth=3, random_state=0): ثلاثة أسئلة على الأكثر لكل إجابة",
    ],
  },
  "depression-knn": {
    title: "الطالب ده مكتئب؟ اسأل أقرب الجيران",
    target: "احتمال الاكتئاب",
    steps: [
      ...DEP_STEPS_AR,
      "جُرّبت قيم k = 1، 3، …، 39 واختيرت صاحبة أعلى دقة على الاختبار: k = 5",
      "KNeighborsClassifier(n_neighbors=5): الإجابة تصويت بين أكثر 5 طلاب تشابهًا",
    ],
  },
  "depression-nb": {
    title: "الطالب ده مكتئب؟ وزن الأدلة",
    target: "احتمال الاكتئاب",
    steps: [
      ...DEP_STEPS_AR,
      "GaussianNB(): يُعامَل كل عمود دليلًا مستقلًا، وتُجمع الأدلة بقاعدة بايز",
    ],
  },
  "depression-svm": {
    title: "الطالب ده مكتئب؟ أوسع هامش فاصل",
    target: "احتمال الاكتئاب",
    steps: [
      "تقسيم البيانات بنسبة 80/20 بين التدريب والاختبار مع الحفاظ على نسب Depression (stratify)، random_state=42",
      "OneHotEncoder للمتغيرات الفئوية الثمانية مع الإبقاء على كل المستويات",
      "StandardScaler للمتغيرات الرقمية الأربعة (Age وCurrent_semester وCGPA وCost_without_study)",
      "SVC() بالإعدادات الافتراضية (نواة RBF، C=1)؛ الاحتمالات المعروضة هنا مأخوذة من Platt scaling",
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
  Health_condition: {
    label: "الحالة الصحية",
    hint: "أقوى إشارة في البيانات دي؛ شوف «آلية العمل»",
    options: ["جيدة", "عادية", "غير طبيعية", "حرجة"],
  },
  Gender: { label: "النوع", options: ["أنثى", "ذكر"] },
  Relationship_status: { label: "الحالة العاطفية", options: ["سنجل", "في علاقة", "معقّدة"] },
  Marital_status: { label: "الحالة الاجتماعية", options: ["غير متزوج", "متزوج", "منفصل"] },
  Family_background: { label: "المستوى المادي للأسرة", options: ["متوسط أدنى", "متوسط", "غني"] },
  Living_style: { label: "السكن", options: ["سكن عزّاب", "مع الأسرة"] },
  friend_circle: { label: "عنده شلة صحاب", options: ["آه", "لأ"] },
  Home_division: {
    label: "المحافظة (Division)",
    hint: "تقسيم إداري في بنجلاديش",
    options: ["باريسال", "شيتاجونج", "دكا", "خولنا", "ميمنسينج", "راجشاهي", "رانجبور", "سيلهيت"],
  },
  Age: { label: "العمر", unit: "سنة" },
  Current_semester: { label: "الترم الحالي" },
  CGPA: { label: "المعدل التراكمي (CGPA)", hint: "من 4.00" },
  Cost_without_study: { label: "مصاريف المعيشة (من غير الدراسة)" },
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

  brand: "كلام داتا",
  signLabel: "كلام داتا: يافطة قهوة متعلّقة وفوقها كوباية شاي",
  backToGallery: "كلام داتا، ارجع للمعرض",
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
    "diamonds-simple": "خط واحد",
    "diamonds-linear": "خطي",
    "diamonds-poly": "متعدد الحدود",
    "depression-logreg": "لوجستي",
    "depression-tree": "شجرة",
    "depression-knn": "KNN",
    "depression-nb": "بايز",
    "depression-svm": "SVM",
  },

  galleryEyebrow: "مشروع تعلّم آلي في ثماني تجارب",
  galleryTitle: ["اسأل موديل.", "غيّر حاجة واحدة.", "وشوف إيه اللي هيتحرك."],
  blurb: {
    "diamonds-simple": {
      question: "وزن الألماظة لوحده يقدر يوصّلنا لسعرها لحد فين؟",
      model: "انحدار خطي بسيط",
      data: "ألماظ · 50,388 حجر",
    },
    "depression-logreg": {
      question: "من صحة الطالب وعلاقاته ودراسته، احتمال يكون عنده اكتئاب قد إيه؟",
      model: "انحدار لوجستي",
      data: "طلاب · 4,464 في الاستبيان",
    },
    "depression-tree": {
      question: "تلات أسئلة إجابتها آه أو لأ تكفي نعرف الطالب مكتئب ولا لأ؟",
      model: "شجرة قرار بعمق 3",
      data: "طلاب · 4,464 في الاستبيان",
    },
    "depression-knn": {
      question: "أقرب خمس طلاب شبهه قالوا إيه؟",
      model: "أقرب الجيران، k = 5",
      data: "طلاب · 4,464 في الاستبيان",
    },
    "depression-nb": {
      question: "لو كل إجابة اتحسبت دليل مستقل لوحدها؟",
      model: "بايز الساذج (Gaussian)",
      data: "طلاب · 4,464 في الاستبيان",
    },
    "depression-svm": {
      question: "فين أوسع حد فاصل بين المكتئب واللي مش مكتئب؟",
      model: "آلة متجهات الدعم (SVM)",
      data: "طلاب · 4,464 في الاستبيان",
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
  heroSub: "تمن موديلات متدربة على داتا حقيقية: أسعار الألماظ واكتئاب الطلبة. غيّر مدخل واحد وشوف التوقع بيتحرك إزاي.",
  heroCta: "ابدأ بخط واحد",
  probeFor: (c: string) => `لألماظة وزنها ${c} قيراط`,
  probePinned: (c: string, p: string) => `متثبّت: ${c} قيراط بـ ${p}`,
  probeHint: "خط الموديل البسيط فوق ٥٠٠ ألماظة حقيقية. حرّك على الرسم عشان توزن حجر، ودوس عشان تثبّته.",
  probeAria: "وزن الألماظة بالقيراط، والسعر المتوقع بيتبعه",
  chapterDiamonds: "الألماظة دي تسوى كام؟",
  chapterDiamondsLede: "تلات انحدارات على ٥٣٬٩٢٠ حجر، من الوزن لوحده لحد تسع خصائص بتنحني وتأثر في بعض.",
  chapterStudents: "الطالب ده في خطر؟",
  chapterStudentsLede: "خمس مصنّفات على ٤٬٤٦٤ طالب، كل واحد بيرسم الحد بين مكتئب ومش مكتئب بطريقته.",
  arrowGo: "←",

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
  trainingStudents: "طلاب بيانات التدريب (المكتئبون في الأعلى)",
  trainingDiamonds: "ماسات بيانات التدريب",
  yourInput: "مدخلاتك",

  scaleDims: "غيّر x وy وz مع القيراط (عشان الحجر يفضل بنفس نسبه)",
  was: "كان",
  decrease: (label) => `قلّل ${label}`,
  increase: (label) => `زوّد ${label}`,

  prediction: "التنبؤ",
  predictedYes: "التنبؤ: مكتئب",
  predictedNo: "التنبؤ: غير مكتئب",
  actualYes: "مكتئب",
  actualNo: "غير مكتئب",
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
  barYes: "مكتئب",
  barNo: "غير مكتئب",
  yesPercent: (n) => `احتمال الاكتئاب ${n} بالمئة`,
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
  precisionYes: "الضبط (Precision) للمكتئبين",
  recallYes: "الاستدعاء (Recall) للمكتئبين",
  confusionCaption: (n) => `مصفوفة الالتباس، ${n} طالبًا`,
  predNo: "المتوقع: غير مكتئب",
  predYes: "المتوقع: مكتئب",
  rowNo: "غير مكتئب",
  rowYes: "مكتئب",
  r2Test: "R² للاختبار",
  r2Train: "R² للتدريب",
  mae: "متوسط الخطأ المطلق",
  rmse: "RMSE",
  diamondCounts: (test, train) => `${test} ماسة للاختبار، و${train} للتدريب.`,
  studentCounts: (test, train) => `${test} طالبًا للاختبار، و${train} للتدريب.`,
  notes: {
    "diamonds-simple": (e) =>
      ` خط مستقيم واحد: السعر = \u2066${money(e.extras.intercept!)} + ${money(e.extras.coefficients!.carat)} × القيراط\u2069. ` +
      "حُذفت أغلى الأحجار أولًا بوصفها قيمًا شاذة، فلا يراها الخط أبدًا.",
    "diamonds-linear": () => " قد تنخفض الأسعار في النموذج الخطي إلى ما دون $0 للأحجار الصغيرة جدًا، كما في الدفتر.",
    "diamonds-poly": () => " يطبع الدفتر الخطأ بصيغة “MSE: 401.64”، غير أن هذا الرقم هو في الحقيقة متوسط الخطأ المطلق.",
    "depression-knn": () => " اختيرت قيمة k بحسب نتيجتها على مجموعة الاختبار نفسها، لذا فدقة الاختبار متفائلة قليلًا.",
    "depression-svm": (e) =>
      ` أعاد الدفتر التدريب أيضًا دون متغير الحالة الصحية: انخفضت الدقة إلى \u2066${pct(e.metrics.without_health.accuracy)}\u2069` +
      `، ولم يُكتشف سوى \u2066${pct(e.metrics.without_health.recall_1)}\u2069 من الطلاب المكتئبين.`,
  },
  healthNote:
    " في هذه البيانات، كل طالب حالته الصحية «حرجة» مكتئب، وكل طالب حالته «جيدة» غير مكتئب، لذا تقوم الحالة الصحية بمعظم العمل.",

  holdoutAria: "السعر الفعلي مقابل السعر المتوقع لماسات مجموعة الاختبار",
  predictedPrice: "السعر المتوقع",
  actualPrice: "السعر الفعلي (مجموعة الاختبار)",
  perfectPrediction: "التنبؤ المثالي",
  thisDiamond: "هذه الماسة",
  curveAria: (target, x) => `${target} بتغيّر ${x}`,
  pYes: "احتمال الاكتئاب",
  threshold: "عتبة القرار: 50%",

  teamEyebrow: "الناس اللي ورا التجارب",
  teamPhotoAlt: "فريق كلام داتا",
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

const STORAGE_KEY = "kalamdata-lang";
/** The key from before the rename, read once so returning visitors keep their language. */
const OLD_STORAGE_KEY = "modellab-lang";

/** Remembered choice, else Arabic. Storage can be unavailable (private mode), so every access is guarded. */
export function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(OLD_STORAGE_KEY);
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
