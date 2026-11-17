import { secureStorage } from './storage';

export interface Achievement {
  id: string;
  num: number;
  titleEn: string;
  titleAr: string;
  descEn: string;
  descAr: string;
  whyItMattersEn: string;
  whyItMattersAr: string;
  category: 'starter' | 'meals' | 'habits' | 'safety' | 'health' | 'mastery';
  tier: 'bronze' | 'silver' | 'gold' | 'diamond' | 'legendary';
  icon: string;
  maxProgress: number;
}

export const ACHIEVEMENTS_LIST: Achievement[] = [
  {
    id: 'new_hero',
    num: 1,
    titleEn: 'New Hero',
    titleAr: 'بطل جديد',
    descEn: 'Name, age, and photo are saved',
    descAr: 'تم حفظ الاسم، العمر، والصورة الشخصية للبطل',
    whyItMattersEn: 'First win on the profile screen, easy for a younger child.',
    whyItMattersAr: 'أول فوز وبداية المشوار في شاشة الملف الشخصي، بسيط ومحفز للأطفال.',
    category: 'starter',
    tier: 'bronze',
    icon: 'UserCheck',
    maxProgress: 1
  },
  {
    id: 'story_time',
    num: 2,
    titleEn: 'Story Time',
    titleAr: 'وقت الحدوتة',
    descEn: 'Sugar Story is opened and the sections are viewed',
    descAr: 'فتح حدوتة السكر وقراءة فصول حكاية أستاذ سكر',
    whyItMattersEn: 'Uses the educational lesson tab without any medical pressure.',
    whyItMattersAr: 'استكشاف حدوتة السكر والتثقيف الطبي بدون أي ضغوط علاجية.',
    category: 'starter',
    tier: 'bronze',
    icon: 'BookOpen',
    maxProgress: 1
  },
  {
    id: 'first_meal_math',
    num: 3,
    titleEn: 'First Meal Math',
    titleAr: 'أول حساب وجبة',
    descEn: 'One meal is saved in the calculator',
    descAr: 'حساب وحفظ وجبة واحدة في حاسبة الكربوهيدرات',
    whyItMattersEn: 'Core habit: carbs in, insulin plan out.',
    whyItMattersAr: 'العادة الجوهرية: حساب الكربوهيدرات بدقة لتحديد جرعة الأنسولين.',
    category: 'meals',
    tier: 'bronze',
    icon: 'Calculator',
    maxProgress: 1
  },
  {
    id: 'snack_scout',
    num: 4,
    titleEn: 'Snack Scout',
    titleAr: 'كشاف السناك',
    descEn: 'A snack with carbs is logged',
    descAr: 'تسجيل وجبة خفيفة (سناك) مع كربوهيدراتها',
    whyItMattersEn: 'Snack is its own meal type and easy to forget.',
    whyItMattersAr: 'السناك وجبة قائمة بذاتها يسهل نسيانها وتؤثر في مستوى السكر.',
    category: 'meals',
    tier: 'bronze',
    icon: 'Cookie',
    maxProgress: 1
  },
  {
    id: 'three_plates',
    num: 5,
    titleEn: 'Three Plates',
    titleAr: 'ثلاث صحون',
    descEn: 'Breakfast, lunch, and dinner are logged on the same day',
    descAr: 'تسجيل وجبات الإفطار والغداء والعشاء في نفس اليوم',
    whyItMattersEn: 'A full day of meal math, still realistic for school days.',
    whyItMattersAr: 'يوم غذائي متكامل يعكس انتظام التغذية والجرعات في أيام المدرسة.',
    category: 'meals',
    tier: 'silver',
    icon: 'UtensilsCrossed',
    maxProgress: 3
  },
  {
    id: 'kitchen_inventor',
    num: 6,
    titleEn: 'Kitchen Inventor',
    titleAr: 'مخترع المطبخ',
    descEn: 'One custom food is added',
    descAr: 'إضافة طعام مخصص جديد إلى قاعدة البيانات الخاصة بك',
    whyItMattersEn: 'Rewards foods that are not in the built-in list.',
    whyItMattersAr: 'تشجيع إضافة أطعمة المنزل الشعبية غير المدرجة في القائمة الافتراضية.',
    category: 'meals',
    tier: 'bronze',
    icon: 'Sparkles',
    maxProgress: 1
  },
  {
    id: 'ask_hero',
    num: 7,
    titleEn: 'Ask Hero',
    titleAr: 'اسأل هيرو',
    descEn: 'AI food search or voice meal logging is used once',
    descAr: 'استخدام البحث الذكي أو التسجيل الصوتي للوجبات',
    whyItMattersEn: 'Ties the mic and "say Hero" assistant to a real task.',
    whyItMattersAr: 'ربط الميكروفون ومساعد الذكاء الاصطناعي بمهمة تغذية حقيقية وسريعة.',
    category: 'meals',
    tier: 'bronze',
    icon: 'Mic',
    maxProgress: 1
  },
  {
    id: 'morning_spark',
    num: 8,
    titleEn: 'Morning Spark',
    titleAr: 'شرارة الصباح',
    descEn: 'Before-breakfast is logged on 5 different days',
    descAr: 'تسجيل قياس السكر الصائم قبل الإفطار في 5 أيام مختلفة',
    whyItMattersEn: 'Matches the first slot in the daily log.',
    whyItMattersAr: 'قياس الصيام هو نقطة الانطلاق الأساسية لضبط الجرعات الصباحية.',
    category: 'habits',
    tier: 'silver',
    icon: 'Sunrise',
    maxProgress: 5
  },
  {
    id: 'full_day_map',
    num: 9,
    titleEn: 'Full Day Map',
    titleAr: 'خريطة اليوم',
    descEn: 'All 8 glucose slots are filled in one day',
    descAr: 'ملء كافة خانات السكر الثمانية خلال يوم واحد بالكامل',
    whyItMattersEn: 'The log is built as a day map, not a single number.',
    whyItMattersAr: 'سجل السكر هو خريطة زمنية متكاملة لليوم، وليس مجرد رقم عابر.',
    category: 'habits',
    tier: 'gold',
    icon: 'Map',
    maxProgress: 8
  },
  {
    id: 'night_guard',
    num: 10,
    titleEn: 'Night Guard',
    titleAr: 'حارس الليل',
    descEn: 'Before-bed is logged on 7 days',
    descAr: 'تسجيل قياس قبل النوم في 7 أيام مختلفة',
    whyItMattersEn: 'Bedtime checks matter and are easy to skip.',
    whyItMattersAr: 'فحص ما قبل النوم ضروري لحماية البطل من هبوط السكر الليلي.',
    category: 'habits',
    tier: 'silver',
    icon: 'Moon',
    maxProgress: 7
  },
  {
    id: 'seven_day_streak',
    num: 11,
    titleEn: 'Seven-Day Streak',
    titleAr: 'سلسلة ٧ أيام',
    descEn: 'At least one reading on 7 days in a row',
    descAr: 'تسجيل قراءة واحدة على الأقل لمدة 7 أيام متتالية دون انقطاع',
    whyItMattersEn: 'Same idea as the missing-reading reminder, turned into a badge.',
    whyItMattersAr: 'بناء عادة الالتزام والمتابعة المستمرة وتحويلها لوسام فخري.',
    category: 'habits',
    tier: 'silver',
    icon: 'Flame',
    maxProgress: 7
  },
  {
    id: 'before_and_after',
    num: 12,
    titleEn: 'Before and After',
    titleAr: 'قبل وبعد',
    descEn: 'A before-meal reading and the 2-hour reading are both filled, 10 times',
    descAr: 'تسجيل قراءة قبل الوجبة وقراءة بعدها بساعتين معاً 10 مرات',
    whyItMattersEn: 'The log already pairs those slots to monitor glycemic spikes.',
    whyItMattersAr: 'مراقبة ارتفاع السكر بعد الوجبة ودقة تقدير جرعة الأنسولين.',
    category: 'habits',
    tier: 'gold',
    icon: 'Clock',
    maxProgress: 10
  },
  {
    id: 'truth_teller',
    num: 13,
    titleEn: 'Truth Teller',
    titleAr: 'صادق البطل',
    descEn: 'A high or a low is logged instead of left blank',
    descAr: 'تسجيل قياس مرتفع أو منخفض بصدق دون إخفائه',
    whyItMattersEn: 'Teens often hide numbers. The badge praises honesty and bravery.',
    whyItMattersAr: 'كثير من الأبطال يخشون الأرقام العالية أو المنخفضة؛ هذا الوسام يثني على الصدق.',
    category: 'habits',
    tier: 'silver',
    icon: 'ShieldAlert',
    maxProgress: 1
  },
  {
    id: 'bounce_back',
    num: 14,
    titleEn: 'Bounce Back',
    titleAr: 'رجوع قوي',
    descEn: 'After a low or a high, the next slot that day is logged too',
    descAr: 'تسجيل القراءة التالية في نفس اليوم بعد فحص منخفض أو مرتفع',
    whyItMattersEn: 'Rewards the follow-up check, not the scary number.',
    whyItMattersAr: 'مكافأة الفحص والمتابعة التصحيحية بدلاً من الخوف من الرقم.',
    category: 'habits',
    tier: 'silver',
    icon: 'RotateCcw',
    maxProgress: 1
  },
  {
    id: 'week_of_showing_up',
    num: 15,
    titleEn: 'Week of Showing Up',
    titleAr: 'أسبوع الالتزام',
    descEn: '5 days in a week with at least 4 of 8 slots filled',
    descAr: 'تحقيق 5 أيام في أسبوع مع تسجيل 4 قراءات على الأقل يومياً',
    whyItMattersEn: 'Effort badge. A rough day still counts and matters.',
    whyItMattersAr: 'وسام الجهد والإصرار؛ الأيام الصعبة ما زالت محسوبة في تقدم البطل.',
    category: 'habits',
    tier: 'gold',
    icon: 'CalendarCheck',
    maxProgress: 5
  },
  {
    id: 'carb_captain',
    num: 16,
    titleEn: 'Carb Captain',
    titleAr: 'قبطان الكربوهيدرات',
    descEn: '25 meals saved in history',
    descAr: 'تسجيل 25 وجبة كاملة في سجل حاسبة الكربوهيدرات',
    whyItMattersEn: 'Longer goal for teens who already master the calculator.',
    whyItMattersAr: 'هدف متقدم للأبطال الذين يتقنون الحساب اليومي لجرعاتهم.',
    category: 'meals',
    tier: 'gold',
    icon: 'Trophy',
    maxProgress: 25
  },
  {
    id: 'step_spark',
    num: 17,
    titleEn: 'Step Spark',
    titleAr: 'شرارة الخطوات',
    descEn: 'The daily step goal is reached once',
    descAr: 'تحقيق هدف الخطوات اليومي مرة واحدة على الأقل',
    whyItMattersEn: 'Uses the Apple Health and Google Fit step goal.',
    whyItMattersAr: 'ربط النشاط البدني والحركة بالتحكم الحيوي في حساسية الأنسولين.',
    category: 'health',
    tier: 'bronze',
    icon: 'Footprints',
    maxProgress: 1
  },
  {
    id: 'move_streak',
    num: 18,
    titleEn: 'Move Streak',
    titleAr: 'سلسلة الحركة',
    descEn: 'The activity-minutes goal is hit on 3 days',
    descAr: 'تحقيق هدف دقائق النشاط الرياضي في 3 أيام',
    whyItMattersEn: 'Matches the activity ring in Hero Corner.',
    whyItMattersAr: 'تشجيع الاستمرارية في الحركة والتمرين الرياضي الآمن.',
    category: 'health',
    tier: 'silver',
    icon: 'Activity',
    maxProgress: 3
  },
  {
    id: 'safety_squad',
    num: 19,
    titleEn: 'Safety Squad',
    titleAr: 'فريق الأمان',
    descEn: 'At least one emergency phone is saved',
    descAr: 'حفظ رقم هاتف طوارئ واحد على الأقل (طبيب / والدين)',
    whyItMattersEn: 'Prepares SOS. Triggering a real SOS should not be a trophy.',
    whyItMattersAr: 'الاستعداد والجاهزية للطوارئ دون الحاجة لاستخدام نداء الاستغاثة الفعلي.',
    category: 'safety',
    tier: 'bronze',
    icon: 'PhoneCall',
    maxProgress: 1
  },
  {
    id: 'allergy_card',
    num: 20,
    titleEn: 'Allergy Card',
    titleAr: 'بطاقة الحساسية',
    descEn: 'Allergies are filled in, including "none"',
    descAr: 'تدوين الحساسيات الغذائية والدوائية للبطل (أو كتابة لا يوجد)',
    whyItMattersEn: 'Completes the emergency card a helper or paramedic would read.',
    whyItMattersAr: 'إكمال بطاقة الطوارئ الطبية التي يعتمد عليها المسعفون وأطباء المدارس.',
    category: 'safety',
    tier: 'bronze',
    icon: 'FileBadge',
    maxProgress: 1
  },
  {
    id: 'doctor_report',
    num: 21,
    titleEn: 'Report for the Doctor',
    titleAr: 'تقرير للطبيب',
    descEn: 'A PDF, Excel, or photo report is exported once',
    descAr: 'تصدير تقرير طبي (PDF أو Excel أو صورة) لزيارة العيادة',
    whyItMattersEn: 'Uses the export center and makes clinic visits easier.',
    whyItMattersAr: 'تسهيل مراجعة الطبيب وتجهيز تقرير شامل لجرعات وقراءات البطل.',
    category: 'health',
    tier: 'silver',
    icon: 'FileText',
    maxProgress: 1
  },
  {
    id: 'growing_tall',
    num: 22,
    titleEn: 'Growing Tall',
    titleAr: 'طولي بيزيد',
    descEn: 'Height is saved in the child health tracker',
    descAr: 'تسجيل طول قامة البطل في بطاقة النمو الدوري للأطفال',
    whyItMattersEn: 'For heroes under 15, where that growth card already appears.',
    whyItMattersAr: 'متابعة مؤشرات النمو السليم للأطفال والمراهقين تحت سن 15.',
    category: 'health',
    tier: 'bronze',
    icon: 'Ruler',
    maxProgress: 1
  },
  {
    id: 'checkup_star',
    num: 23,
    titleEn: 'Checkup Star',
    titleAr: 'نجم الفحص',
    descEn: 'A grown-up marks the heart or stomach checkup as done',
    descAr: 'تأكيد ولي الأمر لإجراء فحص القلب أو المعدة وحساسية القمح',
    whyItMattersEn: 'Parent confirms it, ensuring medical follow-ups happen.',
    whyItMattersAr: 'تأكيد الأهل للفحوصات التخصصية الوقائية كفحص السيلياك والقلب.',
    category: 'health',
    tier: 'silver',
    icon: 'Stethoscope',
    maxProgress: 1
  },
  {
    id: 'cloud_cape',
    num: 24,
    titleEn: 'Cloud Cape',
    titleAr: 'عباءة السحابة',
    descEn: 'A backup is saved to Google Drive',
    descAr: 'حفظ نسخة احتياطية مشفرة لسجلات البطل على Google Drive',
    whyItMattersEn: 'Protects the log if the phone is lost or upgraded.',
    whyItMattersAr: 'حماية بيانات السكر والجرعات الثمينة من الضياع عند تغيير الهاتف.',
    category: 'safety',
    tier: 'silver',
    icon: 'CloudUpload',
    maxProgress: 1
  },
  {
    id: 'birthday_cape',
    num: 25,
    titleEn: 'Birthday Cape',
    titleAr: 'عباءة العيد',
    descEn: 'The birthday party is opened on their birthday',
    descAr: 'فتح احتفالية عيد ميلاد البطل في يوم ميلاده',
    whyItMattersEn: 'Celebrates another heroic year of resilience and life joy.',
    whyItMattersAr: 'الاحتفال بسنة جديدة من الشجاعة والصمود والبهجة مع السكري.',
    category: 'mastery',
    tier: 'gold',
    icon: 'Cake',
    maxProgress: 1
  },
  {
    id: 'six_months_in',
    num: 26,
    titleEn: 'Six Months In',
    titleAr: 'ستة شهور',
    descEn: 'The hero has used the app for 6 months from profile creation',
    descAr: 'استمرار البطل مع التطبيق لمدة 6 أشهر منذ إنشاء الملف',
    whyItMattersEn: 'A long-term badge for staying with the daily routine.',
    whyItMattersAr: 'وسام الإصرار على المدى الطويل والالتزام بالروتين اليومي.',
    category: 'mastery',
    tier: 'gold',
    icon: 'Award',
    maxProgress: 180
  },
  {
    id: 'one_year_hero',
    num: 27,
    titleEn: 'One Year Hero',
    titleAr: 'بطل السنة',
    descEn: 'The hero has used the app for 1 full year',
    descAr: 'إكمال عام كامل (365 يوماً) من إدارة السكر ببطولة',
    whyItMattersEn: 'The bigger milestone version of the 6-month badge.',
    whyItMattersAr: 'الإنجاز الأكبر لعام حافل بالصحة والتوازن والوعي الذاتي.',
    category: 'mastery',
    tier: 'diamond',
    icon: 'Crown',
    maxProgress: 365
  },
  {
    id: 'subscriber',
    num: 28,
    titleEn: 'Subscriber',
    titleAr: 'مشترك البطل',
    descEn: 'The hero buys the app subscription',
    descAr: 'الاشتراك في الباقة المميزة ودعم استمرار تطوير التطبيق',
    whyItMattersEn: 'Unlocks only after the purchase, acknowledging key supporter status.',
    whyItMattersAr: 'تقدير خاص للداعمين والمشتركين في الميزات السحابية المتقدمة.',
    category: 'mastery',
    tier: 'diamond',
    icon: 'Sparkle',
    maxProgress: 1
  },
  {
    id: 'the_discipline_man',
    num: 29,
    titleEn: 'The Discipline Man',
    titleAr: 'رجل الانضباط',
    descEn: 'Every daily log slot is filled for a whole month (all 8 readings every day)',
    descAr: 'تسجيل كافة الخانات الثمانية يومياً لمدة شهر كامل (30 يوماً)',
    whyItMattersEn: 'The strict consistency badge: a complete month of logs, not a perfect sugar number.',
    whyItMattersAr: 'وسام الانضباط الأسطوري: شهر كامل من المتابعة الدقيقة والتسجيل الصادق.',
    category: 'mastery',
    tier: 'legendary',
    icon: 'Medal',
    maxProgress: 30
  }
];

export interface AchievementEvaluationContext {
  userName?: string;
  userAge?: number | string;
  userImage?: string | null;
  userPhoto?: string | null;
  history?: Array<{ id: string; carbs: number; insulin: number; meal?: string; date?: string; timestamp?: number }>;
  dailyReadings?: Array<{
    date: string;
    beforeBreakfast?: string;
    afterBreakfast2h?: string;
    beforeLunch?: string;
    afterLunch2h?: string;
    beforeDinner?: string;
    afterDinner2h?: string;
    beforeBed?: string;
    duringSleep?: string;
  }>;
  userFoods?: Array<{ name: string; carbs: number }>;
  emergencyPhones?: string[];
  allergies?: string;
  childHeight?: number | string;
  childHeartStatus?: string;
  childStomachStatus?: string;
  createdAt?: number | string;
  todaySteps?: number;
  targetSteps?: number;
  activeMinutesStreak?: number;
  visitedStoryTime?: boolean;
  usedAskHero?: boolean;
  hasExportedReport?: boolean;
  hasDriveBackup?: boolean;
  birthdayPartyOpened?: boolean;
  isSubscriber?: boolean;
  checkupStar?: boolean;
  hitSteps?: boolean;
  godModeUnlockedAll?: boolean;
  manualOverrides?: Record<string, boolean>;
  strictIsolation?: boolean;
}

export interface AchievementEvaluationResult {
  unlocked: Record<string, boolean>;
  progress: Record<string, number>;
  totalUnlocked: number;
  totalCount: number;
}

const STORAGE_UNLOCKED_KEY = 'hero_achievements_unlocked_map';

export function evaluateAchievements(ctx: AchievementEvaluationContext): AchievementEvaluationResult {
  const manualOverrides = ctx.strictIsolation
    ? (ctx.manualOverrides || {})
    : ((ctx.manualOverrides || secureStorage.getJson(STORAGE_UNLOCKED_KEY, {}) || {}) as Record<string, boolean>);
  const unlocked: Record<string, boolean> = {};
  const progress: Record<string, number> = {};

  const now = Date.now();
  const heroCreatedAt = typeof ctx.createdAt === 'string' ? new Date(ctx.createdAt).getTime() : (ctx.createdAt || 0);
  const heroAgeMs = heroCreatedAt ? Math.max(0, now - heroCreatedAt) : 0;
  const heroDays = Math.floor(heroAgeMs / (1000 * 60 * 60 * 24));

  // 1. New Hero
  const photo = ctx.userImage || ctx.userPhoto;
  const hasProfile = Boolean(
    ctx.userName && ctx.userName.trim().length > 0 &&
    ctx.userAge !== '' && Number(ctx.userAge) > 0 &&
    photo && photo.length > 0
  );
  progress['new_hero'] = hasProfile ? 1 : 0;
  unlocked['new_hero'] = hasProfile;

  // 2. Story Time
  const visitedStory = ctx.strictIsolation
    ? Boolean(ctx.visitedStoryTime)
    : Boolean(ctx.visitedStoryTime || secureStorage.getItem('hero_visited_story') === 'true');
  progress['story_time'] = visitedStory ? 1 : 0;
  unlocked['story_time'] = visitedStory;

  // 3. First Meal Math
  const mealCount = ctx.history ? ctx.history.length : 0;
  progress['first_meal_math'] = Math.min(1, mealCount);
  unlocked['first_meal_math'] = mealCount >= 1;

  // 4. Snack Scout
  const hasSnack = Boolean(
    ctx.history && ctx.history.some(h => (h.meal === 'snack' || (h as any).mealType === 'snack') && h.carbs > 0)
  );
  progress['snack_scout'] = hasSnack ? 1 : 0;
  unlocked['snack_scout'] = hasSnack;

  // 5. Three Plates
  // Check if any date has breakfast, lunch, and dinner logged
  const normalizeDayKey = (h: { date?: string; timestamp?: number }): string => {
    if (h.date) {
      const isoMatch = h.date.match(/^(\d{4}-\d{2}-\d{2})/);
      if (isoMatch) return isoMatch[1];
      const parsed = new Date(h.date);
      if (!isNaN(parsed.getTime())) {
        return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
      }
    }
    if (h.timestamp) {
      const d = new Date(h.timestamp);
      if (!isNaN(d.getTime())) {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }
    }
    return 'unknown';
  };

  const dateMealsMap: Record<string, Set<string>> = {};
  if (ctx.history) {
    ctx.history.forEach(h => {
      const d = normalizeDayKey(h);
      if (!dateMealsMap[d]) dateMealsMap[d] = new Set();
      const mealName = h.meal || (h as any).mealType;
      if (mealName) dateMealsMap[d].add(mealName);
    });
  }
  let maxPlatesInDay = 0;
  Object.values(dateMealsMap).forEach(mealSet => {
    let count = 0;
    if (mealSet.has('breakfast')) count++;
    if (mealSet.has('lunch')) count++;
    if (mealSet.has('dinner')) count++;
    if (count > maxPlatesInDay) maxPlatesInDay = count;
  });
  progress['three_plates'] = maxPlatesInDay;
  unlocked['three_plates'] = maxPlatesInDay >= 3;

  // 6. Kitchen Inventor
  const customCount = ctx.userFoods ? ctx.userFoods.length : 0;
  progress['kitchen_inventor'] = Math.min(1, customCount);
  unlocked['kitchen_inventor'] = customCount >= 1;

  // 7. Ask Hero
  const usedAi = ctx.strictIsolation
    ? Boolean(ctx.usedAskHero)
    : Boolean(ctx.usedAskHero || secureStorage.getItem('hero_used_ask_hero') === 'true');
  progress['ask_hero'] = usedAi ? 1 : 0;
  unlocked['ask_hero'] = usedAi;

  // 8. Morning Spark (Before-breakfast on 5 different days)
  const morningDays = (ctx.dailyReadings || []).filter(r => r.beforeBreakfast && r.beforeBreakfast.trim() !== '').length;
  progress['morning_spark'] = Math.min(5, morningDays);
  unlocked['morning_spark'] = morningDays >= 5;

  // 9. Full Day Map (All 8 slots in one day)
  const isFullDay = (r: any) =>
    r.beforeBreakfast && r.afterBreakfast2h &&
    r.beforeLunch && r.afterLunch2h &&
    r.beforeDinner && r.afterDinner2h &&
    r.beforeBed && r.duringSleep;
  
  let maxSlotsSingleDay = 0;
  (ctx.dailyReadings || []).forEach(r => {
    let slots = 0;
    if (r.beforeBreakfast) slots++;
    if (r.afterBreakfast2h) slots++;
    if (r.beforeLunch) slots++;
    if (r.afterLunch2h) slots++;
    if (r.beforeDinner) slots++;
    if (r.afterDinner2h) slots++;
    if (r.beforeBed) slots++;
    if (r.duringSleep) slots++;
    if (slots > maxSlotsSingleDay) maxSlotsSingleDay = slots;
  });
  progress['full_day_map'] = maxSlotsSingleDay;
  unlocked['full_day_map'] = (ctx.dailyReadings || []).some(isFullDay);

  // 10. Night Guard (Before-bed on 7 days)
  const nightDays = (ctx.dailyReadings || []).filter(r => r.beforeBed && r.beforeBed.trim() !== '').length;
  progress['night_guard'] = Math.min(7, nightDays);
  unlocked['night_guard'] = nightDays >= 7;

  // 11. Seven-Day Streak
  // Calculate longest streak of days with at least 1 reading
  const activeDates = new Set(
    (ctx.dailyReadings || [])
      .filter(r => (
        r.beforeBreakfast || r.afterBreakfast2h || r.beforeLunch || r.afterLunch2h ||
        r.beforeDinner || r.afterDinner2h || r.beforeBed || r.duringSleep
      ))
      .map(r => r.date)
      .filter(Boolean)
  );
  const sortedDates = Array.from(activeDates).sort();
  let longestStreak = 0;
  let currentStreak = 0;
  let prevDate: Date | null = null;

  sortedDates.forEach(dateStr => {
    const cur = new Date(dateStr);
    if (!prevDate) {
      currentStreak = 1;
    } else {
      const diffDays = Math.round((cur.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        currentStreak++;
      } else if (diffDays > 1) {
        currentStreak = 1;
      }
    }
    prevDate = cur;
    if (currentStreak > longestStreak) longestStreak = currentStreak;
  });
  progress['seven_day_streak'] = Math.min(7, longestStreak);
  unlocked['seven_day_streak'] = longestStreak >= 7;

  // 12. Before and After (10 pairs)
  let pairedCount = 0;
  (ctx.dailyReadings || []).forEach(r => {
    if (r.beforeBreakfast && r.afterBreakfast2h) pairedCount++;
    if (r.beforeLunch && r.afterLunch2h) pairedCount++;
    if (r.beforeDinner && r.afterDinner2h) pairedCount++;
  });
  progress['before_and_after'] = Math.min(10, pairedCount);
  unlocked['before_and_after'] = pairedCount >= 10;

  // 13. Truth Teller (A high >250 or low <70 is logged)
  let hasHighOrLow = false;
  (ctx.dailyReadings || []).forEach(r => {
    [r.beforeBreakfast, r.afterBreakfast2h, r.beforeLunch, r.afterLunch2h, r.beforeDinner, r.afterDinner2h, r.beforeBed, r.duringSleep].forEach(val => {
      if (val) {
        const num = parseFloat(val);
        if (!isNaN(num) && (num < 70 || num > 250)) {
          hasHighOrLow = true;
        }
      }
    });
  });
  progress['truth_teller'] = hasHighOrLow ? 1 : 0;
  unlocked['truth_teller'] = hasHighOrLow;

  // 14. Bounce Back (Follow-up slot after low/high)
  let hasBounceBack = false;
  (ctx.dailyReadings || []).forEach(r => {
    const slots = [r.beforeBreakfast, r.afterBreakfast2h, r.beforeLunch, r.afterLunch2h, r.beforeDinner, r.afterDinner2h, r.beforeBed, r.duringSleep];
    for (let i = 0; i < slots.length - 1; i++) {
      const val = parseFloat(slots[i] || '');
      if (!isNaN(val) && (val < 70 || val > 250)) {
        if (slots[i + 1] && slots[i + 1]!.trim().length > 0) {
          hasBounceBack = true;
          break;
        }
      }
    }
  });
  progress['bounce_back'] = hasBounceBack ? 1 : 0;
  unlocked['bounce_back'] = hasBounceBack;

  // 15. Week of Showing Up (5 days with >= 4 slots filled)
  let daysWithFourSlots = 0;
  (ctx.dailyReadings || []).forEach(r => {
    let slots = 0;
    if (r.beforeBreakfast) slots++;
    if (r.afterBreakfast2h) slots++;
    if (r.beforeLunch) slots++;
    if (r.afterLunch2h) slots++;
    if (r.beforeDinner) slots++;
    if (r.afterDinner2h) slots++;
    if (r.beforeBed) slots++;
    if (r.duringSleep) slots++;
    if (slots >= 4) daysWithFourSlots++;
  });
  progress['week_of_showing_up'] = Math.min(5, daysWithFourSlots);
  unlocked['week_of_showing_up'] = daysWithFourSlots >= 5;

  // 16. Carb Captain (25 meals saved)
  progress['carb_captain'] = Math.min(25, mealCount);
  unlocked['carb_captain'] = mealCount >= 25;

  // 17. Step Spark
  const stepTarget = ctx.targetSteps || 6000;
  const currentSteps = ctx.todaySteps || 0;
  const hitStep = ctx.strictIsolation
    ? Boolean(ctx.hitSteps || currentSteps >= stepTarget)
    : (currentSteps >= stepTarget || secureStorage.getItem('hero_hit_steps') === 'true');
  progress['step_spark'] = hitStep ? 1 : 0;
  unlocked['step_spark'] = hitStep;

  // 18. Move Streak (3 days of activity)
  const actStreak = ctx.strictIsolation
    ? (ctx.activeMinutesStreak || 0)
    : (ctx.activeMinutesStreak || (secureStorage.getItem('hero_activity_streak') ? parseInt(secureStorage.getItem('hero_activity_streak')!, 10) : 0));
  progress['move_streak'] = Math.min(3, actStreak);
  unlocked['move_streak'] = actStreak >= 3;

  // 19. Safety Squad (Emergency phone saved)
  const hasPhone = Boolean(ctx.emergencyPhones && ctx.emergencyPhones.some(p => p && p.trim().length > 2));
  progress['safety_squad'] = hasPhone ? 1 : 0;
  unlocked['safety_squad'] = hasPhone;

  // 20. Allergy Card
  const hasAllergies = Boolean(ctx.allergies && ctx.allergies.trim().length > 0);
  progress['allergy_card'] = hasAllergies ? 1 : 0;
  unlocked['allergy_card'] = hasAllergies;

  // 21. Report for the Doctor
  const exported = ctx.strictIsolation
    ? Boolean(ctx.hasExportedReport)
    : Boolean(ctx.hasExportedReport || secureStorage.getItem('hero_exported_report') === 'true');
  progress['doctor_report'] = exported ? 1 : 0;
  unlocked['doctor_report'] = exported;

  // 22. Growing Tall
  const hasHeight = Boolean(ctx.childHeight && Number(ctx.childHeight) > 0);
  progress['growing_tall'] = hasHeight ? 1 : 0;
  unlocked['growing_tall'] = hasHeight;

  // 23. Checkup Star
  const checkupDone = ctx.strictIsolation
    ? Boolean(ctx.childHeartStatus === 'checked' || ctx.childStomachStatus === 'celiac_tested' || ctx.checkupStar)
    : (ctx.childHeartStatus === 'checked' || ctx.childStomachStatus === 'celiac_tested' || secureStorage.getItem('hero_checkup_star') === 'true');
  progress['checkup_star'] = checkupDone ? 1 : 0;
  unlocked['checkup_star'] = checkupDone;

  // 24. Cloud Cape
  const driveBackup = ctx.strictIsolation
    ? Boolean(ctx.hasDriveBackup)
    : Boolean(ctx.hasDriveBackup || secureStorage.getItem('hero_has_drive_backup') === 'true');
  progress['cloud_cape'] = driveBackup ? 1 : 0;
  unlocked['cloud_cape'] = driveBackup;

  // 25. Birthday Cape
  const bdayOpened = ctx.strictIsolation
    ? Boolean(ctx.birthdayPartyOpened)
    : Boolean(ctx.birthdayPartyOpened || secureStorage.getItem('hero_birthday_celebrated') === 'true');
  progress['birthday_cape'] = bdayOpened ? 1 : 0;
  unlocked['birthday_cape'] = bdayOpened;

  // 26. Six Months In (180 days)
  progress['six_months_in'] = Math.min(180, heroDays);
  unlocked['six_months_in'] = heroDays >= 180;

  // 27. One Year Hero (365 days)
  progress['one_year_hero'] = Math.min(365, heroDays);
  unlocked['one_year_hero'] = heroDays >= 365;

  // 28. Subscriber
  const isSub = ctx.strictIsolation
    ? Boolean(ctx.isSubscriber)
    : Boolean(ctx.isSubscriber || secureStorage.getItem('hero_is_subscriber') === 'true');
  progress['subscriber'] = isSub ? 1 : 0;
  unlocked['subscriber'] = isSub;

  // 29. The Discipline Man (30 full days with 8 readings)
  const fullDaysCount = (ctx.dailyReadings || []).filter(isFullDay).length;
  progress['the_discipline_man'] = Math.min(30, fullDaysCount);
  unlocked['the_discipline_man'] = fullDaysCount >= 30;

  // Apply God Mode or Manual Overrides
  const godModeUnlocked = ctx.strictIsolation
    ? Boolean(ctx.godModeUnlockedAll)
    : Boolean(ctx.godModeUnlockedAll || secureStorage.getItem('hero_god_mode_unlocked_all') === 'true');
  ACHIEVEMENTS_LIST.forEach(a => {
    if (godModeUnlocked || manualOverrides[a.id]) {
      unlocked[a.id] = true;
      progress[a.id] = a.maxProgress;
    }
  });

  const totalUnlocked = Object.values(unlocked).filter(Boolean).length;

  return {
    unlocked,
    progress,
    totalUnlocked,
    totalCount: ACHIEVEMENTS_LIST.length
  };
}

export function unlockAllAchievementsInStorage(heroId?: string | null) {
  if (heroId) {
    secureStorage.setItem(`hero_god_mode_unlocked_all_${heroId}`, 'true');
  } else {
    secureStorage.setItem('hero_god_mode_unlocked_all', 'true');
  }
}

export function resetAchievementsInStorage(heroId?: string | null) {
  secureStorage.removeItem('hero_god_mode_unlocked_all');
  secureStorage.removeItem(STORAGE_UNLOCKED_KEY);
  if (heroId) {
    secureStorage.removeItem(`hero_god_mode_unlocked_all_${heroId}`);
    secureStorage.removeItem(`${STORAGE_UNLOCKED_KEY}_${heroId}`);
  }
  try {
    Object.keys(localStorage).forEach((k) => {
      if (k.startsWith('hero_achievements_celebrated_ids_v1')) {
        if (!heroId || k.endsWith(`_${heroId}`)) {
          localStorage.removeItem(k);
        }
      }
    });
  } catch {
    // ignore storage iteration error
  }
}
