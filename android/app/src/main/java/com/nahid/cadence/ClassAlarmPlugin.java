package com.nahid.cadence;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONException;

@CapacitorPlugin(name = "ClassAlarms")
public final class ClassAlarmPlugin extends Plugin {
    @PluginMethod
    public void sync(PluginCall call) {
        JSArray alarms = call.getArray("alarms");
        if (alarms == null) {
            call.reject("Class alarm schedules are required.");
            return;
        }

        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled"));
        Context context = getContext();
        if (enabled && alarms.length() > 0 && !ClassAlarmScheduler.canScheduleExact(context)) {
            try {
                ClassAlarmScheduler.sync(context, new JSONArray(), false);
                JSObject result = new JSObject();
                result.put("scheduled", 0);
                result.put("exactAlarmGranted", false);
                call.resolve(result);
            } catch (JSONException | SecurityException error) {
                call.reject("Unable to clear class alarms.", error);
            }
            return;
        }

        try {
            int scheduled = ClassAlarmScheduler.sync(context, alarms, !enabled);
            JSObject result = new JSObject();
            result.put("scheduled", scheduled);
            result.put("exactAlarmGranted", ClassAlarmScheduler.canScheduleExact(context));
            call.resolve(result);
        } catch (JSONException | SecurityException | IllegalStateException error) {
            call.reject("Unable to sync class alarms.", error);
        }
    }

    @PluginMethod
    public void checkFullScreenPermission(PluginCall call) {
        JSObject result = new JSObject();
        result.put("granted", canUseFullScreenIntent());
        call.resolve(result);
    }

    @PluginMethod
    public void requestFullScreenPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < 34 || canUseFullScreenIntent()) {
            call.resolve();
            return;
        }

        Intent intent = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT)
                .setData(Uri.parse("package:" + getContext().getPackageName()));
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (RuntimeException error) {
            call.reject("Unable to open full-screen alarm settings.", error);
        }
    }

    private boolean canUseFullScreenIntent() {
        if (Build.VERSION.SDK_INT < 34) return true;
        NotificationManager notificationManager =
                (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
        return notificationManager != null && notificationManager.canUseFullScreenIntent();
    }
}
