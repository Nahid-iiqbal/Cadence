package com.nahid.cadence;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.util.Log;
import java.util.Calendar;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

final class ClassAlarmScheduler {
    private static final String TAG = "ClassAlarmScheduler";
    private static final String PREFS = "cadence_class_alarm_schedules";
    private static final String KEY_SCHEDULES = "schedules";
    static final String ACTION_FIRE = "com.nahid.cadence.action.CLASS_ALARM";
    static final String EXTRA_ID = "alarmId";
    static final String EXTRA_TITLE = "alarmTitle";
    static final String EXTRA_BODY = "alarmBody";
    static final String EXTRA_SNOOZED = "snoozed";

    private ClassAlarmScheduler() {}

    static boolean canScheduleExact(Context context) {
        AlarmManager alarmManager =
                (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.S
                || (alarmManager != null && alarmManager.canScheduleExactAlarms());
    }

    static int sync(Context context, JSONArray alarms, boolean stopActiveWhenEmpty)
            throws JSONException {
        JSONArray previous = getStoredSchedules(context);
        for (int i = 0; i < previous.length(); i++) {
            cancelAlarm(context, previous.getJSONObject(i).getInt("id"), false);
            cancelAlarm(context, previous.getJSONObject(i).getInt("id"), true);
        }

        JSONArray schedules = new JSONArray();
        for (int i = 0; i < alarms.length(); i++) {
            JSONObject alarm = alarms.getJSONObject(i);
            validate(alarm);
            schedules.put(new JSONObject(alarm.toString()));
        }

        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit()
                .putString(KEY_SCHEDULES, schedules.toString())
                .apply();

        for (int i = 0; i < schedules.length(); i++) {
            scheduleNext(context, schedules.getJSONObject(i));
        }

        if (schedules.length() == 0 && stopActiveWhenEmpty) {
            ClassAlarmService.stop(context);
        }
        return schedules.length();
    }

    static void restoreAll(Context context) throws JSONException {
        if (!canScheduleExact(context)) {
            Log.w(TAG, "Exact alarm access is unavailable; class alarms were not restored.");
            return;
        }
        JSONArray schedules = getStoredSchedules(context);
        for (int i = 0; i < schedules.length(); i++) {
            scheduleNext(context, schedules.getJSONObject(i));
        }
    }

    static void rescheduleNext(Context context, int alarmId) throws JSONException {
        JSONArray schedules = getStoredSchedules(context);
        for (int i = 0; i < schedules.length(); i++) {
            JSONObject alarm = schedules.getJSONObject(i);
            if (alarm.getInt("id") == alarmId) {
                if (canScheduleExact(context)) {
                    scheduleNext(context, alarm);
                } else {
                    Log.w(TAG, "Exact alarm access was revoked; the next class alarm was not scheduled.");
                }
                return;
            }
        }
    }

    static boolean scheduleSnooze(
            Context context, int alarmId, String title, String body) throws JSONException {
        if (!canScheduleExact(context)) {
            return false;
        }

        AlarmManager alarmManager =
                (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) {
            throw new IllegalStateException("Alarm service is unavailable.");
        }

        Intent intent = createAlarmIntent(context, alarmId, title, body, true);
        PendingIntent pendingIntent = createPendingIntent(context, alarmId, intent);
        long snoozeAt = System.currentTimeMillis() + 10 * 60 * 1000L;
        alarmManager.setExactAndAllowWhileIdle(
                AlarmManager.RTC_WAKEUP, snoozeAt, pendingIntent);
        return true;
    }

    private static void validate(JSONObject alarm) throws JSONException {
        int id = alarm.getInt("id");
        int weekday = alarm.getInt("weekday");
        int hour = alarm.getInt("hour");
        int minute = alarm.getInt("minute");
        if (id <= 0
                || alarm.optString("routineId").isEmpty()
                || weekday < Calendar.SUNDAY
                || weekday > Calendar.SATURDAY
                || hour < 0
                || hour > 23
                || minute < 0
                || minute > 59) {
            throw new JSONException("Invalid class alarm schedule.");
        }
    }

    private static void scheduleNext(Context context, JSONObject alarm) throws JSONException {
        AlarmManager alarmManager =
                (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) {
            throw new IllegalStateException("Alarm service is unavailable.");
        }

        Calendar next = Calendar.getInstance();
        next.set(Calendar.DAY_OF_WEEK, alarm.getInt("weekday"));
        next.set(Calendar.HOUR_OF_DAY, alarm.getInt("hour"));
        next.set(Calendar.MINUTE, alarm.getInt("minute"));
        next.set(Calendar.SECOND, 0);
        next.set(Calendar.MILLISECOND, 0);
        if (next.getTimeInMillis() <= System.currentTimeMillis()) {
            next.add(Calendar.WEEK_OF_YEAR, 1);
        }

        int id = alarm.getInt("id");
        Intent intent = createAlarmIntent(
                context,
                id,
                alarm.getString("title"),
                alarm.getString("body"),
                false
        );
        PendingIntent pendingIntent = createPendingIntent(context, id, intent);
        alarmManager.setExactAndAllowWhileIdle(
                AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), pendingIntent);
    }

    private static Intent createAlarmIntent(
            Context context, int alarmId, String title, String body, boolean snoozed) {
        String kind = snoozed ? "snooze" : "weekly";
        return new Intent(context, ClassAlarmReceiver.class)
                .setAction(ACTION_FIRE)
                .setData(Uri.parse("cadence://class-alarm/" + kind + "/" + alarmId))
                .putExtra(EXTRA_ID, alarmId)
                .putExtra(EXTRA_TITLE, title)
                .putExtra(EXTRA_BODY, body)
                .putExtra(EXTRA_SNOOZED, snoozed);
    }

    private static PendingIntent createPendingIntent(
            Context context, int alarmId, Intent intent) {
        return PendingIntent.getBroadcast(
                context,
                alarmId,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private static void cancelAlarm(Context context, int alarmId, boolean snoozed) {
        AlarmManager alarmManager =
                (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) return;

        String kind = snoozed ? "snooze" : "weekly";
        Intent intent = new Intent(context, ClassAlarmReceiver.class)
                .setAction(ACTION_FIRE)
                .setData(Uri.parse("cadence://class-alarm/" + kind + "/" + alarmId));
        PendingIntent pendingIntent = PendingIntent.getBroadcast(
                context,
                alarmId,
                intent,
                PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
        );
        if (pendingIntent != null) {
            alarmManager.cancel(pendingIntent);
            pendingIntent.cancel();
        }
    }

    private static JSONArray getStoredSchedules(Context context) throws JSONException {
        String stored = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .getString(KEY_SCHEDULES, "[]");
        return new JSONArray(stored);
    }
}
