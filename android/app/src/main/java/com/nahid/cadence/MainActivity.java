package com.nahid.cadence;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.lang.ref.WeakReference;

public class MainActivity extends BridgeActivity {

    private boolean bridgeAttached = false;
    private boolean webAppReady = false;
    private boolean addRoutePending = false;
    private volatile boolean isHomeRoute = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        EdgeToEdge.enable(this);
        registerPlugin(ClassAlarmPlugin.class);
        super.onCreate(savedInstanceState);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (isHomeRoute) {
                    finish();
                    return;
                }
                if (!webAppReady || bridge == null) return;
                WebView webView = bridge.getWebView();
                if (webView != null) {
                    webView.post(() -> webView.evaluateJavascript(
                            "if (window.CadenceBackToHome) window.CadenceBackToHome();", null
                    ));
                }
            }
        });

        boolean isNight = (getResources().getConfiguration().uiMode
                & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        int surfaceColor = Color.parseColor(isNight ? "#141311" : "#F6F3EC");

        getWindow().getDecorView().setBackgroundColor(surfaceColor);
        View content = findViewById(android.R.id.content);
        if (content != null) {
            content.setBackgroundColor(surfaceColor);
        }

        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(!isNight);
            controller.setAppearanceLightNavigationBars(!isNight);
        }

        if (content != null) {
            ViewCompat.setOnApplyWindowInsetsListener(content, (v, windowInsets) -> {
                Insets barsAndCutout = windowInsets.getInsets(
                        WindowInsetsCompat.Type.statusBars()
                                | WindowInsetsCompat.Type.navigationBars()
                                | WindowInsetsCompat.Type.displayCutout()
                );
                boolean imeVisible = windowInsets.isVisible(WindowInsetsCompat.Type.ime());
                int bottomInset = imeVisible ? 0 : barsAndCutout.bottom;
                // adjustResize and WebView visualViewport already account for the IME.
                v.setPadding(barsAndCutout.left, barsAndCutout.top, barsAndCutout.right, bottomInset);

                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(content);
        }

        attachWidgetBridgeIfReady();
        handleDeepLink(getIntent());
    }

    @Override
    public void onStart() {
        super.onStart();
        attachWidgetBridgeIfReady();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleDeepLink(intent);
    }

    private void attachWidgetBridgeIfReady() {
        if (bridgeAttached || this.bridge == null) return;
        WebView webView = this.bridge.getWebView();
        if (webView == null) return;

        boolean isNight = (getResources().getConfiguration().uiMode
                & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        webView.setBackgroundColor(Color.parseColor(isNight ? "#141311" : "#F6F3EC"));
        webView.addJavascriptInterface(new WidgetBridge(this), "CadenceWidgetBridge");
        bridgeAttached = true;
    }

    private void onWebAppReady() {
        webAppReady = true;
        navigateToPendingDeepLink();
    }

    private void navigateToPendingDeepLink() {
        if (!webAppReady || !addRoutePending || this.bridge == null) return;
        WebView webView = this.bridge.getWebView();
        if (webView == null) return;
        addRoutePending = false;
        webView.post(() -> webView.evaluateJavascript("window.location.hash = '/add';", null));
    }

    private void handleDeepLink(Intent intent) {
        if (intent == null) return;
        Uri data = intent.getData();
        if (data != null && "cadence".equals(data.getScheme()) && "add".equals(data.getHost())) {
            addRoutePending = true;
            navigateToPendingDeepLink();
        }
    }

    public static class WidgetBridge {
        private final Context context;
        private final WeakReference<MainActivity> activityReference;

        WidgetBridge(MainActivity activity) {
            this.activityReference = new WeakReference<>(activity);
            this.context = activity.getApplicationContext();
        }

        @JavascriptInterface
        public void onWebAppReady() {
            MainActivity activity = activityReference.get();
            if (activity != null) {
                activity.runOnUiThread(activity::onWebAppReady);
            }
        }

        @JavascriptInterface
        public void onRouteChanged(String route) {
            MainActivity activity = activityReference.get();
            if (activity != null) {
                activity.isHomeRoute = "calendar".equals(route);
            }
        }

        @JavascriptInterface
        public void syncTasks(String jsonPayload) {
            SharedPreferences prefs = context.getSharedPreferences(
                    CadenceWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE
            );
            prefs.edit().putString(CadenceWidgetProvider.KEY_PAYLOAD, jsonPayload).apply();
            CadenceWidgetProvider.refreshAll(context);
        }

        @JavascriptInterface
        public String consumePendingTaskToggles() {
            SharedPreferences prefs = context.getSharedPreferences(
                    CadenceWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE
            );
            String pending = prefs.getString(CadenceWidgetProvider.KEY_PENDING_TOGGLES, "{}");
            prefs.edit().putString(CadenceWidgetProvider.KEY_PENDING_TOGGLES, "{}").apply();
            return pending;
        }

        @JavascriptInterface
        public boolean pinWidget() {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                AppWidgetManager manager = AppWidgetManager.getInstance(context);
                if (manager != null && manager.isRequestPinAppWidgetSupported()) {
                    ComponentName provider = new ComponentName(context, CadenceWidgetProvider.class);
                    return manager.requestPinAppWidget(provider, null, null);
                }
            }
            return false;
        }
    }
}
