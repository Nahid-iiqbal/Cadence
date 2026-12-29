package com.nahid.cadence;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

public class CadenceWidgetProvider extends AppWidgetProvider {

    public static final String PREFS_NAME = "cadence_widget_prefs";
    public static final String KEY_PAYLOAD = "widget_payload_json";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId);
        }
    }

    public static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, CadenceWidgetProvider.class));
        for (int id : ids) {
            updateWidget(context, manager, id);
        }
    }

    private static void updateWidget(Context context, AppWidgetManager manager, int widgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_cadence);

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(KEY_PAYLOAD, null);

        String countText = context.getString(R.string.widget_no_upcoming);
        String todayText = context.getString(R.string.widget_today);
        boolean darkMode = true;
        String[][] taskItems = new String[3][3];
        int lineCount = 0;

        if (raw != null && !raw.isEmpty()) {
            try {
                JSONObject obj = new JSONObject(raw);
                countText = obj.optString("count", countText);
                todayText = obj.optString("today", todayText);
                darkMode = obj.optBoolean("darkMode", darkMode);
                JSONArray itemArray = obj.optJSONArray("items");
                if (itemArray != null) {
                    int itemIndex = 0;
                    for (int i = 0; i < Math.min(3, itemArray.length()); i++) {
                        JSONObject item = itemArray.optJSONObject(i);
                        if (item == null) continue;
                        String itemTitle = item.optString("title", "");
                        if (itemTitle.isEmpty()) continue;
                        taskItems[itemIndex][0] = itemTitle;
                        taskItems[itemIndex][1] = item.optString("time", "");
                        taskItems[itemIndex][2] = item.optString("tag", "");
                        itemIndex++;
                        lineCount = itemIndex;
                    }
                }
                if (lineCount == 0) {
                    countText = context.getString(R.string.widget_no_upcoming);
                }
            } catch (Exception ignored) {
                // keep default fallback
            }
        }

        views.setTextViewText(R.id.widget_count, countText);
        views.setTextViewText(R.id.widget_today, todayText);

        int outlineVariant = Color.parseColor(darkMode ? "#3B3831" : "#CFC9BC");
        int onSurface = Color.parseColor(darkMode ? "#F2EFE9" : "#1A1917");
        int onSurfaceVariant = Color.parseColor(darkMode ? "#B5AFA4" : "#5A5751");
        int primary = Color.parseColor(darkMode ? "#E86B46" : "#C43E1A");
        int onPrimary = Color.parseColor(darkMode ? "#1A0802" : "#FFFFFF");

        views.setInt(
                R.id.widget_root,
                "setBackgroundResource",
                darkMode ? R.drawable.widget_bg : R.drawable.widget_bg_light
        );
        views.setInt(
                R.id.widget_add_btn,
                "setBackgroundResource",
                darkMode ? R.drawable.widget_btn_bg : R.drawable.widget_btn_bg_light
        );
        views.setTextColor(R.id.widget_count, onSurfaceVariant);
        views.setTextColor(R.id.widget_today, onSurfaceVariant);
        views.setTextColor(R.id.widget_open_btn, primary);
        views.setTextColor(R.id.widget_add_btn, onPrimary);
        views.setInt(
                R.id.widget_icon,
                "setBackgroundResource",
                darkMode ? R.drawable.widget_icon_bg : R.drawable.widget_icon_bg_light
        );
        views.setInt(
                R.id.widget_divider,
                "setBackgroundColor",
                outlineVariant
        );

        int[] rowIds = new int[] {
                R.id.widget_task_row_1, R.id.widget_task_row_2, R.id.widget_task_row_3
        };
        int[] checkIds = new int[] {
                R.id.widget_task_check_1, R.id.widget_task_check_2, R.id.widget_task_check_3
        };
        int[] titleIds = new int[] {
                R.id.widget_task_title_1, R.id.widget_task_title_2, R.id.widget_task_title_3
        };
        int[] timeIds = new int[] {
                R.id.widget_task_time_1, R.id.widget_task_time_2, R.id.widget_task_time_3
        };
        int[] tagIds = new int[] {
                R.id.widget_task_tag_1, R.id.widget_task_tag_2, R.id.widget_task_tag_3
        };
        for (int i = 0; i < rowIds.length; i++) {
            views.setInt(
                    rowIds[i],
                    "setBackgroundResource",
                    darkMode ? R.drawable.widget_row_bg : R.drawable.widget_row_bg_light
            );
            views.setInt(
                    checkIds[i],
                    "setBackgroundResource",
                    darkMode ? R.drawable.widget_check_bg : R.drawable.widget_check_bg_light
            );
            views.setInt(
                    tagIds[i],
                    "setBackgroundResource",
                    darkMode ? R.drawable.widget_tag_bg : R.drawable.widget_tag_bg_light
            );
        }
        if (lineCount == 0) {
            views.setTextViewText(R.id.widget_task_title_1, context.getString(R.string.widget_empty_state));
            views.setTextColor(R.id.widget_task_title_1, onSurfaceVariant);
            views.setViewVisibility(R.id.widget_task_check_1, View.GONE);
            views.setViewVisibility(R.id.widget_task_time_1, View.GONE);
            views.setViewVisibility(R.id.widget_task_tag_1, View.GONE);
            views.setViewVisibility(R.id.widget_task_row_1, View.VISIBLE);
            views.setViewVisibility(R.id.widget_task_row_2, View.INVISIBLE);
            views.setViewVisibility(R.id.widget_task_row_3, View.INVISIBLE);
        } else {
            for (int i = 0; i < 3; i++) {
                if (i < lineCount && taskItems[i][0] != null && !taskItems[i][0].isEmpty()) {
                    views.setTextViewText(titleIds[i], taskItems[i][0]);
                    views.setTextViewText(timeIds[i], taskItems[i][1] == null ? "" : taskItems[i][1]);
                    views.setTextViewText(tagIds[i], taskItems[i][2] == null ? "" : taskItems[i][2]);
                    views.setTextColor(titleIds[i], onSurface);
                    views.setTextColor(timeIds[i], onSurfaceVariant);
                    views.setTextColor(tagIds[i], onSurfaceVariant);
                    views.setViewVisibility(timeIds[i], taskItems[i][1] == null || taskItems[i][1].isEmpty()
                            ? View.GONE : View.VISIBLE);
                    views.setViewVisibility(tagIds[i], taskItems[i][2] == null || taskItems[i][2].isEmpty()
                            ? View.GONE : View.VISIBLE);
                    views.setViewVisibility(checkIds[i], View.VISIBLE);
                    views.setViewVisibility(rowIds[i], View.VISIBLE);
                } else {
                    views.setViewVisibility(rowIds[i], View.GONE);
                }
            }
        }

        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPending = PendingIntent.getActivity(
                context, 0, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_header, openPending);
        views.setOnClickPendingIntent(R.id.widget_open_btn, openPending);
        views.setOnClickPendingIntent(R.id.widget_root, openPending);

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
