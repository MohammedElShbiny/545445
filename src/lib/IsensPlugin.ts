import { registerPlugin, WebPlugin, PluginListenerHandle } from '@capacitor/core';

export interface IsensDevice {
  name: string;
  address: string;
}

export interface IsensReading {
  value: number;
  timestamp: number;
  sequenceNumber: number;
  period: string;
}

export interface IsensPlugin {
  startScan(): Promise<void>;
  stopScan(): Promise<void>;
  connectToDevice(options: { address: string }): Promise<{ status: string }>;
  getLatestReadings(): Promise<{ readings: IsensReading[] }>;
  addListener(eventName: 'onDevicesDiscovered', listenerFunc: (data: { devices: IsensDevice[] }) => void): Promise<PluginListenerHandle>;
}

class IsensWeb extends WebPlugin implements IsensPlugin {
  private scanInterval: any = null;

  async startScan(): Promise<void> {
    console.log('Web: Starting mock i-SENS scan');
    if (this.scanInterval) clearInterval(this.scanInterval);
    
    const mockDevices = [
      { name: 'CareSens N Premier (7782)', address: 'C4:BE:84:12:34:56' },
      { name: 'CareSens Dual (0012)', address: 'D1:E2:F3:A4:B5:C6' }
    ];

    // Simulate discovering devices over time
    let foundCount = 0;
    this.scanInterval = setInterval(() => {
      foundCount++;
      if (foundCount <= mockDevices.length) {
        this.notifyListeners('onDevicesDiscovered', {
          devices: mockDevices.slice(0, foundCount)
        });
      } else {
        clearInterval(this.scanInterval);
      }
    }, 1500);
  }

  async stopScan(): Promise<void> {
    console.log('Web: Stopping mock i-SENS scan');
    if (this.scanInterval) clearInterval(this.scanInterval);
  }

  async connectToDevice(options: { address: string }): Promise<{ status: string }> {
    console.log('Web: Connecting to mock device:', options.address);
    // Simulate connection delay
    await new Promise(r => setTimeout(r, 1000));
    return { status: 'connected' };
  }

  async getLatestReadings(): Promise<{ readings: IsensReading[] }> {
    console.log('Web: Fetching mock readings');
    await new Promise(r => setTimeout(r, 800));
    const now = Date.now();
    return {
      readings: [
        { value: 125, timestamp: now - 3600000, sequenceNumber: 1, period: 'FASTING' },
        { value: 142, timestamp: now - 1800000, sequenceNumber: 2, period: 'AFTER_MEAL' },
        { value: 118, timestamp: now, sequenceNumber: 3, period: 'BEFORE_MEAL' }
      ]
    };
  }
}

const Isens = registerPlugin<IsensPlugin>('Isens', {
  web: () => new IsensWeb(),
});

export default Isens;
