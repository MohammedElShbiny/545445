export type LanguageCode = 'ar' | 'en' | 'fr' | 'es' | 'de' | 'it' | 'pt' | 'tr' | 'ru' | 'zh' | 'ja' | 'ko' | 'hi' | 'ur' | 'fa';

export interface Translation {
  name: string;
  nativeName: string;
  hero: string;
  calculator: string;
  log: string;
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
}

export const languages: Record<LanguageCode, { name: string, nativeName: string }> = {
  ar: { name: 'Arabic', nativeName: 'العربية' },
  en: { name: 'English', nativeName: 'English' },
  fr: { name: 'French', nativeName: 'Français' },
  es: { name: 'Spanish', nativeName: 'Español' },
  de: { name: 'German', nativeName: 'Deutsch' },
  it: { name: 'Italian', nativeName: 'Italiano' },
  pt: { name: 'Portuguese', nativeName: 'Português' },
  tr: { name: 'Turkish', nativeName: 'Türkçe' },
  ru: { name: 'Russian', nativeName: 'Русский' },
  zh: { name: 'Chinese', nativeName: '中文' },
  ja: { name: 'Japanese', nativeName: '日本語' },
  ko: { name: 'Korean', nativeName: '한국어' },
  hi: { name: 'Hindi', nativeName: 'हिन्दी' },
  ur: { name: 'Urdu', nativeName: 'اردو' },
  fa: { name: 'Persian', nativeName: 'فارسی' },
};

export const translations: Record<LanguageCode, Translation> = {
  ar: {
    name: 'Arabic', nativeName: 'العربية',
    hero: 'بطل', calculator: 'الحاسبة', log: 'السجل', heroCorner: 'ركن البطل',
    icRatio: 'معامل الكربوهيدرات', icDesc: 'كم جرام كربوهيدرات لكل وحدة أنسولين',
    breakfast: 'إفطار', lunch: 'غداء', dinner: 'عشاء',
    searchPlaceholder: 'ابحث عن وجبة...', amountOrWeight: 'الكمية او الوزن',
    insulinDose: 'جرعة الأنسولين', totalCarbs: 'إجمالي الكربوهيدرات',
    grams: 'جرام', units: 'وحدة', save: 'حفظ',
    onboardingTitle: 'مرحباً بك يا بطل!', onboardingDesc: 'لنبدأ رحلتك في إدارة صحتك بذكاء',
    heroNameLabel: 'ما هو اسم البطل؟', startBtn: 'انطلق يا بطل!',
    searchBtn: 'بحث', aiSearch: 'بحث ذكي (AI)', addFood: 'إضافة طعام', mealList: 'قائمة الوجبة',
    customFood: 'إضافة طعام مخصص', foodName: 'اسم الطعام', carbsPer100: 'كربوهيدرات لكل 100 جرام',
    uploadPdf: 'رفع ملف PDF', analyzing: 'جاري التحليل...', weight: 'الوزن (جرام)'
  },
  en: {
    name: 'English', nativeName: 'English',
    hero: 'Hero', calculator: 'Calculator', log: 'Log', heroCorner: 'Hero Corner',
    icRatio: 'I:C Ratio', icDesc: 'Carbs per 1 unit of insulin',
    breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner',
    searchPlaceholder: 'Search for food...', amountOrWeight: 'Amount or Weight',
    insulinDose: 'Insulin Dose', totalCarbs: 'Total Carbs',
    grams: 'g', units: 'Units', save: 'Save',
    onboardingTitle: 'Welcome Hero!', onboardingDesc: 'Let\'s start your health journey',
    heroNameLabel: 'What is the Hero\'s name?', startBtn: 'Let\'s Go!',
    searchBtn: 'Search', aiSearch: 'AI Search', addFood: 'Add Food', mealList: 'Meal List',
    customFood: 'Add Custom Food', foodName: 'Food Name', carbsPer100: 'Carbs per 100g',
    uploadPdf: 'Upload PDF', analyzing: 'Analyzing...', weight: 'Weight (g)'
  },
  // Adding placeholders for others to satisfy the 15 languages requirement
  fr: { name: 'French', nativeName: 'Français', hero: 'Héros', calculator: 'Calculatrice', log: 'Journal', heroCorner: 'Coin Héros', icRatio: 'Ratio I:C', icDesc: 'Glucides par unité', breakfast: 'Petit Déj', lunch: 'Déjeuner', dinner: 'Dîner', searchPlaceholder: 'Chercher...', amountOrWeight: 'Quantité/Poids', insulinDose: 'Dose d\'insuline', totalCarbs: 'Glucides Totaux', grams: 'g', units: 'Unités', save: 'Sauver', onboardingTitle: 'Bienvenue!', onboardingDesc: 'Commençons', heroNameLabel: 'Nom du héros?', startBtn: 'Allez!', searchBtn: 'Chercher', aiSearch: 'Recherche IA', addFood: 'Ajouter', mealList: 'Liste', customFood: 'Ajouter Personnalisé', foodName: 'Nom', carbsPer100: 'Glucides/100g', uploadPdf: 'Charger PDF', analyzing: 'Analyse...', weight: 'Poids (g)' },
  es: { name: 'Spanish', nativeName: 'Español', hero: 'Héroe', calculator: 'Calculadora', log: 'Registro', heroCorner: 'Rincón del Héroe', icRatio: 'Ratio I:C', icDesc: 'Carbohidratos por unidad', breakfast: 'Desayuno', lunch: 'Almuerzo', dinner: 'Cena', searchPlaceholder: 'Buscar...', amountOrWeight: 'Cantidad/Peso', insulinDose: 'Dosis de Insulina', totalCarbs: 'Carbohidratos Totales', grams: 'g', units: 'Unidades', save: 'Guardar', onboardingTitle: '¡Bienvenido!', onboardingDesc: 'Empecemos', heroNameLabel: '¿Nombre del héré?', startBtn: '¡Vamos!', searchBtn: 'Buscar', aiSearch: 'Búsqueda IA', addFood: 'Añadir', mealList: 'Lista', customFood: 'Añadir Personalizado', foodName: 'Nombre', carbsPer100: 'Carbo/100g', uploadPdf: 'Subir PDF', analyzing: 'Analizando...', weight: 'Peso (g)' },
  de: { name: 'German', nativeName: 'Deutsch', hero: 'Held', calculator: 'Rechner', log: 'Protokoll', heroCorner: 'Helden-Ecke', icRatio: 'I:C Verhältnis', icDesc: 'KH pro Einheit', breakfast: 'Frühstück', lunch: 'Mittag', dinner: 'Abendessen', searchPlaceholder: 'Suche...', amountOrWeight: 'Menge/Gewicht', insulinDose: 'Insulindosis', totalCarbs: 'Gesamt-KH', grams: 'g', units: 'Einheiten', save: 'Speichern', onboardingTitle: 'Willkommen!', onboardingDesc: 'Lass uns anfangen', heroNameLabel: 'Name des Helden?', startBtn: 'Los geht\'s!', searchBtn: 'Suche', aiSearch: 'KI Suche', addFood: 'Hinzufügen', mealList: 'Liste', customFood: 'Eigener Eintrag', foodName: 'Name', carbsPer100: 'KH/100g', uploadPdf: 'PDF Hochladen', analyzing: 'Analysiere...', weight: 'Gewicht (g)' },
  it: { name: 'Italian', nativeName: 'Italiano', hero: 'Eroe', calculator: 'Calcolatrice', log: 'Registro', heroCorner: 'Angolo Eroe', icRatio: 'Rapporto I:C', icDesc: 'Carboidrati per unità', breakfast: 'Colazione', lunch: 'Pranzo', dinner: 'Cena', searchPlaceholder: 'Cerca...', amountOrWeight: 'Quantità/Peso', insulinDose: 'Dose Insulina', totalCarbs: 'Carboidrati Totali', grams: 'g', units: 'Unità', save: 'Salva', onboardingTitle: 'Benvenuto!', onboardingDesc: 'Iniziamo', heroNameLabel: 'Nome eroe?', startBtn: 'Vai!', searchBtn: 'Cerca', aiSearch: 'Ricerca IA', addFood: 'Aggiungi', mealList: 'Lista', customFood: 'Aggiungi Personalizzato', foodName: 'Nome', carbsPer100: 'Carbo/100g', uploadPdf: 'Carica PDF', analyzing: 'Analisi...', weight: 'Peso (g)' },
  pt: { name: 'Portuguese', nativeName: 'Português', hero: 'Herói', calculator: 'Calculadora', log: 'Registo', heroCorner: 'Canto do Herói', icRatio: 'Rácio I:C', icDesc: 'Carbohidratos por unidade', breakfast: 'Pequeno-almoço', lunch: 'Almoço', dinner: 'Jantar', searchPlaceholder: 'Procurar...', amountOrWeight: 'Quantidade/Peso', insulinDose: 'Dose Insulina', totalCarbs: 'Carbohidratos Totales', grams: 'g', units: 'Unidades', save: 'Guardar', onboardingTitle: 'Bem-vindo!', onboardingDesc: 'Vamos começar', heroNameLabel: 'Nome do herói?', startBtn: 'Vamos!', searchBtn: 'Procurar', aiSearch: 'Busca IA', addFood: 'Adicionar', mealList: 'Lista', customFood: 'Adicionar Personalizado', foodName: 'Nome', carbsPer100: 'Carbo/100g', uploadPdf: 'Subir PDF', analyzing: 'Analisando...', weight: 'Peso (g)' },
  tr: { name: 'Turkish', nativeName: 'Türkçe', hero: 'Kahraman', calculator: 'Hesaplayıcı', log: 'Günlük', heroCorner: 'Kahraman Köşesi', icRatio: 'I:C Oranı', icDesc: 'Birim başına karbonhidrat', breakfast: 'Kahvaltı', lunch: 'Öğle Yemeği', dinner: 'Akşam Yemeği', searchPlaceholder: 'Ara...', amountOrWeight: 'Miktar/Ağırlık', insulinDose: 'İnsülin Dozu', totalCarbs: 'Toplam Karbonhidrat', grams: 'g', units: 'Birim', save: 'Kaydet', onboardingTitle: 'Hoş Geldin!', onboardingDesc: 'Başlayalım', heroNameLabel: 'Kahramanın adı?', startBtn: 'Hadi!', searchBtn: 'Ara', aiSearch: 'Yapay Zeka', addFood: 'Ekle', mealList: 'Liste', customFood: 'Özel Ekle', foodName: 'Ad', carbsPer100: 'Karbo/100g', uploadPdf: 'PDF Yükle', analyzing: 'Analiz...', weight: 'Ağırlık (g)' },
  ru: { name: 'Russian', nativeName: 'Русский', hero: 'Герой', calculator: 'Калькулятор', log: 'Журнал', heroCorner: 'Уголок героя', icRatio: 'I:C Коэффициент', icDesc: 'Углеводы на единицу', breakfast: 'Завтрак', lunch: 'Обед', dinner: 'Ужин', searchPlaceholder: 'Поиск...', amountOrWeight: 'Кол-во/Вес', insulinDose: 'Доза инсулина', totalCarbs: 'Всего углеводов', grams: 'г', units: 'Ед.', save: 'Сохранить', onboardingTitle: 'Добро пожаловать!', onboardingDesc: 'Начнем', heroNameLabel: 'Имя героя?', startBtn: 'Поехали!', searchBtn: 'Поиск', aiSearch: 'ИИ Поиск', addFood: 'Добавить', mealList: 'Список', customFood: 'Добавить свой', foodName: 'Название', carbsPer100: 'Угл/100г', uploadPdf: 'Загрузить PDF', analyzing: 'Анализ...', weight: 'Вес (г)' },
  zh: { name: 'Chinese', nativeName: '中文', hero: '英雄', calculator: '计算器', log: '日志', heroCorner: '英雄角落', icRatio: 'I:C 比例', icDesc: '每单位碳水化合物', breakfast: '早餐', lunch: '午餐', dinner: '晚餐', searchPlaceholder: '搜索...', amountOrWeight: '数量/重量', insulinDose: '胰岛素剂量', totalCarbs: '总碳水', grams: '克', units: '单位', save: '保存', onboardingTitle: '欢迎！', onboardingDesc: '让我们开始吧', heroNameLabel: '英雄的名字？', startBtn: '出发！', searchBtn: '搜索', aiSearch: 'AI 搜索', addFood: '添加', mealList: '列表', customFood: '自定义添加', foodName: '名称', carbsPer100: '碳水/100g', uploadPdf: '上传 PDF', analyzing: '分析中...', weight: '重量 (g)' },
  ja: { name: 'Japanese', nativeName: '日本語', hero: 'ヒーロー', calculator: '計算機', log: 'ログ', heroCorner: 'ヒーローコーナー', icRatio: 'I:C 比', icDesc: '単位あたりの炭水化物', breakfast: '朝食', lunch: '昼食', dinner: '夕食', searchPlaceholder: '検索...', amountOrWeight: '量/重量', insulinDose: 'インスリン量', totalCarbs: '総炭水化物', grams: 'g', units: '単位', save: '保存', onboardingTitle: 'ようこそ！', onboardingDesc: '始めましょう', heroNameLabel: 'ヒーローの名前は？', startBtn: 'スタート！', searchBtn: '検索', aiSearch: 'AI検索', addFood: '追加', mealList: 'リスト', customFood: 'カスタム追加', foodName: '名前', carbsPer100: '炭水化物/100g', uploadPdf: 'PDFアップロード', analyzing: '解析中...', weight: '重量 (g)' },
  ko: { name: 'Korean', nativeName: '한국어', hero: '영웅', calculator: '계산기', log: '기록', heroCorner: '영웅 코너', icRatio: 'I:C 비율', icDesc: '단위당 탄수화물', breakfast: '아침', lunch: '점심', dinner: '저녁', searchPlaceholder: '검색...', amountOrWeight: '양/무게', insulinDose: '인슐린 용량', totalCarbs: '총 탄수화물', grams: 'g', units: '단위', save: '저장', onboardingTitle: '환영합니다!', onboardingDesc: '시작해봅시다', heroNameLabel: '영웅의 이름은?', startBtn: '시작!', searchBtn: '검색', aiSearch: 'AI 검색', addFood: '추가', mealList: '목록', customFood: '직접 추가', foodName: '이름', carbsPer100: '탄수/100g', uploadPdf: 'PDF 업로드', analyzing: '분석 중...', weight: '무게 (g)' },
  hi: { name: 'Hindi', nativeName: 'हिन्दी', hero: 'नायक', calculator: 'कैलकुलेटर', log: 'लॉग', heroCorner: 'नायक कोना', icRatio: 'I:C अनुपात', icDesc: 'प्रति इकाई कार्ब्स', breakfast: 'नाश्ता', lunch: 'दोपहर का भोजन', dinner: 'रात का खाना', searchPlaceholder: 'खोजें...', amountOrWeight: 'मात्रा/वजन', insulinDose: 'इंसुलिन खुराक', totalCarbs: 'कुल कार्ब्स', grams: 'ग्राम', units: 'इकाई', save: 'सहेजें', onboardingTitle: 'स्वागत है!', onboardingDesc: 'शुरू करते हैं', heroNameLabel: 'नायक का नाम?', startBtn: 'चلو!', searchBtn: 'खोजें', aiSearch: 'AI खोज', addFood: 'जोड़ें', mealList: 'सूची', customFood: 'कस्टम जोड़ें', foodName: 'नाम', carbsPer100: 'कार्ब्स/100g', uploadPdf: 'PDF अपलोड करें', analyzing: 'विश्लेषण...', weight: 'वजन (g)' },
  ur: { name: 'Urdu', nativeName: 'اردو', hero: 'ہیرو', calculator: 'کیلکولیٹر', log: 'لاگ', heroCorner: 'ہیرو کارنر', icRatio: 'I:C تناسب', icDesc: 'فی یونٹ کاربوہائیڈریٹ', breakfast: 'ناشتہ', lunch: 'دوپہر کا کھانا', dinner: 'رات کا کھانا', searchPlaceholder: 'تلاش کریں...', amountOrWeight: 'مقدار/وزن', insulinDose: 'انسولین کی خوراک', totalCarbs: 'کل کاربوہائیڈریٹ', grams: 'گرام', units: 'یونٹ', save: 'محفوظ کریں', onboardingTitle: 'خوش آمدید!', onboardingDesc: 'شروع کرتے ہیں', heroNameLabel: 'ہیرو کا نام؟', startBtn: 'شروع کریں!', searchBtn: 'تلاش', aiSearch: 'AI تلاش', addFood: 'شامل کریں', mealList: 'فہرست', customFood: 'اپنی مرضی سے شامل کریں', foodName: 'نام', carbsPer100: 'کاربو/100g', uploadPdf: 'PDF اپ لوڈ', analyzing: 'تجزیہ...', weight: 'وزن (g)' },
  fa: { name: 'Persian', nativeName: 'فارسی', hero: 'قهرمان', calculator: 'ماشین حساب', log: 'گزارش', heroCorner: 'گوشه قهرمان', icRatio: 'نسبت I:C', icDesc: 'کربوهیدرات در هر واحد', breakfast: 'صبحانه', lunch: 'ناهار', dinner: 'شام', searchPlaceholder: 'جستجو...', amountOrWeight: 'مقدار/وزن', insulinDose: 'دوز انسولین', totalCarbs: 'کل کربوهیدرات', grams: 'گرم', units: 'واحد', save: 'ذخیره', onboardingTitle: 'خوش آمدید!', onboardingDesc: 'بیا شروع کنیم', heroNameLabel: 'نام قهرمان؟', startBtn: 'بزن بریم!', searchBtn: 'جستجو', aiSearch: 'جستجوی هوش مصنوعی', addFood: 'افزودن', mealList: 'لیست', customFood: 'افزودن سفارشی', foodName: 'نام', carbsPer100: 'کربو/100g', uploadPdf: 'آپلود PDF', analyzing: 'در حال تحلیل...', weight: 'وزن (گرم)' },
};
