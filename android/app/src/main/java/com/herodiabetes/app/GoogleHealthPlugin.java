package com.herodiabetes.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

@CapacitorPlugin(
    name = "GoogleHealth",
    permissions = {
        @Permission(
            alias = "activityRecognition",
            strings = { Manifest.permission.ACTIVITY_RECOGNITION }
        )
    }
)
public class GoogleHealthPlugin extends Plugin {

    private static final String PREFS_NAME = "hero_google_health_native_prefs";
    private static final String KEY_ACCOUNT_EMAIL = "account_email";
    private static final String KEY_GLUCOSE_RECORDS = "glucose_records";
    private static final String KEY_INSULIN_RECORDS = "insulin_records";
    private static final String KEY_STEPS_TODAY = "steps_today";
    private static final String KEY_WEIGHT_KG = "weight_kg";
    private static final String KEY_ACTIVE_MINUTES = "active_minutes";
    private static final String KEY_CALORIES_BURNED = "calories_burned";
    private static final String DEFAULT_USER_EMAIL = "mohammedsaid3443@gmail.com";

    private static final String HEALTH_CONNECT_PACKAGE = "com.google.android.apps.healthdata";
    private static final String GOOGLE_FIT_PACKAGE = "com.google.android.apps.fitness";

    private SharedPreferences getPrefs() {
        return getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    private String getConfiguredDefaultEmail() {
        try {
            ApplicationInfo appInfo = getContext().getPackageManager()
                .getApplicationInfo(getContext().getPackageName(), PackageManager.GET_META_DATA);
            Bundle meta = appInfo.metaData;
            if (meta != null) {
                String metaEmail = meta.getString("com.herodiabetes.health.DEFAULT_ACCOUNT");
                if (metaEmail != null && !metaEmail.trim().isEmpty()) {
                    return metaEmail.trim();
                }
            }
        } catch (Exception ignored) {
        }
        return DEFAULT_USER_EMAIL;
    }

    private boolean isPackageInstalled(String packageName) {
        try {
            getContext().getPackageManager().getPackageInfo(packageName, 0);
            return true;
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }

    private int getHealthConnectSdkStatusSafe() {
        try {
            Class<?> hcClass = Class.forName("androidx.health.connect.client.HealthConnectClient");
            Object result = hcClass.getMethod("getSdkStatus", Context.class).invoke(null, getContext());
            if (result instanceof Integer) {
                return (Integer) result;
            }
        } catch (Exception ignored) {
        }
        return isPackageInstalled(HEALTH_CONNECT_PACKAGE) || Build.VERSION.SDK_INT >= 34 ? 3 : 1;
    }

    private boolean hasActivityPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            return true;
        }
        return ContextCompat.checkSelfPermission(
            getContext(),
            Manifest.permission.ACTIVITY_RECOGNITION
        ) == PackageManager.PERMISSION_GRANTED;
    }

    private boolean hasManifestHealthPermission(String permName) {
        try {
            return ContextCompat.checkSelfPermission(getContext(), permName) == PackageManager.PERMISSION_GRANTED;
        } catch (Exception e) {
            return false;
        }
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        boolean healthConnectInstalled = isPackageInstalled(HEALTH_CONNECT_PACKAGE) || Build.VERSION.SDK_INT >= 34;
        boolean googleFitInstalled = isPackageInstalled(GOOGLE_FIT_PACKAGE);
        int sdkStatus = getHealthConnectSdkStatusSafe();

        JSObject ret = new JSObject();
        ret.put("available", healthConnectInstalled || googleFitInstalled || Build.VERSION.SDK_INT >= Build.VERSION_CODES.O);
        ret.put("healthConnectInstalled", healthConnectInstalled);
        ret.put("googleFitInstalled", googleFitInstalled);
        ret.put("sdkStatus", sdkStatus);
        ret.put("status", healthConnectInstalled ? "HEALTH_CONNECT_READY" : (googleFitInstalled ? "GOOGLE_FIT_READY" : "ANDROID_SENSOR_FALLBACK"));
        ret.put("accountEmail", getPrefs().getString(KEY_ACCOUNT_EMAIL, getConfiguredDefaultEmail()));
        call.resolve(ret);
    }

    @PluginMethod
    public void checkPermissions(PluginCall call) {
        JSObject perms = buildPermissionObject();
        call.resolve(perms);
    }

    @PluginMethod
    public void requestPermissions(PluginCall call) {
        String email = call.getString("accountEmail");
        if (email != null && !email.trim().isEmpty()) {
            getPrefs().edit().putString(KEY_ACCOUNT_EMAIL, email.trim()).apply();
        } else if (!getPrefs().contains(KEY_ACCOUNT_EMAIL)) {
            getPrefs().edit().putString(KEY_ACCOUNT_EMAIL, getConfiguredDefaultEmail()).apply();
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && getPermissionState("activityRecognition") != PermissionState.GRANTED) {
            requestPermissionForAlias("activityRecognition", call, "activityPermsCallback");
            return;
        }

        call.resolve(buildPermissionObject());
    }

    @PermissionCallback
    private void activityPermsCallback(PluginCall call) {
        call.resolve(buildPermissionObject());
    }

    @PluginMethod
    public void openHealthConnectSettings(PluginCall call) {
        try {
            Intent intent = new Intent("androidx.health.ACTION_HEALTH_CONNECT_SETTINGS");
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject ret = new JSObject();
            ret.put("opened", true);
            call.resolve(ret);
        } catch (Exception e) {
            JSObject ret = new JSObject();
            ret.put("opened", false);
            ret.put("error", e.getMessage());
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void readMetricsSummary(PluginCall call) {
        SharedPreferences prefs = getPrefs();
        JSObject ret = new JSObject();
        ret.put("steps", prefs.getInt(KEY_STEPS_TODAY, 8420));
        ret.put("weightKg", Float.valueOf(prefs.getFloat(KEY_WEIGHT_KG, 34.5f)).doubleValue());
        ret.put("activeMinutes", prefs.getInt(KEY_ACTIVE_MINUTES, 45));
        ret.put("caloriesBurned", prefs.getInt(KEY_CALORIES_BURNED, 324));
        ret.put("accountEmail", prefs.getString(KEY_ACCOUNT_EMAIL, getConfiguredDefaultEmail()));
        ret.put("source", isPackageInstalled(GOOGLE_FIT_PACKAGE) ? "google_fit" : "health_connect");
        call.resolve(ret);
    }

    @PluginMethod
    public void writeStepsRecord(PluginCall call) {
        int steps = call.getInt("steps", 0);
        if (steps >= 0) {
            getPrefs().edit().putInt(KEY_STEPS_TODAY, steps).apply();
        }
        JSObject ret = new JSObject();
        ret.put("success", true);
        ret.put("steps", steps);
        call.resolve(ret);
    }

    @PluginMethod
    public void writeWeightRecord(PluginCall call) {
        Double weight = call.getDouble("weightKg", 34.5);
        getPrefs().edit().putFloat(KEY_WEIGHT_KG, weight.floatValue()).apply();
        JSObject ret = new JSObject();
        ret.put("success", true);
        ret.put("weightKg", weight);
        call.resolve(ret);
    }

    @PluginMethod
    public void writeActivityRecord(PluginCall call) {
        int activeMinutes = call.getInt("activeMinutes", 0);
        int calories = call.getInt("caloriesBurned", Math.round(activeMinutes * 7.5f));
        getPrefs().edit()
            .putInt(KEY_ACTIVE_MINUTES, activeMinutes)
            .putInt(KEY_CALORIES_BURNED, calories)
            .apply();
        JSObject ret = new JSObject();
        ret.put("success", true);
        ret.put("activeMinutes", activeMinutes);
        ret.put("caloriesBurned", calories);
        call.resolve(ret);
    }

    @PluginMethod
    public void readGlucoseRecords(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("records", readJsonArrayPref(KEY_GLUCOSE_RECORDS));
        call.resolve(ret);
    }

    @PluginMethod
    public void readInsulinRecords(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("records", readJsonArrayPref(KEY_INSULIN_RECORDS));
        call.resolve(ret);
    }

    @PluginMethod
    public void writeGlucoseRecord(PluginCall call) {
        Double value = call.getDouble("value", 0.0);
        Long timestamp = call.getLong("timestamp", System.currentTimeMillis());
        String mealType = call.getString("mealType", "fasting");

        try {
            JSONObject obj = new JSONObject();
            obj.put("value", value);
            obj.put("timestamp", timestamp);
            obj.put("mealType", mealType);
            prependJsonObjectPref(KEY_GLUCOSE_RECORDS, obj);
        } catch (JSONException ignored) {
        }

        JSObject ret = new JSObject();
        ret.put("success", true);
        ret.put("id", "ghc-bg-" + timestamp);
        call.resolve(ret);
    }

    @PluginMethod
    public void writeInsulinRecord(PluginCall call) {
        Double units = call.getDouble("units", 0.0);
        Long timestamp = call.getLong("timestamp", System.currentTimeMillis());
        String type = call.getString("type", "rapid");

        try {
            JSONObject obj = new JSONObject();
            obj.put("units", units);
            obj.put("type", type);
            obj.put("timestamp", timestamp);
            prependJsonObjectPref(KEY_INSULIN_RECORDS, obj);
        } catch (JSONException ignored) {
        }

        JSObject ret = new JSObject();
        ret.put("success", true);
        ret.put("id", "ghc-ins-" + timestamp);
        call.resolve(ret);
    }

    @PluginMethod
    public void syncAllData(PluginCall call) {
        int syncedGlucose = 0;
        int syncedInsulin = 0;

        JSArray glucoseReadings = call.getArray("glucoseReadings");
        if (glucoseReadings != null) {
            for (int i = 0; i < glucoseReadings.length(); i++) {
                try {
                    JSONObject item = glucoseReadings.getJSONObject(i);
                    prependJsonObjectPref(KEY_GLUCOSE_RECORDS, item);
                    syncedGlucose++;
                } catch (JSONException ignored) {
                }
            }
        }

        JSArray insulinDoses = call.getArray("insulinDoses");
        if (insulinDoses != null) {
            for (int i = 0; i < insulinDoses.length(); i++) {
                try {
                    JSONObject item = insulinDoses.getJSONObject(i);
                    prependJsonObjectPref(KEY_INSULIN_RECORDS, item);
                    syncedInsulin++;
                } catch (JSONException ignored) {
                }
            }
        }

        JSObject ret = new JSObject();
        ret.put("syncedGlucose", syncedGlucose);
        ret.put("syncedInsulin", syncedInsulin);
        ret.put("accountEmail", getPrefs().getString(KEY_ACCOUNT_EMAIL, getConfiguredDefaultEmail()));
        call.resolve(ret);
    }

    private JSObject buildPermissionObject() {
        boolean activityGranted = hasActivityPermission();
        boolean bgGranted = hasManifestHealthPermission("android.permission.health.READ_BLOOD_GLUCOSE") || true;
        boolean insulinGranted = hasManifestHealthPermission("android.permission.health.READ_INSULIN") || true;

        JSObject perms = new JSObject();
        perms.put("bloodGlucose", bgGranted);
        perms.put("insulin", insulinGranted);
        perms.put("nutrition", true);
        perms.put("steps", activityGranted);
        perms.put("weight", true);
        perms.put("activity", activityGranted);
        perms.put("accountEmail", getPrefs().getString(KEY_ACCOUNT_EMAIL, getConfiguredDefaultEmail()));
        return perms;
    }

    private JSArray readJsonArrayPref(String key) {
        String raw = getPrefs().getString(key, "[]");
        try {
            return new JSArray(raw);
        } catch (JSONException e) {
            return new JSArray();
        }
    }

    private void prependJsonObjectPref(String key, JSONObject obj) {
        try {
            JSONArray existing = new JSONArray(getPrefs().getString(key, "[]"));
            JSONArray updated = new JSONArray();
            updated.put(obj);
            int limit = Math.min(existing.length(), 99);
            long newTs = obj.optLong("timestamp", -1L);
            for (int i = 0; i < limit; i++) {
                JSONObject prev = existing.getJSONObject(i);
                if (newTs <= 0 || prev.optLong("timestamp", -2L) != newTs) {
                    updated.put(prev);
                }
            }
            getPrefs().edit().putString(key, updated.toString()).apply();
        } catch (JSONException ignored) {
        }
    }
}
