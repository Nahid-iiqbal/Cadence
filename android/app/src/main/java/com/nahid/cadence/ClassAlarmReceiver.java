package com.nahid.cadence;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;
import androidx.core.content.ContextCompat;
import org.json.JSONException;

public final class ClassAlarmReceiver extends BroadcastReceiver {
    private static final String TAG = "ClassAlarmReceiver";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || !ClassAlarmScheduler.ACTION_FIRE.equals(intent.getAction())) return;

        int alarmId = intent.getIntExtra(ClassAlarmScheduler.EXTRA_ID, 0);
        boolean snoozed = intent.getBooleanExtra(ClassAlarmScheduler.EXTRA_SNOOZED, false);
        if (alarmId <= 0) {
            Log.e(TAG, "Received a class alarm without a valid id.");
            return;
        }

        if (!snoozed) {
            try {
                ClassAlarmScheduler.rescheduleNext(context, alarmId);
            } catch (JSONException | SecurityException error) {
                Log.e(TAG, "Unable to schedule the next weekly class alarm.", error);
            }
        }

        Intent serviceIntent = new Intent(context, ClassAlarmService.class)
                .putExtra(ClassAlarmScheduler.EXTRA_ID, alarmId)
                .putExtra(
                        ClassAlarmScheduler.EXTRA_TITLE,
                        intent.getStringExtra(ClassAlarmScheduler.EXTRA_TITLE)
                )
                .putExtra(
                        ClassAlarmScheduler.EXTRA_BODY,
                        intent.getStringExtra(ClassAlarmScheduler.EXTRA_BODY)
                );
        try {
            ContextCompat.startForegroundService(context, serviceIntent);
        } catch (RuntimeException error) {
            Log.e(TAG, "Unable to start the class alarm service.", error);
        }
    }
}
