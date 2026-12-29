package com.nahid.cadence;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;
import org.json.JSONException;

public final class ClassAlarmBootReceiver extends BroadcastReceiver {
    private static final String TAG = "ClassAlarmBootReceiver";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action)
                && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
                && !Intent.ACTION_TIME_CHANGED.equals(action)
                && !Intent.ACTION_TIMEZONE_CHANGED.equals(action)) {
            return;
        }
        try {
            ClassAlarmScheduler.restoreAll(context);
        } catch (JSONException | SecurityException error) {
            Log.e(TAG, "Unable to restore class alarms.", error);
        }
    }
}
