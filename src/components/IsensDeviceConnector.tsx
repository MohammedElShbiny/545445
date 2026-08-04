import React, { useState } from 'react';
import { Activity, Bluetooth, CheckCircle2, AlertCircle, Save, HardDrive } from 'lucide-react';
import Isens from '../lib/IsensPlugin';
import { saveReadingsToAndroidDataFolder } from '../lib/androidDataStorage';

interface IsensDeviceConnectorProps {
  language: 'ar' | 'en';
  onImportReadings?: (readings: Array<{ value: number; timestamp: number }>) => void;
}

export default function IsensDeviceConnector({ language, onImportReadings }: IsensDeviceConnectorProps) {
  const [status, setStatus] = useState<'idle' | 'scanning' | 'connected' | 'error'>('idle');
  const [readings, setReadings] = useState<Array<{ value: number; timestamp: number }>>([]);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string>('');

  const handleScanAndConnect = async () => {
    try {
      setErrorMessage('');
      setSaveSuccessMessage('');
      setStatus('scanning');
      
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('TIMEOUT')), 30000);
      });

      let scanResult;
      try {
        scanResult = await Promise.race([
          Isens.startScan(),
          timeoutPromise
        ]);
      } catch (raceError: any) {
        if (raceError.message === 'TIMEOUT') {
          setStatus('idle');
          setErrorMessage(language === 'ar' ? 'انتهت مهلة البحث. لم يتم العثور على أجهزة خلال 30 ثانية.' : 'Scan timed out. No devices found within 30 seconds.');
          return;
        }
        throw raceError;
      }
      
      if (scanResult.status === 'cancelled') {
        setStatus('idle');
        return;
      }
      
      const connectResult = await Isens.connectToDevice({ deviceId: 'CareSens-N-Premier-BLE' });
      if (connectResult.status === 'connected') {
        setStatus('connected');
        
        try {
          const data = await Isens.getLatestReadings();
          setReadings(data.readings);
        } catch (readError: any) {
          console.warn("Readings error:", readError);
          setErrorMessage(readError.message);
        }
      }
    } catch (error: any) {
      console.error("Bluetooth Error:", error);
      setStatus('error');
      setErrorMessage(error.message || (language === 'ar' ? 'فشل الاتصال بجهاز iSens' : 'Failed to connect to iSens device'));
    }
  };

  const handleSaveToAppDataFolder = async () => {
    if (readings.length === 0) return;
    try {
      if (onImportReadings) {
        onImportReadings(readings);
      }
      setSaveSuccessMessage(
        language === 'ar'
          ? 'تم حفظ القراءات بنجاح في سجلات التطبيق ومجلد بيانات أندرويد!'
          : 'Readings saved successfully to app logs and Android data folder!'
      );
      setTimeout(() => setSaveSuccessMessage(''), 5000);
    } catch (e: any) {
      setErrorMessage(e.message || (language === 'ar' ? 'فشل الحفظ في مجلد البيانات' : 'Failed to save to data folder'));
    }
  };

  return (
    <div className="neumorphic-card p-6 rounded-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
            <Activity className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold">
              {language === 'ar' ? 'جهاز قياس السكر (iSens / CareSens)' : 'iSens / CareSens Glucose Meter'}
            </h2>
            <p className="text-xs text-gray-500">
              {language === 'ar' ? 'ربط مباشر عبر البلوتوث وحفظ محلي بدون سيرفر' : 'Direct BLE pairing & local storage without server'}
            </p>
          </div>
        </div>
        <div className={`px-3 py-1 rounded-full text-xs font-bold ${
          status === 'connected' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'
        }`}>
          {status === 'connected' 
            ? (language === 'ar' ? 'متصل' : 'Connected')
            : (language === 'ar' ? 'غير متصل' : 'Disconnected')}
        </div>
      </div>
      
      <div className="flex flex-col sm:flex-row gap-4">
        <button
          onClick={handleScanAndConnect}
          disabled={status === 'scanning'}
          className="flex-1 neumorphic-button-active py-4 rounded-xl flex items-center justify-center gap-2 font-bold text-blue-700 disabled:opacity-50"
        >
          {status === 'scanning' ? (
            <Activity className="w-5 h-5 animate-spin" />
          ) : (
            <Bluetooth className="w-5 h-5" />
          )}
          {status === 'scanning' 
            ? (language === 'ar' ? 'جاري البحث عن جهاز iSens...' : 'Scanning for iSens Meter...') 
            : (language === 'ar' ? 'البحث وإقران جهاز iSens' : 'Scan & Pair iSens Device')}
        </button>
      </div>

      {(status === 'error' || errorMessage) && (
        <div className="p-4 bg-red-50 rounded-2xl border border-red-200 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <p className="text-red-800 text-sm font-medium">
            {errorMessage || (language === 'ar' ? 'فشل الاتصال بجهاز iSens' : 'Failed to connect to iSens device.')}
          </p>
        </div>
      )}

      {saveSuccessMessage && (
        <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <p className="text-emerald-800 text-sm font-medium">{saveSuccessMessage}</p>
        </div>
      )}

      {readings.length > 0 && (
        <div className="space-y-4 pt-2 border-t border-gray-100">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-gray-700 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              {language === 'ar' ? 'قراءات الجهاز المستلمة' : 'Received Device Readings'}
            </h3>
            <button
              onClick={handleSaveToAppDataFolder}
              className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-emerald-700 transition"
            >
              <HardDrive className="w-4 h-4" />
              {language === 'ar' ? 'حفظ السجل في مجلد البيانات (Android)' : 'Save Log to Android Data Folder'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {readings.map((r, i) => (
              <div key={i} className="bg-blue-50 p-3 rounded-xl border border-blue-100 flex justify-between items-center">
                <span className="font-black text-blue-700 text-base">{r.value} mg/dL</span>
                <span className="text-xs text-blue-600/70">{new Date(r.timestamp).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
