package com.nahid.cadence;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

public final class ClassAlarmActivity extends Activity {
    private int alarmId;
    private String alarmTitle;
    private String alarmBody;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        showOverLockScreen();
        render(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        render(intent);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (!ClassAlarmService.isRinging()) finish();
    }

    private void showOverLockScreen() {
        getWindow().addFlags(
                WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                        | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                        | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
        );
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        }
    }

    private void render(Intent intent) {
        alarmId = intent.getIntExtra(ClassAlarmScheduler.EXTRA_ID, 0);
        alarmTitle = intent.getStringExtra(ClassAlarmScheduler.EXTRA_TITLE);
        alarmBody = intent.getStringExtra(ClassAlarmScheduler.EXTRA_BODY);

        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setGravity(Gravity.CENTER);
        layout.setPadding(40, 48, 40, 48);
        layout.setBackgroundColor(Color.rgb(20, 19, 17));

        TextView heading = new TextView(this);
        heading.setText(alarmTitle == null ? "Wake up for class" : alarmTitle);
        heading.setTextColor(Color.WHITE);
        heading.setTextSize(30);
        heading.setGravity(Gravity.CENTER);
        layout.addView(heading, matchWidthWrapHeight());

        TextView detail = new TextView(this);
        detail.setText(alarmBody == null ? "" : alarmBody);
        detail.setTextColor(Color.LTGRAY);
        detail.setTextSize(18);
        detail.setGravity(Gravity.CENTER);
        detail.setPadding(0, 24, 0, 48);
        layout.addView(detail, matchWidthWrapHeight());

        Button snooze = new Button(this);
        snooze.setText("Snooze 10 minutes");
        snooze.setOnClickListener(view -> finishAlarm(ClassAlarmService.ACTION_SNOOZE));
        layout.addView(snooze, matchWidthWrapHeight());

        Button stop = new Button(this);
        stop.setText("Stop alarm");
        stop.setOnClickListener(view -> finishAlarm(ClassAlarmService.ACTION_STOP));
        layout.addView(stop, matchWidthWrapHeight());

        setContentView(layout);
    }

    private LinearLayout.LayoutParams matchWidthWrapHeight() {
        return new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
        );
    }

    private void finishAlarm(String action) {
        Intent service = new Intent(this, ClassAlarmService.class)
                .setAction(action)
                .putExtra(ClassAlarmScheduler.EXTRA_ID, alarmId);
        startService(service);
        finish();
    }
}
