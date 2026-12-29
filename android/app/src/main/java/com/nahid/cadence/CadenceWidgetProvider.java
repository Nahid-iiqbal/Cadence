package com.nahid.cadence;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

public class CadenceWidgetProvider extends AppWidgetProvider {

    public static final String PREFS_NAME = "cadence_widget_prefs";
    public static final String KEY_PAYLOAD = "widget_payload_json";
    public static final String KEY_PENDING_TOGGLES = "pending_task_toggles_json";
    public static final String ACTION_SET_SLIDE = "com.nahid.cadence.ACTION_SET_SLIDE";
    public static final String ACTION_TOGGLE_TASK = "com.nahid.cadence.ACTION_TOGGLE_TASK";
    public static final String EXTRA_SLIDE_INDEX = "slide_index";
    public static final String EXTRA_WIDGET_ID = "widget_id";
    public static final String EXTRA_TASK_ID = "task_id";

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        String action = intent.getAction();
        if (ACTION_SET_SLIDE.equals(action)) {
            int widgetId = intent.getIntExtra(EXTRA_WIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
            int slideIndex = intent.getIntExtra(EXTRA_SLIDE_INDEX, 0);
            if (widgetId != AppWidgetManager.INVALID_APPWIDGET_ID) {
                SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                int clamped = ((slideIndex % 3) + 3) % 3;
                prefs.edit().putInt("slide_" + widgetId, clamped).apply();
                updateWidget(context, AppWidgetManager.getInstance(context), widgetId);
            }
        } else if (ACTION_TOGGLE_TASK.equals(action)) {
            String taskId = intent.getStringExtra(EXTRA_TASK_ID);
            if (taskId != null && !taskId.isEmpty()) {
                markTaskDoneFromWidget(context, taskId);
                refreshAll(context);
            }
        }
    }

    private static void markTaskDoneFromWidget(Context context, String taskId) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        try {
            String raw = prefs.getString(KEY_PAYLOAD, null);
            String togglesRaw = prefs.getString(KEY_PENDING_TOGGLES, "{}");
            JSONObject toggles = new JSONObject(togglesRaw);

            SharedPreferences.Editor editor = prefs.edit();
            if (raw != null && !raw.isEmpty()) {
                JSONObject obj = new JSONObject(raw);
                JSONArray items = obj.optJSONArray("items");
                if (items != null) {
                    for (int i = 0; i < items.length(); i++) {
                        JSONObject item = items.optJSONObject(i);
                        if (item != null && taskId.equals(item.optString("id"))) {
                            boolean nextDone = !item.optBoolean("done", false);
                            item.put("done", nextDone);
                            toggles.put(taskId, nextDone);
                            break;
                        }
                    }
                    obj.put("items", items);
                    editor.putString(KEY_PAYLOAD, obj.toString());
                }
            }
            editor.putString(KEY_PENDING_TOGGLES, toggles.toString());
            editor.apply();
        } catch (Exception ignored) {
            // ignore malformed JSON
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId);
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(
            Context context, AppWidgetManager appWidgetManager, int appWidgetId, Bundle newOptions
    ) {
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions);
        updateWidget(context, appWidgetManager, appWidgetId);
    }

    public static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, CadenceWidgetProvider.class));
        for (int id : ids) {
            updateWidget(context, manager, id);
        }
    }

    private static PendingIntent makeSlideIntent(Context context, int widgetId, int targetSlide) {
        Intent intent = new Intent(context, CadenceWidgetProvider.class);
        intent.setAction(ACTION_SET_SLIDE);
        intent.putExtra(EXTRA_WIDGET_ID, widgetId);
        intent.putExtra(EXTRA_SLIDE_INDEX, targetSlide);
        int requestCode = widgetId * 10 + targetSlide + 200;
        return PendingIntent.getBroadcast(
                context, requestCode, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private static PendingIntent makeToggleTaskIntent(Context context, String taskId, int slotIndex) {
        Intent intent = new Intent(context, CadenceWidgetProvider.class);
        intent.setAction(ACTION_TOGGLE_TASK);
        intent.putExtra(EXTRA_TASK_ID, taskId);
        int requestCode = 5000 + Math.abs(taskId.hashCode() % 10000) + slotIndex;
        return PendingIntent.getBroadcast(
                context, requestCode, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    static Bitmap renderRoutineGridBitmap(
            Context context, AppWidgetManager manager, int widgetId, JSONArray routineGrid, boolean darkMode
    ) {
        Bundle options = manager.getAppWidgetOptions(widgetId);
        int widthDp = options != null ? Math.max(220, options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 280)) : 280;
        int heightDp = options != null ? Math.max(150, options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 180)) : 180;
        float density = context.getResources().getDisplayMetrics().density;
        float scale = Math.min(3.0f, Math.max(1.5f, density));

        int w = Math.max(360, Math.round((widthDp - 44) * scale));
        int h = Math.max(180, Math.round(Math.max(110, heightDp - 78) * scale));

        Bitmap bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);

        int bgLowest = Color.parseColor(darkMode ? "#1C1A17" : "#FDFCF9");
        int headBg = Color.parseColor(darkMode ? "#23211D" : "#EFECE3");
        int borderColor = Color.parseColor(darkMode ? "#3B3831" : "#CFC9BC");
        int onSurface = Color.parseColor(darkMode ? "#F2EFE9" : "#1A1917");
        int onSurfaceVariant = Color.parseColor(darkMode ? "#B5AFA4" : "#5A5751");
        int dotMuted = Color.parseColor(darkMode ? "#5A554C" : "#B5AFA4");

        int primaryContainer = Color.parseColor(darkMode ? "#4A1C0E" : "#FBE5DE");
        int onPrimaryContainer = Color.parseColor(darkMode ? "#FFD8CC" : "#5C1906");
        int primaryAccent = Color.parseColor(darkMode ? "#E86B46" : "#C43E1A");

        int theoryBg = Color.parseColor(darkMode ? "#2B2823" : "#EFECE3");
        int theoryAccent = Color.parseColor(darkMode ? "#8A8377" : "#1A1917");

        int labBg = Color.parseColor(darkMode ? "#1B3325" : "#DCEFE4");
        int labAccent = Color.parseColor(darkMode ? "#4ADE80" : "#1E7A46");

        int tutBg = Color.parseColor(darkMode ? "#3B2810" : "#F6E7D4");
        int tutAccent = Color.parseColor(darkMode ? "#FBBF24" : "#B45309");

        int rows = routineGrid.length();
        float headerH = Math.max(22 * scale * 0.55f, h / (rows + 1.15f));
        float rowH = (h - headerH) / Math.max(1, rows);
        float colW = w / 10f;

        Paint fillPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        Paint strokePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        strokePaint.setStyle(Paint.Style.STROKE);
        strokePaint.setColor(borderColor);
        strokePaint.setStrokeWidth(Math.max(1f, scale * 0.6f));

        Paint textPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        textPaint.setTypeface(Typeface.create(Typeface.MONOSPACE, Typeface.BOLD));
        textPaint.setTextAlign(Paint.Align.CENTER);

        Paint emptyTextPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        emptyTextPaint.setTypeface(Typeface.MONOSPACE);
        emptyTextPaint.setTextAlign(Paint.Align.CENTER);
        emptyTextPaint.setColor(dotMuted);

        float corner = 4f * scale * 0.6f;
        canvas.save();
        android.graphics.Path clip = new android.graphics.Path();
        clip.addRoundRect(new RectF(0, 0, w, h), corner, corner, android.graphics.Path.Direction.CW);
        canvas.clipPath(clip);

        fillPaint.setColor(bgLowest);
        canvas.drawRect(0, 0, w, h, fillPaint);

        fillPaint.setColor(headBg);
        canvas.drawRect(0, 0, w, headerH, fillPaint);
        textPaint.setColor(onSurfaceVariant);
        textPaint.setTextSize(Math.min(headerH * 0.52f, colW * 0.34f));
        float headerBase = headerH / 2f - (textPaint.descent() + textPaint.ascent()) / 2f;
        canvas.drawText("DAY", colW * 0.5f, headerBase, textPaint);

        String[] hourLabels = {"8", "9", "10", "11", "12", "1", "2", "3", "4"};
        for (int c = 0; c < 9; c++) {
            float x = (c + 1) * colW;
            canvas.drawLine(x, 0, x, headerH, strokePaint);
            canvas.drawText(hourLabels[c], x + colW * 0.5f, headerBase, textPaint);
        }
        canvas.drawLine(0, headerH, w, headerH, strokePaint);

        float accentW = Math.max(2f, scale * 1.15f);
        float dayFontSize = Math.min(rowH * 0.38f, colW * 0.33f);
        float codeFontSize = Math.min(rowH * 0.30f, colW * 0.25f);
        emptyTextPaint.setTextSize(Math.min(rowH * 0.36f, colW * 0.30f));

        for (int r = 0; r < rows; r++) {
            JSONObject dayObj = routineGrid.optJSONObject(r);
            if (dayObj == null) continue;
            float y = headerH + r * rowH;
            String dayName = dayObj.optString("day", "");
            boolean isToday = dayObj.optBoolean("isToday", false);

            fillPaint.setColor(isToday ? primaryContainer : headBg);
            canvas.drawRect(0, y, colW, y + rowH, fillPaint);
            textPaint.setColor(isToday ? onPrimaryContainer : onSurfaceVariant);
            textPaint.setTextSize(dayFontSize);
            float dayBase = y + rowH / 2f - (textPaint.descent() + textPaint.ascent()) / 2f;
            canvas.drawText(dayName, colW * 0.5f, dayBase, textPaint);

            JSONArray items = dayObj.optJSONArray("items");
            int hCursor = 8;
            while (hCursor <= 16) {
                JSONObject slot = null;
                if (items != null) {
                    for (int k = 0; k < items.length(); k++) {
                        JSONObject cand = items.optJSONObject(k);
                        if (cand != null && cand.optInt("hour", -1) == hCursor) {
                            slot = cand;
                            break;
                        }
                    }
                }
                int cStart = hCursor - 8;
                float x = (cStart + 1) * colW;
                if (slot != null) {
                    int span = Math.min(Math.max(1, slot.optInt("span", 1)), 17 - hCursor);
                    float cellW = span * colW;
                    String cat = slot.optString("category", "Theoretical");
                    String code = slot.optString("code", "");

                    int slotBg = theoryBg;
                    int slotAccent = theoryAccent;
                    int slotText = onSurface;
                    if ("Sessional".equals(cat)) {
                        slotBg = labBg;
                        slotAccent = labAccent;
                    } else if ("Tutorial".equals(cat)) {
                        slotBg = tutBg;
                        slotAccent = tutAccent;
                    } else if ("Assessment".equals(cat)) {
                        slotBg = primaryContainer;
                        slotAccent = primaryAccent;
                        slotText = onPrimaryContainer;
                    }

                    fillPaint.setColor(slotBg);
                    canvas.drawRect(x, y, x + cellW, y + rowH, fillPaint);
                    fillPaint.setColor(slotAccent);
                    canvas.drawRect(x, y, x + accentW, y + rowH, fillPaint);
                    canvas.drawLine(x, y, x, y + rowH, strokePaint);

                    textPaint.setColor(slotText);
                    textPaint.setTextSize(span > 1 ? codeFontSize * 1.1f : codeFontSize);
                    String[] parts = code.split("\\s+");
                    if (span == 1 && parts.length >= 2) {
                        float lineGap = textPaint.getTextSize() * 1.08f;
                        float base1 = y + rowH / 2f - lineGap * 0.45f - (textPaint.descent() + textPaint.ascent()) / 2f;
                        float base2 = base1 + lineGap;
                        canvas.drawText(parts[0], x + accentW * 0.35f + cellW * 0.5f, base1, textPaint);
                        canvas.drawText(parts[1], x + accentW * 0.35f + cellW * 0.5f, base2, textPaint);
                    } else {
                        String display = code.length() > span * 8 ? code.substring(0, span * 8) : code;
                        float base = y + rowH / 2f - (textPaint.descent() + textPaint.ascent()) / 2f;
                        canvas.drawText(display, x + accentW * 0.35f + cellW * 0.5f, base, textPaint);
                    }
                    hCursor += span;
                } else {
                    canvas.drawLine(x, y, x, y + rowH, strokePaint);
                    float dotBase = y + rowH / 2f - (emptyTextPaint.descent() + emptyTextPaint.ascent()) / 2f;
                    canvas.drawText("·", x + colW * 0.5f, dotBase, emptyTextPaint);
                    hCursor += 1;
                }
            }

            if (r < rows - 1) {
                canvas.drawLine(0, y + rowH, w, y + rowH, strokePaint);
            }
        }

        canvas.restore();
        canvas.drawRoundRect(new RectF(0.5f, 0.5f, w - 0.5f, h - 0.5f), corner, corner, strokePaint);
        return bitmap;
    }

    private static void updateWidget(Context context, AppWidgetManager manager, int widgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_cadence);

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int slide = ((prefs.getInt("slide_" + widgetId, 0) % 3) + 3) % 3;
        String raw = prefs.getString(KEY_PAYLOAD, null);

        String todayText = context.getString(R.string.widget_today);
        int moreCount = 0;
        boolean darkMode = true;
        String[][] taskItems = new String[3][4];
        boolean[] taskDone = new boolean[3];
        int taskCount = 0;
        JSONArray routineGrid = null;
        JSONObject todayRoutine = null;

        if (raw != null && !raw.isEmpty()) {
            try {
                JSONObject obj = new JSONObject(raw);
                todayText = obj.optString("today", todayText);
                moreCount = obj.optInt("moreCount", 0);
                darkMode = obj.optBoolean("darkMode", true);

                JSONArray itemArray = obj.optJSONArray("items");
                if (itemArray != null) {
                    for (int i = 0; i < Math.min(3, itemArray.length()); i++) {
                        JSONObject item = itemArray.optJSONObject(i);
                        if (item == null) continue;
                        String title = item.optString("title", "");
                        if (title.isEmpty()) continue;
                        taskItems[taskCount][0] = title;
                        taskItems[taskCount][1] = item.optString("time", "");
                        taskItems[taskCount][2] = item.optString("tag", "");
                        taskItems[taskCount][3] = item.optString("id", "");
                        taskDone[taskCount] = item.optBoolean("done", false);
                        taskCount++;
                    }
                }
                routineGrid = obj.optJSONArray("routineGrid");
                todayRoutine = obj.optJSONObject("todayRoutine");
            } catch (Exception ignored) {
                // keep defaults
            }
        }

        int outlineVariant = Color.parseColor(darkMode ? "#3B3831" : "#CFC9BC");
        int onSurface = Color.parseColor(darkMode ? "#F2EFE9" : "#1A1917");
        int onSurfaceVariant = Color.parseColor(darkMode ? "#B5AFA4" : "#5A5751");
        int primary = Color.parseColor(darkMode ? "#E86B46" : "#C43E1A");
        int onPrimary = Color.parseColor(darkMode ? "#1A0802" : "#FFFFFF");
        int successColor = Color.parseColor(darkMode ? "#4ADE80" : "#1E7A46");

        views.setInt(R.id.widget_root, "setBackgroundResource",
                darkMode ? R.drawable.widget_bg : R.drawable.widget_bg_light);
        views.setInt(R.id.widget_add_btn, "setBackgroundResource",
                darkMode ? R.drawable.widget_btn_bg : R.drawable.widget_btn_bg_light);
        views.setInt(R.id.widget_header_divider, "setBackgroundColor", outlineVariant);
        views.setInt(R.id.widget_footer_divider, "setBackgroundColor", outlineVariant);

        int slideTitleRes = slide == 0
                ? R.string.widget_slide_tasks
                : (slide == 1 ? R.string.widget_slide_routine : R.string.widget_slide_compact);
        views.setTextViewText(R.id.widget_header_label, context.getString(slideTitleRes));
        views.setTextColor(R.id.widget_header_label, onSurfaceVariant);
        views.setTextColor(R.id.widget_add_btn, onPrimary);
        views.setTextColor(R.id.widget_open_btn, primary);
        views.setTextColor(R.id.widget_footer_info, onSurfaceVariant);
        views.setTextColor(R.id.widget_up_btn, onSurfaceVariant);
        views.setTextColor(R.id.widget_down_btn, onSurfaceVariant);

        // Toggle strictly 1 page visible
        views.setViewVisibility(R.id.widget_page_tasks, slide == 0 ? View.VISIBLE : View.GONE);
        views.setViewVisibility(R.id.widget_page_routine_grid, slide == 1 ? View.VISIBLE : View.GONE);
        views.setViewVisibility(R.id.widget_page_compact_routine, slide == 2 ? View.VISIBLE : View.GONE);

        // Footer text per tab
        if (slide == 0) {
            views.setTextViewText(R.id.widget_footer_info,
                    moreCount > 0 ? todayText + " · +" + moreCount + " more" : todayText);
        } else {
            views.setTextViewText(R.id.widget_footer_info, todayText);
        }

        // Page 1: Tasks (direct broadcast toggle — NEVER opens app!)
        int[] rowIds = {R.id.widget_task_row_1, R.id.widget_task_row_2, R.id.widget_task_row_3};
        int[] checkIds = {R.id.widget_task_check_1, R.id.widget_task_check_2, R.id.widget_task_check_3};
        int[] titleIds = {R.id.widget_task_title_1, R.id.widget_task_title_2, R.id.widget_task_title_3};
        int[] timeIds = {R.id.widget_task_time_1, R.id.widget_task_time_2, R.id.widget_task_time_3};
        int[] tagIds = {R.id.widget_task_tag_1, R.id.widget_task_tag_2, R.id.widget_task_tag_3};

        for (int i = 0; i < 3; i++) {
            views.setInt(rowIds[i], "setBackgroundResource",
                    darkMode ? R.drawable.widget_row_bg : R.drawable.widget_row_bg_light);
            views.setInt(tagIds[i], "setBackgroundResource",
                    darkMode ? R.drawable.widget_tag_bg : R.drawable.widget_tag_bg_light);
        }

        if (taskCount == 0) {
            views.setViewVisibility(R.id.widget_tasks_empty, View.VISIBLE);
            views.setViewVisibility(R.id.widget_tasks_list, View.GONE);
            views.setTextColor(R.id.widget_tasks_empty, onSurfaceVariant);
        } else {
            views.setViewVisibility(R.id.widget_tasks_empty, View.GONE);
            views.setViewVisibility(R.id.widget_tasks_list, View.VISIBLE);
            for (int i = 0; i < 3; i++) {
                if (i < taskCount) {
                    boolean done = taskDone[i];
                    views.setTextViewText(titleIds[i], taskItems[i][0]);
                    views.setTextViewText(timeIds[i], taskItems[i][1]);
                    views.setTextViewText(tagIds[i], taskItems[i][2]);
                    views.setTextColor(titleIds[i], done ? onSurfaceVariant : onSurface);
                    views.setTextColor(timeIds[i], onSurfaceVariant);
                    views.setTextColor(tagIds[i], onSurfaceVariant);
                    // Cross out completed tasks like Google Calendar
                    int flags = done
                            ? (Paint.ANTI_ALIAS_FLAG | Paint.STRIKE_THRU_TEXT_FLAG)
                            : Paint.ANTI_ALIAS_FLAG;
                    views.setInt(titleIds[i], "setPaintFlags", flags);
                    views.setInt(checkIds[i], "setBackgroundResource",
                            done
                                    ? (darkMode ? R.drawable.widget_check_done_bg : R.drawable.widget_check_done_bg_light)
                                    : (darkMode ? R.drawable.widget_check_bg : R.drawable.widget_check_bg_light));
                    views.setTextViewText(checkIds[i], done ? "✓" : "");
                    views.setTextColor(checkIds[i], onPrimary);
                    views.setViewVisibility(timeIds[i], taskItems[i][1].isEmpty() ? View.GONE : View.VISIBLE);
                    views.setViewVisibility(tagIds[i], taskItems[i][2].isEmpty() ? View.GONE : View.VISIBLE);
                    views.setViewVisibility(rowIds[i], View.VISIBLE);
                    if (!taskItems[i][3].isEmpty()) {
                        PendingIntent togglePending = makeToggleTaskIntent(context, taskItems[i][3], i);
                        views.setOnClickPendingIntent(checkIds[i], togglePending);
                        views.setOnClickPendingIntent(rowIds[i], togglePending);
                    }
                } else {
                    views.setViewVisibility(rowIds[i], View.GONE);
                }
            }
        }

        // Page 2: Routine Matrix Grid Bitmap
        boolean hasAnyRoutine = false;
        if (routineGrid != null && routineGrid.length() > 0) {
            for (int i = 0; i < routineGrid.length(); i++) {
                JSONObject dayObj = routineGrid.optJSONObject(i);
                JSONArray items = dayObj != null ? dayObj.optJSONArray("items") : null;
                if (items != null && items.length() > 0) {
                    hasAnyRoutine = true;
                    break;
                }
            }
        }
        if (hasAnyRoutine) {
            Bitmap gridBmp = renderRoutineGridBitmap(context, manager, widgetId, routineGrid, darkMode);
            views.setImageViewBitmap(R.id.widget_routine_grid_img, gridBmp);
            views.setViewVisibility(R.id.widget_routine_grid_img, View.VISIBLE);
            views.setViewVisibility(R.id.widget_routine_empty, View.GONE);
        } else {
            views.setViewVisibility(R.id.widget_routine_grid_img, View.GONE);
            views.setViewVisibility(R.id.widget_routine_empty, View.VISIBLE);
            views.setTextColor(R.id.widget_routine_empty, onSurfaceVariant);
        }

        // Page 3: Compact Routine
        int doneCount = todayRoutine != null ? todayRoutine.optInt("doneCount", 0) : 0;
        int totalCount = todayRoutine != null ? todayRoutine.optInt("totalCount", 0) : 0;
        int pct = todayRoutine != null ? todayRoutine.optInt("pct", 0) : 0;
        JSONArray cItems = todayRoutine != null ? todayRoutine.optJSONArray("items") : null;

        views.setTextViewText(R.id.widget_compact_done_label, doneCount + "/" + totalCount + " DONE");
        views.setTextColor(R.id.widget_compact_done_label, onSurfaceVariant);
        views.setProgressBar(R.id.widget_compact_progress, 100, pct, false);
        views.setTextViewText(R.id.widget_compact_pct_label, pct + "%");
        views.setTextColor(R.id.widget_compact_pct_label, primary);
        views.setViewVisibility(R.id.widget_compact_summary_row, totalCount > 0 ? View.VISIBLE : View.GONE);
        views.setViewVisibility(R.id.widget_compact_empty, totalCount > 0 ? View.GONE : View.VISIBLE);
        views.setViewVisibility(R.id.widget_compact_list, totalCount > 0 ? View.VISIBLE : View.GONE);
        views.setTextColor(R.id.widget_compact_empty, onSurfaceVariant);

        int[] cRowIds = {R.id.widget_compact_row_1, R.id.widget_compact_row_2, R.id.widget_compact_row_3, R.id.widget_compact_row_4, R.id.widget_compact_row_5};
        int[] cTimeIds = {R.id.widget_compact_time_1, R.id.widget_compact_time_2, R.id.widget_compact_time_3, R.id.widget_compact_time_4, R.id.widget_compact_time_5};
        int[] cTitleIds = {R.id.widget_compact_title_1, R.id.widget_compact_title_2, R.id.widget_compact_title_3, R.id.widget_compact_title_4, R.id.widget_compact_title_5};
        int[] cStatusIds = {R.id.widget_compact_status_1, R.id.widget_compact_status_2, R.id.widget_compact_status_3, R.id.widget_compact_status_4, R.id.widget_compact_status_5};

        for (int i = 0; i < 5; i++) {
            JSONObject item = (cItems != null && i < cItems.length()) ? cItems.optJSONObject(i) : null;
            if (item == null) {
                views.setViewVisibility(cRowIds[i], View.GONE);
                continue;
            }
            String status = item.optString("status", "upcoming");
            int prog = item.optInt("progress", 0);
            views.setInt(cRowIds[i], "setBackgroundResource",
                    darkMode ? R.drawable.widget_row_bg : R.drawable.widget_row_bg_light);
            views.setTextViewText(cTimeIds[i], item.optString("time", ""));
            views.setTextColor(cTimeIds[i], onSurfaceVariant);
            boolean isDone = "done".equals(status);
            views.setTextViewText(cTitleIds[i], item.optString("title", ""));
            views.setTextColor(cTitleIds[i], isDone ? onSurfaceVariant : onSurface);
            int cFlags = isDone
                    ? (Paint.ANTI_ALIAS_FLAG | Paint.STRIKE_THRU_TEXT_FLAG)
                    : Paint.ANTI_ALIAS_FLAG;
            views.setInt(cTitleIds[i], "setPaintFlags", cFlags);

            if (isDone) {
                views.setTextViewText(cStatusIds[i], "DONE");
                views.setTextColor(cStatusIds[i], successColor);
            } else if ("active".equals(status)) {
                views.setTextViewText(cStatusIds[i], "NOW · " + prog + "%");
                views.setTextColor(cStatusIds[i], primary);
            } else {
                views.setTextViewText(cStatusIds[i], "NEXT");
                views.setTextColor(cStatusIds[i], onSurfaceVariant);
            }
            views.setViewVisibility(cRowIds[i], View.VISIBLE);
        }

        // Right Side Vertical Dots & Arrows
        int[] dotIds = {R.id.widget_dot_0, R.id.widget_dot_1, R.id.widget_dot_2};
        for (int i = 0; i < 3; i++) {
            int bgRes = (i == slide)
                    ? (darkMode ? R.drawable.widget_vdot_active : R.drawable.widget_vdot_active_light)
                    : (darkMode ? R.drawable.widget_vdot_inactive : R.drawable.widget_vdot_inactive_light);
            views.setInt(dotIds[i], "setBackgroundResource", bgRes);
            views.setOnClickPendingIntent(dotIds[i], makeSlideIntent(context, widgetId, i));
        }
        views.setOnClickPendingIntent(R.id.widget_up_btn, makeSlideIntent(context, widgetId, (slide + 2) % 3));
        views.setOnClickPendingIntent(R.id.widget_down_btn, makeSlideIntent(context, widgetId, (slide + 1) % 3));
        views.setOnClickPendingIntent(R.id.widget_header_label, makeSlideIntent(context, widgetId, (slide + 1) % 3));

        // Explicit Open App & Add Task intents ONLY on those buttons
        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPending = PendingIntent.getActivity(
                context, 0, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_open_btn, openPending);

        Intent addIntent = new Intent(context, MainActivity.class);
        addIntent.setAction(Intent.ACTION_VIEW);
        addIntent.setData(Uri.parse("cadence://add"));
        addIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent addPending = PendingIntent.getActivity(
                context, 1, addIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_add_btn, addPending);

        manager.updateAppWidget(widgetId, views);
    }
}
