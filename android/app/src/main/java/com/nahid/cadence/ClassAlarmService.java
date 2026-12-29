package com.nahid.cadence;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.Log;
import androidx.core.content.ContextCompat;
import java.io.IOException;
import org.json.JSONException;

public final class ClassAlarmService extends Service {
    static final String ACTION_STOP = "com.nahid.cadence.action.STOP_CLASS_ALARM";
    static final String ACTION_SNOOZE = "com.nahid.cadence.action.SNOOZE_CLASS_ALARM";
    private static final String TAG = "ClassAlarmService";
    private static final String CHANNEL_ID = "cadence_class_alarm";
    private static final String ACTIVE_PREFS = "cadence_class_alarm_active";
    private static final String ACTIVE_ID = "id";
    private static final String ACTIVE_TITLE = "title";
    private static final String ACTIVE_BODY = "body";
    private static final int NOTIFICATION_ID = 7314;
    private static final int SNOOZE_ACTION_REQUEST = 7315;
    private static final int STOP_ACTION_REQUEST = 7316;
    private static volatile boolean ringing;

    private int alarmId;
    private String alarmTitle;
    private String alarmBody;
    private MediaPlayer mediaPlayer;
    private Vibrator vibrator;

    static boolean isRinging() {
        return ringing;
    }

    static void stop(Context context) {
        context.getSharedPreferences(ACTIVE_PREFS, Context.MODE_PRIVATE)
                .edit()
                .clear()
                .apply();
        context.stopService(new Intent(context, ClassAlarmService.class));
    }

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            stopAlarm();
            return START_NOT_STICKY;
        }
        if (intent != null && ACTION_SNOOZE.equals(intent.getAction())) {
            alarmId = intent.getIntExtra(ClassAlarmScheduler.EXTRA_ID, alarmId);
            if (alarmTitle == null || alarmBody == null) restoreActiveAlarm();
            snoozeAlarm();
            return START_NOT_STICKY;
        }

        if (intent == null) {
            restoreActiveAlarm();
        } else {
            alarmId = intent.getIntExtra(ClassAlarmScheduler.EXTRA_ID, 0);
            alarmTitle = intent.getStringExtra(ClassAlarmScheduler.EXTRA_TITLE);
            alarmBody = intent.getStringExtra(ClassAlarmScheduler.EXTRA_BODY);
        }
        if (alarmId <= 0 || alarmTitle == null || alarmBody == null) {
            Log.e(TAG, "Cannot start the alarm without its schedule details.");
            stopSelf();
            return START_NOT_STICKY;
        }

        saveActiveAlarm();
        ringing = true;
        startForeground(NOTIFICATION_ID, buildNotification());
        startRinging();
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        stopRinging();
        ringing = false;
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void startRinging() {
        if (mediaPlayer == null) {
            Uri sound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
            if (sound == null) {
                sound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
            }
            if (sound != null) {
                MediaPlayer player = new MediaPlayer();
                try {
                    player.setAudioAttributes(new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_ALARM)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build());
                    player.setDataSource(this, sound);
                    player.setLooping(true);
                    player.setOnPreparedListener(preparedPlayer -> {
                        if (mediaPlayer == preparedPlayer) preparedPlayer.start();
                        else preparedPlayer.release();
                    });
                    player.setOnErrorListener((failedPlayer, what, extra) -> {
                        Log.e(TAG, "Unable to play the class alarm sound: " + what + "/" + extra);
                        failedPlayer.release();
                        if (mediaPlayer == failedPlayer) mediaPlayer = null;
                        return true;
                    });
                    mediaPlayer = player;
                    player.prepareAsync();
                } catch (IOException | RuntimeException error) {
                    player.release();
                    mediaPlayer = null;
                    Log.e(TAG, "Unable to start the class alarm sound.", error);
                }
            } else {
                Log.e(TAG, "The device does not provide an alarm or notification sound.");
            }
        }

        vibrator = getSystemService(Vibrator.class);
        if (vibrator != null && vibrator.hasVibrator()) {
            vibrator.vibrate(VibrationEffect.createWaveform(new long[] {0, 800, 400}, 0));
        }
    }

    private void snoozeAlarm() {
        int requestedId = getIntentId();
        try {
            if (ClassAlarmScheduler.scheduleSnooze(this, requestedId, alarmTitle, alarmBody)) {
                stopAlarm();
                return;
            }
        } catch (JSONException | SecurityException | IllegalStateException error) {
            Log.e(TAG, "Unable to snooze the class alarm.", error);
        }

        alarmBody = "Snooze needs exact alarm access. The alarm is still ringing.";
        saveActiveAlarm();
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager != null) manager.notify(NOTIFICATION_ID, buildNotification());
    }

    private int getIntentId() {
        return alarmId;
    }

    private void stopAlarm() {
        stopRinging();
        ringing = false;
        getSharedPreferences(ACTIVE_PREFS, Context.MODE_PRIVATE).edit().clear().apply();
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    private void stopRinging() {
        if (mediaPlayer != null) {
            try {
                if (mediaPlayer.isPlaying()) mediaPlayer.stop();
            } catch (IllegalStateException error) {
                Log.w(TAG, "Alarm sound was already stopped.", error);
            }
            mediaPlayer.release();
            mediaPlayer = null;
        }
        if (vibrator != null) {
            vibrator.cancel();
            vibrator = null;
        }
    }

    private void restoreActiveAlarm() {
        android.content.SharedPreferences active =
                getSharedPreferences(ACTIVE_PREFS, Context.MODE_PRIVATE);
        alarmId = active.getInt(ACTIVE_ID, 0);
        alarmTitle = active.getString(ACTIVE_TITLE, null);
        alarmBody = active.getString(ACTIVE_BODY, null);
    }

    private void saveActiveAlarm() {
        getSharedPreferences(ACTIVE_PREFS, Context.MODE_PRIVATE)
                .edit()
                .putInt(ACTIVE_ID, alarmId)
                .putString(ACTIVE_TITLE, alarmTitle)
                .putString(ACTIVE_BODY, alarmBody)
                .apply();
    }

    private Notification buildNotification() {
        Intent activityIntent = new Intent(this, ClassAlarmActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                        | Intent.FLAG_ACTIVITY_CLEAR_TOP
                        | Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra(ClassAlarmScheduler.EXTRA_ID, alarmId)
                .putExtra(ClassAlarmScheduler.EXTRA_TITLE, alarmTitle)
                .putExtra(ClassAlarmScheduler.EXTRA_BODY, alarmBody);
        PendingIntent fullScreenIntent = PendingIntent.getActivity(
                this,
                NOTIFICATION_ID,
                activityIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Notification.Action snoozeAction = new Notification.Action.Builder(
                R.drawable.ic_stat_cadence,
                "Snooze 10 min",
                serviceAction(ACTION_SNOOZE, SNOOZE_ACTION_REQUEST)
        ).build();
        Notification.Action stopAction = new Notification.Action.Builder(
                R.drawable.ic_stat_cadence,
                "Stop",
                serviceAction(ACTION_STOP, STOP_ACTION_REQUEST)
        ).build();

        return new Notification.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_cadence)
                .setContentTitle(alarmTitle)
                .setContentText(alarmBody)
                .setCategory(Notification.CATEGORY_ALARM)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setAutoCancel(false)
                .setOnlyAlertOnce(true)
                .setContentIntent(fullScreenIntent)
                .setFullScreenIntent(fullScreenIntent, true)
                .addAction(snoozeAction)
                .addAction(stopAction)
                .build();
    }

    private PendingIntent serviceAction(String action, int requestCode) {
        Intent intent = new Intent(this, ClassAlarmService.class).setAction(action)
                .putExtra(ClassAlarmScheduler.EXTRA_ID, alarmId);
        return PendingIntent.getService(
                this,
                requestCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Class wake-up alarms",
                NotificationManager.IMPORTANCE_HIGH
        );
        channel.setDescription("Persistent alarms for scheduled classes");
        channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        channel.setSound(null, null);
        channel.enableVibration(false);
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager != null) manager.createNotificationChannel(channel);
    }
}
