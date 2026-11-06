import React, { useState } from 'react';
import { Bluetooth, RefreshCw, CheckCircle2, AlertCircle, Search, Smartphone } from 'lucide-react';
import { isensService } from '../services/isensService';
import { IsensDevice, IsensReading } from '../lib/IsensPlugin';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface IsensDeviceConnectorProps {
  language: 'en' | 'ar';
  onImportReadings: (readings: IsensReading[]) => void;
}

const IsensDeviceConnector: React.FC<IsensDeviceConnectorProps> = ({ language, onImportReadings }) => {
  const [isScanning, setIsScanning] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [devices, setDevices] = useState<IsensDevice[]>([]);
  const [connectedDevice, setConnectedDevice] = useState<IsensDevice | null>(null);
  const [error, setError] = useState<string | null>(null);

  const t = {
    title: language === 'ar' ? 'جهاز i-SENS' : 'i-SENS Device',
    description: language === 'ar' ? 'اتصل بجهاز CareSens N Premier عبر البلوتوث' : 'Connect to CareSens N Premier via Bluetooth',
    scan: language === 'ar' ? 'بحث عن أجهزة' : 'Scan for Devices',
    scanning: language === 'ar' ? 'جاري البحث...' : 'Scanning...',
    connect: language === 'ar' ? 'اتصال' : 'Connect',
    connecting: language === 'ar' ? 'جاري الاتصال...' : 'Connecting...',
    connected: language === 'ar' ? 'متصل' : 'Connected',
    import: language === 'ar' ? 'استيراد البيانات' : 'Import Data',
    importing: language === 'ar' ? 'جاري الاستيراد...' : 'Importing...',
    noDevices: language === 'ar' ? 'لم يتم العثور على أجهزة' : 'No devices found',
    error: language === 'ar' ? 'حدث خطأ' : 'An error occurred',
  };

  const handleScan = async () => {
    setIsScanning(true);
    setDevices([]);
    setError(null);
    
    let listener: any = null;
    try {
      listener = await isensService.onDevicesDiscovered((discoveredDevices) => {
        setDevices(discoveredDevices);
      });
      
      await isensService.startScan();
      
      // Stop scanning automatically after 10 seconds to save power
      setTimeout(async () => {
        setIsScanning(false);
        await isensService.stopScan();
        if (listener) listener.remove();
      }, 10000);

    } catch (err: any) {
      setError(err.message || t.error);
      setIsScanning(false);
      if (listener) listener.remove();
    }
  };

  const handleConnect = async (device: IsensDevice) => {
    setIsConnecting(true);
    setError(null);
    try {
      const success = await isensService.connectToDevice(device.address);
      if (success) {
        setConnectedDevice(device);
      } else {
        setError(t.error);
      }
    } catch (err: any) {
      setError(err.message || t.error);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleSync = async () => {
    setIsFetching(true);
    setError(null);
    try {
      const readings = await isensService.fetchReadings();
      onImportReadings(readings);
    } catch (err: any) {
      setError(err.message || t.error);
    } finally {
      setIsFetching(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 overflow-hidden relative">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center">
          <Bluetooth className="w-6 h-6 text-blue-600" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-slate-900">{t.title}</h3>
          <p className="text-sm text-slate-500">{t.description}</p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {!connectedDevice ? (
          <motion.div
            key="scan-view"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4"
          >
            <button
              onClick={handleScan}
              disabled={isScanning}
              className={cn(
                "w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all",
                isScanning ? "bg-slate-100 text-slate-400" : "bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-200"
              )}
            >
              {isScanning ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  {t.scanning}
                </>
              ) : (
                <>
                  <Search className="w-5 h-5" />
                  {t.scan}
                </>
              )}
            </button>

            <div className="space-y-2 max-h-48 overflow-y-auto">
              {devices.map((device) => (
                <button
                  key={device.address}
                  onClick={() => handleConnect(device)}
                  disabled={isConnecting}
                  className="w-full p-4 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/50 flex items-center justify-between group transition-all"
                >
                  <div className="flex items-center gap-3">
                    <Smartphone className="w-5 h-5 text-slate-400 group-hover:text-blue-500" />
                    <div className="text-left">
                      <div className="font-semibold text-slate-900">{device.name || 'Unknown Device'}</div>
                      <div className="text-xs text-slate-400 font-mono">{device.address}</div>
                    </div>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-slate-200 group-hover:text-blue-500" />
                </button>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="connected-view"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-4"
          >
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="font-bold text-emerald-900">{t.connected}</div>
                  <div className="text-sm text-emerald-600">{connectedDevice.name}</div>
                </div>
              </div>
              <button 
                onClick={() => setConnectedDevice(null)}
                className="text-xs font-bold text-emerald-700 bg-white/50 px-3 py-1 rounded-lg hover:bg-white"
              >
                {language === 'ar' ? 'تغيير' : 'Change'}
              </button>
            </div>

            <button
              onClick={handleSync}
              disabled={isFetching}
              className={cn(
                "w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all",
                isFetching ? "bg-slate-100 text-slate-400" : "bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-200"
              )}
            >
              {isFetching ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  {t.importing}
                </>
              ) : (
                <>
                  <RefreshCw className="w-5 h-5" />
                  {t.import}
                </>
              )}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 p-3 rounded-xl bg-red-50 border border-red-100 flex items-center gap-2 text-red-600 text-sm font-medium"
        >
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {error}
        </motion.div>
      )}
    </div>
  );
};

export default IsensDeviceConnector;
