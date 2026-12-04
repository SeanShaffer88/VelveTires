package com.seanshaffer.velvetires.debug;

import android.app.Activity;
import android.graphics.Color;
import android.net.http.SslError;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.GeolocationPermissions;
import android.webkit.PermissionRequest;
import android.webkit.SslErrorHandler;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/** Offline-only debug host. The bundled game owns its UI, input, audio and save formats. */
public final class MainActivity extends Activity {
    private static final Set<String> PATHS = Collections.unmodifiableSet(new HashSet<String>(Arrays.asList(PackagedAssets.PATHS)));
    private static final String HIDE = "window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));";
    private static final String SHOW = "window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));";
    private WebView web;
    private FrameLayout frame;
    private boolean destroyed;
    private boolean foreground;
    private long lifecycle;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private Runnable backgroundDeadline;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        frame = new FrameLayout(this);
        frame.setBackgroundColor(Color.BLACK);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        frame.setOnApplyWindowInsetsListener((view, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets safe = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
            } else view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(), insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        setContentView(frame);
        if (Build.VERSION.SDK_INT >= 33) registerBack();
        createWebView();
    }
    private void createWebView() {
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setGeolocationEnabled(false);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return response(request.getUrl().toString(), request.getMethod());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, String url) {
                return response(url, "GET");
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !AssetPolicy.isDocument(request.getUrl().toString(), request.getMethod(), PATHS);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return !AssetPolicy.isDocument(url, "GET", PATHS);
            }
            @Override public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) { handler.cancel(); }
            @Override public void onPageFinished(WebView view, String url) {
                if (destroyed || view != web || !AssetPolicy.START.equals(url)) return;
                if (!foreground) suspendPage();
                else view.evaluateJavascript(guarded(lifecycle, HIDE + SHOW), null);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest request) { request.deny(); }
            @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) { callback.invoke(origin, false, false); }
        });
        web.setDownloadListener((url, agent, disposition, mime, length) -> Toast.makeText(this, "Photo download is unavailable in this debug wrapper. Use desktop VelveTires to export PNG files.", Toast.LENGTH_LONG).show());
        frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
        web.loadUrl(AssetPolicy.START);
    }

    private WebResourceResponse response(String url, String method) {
        String path = AssetPolicy.assetPath(url, method, PATHS);
        if (path == null) return rejected(403, "Forbidden");
        try {
            String mime = path.endsWith(".html") ? "text/html" : path.endsWith(".js") ? "text/javascript" : "text/css";
            return new WebResourceResponse(mime, "UTF-8", 200, "OK", headers(), getAssets().open(path));
        } catch (IOException missing) { return rejected(404, "Not Found"); }
    }
    private static Map<String, String> headers() {
        Map<String, String> values = new HashMap<String, String>();
        values.put("X-Content-Type-Options", "nosniff");
        values.put("Referrer-Policy", "no-referrer");
        values.put("Cache-Control", "no-store");
        values.put("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
        return values;
    }
    private static WebResourceResponse rejected(int code, String reason) {
        return new WebResourceResponse("text/plain", "UTF-8", code, reason, headers(), new ByteArrayInputStream(new byte[0]));
    }

    private String guarded(long epoch, String body) {
        return "(()=>{if((window.__velveTiresHostEpoch||0)>" + epoch + ")return null;window.__velveTiresHostEpoch=" + epoch + ";" + body
                + "return {mode:window.velvetires?.mode,wanted:window.velvetires?.music?.wanted};})()";
    }
    private void cancelDeadline() {
        if (backgroundDeadline != null) handler.removeCallbacks(backgroundDeadline);
        backgroundDeadline = null;
    }
    private void destroyWebView(WebView owned) {
        if (owned == null) return;
        owned.stopLoading();
        if (owned.getParent() instanceof android.view.ViewGroup) ((android.view.ViewGroup) owned.getParent()).removeView(owned);
        owned.destroy();
        if (web == owned) web = null;
    }
    private void suspendPage() {
        if (destroyed || web == null) return;
        final long ticket = ++lifecycle;
        final WebView owned = web;
        cancelDeadline();
        backgroundDeadline = () -> {
            if (destroyed || foreground || ticket != lifecycle || web != owned) return;
            backgroundDeadline = null;
            destroyWebView(owned);
        };
        handler.postDelayed(backgroundDeadline, 750);
        owned.evaluateJavascript(guarded(ticket, HIDE), result -> {
            if (destroyed || ticket != lifecycle || foreground || web != owned) return;
            try {
                org.json.JSONObject state = new org.json.JSONObject(result);
                if (!state.has("mode") || "riding".equals(state.getString("mode")) || state.getBoolean("wanted")) return;
                cancelDeadline();
                owned.pauseTimers();
            } catch (org.json.JSONException unavailable) { /* Deadline closes an unresponsive/unknown game. */ }
        });
        owned.onPause();
    }
    @Override protected void onPause() {
        foreground = false;
        suspendPage();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        foreground = true;
        ++lifecycle;
        cancelDeadline();
        if (destroyed) return;
        if (web == null) { createWebView(); return; }
        web.resumeTimers();
        web.onResume();
        web.evaluateJavascript(guarded(lifecycle, HIDE + SHOW), null);
    }
    private void handleBack() {
        if (destroyed || web == null || !foreground) return;
        final long ticket = lifecycle;
        final WebView owned = web;
        // Preserve normal dialog close semantics; background/return separately invalidates stale resume intent.
        String script = "(()=>{const mode=window.velvetires?.mode;const dialog=document.querySelector('dialog[open]');"
                + "if(dialog){dialog.close();return 'handled';}"
                + "if(mode==='riding'){document.getElementById('pause')?.click();return 'handled';}return 'exit';})()";
        web.evaluateJavascript("(()=>{if((window.__velveTiresHostEpoch||0)>" + ticket + ")return null;window.__velveTiresHostEpoch=" + ticket + ";return " + script + ";})()", result -> {
            if (destroyed || !foreground || ticket != lifecycle || web != owned || !"\"exit\"".equals(result)) return;
            finish();
        });
    }
    @Override public void onBackPressed() { handleBack(); }
    @android.annotation.TargetApi(33) private void registerBack() {
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
    }
    @Override protected void onDestroy() {
        destroyed = true;
        ++lifecycle;
        cancelDeadline();
        destroyWebView(web);
        super.onDestroy();
    }
}
