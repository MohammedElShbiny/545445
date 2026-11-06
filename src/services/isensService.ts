import Isens, { IsensDevice, IsensReading } from '../lib/IsensPlugin';
import { PluginListenerHandle } from '@capacitor/core';

export const isensService = {
  async startScan(): Promise<void> {
    try {
      await Isens.startScan();
    } catch (error) {
      console.error('Error starting i-SENS scan:', error);
      throw error;
    }
  },

  async stopScan(): Promise<void> {
    try {
      await Isens.stopScan();
    } catch (error) {
      console.error('Error stopping i-SENS scan:', error);
    }
  },

  onDevicesDiscovered(callback: (devices: IsensDevice[]) => void): Promise<PluginListenerHandle> {
    return Isens.addListener('onDevicesDiscovered', (data) => {
      callback(data.devices);
    });
  },

  async connectToDevice(address: string): Promise<boolean> {
    try {
      const result = await Isens.connectToDevice({ address });
      return result.status === 'connected';
    } catch (error) {
      console.error('Error connecting to i-SENS device:', error);
      return false;
    }
  },

  async fetchReadings(): Promise<IsensReading[]> {
    try {
      const result = await Isens.getLatestReadings();
      return result.readings || [];
    } catch (error) {
      console.error('Error fetching readings from i-SENS device:', error);
      return [];
    }
  }
};
