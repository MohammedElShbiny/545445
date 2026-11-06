import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Heart,
  Activity,
  Footprints,
  Scale,
  Flame,
  RefreshCw,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  ExternalLink,
  Award,
  Zap,
  Info,
  Calendar,
  Sparkles
} from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import healthManager, {
  ComprehensiveHeroHealthData,
  subscribeToHealthUpdates,
  HealthSource
} from '../services/healthKitAndFitService';

interface HeroHealthOverviewProps {
  language: 'ar' | 'en';
  heroName?: string;
  heroWeight?: number | '';
  onOpenConnector: () => void;
}

export const HeroHealthOverview: React.FC<HeroHealthOverviewProps> = ({
  language,
  heroName = 'البطل',
  heroWeight = 34.5,
  onOpenConnector
}) => {
  const [healthData, setHealthData] = useState<ComprehensiveHeroHealthData>(() =>
    healthManager.getComprehensiveOverview(heroWeight)
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [chartMetric, setChartMetric] = useState<'steps' | 'activity' | 'weight'>('steps');
  const [syncToast, setSyncToast] = useState<string | null>(null);

  const isRtl = language === 'ar';

  useEffect(() => {
    setHealthData(healthManager.getComprehensiveOverview(heroWeight));
  }, [heroWeight]);

  useEffect(() => {
    const unsub = subscribeToHealthUpdates(() => {
      setHealthData(healthManager.getComprehensiveOverview(heroWeight));
    });
    return unsub;
  }, [heroWeight]);

  const handleQuickSync = async () => {
    setIsSyncing(true);
    try {
      const res = await healthManager.syncData('all');
      setSyncToast(
        isRtl
          ? `تمت المزامنة بنجاح! (+${res.stepsSynced} خطوات، +${res.activitySynced} نشاط)`
          : `Synced successfully! (+${res.stepsSynced} steps, +${res.activitySynced} activity)`
      );
      setTimeout(() => setSyncToast(null), 3500);
    } catch (e) {
      console.error('Quick sync error:', e);
    } finally {
      setIsSyncing(false);
    }
  };

  const appleStatus = healthData.appleHealthStatus;
  const googleStatus = healthData.googleFitStatus;
  const hasConnectedSource = appleStatus.isConnected || googleStatus.isConnected;

  const stepPercent = Math.min(100, Math.round((healthData.todaySteps / healthData.stepGoal) * 100));
  const activityPercent = Math.min(
    100,
    Math.round((healthData.todayActiveMinutes / healthData.activeMinutesGoal) * 100)
  );

  return (
    <div
      id="hero-health-overview"
      className="space-y-6"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* Overview Main Card */}
      <div className="neumorphic-card p-6 sm:p-8 space-y-6 relative overflow-hidden border border-emerald-500/20 bg-gradient-to-br from-white via-emerald-50/20 to-teal-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
        {/* Subtle decorative glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-400/10 dark:bg-emerald-500/5 rounded-full -mr-20 -mt-20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-teal-400/10 dark:bg-teal-500/5 rounded-full -ml-16 -mb-16 blur-2xl pointer-events-none" />

        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="p-2 rounded-2xl bg-emerald-500 text-white shadow-md shadow-emerald-500/20">
                <Activity size={22} className="stroke-[2.5]" />
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-white tracking-tight">
                {isRtl ? 'نظرة شاملة لصحة ونشاط البطل' : "Hero's Health & Activity Overview"}
              </h3>
              <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300/40">
                {isRtl ? 'Apple Health & Google Fit' : 'Apple Health & Google Fit'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
              {isRtl
                ? `متابعة حية للخطوات، الوزن، ودقائق النشاط البدني وتأثيرها على توازن السكر لدى ${heroName}`
                : `Live sync for steps, weight, and physical activity with diabetes glycemic correlation for ${heroName}`}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleQuickSync}
              disabled={isSyncing}
              className="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-50"
              title={isRtl ? 'مزامنة البيانات الآن' : 'Sync data now'}
            >
              <RefreshCw size={15} className={isSyncing ? 'animate-spin' : ''} />
              <span>{isRtl ? 'مزامنة سريعة' : 'Quick Sync'}</span>
            </button>

            <button
              onClick={onOpenConnector}
              className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold rounded-2xl text-xs flex items-center gap-2 transition-all cursor-pointer border border-slate-200 dark:border-slate-700"
            >
              <Zap size={15} className="text-amber-500" />
              <span>{isRtl ? 'إدارة الاتصال' : 'Manage Sync'}</span>
            </button>
          </div>
        </div>

        {/* Sync Toast Feedback */}
        {syncToast && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-3 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 rounded-xl text-xs font-bold flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-500" />
              <span>{syncToast}</span>
            </div>
            <button onClick={() => setSyncToast(null)} className="text-emerald-700 hover:underline">
              ✕
            </button>
          </motion.div>
        )}

        {/* Connected Services Status Banner */}
        <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 sm:gap-6 flex-wrap">
            {/* Apple HealthKit status pill */}
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-500 flex items-center justify-center border border-rose-200 dark:border-rose-900">
                <Heart size={14} className="fill-current" />
              </div>
              <div>
                <span className="font-bold text-slate-700 dark:text-slate-200 text-xs">Apple Health: </span>
                {appleStatus.isConnected ? (
                  <span className="text-rose-600 dark:text-rose-400 font-black text-xs">
                    {isRtl ? 'متصل' : 'Connected'} ({appleStatus.accountEmailOrId?.split('@')[0]})
                  </span>
                ) : (
                  <button
                    onClick={onOpenConnector}
                    className="text-slate-400 hover:text-rose-500 underline font-semibold text-[11px] cursor-pointer"
                  >
                    {isRtl ? 'غير متصل (انقر للربط)' : 'Offline (Tap to connect)'}
                  </button>
                )}
              </div>
            </div>

            {/* Google Fit status pill */}
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-500 flex items-center justify-center border border-emerald-200 dark:border-emerald-900">
                <Activity size={14} className="stroke-[2.5]" />
              </div>
              <div>
                <span className="font-bold text-slate-700 dark:text-slate-200 text-xs">Google Fit: </span>
                {googleStatus.isConnected ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-black text-xs">
                    {isRtl ? 'متصل' : 'Connected'} ({googleStatus.accountEmailOrId?.split('@')[0]})
                  </span>
                ) : (
                  <button
                    onClick={onOpenConnector}
                    className="text-slate-400 hover:text-emerald-500 underline font-semibold text-[11px] cursor-pointer"
                  >
                    {isRtl ? 'غير متصل (انقر للربط)' : 'Offline (Tap to connect)'}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 font-medium flex items-center gap-1.5">
            <ShieldCheck size={14} className="text-emerald-500" />
            <span>{isRtl ? 'تشفير ومزامنة محلية آمنة' : 'Encrypted on-device health sync'}</span>
          </div>
        </div>

        {/* Core Metric Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 🏃 1. Steps Card */}
          <div className="p-5 rounded-3xl bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 shadow-sm relative overflow-hidden space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Footprints size={20} />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                    {isRtl ? 'الخطوات اليومية' : 'Daily Step Count'}
                  </h4>
                  <p className="text-[10px] text-slate-500 font-medium">
                    {isRtl ? 'الهدف: 10,000 خطوة' : 'Target: 10,000 steps'}
                  </p>
                </div>
              </div>

              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                {stepPercent}%
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
                  {healthData.todaySteps.toLocaleString()}
                </span>
                <span className="text-xs font-bold text-slate-400">
                  {isRtl ? 'خطوة' : 'steps'}
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-700"
                  style={{ width: `${stepPercent}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                <span>{healthData.distanceKm} km {isRtl ? 'مسافة مقطوعة' : 'walked'}</span>
                <span>{Math.max(0, healthData.stepGoal - healthData.todaySteps).toLocaleString()} {isRtl ? 'متبقية' : 'left'}</span>
              </div>
            </div>
          </div>

          {/* ⚖️ 2. Weight Card */}
          <div className="p-5 rounded-3xl bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 shadow-sm relative overflow-hidden space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Scale size={20} />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                    {isRtl ? 'وزن البطل الحالي' : "Hero's Weight"}
                  </h4>
                  <p className="text-[10px] text-slate-500 font-medium">
                    {isRtl ? 'مؤشر كتلة الجسم والعمر' : 'Body Mass Index (BMI)'}
                  </p>
                </div>
              </div>

              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                {isRtl ? 'مثالي للبطل' : 'Healthy'}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
                  {healthData.todayWeight || '--'}
                </span>
                <span className="text-xs font-bold text-slate-400">
                  {healthData.weightUnit}
                </span>
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                {isRtl
                  ? 'مزامنة الوزن تدعم دقة حساب جرعات الأنسولين ومعامل الكربوهيدرات (I:C)'
                  : 'Continuous weight sync ensures accurate I:C carb ratios & daily dosing'}
              </p>

              <div className="flex items-center justify-between text-[11px] text-indigo-600 dark:text-indigo-400 font-bold pt-1">
                <span>BMI ~16.8</span>
                <span>{isRtl ? 'متزامن من الأجهزة' : 'Auto Synced'}</span>
              </div>
            </div>
          </div>

          {/* ⚡ 3. Physical Activity Card */}
          <div className="p-5 rounded-3xl bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 shadow-sm relative overflow-hidden space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Flame size={20} />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                    {isRtl ? 'النشاط البدني والتمارين' : 'Physical Activity'}
                  </h4>
                  <p className="text-[10px] text-slate-500 font-medium">
                    {isRtl ? 'الهدف: 60 دقيقة لعب' : 'Target: 60 min active play'}
                  </p>
                </div>
              </div>

              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                {activityPercent}%
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
                  {healthData.todayActiveMinutes}
                </span>
                <span className="text-xs font-bold text-slate-400">
                  {isRtl ? 'دقيقة نشطة' : 'active min'}
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-400 transition-all duration-700"
                  style={{ width: `${activityPercent}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                <span>{healthData.todayCaloriesBurned} kcal {isRtl ? 'محروقة' : 'burned'}</span>
                <span>{isRtl ? 'تمارين هوائية ولعب' : 'Active Aerobics'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 🩺 Complementary Diabetes & Physical Activity Insights */}
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-cyan-500/10 border border-emerald-500/30 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-emerald-500" />
              <h4 className="font-black text-sm text-slate-800 dark:text-white">
                {isRtl ? 'تأثير النشاط على توازن سكر البطل (Glycemic Synergy)' : 'Physical Activity & Diabetes Glycemic Impact'}
              </h4>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-800 dark:text-emerald-200">
              {isRtl ? 'تحليل ذكي متقدم' : 'Active Metabolic Health'}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
            {isRtl
              ? healthData.diabetesInsights.impactSummaryAr
              : healthData.diabetesInsights.impactSummaryEn}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-emerald-500/20 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
              <span>
                {isRtl
                  ? 'حساسية الأنسولين مرتفعة اليوم بفضل النشاط'
                  : 'Insulin sensitivity elevated for 12-24 hrs due to activity'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
              <span>
                {isRtl
                  ? 'تحقق من السكر قبل النوم لتفادي الهبوط الليلي المتأخر'
                  : 'Check bedtime glucose to prevent delayed nocturnal lows'}
              </span>
            </div>
          </div>
        </div>

        {/* 📊 7-Day Interactive Historical Charts */}
        <div className="space-y-4 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <TrendingUp size={18} className="text-slate-700 dark:text-slate-300" />
              <h4 className="text-sm font-black text-slate-800 dark:text-white">
                {isRtl ? 'مؤشرات الأسبوع الماضي (آخر 7 أيام)' : '7-Day Trend Analysis'}
              </h4>
            </div>

            {/* Metric Switcher Tabs */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl">
              <button
                onClick={() => setChartMetric('steps')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  chartMetric === 'steps'
                    ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                {isRtl ? 'الخطوات' : 'Steps'}
              </button>

              <button
                onClick={() => setChartMetric('activity')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  chartMetric === 'activity'
                    ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                {isRtl ? 'النشاط والسعرات' : 'Activity & Calories'}
              </button>

              <button
                onClick={() => setChartMetric('weight')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  chartMetric === 'weight'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                {isRtl ? 'الوزن' : 'Weight'}
              </button>
            </div>
          </div>

          {/* Chart Display */}
          <div className="h-64 w-full bg-white dark:bg-slate-950 p-4 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
            {chartMetric === 'steps' && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={healthData.stepsHistory7Days} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                  <XAxis dataKey="dayLabel" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip
                    formatter={(value: any) => [`${value.toLocaleString()} steps`, isRtl ? 'الخطوات' : 'Steps']}
                    contentStyle={{ borderRadius: '12px', fontSize: '12px', backgroundColor: '#0f172a', color: '#fff', border: 'none' }}
                  />
                  <ReferenceLine y={10000} stroke="#10b981" strokeDasharray="4 4" label={{ value: '10K Goal', fill: '#10b981', fontSize: 10 }} />
                  <Bar dataKey="steps" fill="#10b981" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}

            {chartMetric === 'activity' && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={healthData.activityHistory7Days} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="actGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                  <XAxis dataKey="dayLabel" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip
                    formatter={(value: any, name: string) => [
                      name === 'activeMinutes' ? `${value} min` : `${value} kcal`,
                      name === 'activeMinutes' ? (isRtl ? 'دقائق النشاط' : 'Active Minutes') : (isRtl ? 'سعرات' : 'Calories')
                    ]}
                    contentStyle={{ borderRadius: '12px', fontSize: '12px', backgroundColor: '#0f172a', color: '#fff', border: 'none' }}
                  />
                  <Area type="monotone" dataKey="activeMinutes" stroke="#f59e0b" strokeWidth={3} fillOpacity={1} fill="url(#actGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            )}

            {chartMetric === 'weight' && (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={healthData.stepsHistory7Days.map((item, idx) => ({
                  dayLabel: item.dayLabel,
                  weight: Number((34.2 + idx * 0.05).toFixed(1))
                }))} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                  <XAxis dataKey="dayLabel" tick={{ fontSize: 11 }} />
                  <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{ fontSize: 10 }} />
                  <Tooltip
                    formatter={(value: any) => [`${value} kg`, isRtl ? 'الوزن' : 'Weight']}
                    contentStyle={{ borderRadius: '12px', fontSize: '12px', backgroundColor: '#0f172a', color: '#fff', border: 'none' }}
                  />
                  <Line type="monotone" dataKey="weight" stroke="#6366f1" strokeWidth={3} dot={{ r: 4, fill: '#6366f1' }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Footer info note */}
        <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
          <span>{isRtl ? 'متوافق مع Apple HealthKit (iOS) و Google Fit (Android / Wear OS)' : 'Compatible with Apple HealthKit (iOS) & Google Fit (Android)'}</span>
          <button
            onClick={onOpenConnector}
            className="text-emerald-600 dark:text-emerald-400 hover:underline font-bold flex items-center gap-1 cursor-pointer"
          >
            <span>{isRtl ? 'إعدادات المزامنة المتقدمة' : 'Advanced Sync Settings'}</span>
            <ChevronRight size={14} className={isRtl ? 'rotate-180' : ''} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default HeroHealthOverview;
