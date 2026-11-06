package com.herodiabetes.app;

import android.util.Log;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import net.huray.isenssdk.IsensBleDeviceManager;
import net.huray.isenssdk.IsensCallback;
import net.huray.isenssdk.IsensManager;
import net.huray.isenssdk.model.DiscoveredIsensDevice;
import net.huray.isenssdk.model.IsensDeviceType;
import net.huray.isenssdk.model.IsensError;
import net.huray.isenssdk.model.IsensGlucoseRecord;

import java.util.List;

@CapacitorPlugin(name = "Isens")
public class IsensPlugin extends Plugin {

    private IsensBleDeviceManager isensManager;
    private PluginCall scanCall;
    private PluginCall connectionCall;
    private PluginCall readingsCall;

    private final IsensCallback callback = new IsensCallback() {
        @Override
        public void onScanned(List<DiscoveredIsensDevice> devices) {
            JSArray jsDevices = new JSArray();
            for (DiscoveredIsensDevice device : devices) {
                JSObject jsDevice = new JSObject();
                jsDevice.put("name", device.getName());
                jsDevice.put("address", device.getAddress());
                jsDevices.put(jsDevice);
            }
            JSObject ret = new JSObject();
            ret.put("devices", jsDevices);
            notifyListeners("onDevicesDiscovered", ret);
        }

        @Override
        public void onConnectionSuccess() {
            if (connectionCall != null) {
                JSObject ret = new JSObject();
                ret.put("status", "connected");
                connectionCall.resolve(ret);
                connectionCall = null;
            }
        }

        @Override
        public void onReceiveData(List<IsensGlucoseRecord> records) {
            if (readingsCall != null) {
                JSArray jsReadings = new JSArray();
                for (IsensGlucoseRecord record : records) {
                    JSObject jsReading = new JSObject();
                    jsReading.put("value", record.getGlucoseData());
                    jsReading.put("timestamp", record.getTime());
                    jsReading.put("sequenceNumber", record.getSequenceNumber());
                    jsReading.put("period", record.getPeriod().name());
                    jsReadings.put(jsReading);
                }
                JSObject ret = new JSObject();
                ret.put("readings", jsReadings);
                readingsCall.resolve(ret);
                readingsCall = null;
            }
        }

        @Override
        public void onError(IsensError error) {
            Log.e("IsensPlugin", "Error: " + error.name());
            if (scanCall != null) {
                scanCall.reject("Scan error: " + error.name());
                scanCall = null;
            }
            if (connectionCall != null) {
                connectionCall.reject("Connection error: " + error.name());
                connectionCall = null;
            }
            if (readingsCall != null) {
                readingsCall.reject("Data error: " + error.name());
                readingsCall = null;
            }
        }

        @Override
        public void onDataEmpty() {
            if (readingsCall != null) {
                JSObject ret = new JSObject();
                ret.put("readings", new JSArray());
                readingsCall.resolve(ret);
                readingsCall = null;
            }
        }
    };

    @Override
    public void load() {
        super.load();
        isensManager = IsensManager.Companion.getIsensManager(getContext(), callback);
    }

    @PluginMethod
    public void startScan(PluginCall call) {
        // Default to CareSens N Premier
        isensManager.startScan(IsensDeviceType.CARE_SENS_N_PREMIER);
        call.resolve();
    }

    @PluginMethod
    public void stopScan(PluginCall call) {
        isensManager.stopScan();
        if (scanCall != null) {
            scanCall = null;
        }
        call.resolve();
    }

    @PluginMethod
    public void connectToDevice(PluginCall call) {
        String address = call.getString("address");
        if (address == null) {
            call.reject("Address is required");
            return;
        }
        this.connectionCall = call;
        isensManager.connectDevice(address);
    }

    @PluginMethod
    public void getLatestReadings(PluginCall call) {
        this.readingsCall = call;
        isensManager.requestAllRecords();
    }
}
