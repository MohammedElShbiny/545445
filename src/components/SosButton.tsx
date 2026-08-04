import React, { useState, useRef, useEffect } from 'react';
import { AlertCircle, X, PhoneCall, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { triggerReceiverSosNotification } from '../lib/sosNotifications';
import { fetchEmergencyNumber } from '../lib/emergencyNumbers';

interface SosButtonProps {
  language: 'ar' | 'en';
}

export default function SosButton({ language }: SosButtonProps) {
  const [isSosActive, setIsSosActive] = useState(false);
  const [showHelpBar, setShowHelpBar] = useState(false);
  const [emergencyNumber, setEmergencyNumber] = useState('112');
  const audioContextRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    fetchEmergencyNumber().then(num => setEmergencyNumber(num));
  }, []);

  const startAlarm = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    const ctx = audioContextRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const playBeep = () => {
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.type = 'square';
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.5);
        
        gain.gain.setValueAtTime(1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
      } catch (e) {
        // AudioContext play error safeguard
      }
    };

    playBeep();
    intervalRef.current = setInterval(playBeep, 600);
    
    // Vibrate if supported and allowed
    try {
      if ('vibrate' in navigator) {
        navigator.vibrate([500, 200, 500, 200, 500]);
        const vibInterval = setInterval(() => {
          try {
            if ('vibrate' in navigator) {
              navigator.vibrate([500, 200, 500]);
            }
          } catch (e) {}
        }, 1000);
        (window as any).vibInterval = vibInterval;
      }
    } catch (e) {
      // Vibrate blocked by browser user gesture requirement
    }
  };

  const stopAlarm = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    if ((window as any).vibInterval) {
      clearInterval((window as any).vibInterval);
    }
    try {
      if ('vibrate' in navigator) {
        navigator.vibrate(0);
      }
    } catch (e) {}
  };

  const handleSosClick = () => {
    setIsSosActive(true);
    setShowHelpBar(true);
    startAlarm();
    
    // Simulate receiving the push notification after 2 seconds for demonstration
    setTimeout(() => {
      triggerReceiverSosNotification(
        language === 'ar' ? '🚨 حالة طوارئ!' : '🚨 EMERGENCY ALERT!',
        language === 'ar' ? 'بطل السكر يحتاج إلى مساعدتك فوراً!' : 'Sugar Hero needs your immediate assistance!'
      );
    }, 2000);

    // Hide help bar after 60 seconds
    setTimeout(() => {
      setShowHelpBar(false);
    }, 60000);
  };

  const handleStopSos = () => {
    setIsSosActive(false);
    stopAlarm();
  };

  useEffect(() => {
    return () => stopAlarm();
  }, []);

  return (
    <>
      <button
        onClick={handleSosClick}
        className="flex items-center justify-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 bg-red-500 hover:bg-red-600 text-white rounded-full sm:rounded-xl font-bold shadow-lg shadow-red-500/30 transition-all active:scale-95 animate-pulse border border-red-400"
      >
        <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5" />
        <span className="text-[10px] sm:text-xs uppercase tracking-widest">{language === 'ar' ? 'طوارئ' : 'SOS'}</span>
      </button>

      <AnimatePresence>
        {showHelpBar && (
          <motion.div
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            className="fixed top-0 left-0 w-full z-[9998] bg-blue-600/95 backdrop-blur shadow-xl border-b border-blue-500"
            dir={language === 'ar' ? 'rtl' : 'ltr'}
          >
            <div className="flex items-center justify-center gap-3 p-3 sm:p-4 text-sm sm:text-base font-bold text-white max-w-4xl mx-auto">
              <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-500 text-white">
                <Info className="w-4 h-4" />
              </div>
              <span className="animate-pulse">
                {language === 'ar' ? 'تم إرسال نداء الطوارئ. المساعدة في الطريق...' : 'Emergency alert sent. Help is on the way...'}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isSosActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 backdrop-blur-md" 
            dir={language === 'ar' ? 'rtl' : 'ltr'}
          >
            <div className="absolute inset-0 bg-red-900/80 animate-pulse" />
            
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-2xl border-4 border-red-500 text-center max-w-md w-full relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-red-500/10 animate-pulse" />
              
              <div className="relative z-10 flex flex-col items-center gap-6">
                <div className="w-24 h-24 bg-red-100 dark:bg-red-950/50 rounded-full flex items-center justify-center text-red-500 animate-bounce shadow-xl shadow-red-500/20">
                  <AlertCircle className="w-12 h-12" />
                </div>
                
                <div className="space-y-2">
                  <h2 className="text-3xl font-black text-red-600 dark:text-red-500 uppercase tracking-widest">
                    {language === 'ar' ? 'حالة طوارئ!' : 'Emergency!'}
                  </h2>
                  <p className="text-gray-600 dark:text-gray-300 font-bold">
                    {language === 'ar' 
                      ? 'تم تفعيل إنذار الطوارئ. جاري محاولة تنبيه جهات الاتصال.' 
                      : 'Emergency alarm activated. Attempting to alert contacts.'}
                  </p>
                </div>

                <div className="flex flex-col w-full gap-3 mt-4">
                  <a href={`tel:${emergencyNumber}`} className="w-full flex items-center justify-center gap-3 py-4 bg-blue-500 hover:bg-blue-600 text-white rounded-2xl font-black text-lg transition-all active:scale-95 shadow-lg">
                    <PhoneCall className="w-6 h-6" />
                    {language === 'ar' ? `الاتصال بالإسعاف (${emergencyNumber})` : `Call Ambulance (${emergencyNumber})`}
                  </a>
                  
                  <button
                    onClick={handleStopSos}
                    className="w-full flex items-center justify-center gap-3 py-4 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-800 dark:text-gray-200 rounded-2xl font-bold text-lg transition-all active:scale-95"
                  >
                    <X className="w-6 h-6" />
                    {language === 'ar' ? 'إيقاف الإنذار' : 'Stop Alarm'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
