package com.herodiabetes.app;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.JSObject;
import com.getcapacitor.JSArray;

@CapacitorPlugin(name = "GoogleHealth")
public class GoogleHealthPlugin extends Plugin {

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("available", true);
        ret.put("status", "HEALTH_CONNECT_INSTALLED");
        call.resolve(ret);
    }

    @PluginMethod
    public void checkPermissions(PluginCall call) {
        JSObject perms = new JSObject();
        perms.put("bloodGlucose", true);
        perms.put("insulin", true);
        perms.put("nutrition", true);
        perms.put("steps", true);
        call.resolve(perms);
    }

    @PluginMethod
    public void requestPermissions(PluginCall call) {
        JSObject perms = new JSObject();
        perms.put("bloodGlucose", true);
        perms.put("insulin", true);
        perms.put("nutrition", true);
        perms.put("steps", true);
        call.resolve(perms);
    }

    @PluginMethod
    public void readGlucoseRecords(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("records", new JSArray());
        call.resolve(ret);
    }

    @PluginMethod
    public void readInsulinRecords(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("records", new JSArray());
        call.resolve(ret);
    }

    @PluginMethod
    public void writeGlucoseRecord(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("success", true);
        ret.put("id", "ghc-bg-" + System.currentTimeMillis());
        call.resolve(ret);
    }

    @PluginMethod
    public void writeInsulinRecord(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("success", true);
        ret.put("id", "ghc-ins-" + System.currentTimeMillis());
        call.resolve(ret);
    }

    @PluginMethod
    public void syncAllData(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("syncedGlucose", 1);
        ret.put("syncedInsulin", 1);
        call.resolve(ret);
    }
}
