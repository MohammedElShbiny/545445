import React from 'react';
import { Loader2, Sparkles, Activity } from 'lucide-react';

interface LazyFallbackScreenProps {
  message?: string;
  subMessage?: string;
  isCompact?: boolean;
}

export const LazyFallbackScreen: React.FC<LazyFallbackScreenProps> = ({
  message = 'جاري التحميل الفائق...',
  subMessage = 'Hero Sugar • بطل السكر',
  isCompact = false,
}) => {
  if (isCompact) {
    return (
      <div 
        role="status" 
        aria-live="polite"
        className="w-full p-8 flex flex-col items-center justify-center gap-3 animate-fadeIn"
      >
        <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-inner">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
        <p className="text-xs font-bold text-gray-500 dark:text-gray-400">{message}</p>
        <span className="sr-only">Loading content, please wait.</span>
      </div>
    );
  }

  return (
    <div 
      role="status" 
      aria-live="polite"
      className="w-full min-h-[280px] sm:min-h-[360px] flex flex-col items-center justify-center p-8 space-y-5 animate-fadeIn"
    >
      <div className="relative">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-emerald-500/20 via-teal-500/15 to-emerald-400/25 flex items-center justify-center shadow-lg border border-emerald-500/20">
          <Activity className="w-9 h-9 text-emerald-600 dark:text-emerald-400 animate-pulse" />
        </div>
        <div className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md animate-bounce">
          <Sparkles className="w-3.5 h-3.5" />
        </div>
      </div>

      <div className="text-center space-y-1.5 max-w-sm">
        <h3 className="text-base sm:text-lg font-black text-gray-800 dark:text-gray-100 tracking-tight">
          {message}
        </h3>
        <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400/90">
          {subMessage}
        </p>
      </div>

      {/* Shimmering Skeleton Bars */}
      <div className="w-full max-w-xs space-y-2.5 pt-2">
        <div className="h-2.5 bg-gray-200 dark:bg-slate-800 rounded-full overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-emerald-400/30 dark:via-emerald-500/30 to-transparent -translate-x-full animate-[shimmer_1.5s_infinite]" />
        </div>
        <div className="h-2 bg-gray-100 dark:bg-slate-800/60 rounded-full w-3/4 mx-auto overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-emerald-400/20 to-transparent -translate-x-full animate-[shimmer_1.5s_infinite_200ms]" />
        </div>
      </div>

      <span className="sr-only">Content is loading. Please wait.</span>
    </div>
  );
};

export default LazyFallbackScreen;
