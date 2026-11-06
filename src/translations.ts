export type LanguageCode = 'ar' | 'en';

export interface Translation {
  name: string;
  nativeName: string;
  hero: string;
  calculator: string;
  log: string;
  glucoseMeter: string;
  scanDevice: string;
  scanning: string;
  stopScan: string;
  connect: string;
  syncRecords: string;
  disconnect: string;
  lastSync: string;
  heroCorner: string;
  icRatio: string;
  icDesc: string;
  breakfast: string;
  lunch: string;
  dinner: string;
  searchPlaceholder: string;
  amountOrWeight: string;
  insulinDose: string;
  totalCarbs: string;
  grams: string;
  units: string;
  save: string;
  onboardingTitle: string;
  onboardingDesc: string;
  heroNameLabel: string;
  startBtn: string;
  searchBtn: string;
  aiSearch: string;
  addFood: string;
  mealList: string;
  customFood: string;
  foodName: string;
  carbsPer100: string;
  uploadPdf: string;
  analyzing: string;
  weight: string;
  advices: string[];
  encouragements: string[];
  errorAi: string;
  saveSuccess: string;
  selectMeal: string;
  notFoundAi: string;
  itemsCount: string;
  emptyMeal: string;
  entriesCount: string;
  emptyLog: string;
  wordForYou: string;
  dailyAdvices: string;
  recorded: string;
  clearList: string;
  sugarStory: string;
  sugarStoryContent: {
    title: string;
    sections: { title: string; content: string }[];
  };
  dailyReadings: string;
  date: string;
  beforeBreakfast: string;
  afterBreakfast2h: string;
  beforeLunch: string;
  afterLunch2h: string;
  beforeDinner: string;
  afterDinner2h: string;
  beforeBed: string;
  duringSleep: string;
  notes: string;
  addRecord: string;
  filterByDate: string;
  allDates: string;
  webSearch: string;
  weightLabel: string;
  age: string;
  ageLabel: string;
  maxDoseLabel: string;
  emergencyMode: string;
  emergencyTitle: string;
  emergencyDesc: string;
  callAmbulance: string;
  tookSugar: string;
  nearestHospital: string;
  emergencyContacts: string;
  allergies: string;
  distressMessageHypo: string;
  distressMessageHyper: string;
  monthlyCheckMessage: string;
  monthlyCheckTable: { hba1c: string; avg: string; status: string }[];
  hba1cHeader: string;
  avgGlucoseHeader: string;
  statusHeader: string;
  doseLimitWarning: string;
  confirmDose: string;
  emergencyPhone: string;
  importFromContacts: string;
  medicalInfoNote: string;
  emergencyTab: string;
  emergencyGuide: string;
  emergencyGuideTitle: string;
  activeEmergency: string;
  emergencyHelp: string;
  low: string;
  midLow: string;
  good: string;
  midHigh: string;
  high: string;
  severeLow: string;
  mealContexts: {
    beforeBreakfast: string;
    afterBreakfast: string;
    beforeLunch: string;
    afterLunch: string;
    beforeDinner: string;
    afterDinner: string;
    beforeBed: string;
    duringSleep: string;
  };
  selectTime: string;
  cancel: string;
  confirm: string;
}

export const languages: Record<LanguageCode, { name: string, nativeName: string }> = {
  ar: { name: 'Arabic', nativeName: 'العربية' },
  en: { name: 'English', nativeName: 'English' },
};

export const translations: Record<LanguageCode, Translation> = {
  ar: {
    name: 'Arabic', nativeName: 'العربية',
    hero: 'بطل', calculator: 'الحاسبة', log: 'السجل', glucoseMeter: 'جهاز السكر', scanDevice: 'البحث عن جهاز', scanning: 'جاري البحث...', stopScan: 'إيقاف البحث', connect: 'اتصال', syncRecords: 'مزامنة القراءات', disconnect: 'فصل', lastSync: 'آخر مزامنة', heroCorner: 'ركن البطل',
    icRatio: 'معامل الكربوهيدرات', icDesc: 'كم جرام كربوهيدرات لكل وحدة أنسولين',
    breakfast: 'إفطار', lunch: 'غداء', dinner: 'عشاء',
    searchPlaceholder: 'ابحث عن وجبة...', amountOrWeight: 'الكمية او الوزن',
    insulinDose: 'جرعة الأنسولين', totalCarbs: 'إجمالي الكربوهيدرات',
    grams: 'جرام', units: 'وحدة', save: 'حفظ',
    onboardingTitle: 'مرحباً بك يا بطل!', onboardingDesc: 'لنبدأ رحلتك في إدارة صحتك بذكاء',
    heroNameLabel: 'ما هو اسم البطل؟', startBtn: 'انطلق يا بطل!',
    searchBtn: 'بحث', aiSearch: 'بحث ذكي (AI)', addFood: 'إضافة طعام', mealList: 'قائمة الوجبة',
    customFood: 'إضافة طعام مخصص', foodName: 'اسم الطعام', carbsPer100: 'كربوهيدرات لكل 100 جرام',
    uploadPdf: 'رفع ملف PDF', analyzing: 'جاري التحليل...', weight: 'الوزن (جرام)',
    advices: ["اشرب الكثير من الماء", "امشِ قليلاً بعد الوجبات", "افحص سكرك بانتظام", "تناول الألياف بكثرة", "احصل على قسط كافٍ من النوم", "احمل معك دائماً مصدراً للسكر السريع"],
    encouragements: ["أنت أقوى من السكري!", "يوم جديد، قوة جديدة!", "إدارة صحتك هي بطولة حقيقية", "نحن فخورون بك يا بطل!", "كل خطوة صغيرة هي انتصار كبير"],
    errorAi: "عذراً، حدث خطأ في الاتصال بالذكاء الاصطناعي",
    saveSuccess: "تم الحفظ بنجاح!",
    selectMeal: "اختر الوجبة",
    notFoundAi: "لم يتم العثور على نتائج. جرب البحث الذكي!",
    itemsCount: "أصناف",
    emptyMeal: "قائمة الطعام فارغة. ابدأ بإضافة أصناف!",
    entriesCount: "سجلات",
    emptyLog: "لا توجد سجلات بعد. ابدأ بحساب وجباتك!",
    wordForYou: "كلمة لك يا بطل،",
    dailyAdvices: "نصائح يومية",
    recorded: "مسجل",
    clearList: "مسح القائمة",
    sugarStory: 'حدوتة السكر',
    sugarStoryContent: {
      title: 'حدوتة سكرية بقلم أستاذ سكر',
      sections: [
        {
          title: 'مقدمة',
          content: 'كيف تضبط سكر طفلك البطل؟ يرتكز الضبط على أربعة أركان: التغذية الصحية المتوازنة، النشاط البدني، جرعات الأنسولين الدقيقة، والمتابعة الدورية. أهم خطوة في التغذية هي حساب الكربوهيدرات (النشويات) لمعرفة الجرعة المناسبة بدقة.'
        },
        {
          title: 'كيف يعمل البنكرياس؟',
          content: 'البنكرياس الطبيعي يفرز نوعين من الأنسولين: أصل مستمر طوال اليوم (قاعدي)، وجرعات سريعة مع الوجبات لتغطية الطعام. في السكري من النوع الأول، يتوقف البنكرياس عن العمل، فنقوم ببديله عبر نوعين من الأنسولين (قاعدي وسريع) لمحاكاة البنكرياس الطبيعي بشكل آمن.'
        },
        {
          title: 'النشويات والمؤشر الجلايسيمي',
          content: 'النشويات (مثل الخبز والأرز والفواكه) هي المصدر الرئيسي لارتفاع مستوى السكر. يختلف تأثيرها حسب سرعتها؛ فالعصائر ترفع السكر بلمح البصر، بينما الفاكهة الكاملة ترفعه ببطء. الدهون والبروتينات لا ترفع السكر فوراً لكنها تبطئ الهضم، مما قد يؤدي لارتفاع متأخر.'
        },
        {
          title: 'كيف أحسب كمية النشويات؟',
          content: 'طريقة الحساب بسيطة: نزن الطعام بميزان المطبخ الرقمي، ثم نضربه في نسبة النشويات الموجودة في الجرام. مثال: إذا كان لدينا 50 جرام خبز، والخبز يحتوي على 0.5 نشويات لكل جرام، تكون النتيجة: 50 × 0.5 = 25 جرام نشويات.'
        },
        {
          title: 'قراءة الملصق الغذائي والألياف',
          content: 'عند قراءة الجدول الغذائي على العبوات، انظر دائماً إلى: الكربوهيدرات الكلية (Carbohydrates) وحجم الحصة (Serving Size). إذا احتوت الحصة الواحدة (250 مل) على 10 جرام نشويات، وكان إجمالي العبوة يحتوي على 4 حصص، فإن إجمالي العبوة = 40 جرام نشويات.'
        },
        {
          title: 'معامل الكربوهيدرات (معامل النشويات)',
          content: 'هو عدد جرامات النشويات التي تغطيها وحدة واحدة من الأنسولين السريع. يحسبه الطبيب، ويمكن تقديره بقسمة 500 على مجموع جرعات الأنسولين اليومية. مثال: إذا كان المجموع 25 وحدة، فإن المعامل = 500 ÷ 25 = 20 (أي وحدة واحدة لكل 20 جرام نشويات).'
        },
        {
          title: 'معامل التصحيح (حساسية الأنسولين)',
          content: 'هو مقدار انخفاض مستوى السكر في الدم عند إعطاء وحدة واحدة من الأنسولين السريع. يحسب بقسمة 1800 على مجموع جرعات اليوم. مثال: إذا كان مجموع الجرعات 20 وحدة، فإن معامل التصحيح = 1800 ÷ 20 = 90 (أي وحدة واحدة تخفض السكر بمقدار 90 ملجم/دل).'
        },
        {
          title: 'حساب جرعة الأنسولين قبل الأكل',
          content: 'تتكون الجرعة من جزأين: 1) جرعة الطعام = (كمية النشويات ÷ معامل الكربوهيدرات). 2) جرعة التصحيح (إن كان السكر مرتفعاً) = (السكر الحالي - السكر المستهدف) ÷ معامل التصحيح. نجمع الجزأين للحصول على الجرعة النهائية. إذا كان السكر ممتازاً (70 إلى 130)، نحسب جرعة الطعام فقط.'
        },
        {
          title: 'علاج هبوط السكر (قاعدة 15)',
          content: 'إذا قل السكر عن 70 ملجم/دل، نطبق "قاعدة 15": يتناول الطفل 15 جرام نشويات سريعة الامتصاص (مثل نصف كوب عصير أو 3 معالق سكر ذائبة في ماء)، ننتظر 15 دقيقة ثم نعيد الفحص. إذا استمر الهبوط، نكرر الخطوات حتى يعود السكر للمعدل الطبيعي.'
        }
      ]
    },
    dailyReadings: 'جدول القراءات اليومية',
    date: 'التاريخ',
    beforeBreakfast: 'قبل الفطار',
    afterBreakfast2h: 'بعد الفطار بساعتين',
    beforeLunch: 'قبل الغداء',
    afterLunch2h: 'بعد الغداء بساعتين',
    beforeDinner: 'قبل العشاء',
    afterDinner2h: 'بعد العشاء بساعتين',
    beforeBed: 'قبل النوم',
    duringSleep: 'أثناء النوم',
    notes: 'ملاحظات',
    addRecord: 'إضافة سجل جديد',
    filterByDate: 'تصفية حسب التاريخ',
    allDates: 'كل التواريخ',
    webSearch: 'بحث ويب',
    age: 'العمر',
    ageLabel: 'كم عمر البطل؟',
    weightLabel: 'كم وزن البطل؟ (كجم)',
    maxDoseLabel: 'الحد الأقصى للجرعة اليومية (اختياري)',
    emergencyMode: 'وضع الطوارئ',
    emergencyTitle: '⚠️ حالة طوارئ سكر ⚠️',
    emergencyDesc: 'قراءتك منخفضة جداً وهناك خطر هبوط!',
    callAmbulance: 'اتصال بالإسعاف',
    tookSugar: 'أخذت سكر سريع ونسبتي ارتفعت',
    nearestHospital: 'أقرب مستشفى طوارئ',
    emergencyContacts: 'أرقام الطوارئ',
    allergies: 'الحساسية والأدوية',
    distressMessageHypo: 'حالة طوارئ سكر: أنا {name}، سكري الآن {reading} وهناك خطر هبوط حاد. موقعي: {location}',
    distressMessageHyper: 'حالة طوارئ سكر: أنا {name}، سكري الآن {reading} وهناك خطر ارتفاع حاد والتسمم الكيتوني. موقعي: {location}',
    monthlyCheckMessage: 'لقد مر شهر على تسجيلك المستمر! يرجى عمل تحليل نسبة السكر التراكمي (HbA1c) للاطمئنان على صحتك.',
    monthlyCheckTable: [
      { hba1c: '6.0%', avg: '126 mg/dL', status: 'ممتاز (قريب من الطبيعي)' },
      { hba1c: '7.0% (الهدف الذهبي)', avg: '154 mg/dL', status: 'ممتاز ومثالي للمرضى' },
      { hba1c: '8.0%', avg: '183 mg/dL', status: 'مقبول لكبار السن' },
      { hba1c: '9.0%', avg: '212 mg/dL', status: 'مرتفع (يحتاج تعديل علاج)' },
      { hba1c: '10.0%', avg: '240 mg/dL', status: 'مرتفع جداً وخطير' }
    ],
    hba1cHeader: 'نسبة السكر التراكمي (HbA1c)',
    avgGlucoseHeader: 'متوسط السكر (mg/dL)',
    statusHeader: 'حالة التحكم في السكري',
    doseLimitWarning: 'هذه الجرعة تتخطى حدك اليومي المعتاد، يرجى التأكد من الحسابات',
    confirmDose: 'تأكيد الجرعة',
    emergencyPhone: 'رقم هاتف للطوارئ',
    importFromContacts: 'استيراد من جهات الاتصال',
    medicalInfoNote: 'ملاحظة: بسبب قيود الخصوصية، لا يمكن للتطبيقات الوصول تلقائياً لمعلوماتك الطبية النظامية. يرجى إدخالها يدوياً أو اختيار جهة اتصال.',
    emergencyTab: 'الطوارئ',
    emergencyGuide: 'دليل التصرف في الطوارئ',
    emergencyGuideTitle: 'ماذا تفعل عند انخفاض السكر؟',
    activeEmergency: 'تفعيل وضع الطوارئ يدوياً',
    emergencyHelp: 'طلب مساعدة فورية',
    low: 'منخفض جداً (Low)',
    midLow: 'منخفض متوسط (Mid Low)',
    good: 'مثالي (Good)',
    midHigh: 'مرتفع متوسط (Mid High)',
    high: 'مرتفع جداً (High)',
    severeLow: 'هبوط حاد! (Severe Low)',
    mealContexts: {
      beforeBreakfast: 'قبل الإفطار',
      afterBreakfast: 'بعد الإفطار بساعتين',
      beforeLunch: 'قبل الغداء',
      afterLunch: 'بعد الغداء بساعتين',
      beforeDinner: 'قبل العشاء',
      afterDinner: 'بعد العشاء بساعتين',
      beforeBed: 'قبل النوم',
      duringSleep: 'أثناء النوم',
    },
    selectTime: 'اختر وقت القراءة',
    cancel: 'إلغاء',
    confirm: 'تأكيد',
  },
  en: {
    name: 'English', nativeName: 'English',
    hero: 'Hero', calculator: 'Calculator', log: 'Log', glucoseMeter: 'Glucose Meter', scanDevice: 'Scan for Device', scanning: 'Scanning...', stopScan: 'Stop Scan', connect: 'Connect', syncRecords: 'Sync Records', disconnect: 'Disconnect', lastSync: 'Last Sync', heroCorner: 'Hero Corner',
    icRatio: 'I:C Ratio', icDesc: 'Carbs per 1 unit of insulin',
    breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner',
    searchPlaceholder: 'Search for food...', amountOrWeight: 'Amount or Weight',
    insulinDose: 'Insulin Dose', totalCarbs: 'Total Carbs',
    grams: 'g', units: 'Units', save: 'Save',
    onboardingTitle: 'Welcome Hero!', onboardingDesc: 'Let\'s start your health journey',
    heroNameLabel: 'What is the Hero\'s name?', startBtn: 'Let\'s Go!',
    searchBtn: 'Search', aiSearch: 'AI Search', addFood: 'Add Food', mealList: 'Meal List',
    customFood: 'Add Custom Food', foodName: 'Food Name', carbsPer100: 'Carbs per 100g',
    uploadPdf: 'Upload PDF', analyzing: 'Analyzing...', weight: 'Weight (g)',
    advices: ["Drink plenty of water", "Walk a bit after meals", "Check your sugar regularly", "Eat plenty of fiber", "Get enough sleep", "Always carry a source of fast sugar"],
    encouragements: ["You are stronger than diabetes!", "New day, new strength!", "Managing your health is true heroism", "We are proud of you, Hero!", "Every small step is a big victory"],
    errorAi: "Sorry, an error occurred with the AI connection",
    saveSuccess: "Saved successfully!",
    selectMeal: "Select Meal",
    notFoundAi: "No results found. Try AI Search!",
    itemsCount: "items",
    emptyMeal: "Meal list is empty. Start adding items!",
    entriesCount: "entries",
    emptyLog: "No entries yet. Start calculating your meals!",
    wordForYou: "A word for you, Hero,",
    dailyAdvices: "Daily Advices",
    recorded: "recorded",
    clearList: "Clear List",
    sugarStory: 'Sugar Story',
    sugarStoryContent: {
      title: 'A Sugar Story by Professor Sugar',
      sections: [
        {
          title: 'Introduction',
          content: 'How to control my child\'s sugar? Through education, proper food, exercise, and regular follow-up. Proper nutrition depends on carb counting, knowing the I:C ratio, correction factor, and sensitivity factor.'
        },
        {
          title: 'How the Pancreas Works',
          content: 'The pancreas secretes insulin all day (Basal) and extra for meals (Bolus). In Type 1, the pancreas stops working, requiring external insulin. Mixed insulin is not recommended for Type 1 as it causes instability.'
        },
        {
          title: 'Carbs and Glycemic Index',
          content: 'Carbohydrates are mainly responsible for raising blood sugar. They vary in speed (Glycemic Index). Juice raises sugar faster than whole fruit. Fats and proteins slow down carb absorption.'
        },
        {
          title: 'Calculating Carbs',
          content: 'Formula: Food weight × Carb content per gram. Use a digital scale and carb tables. Example: 50g bread (0.5 carbs per gram) = 25g carbs.'
        },
        {
          title: 'Fiber and Food Labels',
          content: 'Fiber less than 5g is not subtracted. Food labels show Carbohydrates and Serving Size. If a 1000g pack has 250g servings with 10g carbs each, the total is 40g carbs.'
        },
        {
          title: 'I:C Ratio',
          content: 'The amount of carbs covered by 1 unit of insulin. Calculated as 500 ÷ Total Daily Dose. Example: Total dose 25 units, Ratio = 500 ÷ 25 = 20. 1 unit covers 20g carbs.'
        },
        {
          title: 'Correction Factor (ISF)',
          content: 'How much 1 unit of rapid insulin lowers blood sugar. Calculated as 1800 ÷ Total Daily Dose. Example: Total dose 20 units, ISF = 1800 ÷ 20 = 90. 1 unit lowers sugar by 90 mg/dL.'
        },
        {
          title: 'Pre-meal Dose Calculation',
          content: 'Dose = (Carbs ÷ I:C Ratio) + (Sugar deviation from target ÷ ISF). If sugar is very high (>250), correct and wait before eating. If between 70-130, calculate for food only.'
        },
        {
          title: 'Hypoglycemia and Sensitivity',
          content: 'For sugar <70, follow the Rule of 15. Sensitivity Factor = ISF ÷ I:C Ratio. Fast carbs needed = (80 - Current Sugar) ÷ Sensitivity Factor. Example: Factor 6, Sugar 56, need (80-56)÷6 = 4g fast carbs.'
        },
        {
          title: 'Conclusion and Dedication',
          content: 'This work is an ongoing charity. We ask you to pray for mercy and forgiveness for my father. We wish all our heroes a healthy and happy life.'
        }
      ]
    },
    dailyReadings: 'Daily Readings Table',
    date: 'Date',
    beforeBreakfast: 'Before Breakfast',
    afterBreakfast2h: '2h After Breakfast',
    beforeLunch: 'Before Lunch',
    afterLunch2h: '2h After Lunch',
    beforeDinner: 'Before Dinner',
    afterDinner2h: '2h After Dinner',
    beforeBed: 'Before Bed',
    duringSleep: 'During Sleep',
    notes: 'Notes',
    addRecord: 'Add New Record',
    filterByDate: 'Filter by Date',
    allDates: 'All Dates',
    webSearch: 'Web Search',
    age: 'Age',
    ageLabel: 'How old is the Hero?',
    weightLabel: 'What is the Hero\'s weight? (kg)',
    maxDoseLabel: 'Max Daily Dose (Optional)',
    emergencyMode: 'Emergency Mode',
    emergencyTitle: '⚠️ Diabetes Emergency ⚠️',
    emergencyDesc: 'Your reading is very low, danger of severe hypo!',
    callAmbulance: 'Call Ambulance',
    tookSugar: 'I took fast sugar and I\'m okay',
    nearestHospital: 'Nearest Emergency Hospital',
    emergencyContacts: 'Emergency Contacts',
    allergies: 'Allergies & Medications',
    distressMessageHypo: 'Diabetes Emergency: I am {name}, my sugar is {reading} and there is a risk of severe hypo. My location: {location}',
    distressMessageHyper: 'Diabetes Emergency: I am {name}, my sugar is {reading} and there is a risk of severe hyperglycemia/DKA. My location: {location}',
    monthlyCheckMessage: 'You have completed a month of logging! Please have your HbA1c (glycated hemoglobin) levels analyzed to check your health.',
    monthlyCheckTable: [
      { hba1c: '6.0%', avg: '126 mg/dL', status: 'Excellent (Near Normal)' },
      { hba1c: '7.0% (Golden Goal)', avg: '154 mg/dL', status: 'Excellent and Ideal for patients' },
      { hba1c: '8.0%', avg: '183 mg/dL', status: 'Acceptable for elderly' },
      { hba1c: '9.0%', avg: '212 mg/dL', status: 'High (Needs treatment adjustment)' },
      { hba1c: '10.0%', avg: '240 mg/dL', status: 'Very High and Dangerous' }
    ],
    hba1cHeader: 'HbA1c',
    avgGlucoseHeader: 'Average Glucose (mg/dL)',
    statusHeader: 'Diabetes Control Status',
    doseLimitWarning: 'This dose exceeds your usual daily limit, please double check the calculation.',
    confirmDose: 'Confirm Dose',
    emergencyPhone: 'Emergency Phone Number',
    importFromContacts: 'Import from Contacts',
    medicalInfoNote: 'Note: Due to privacy restrictions, apps cannot automatically access your system Medical ID. Please enter info manually or pick a contact.',
    emergencyTab: 'Emergency',
    emergencyGuide: 'Emergency Action Guide',
    emergencyGuideTitle: 'What to do during Hypoglycemia?',
    activeEmergency: 'Activate Emergency Mode Manually',
    emergencyHelp: 'Get Immediate Help',
    low: 'Low',
    midLow: 'Mid Low',
    good: 'Good',
    midHigh: 'Mid High',
    high: 'High',
    severeLow: 'Severe Low!',
    mealContexts: {
      beforeBreakfast: 'Before Breakfast',
      afterBreakfast: '2h After Breakfast',
      beforeLunch: 'Before Lunch',
      afterLunch: '2h After Lunch',
      beforeDinner: 'Before Dinner',
      afterDinner: '2h After Dinner',
      beforeBed: 'Before Bed',
      duringSleep: 'During Sleep',
    },
    selectTime: 'Select Reading Time',
    cancel: 'Cancel',
    confirm: 'Confirm',
  }
};
