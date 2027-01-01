package com.nextgen.user;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;
import java.io.ByteArrayInputStream;

public final class MainActivity extends Activity {
    private static final int FILE_CHOOSER_REQUEST = 4102;
    private WebView webView;
    private WebViewAssetLoader assetLoader;
    private ValueCallback<Uri[]> pendingFileCallback;
    private boolean splashNavigationStarted = false;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(0xFFEAF6FF);
        getWindow().setNavigationBarColor(0xFFEAF6FF);
        getWindow().getDecorView().setSystemUiVisibility(
            android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR |
            android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        );

        webView = new WebView(this);
        setContentView(webView);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setSafeBrowsingEnabled(true);

        assetLoader = new WebViewAssetLoader.Builder()
            .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
            .build();

        webView.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(
                WebView view,
                ValueCallback<Uri[]> filePathCallback,
                FileChooserParams fileChooserParams
            ) {
                if (pendingFileCallback != null) pendingFileCallback.onReceiveValue(null);
                pendingFileCallback = filePathCallback;
                try {
                    Intent chooser = fileChooserParams.createIntent();
                    startActivityForResult(chooser, FILE_CHOOSER_REQUEST);
                    return true;
                } catch (Exception error) {
                    pendingFileCallback = null;
                    filePathCallback.onReceiveValue(null);
                    return false;
                }
            }
        });

        webView.setWebViewClient(new WebViewClientCompat() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.contains("/admin/") || url.endsWith("/admin") || url.contains("admin/config.js")) {
                    return new WebResourceResponse("text/plain", "UTF-8", 403,
                        "Forbidden", null, new ByteArrayInputStream("Not available in User Panel".getBytes()));
                }
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();
                if ("appassets.androidplatform.net".equals(host)) return false;
                if ("https".equals(uri.getScheme()) && (
                    host.equals("pmxplsuezcyxcvypvkmt.supabase.co") ||
                    host.equals("cdn.jsdelivr.net")
                )) return false;
                if ("mailto".equals(uri.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception ignored) { }
                    return true;
                }
                if ("https".equals(uri.getScheme()) || "http".equals(uri.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception ignored) { }
                    return true;
                }
                return true;
            }

            @Override public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                if (url.endsWith("/splash.html") && !splashNavigationStarted) {
                    splashNavigationStarted = true;
                    new Handler(Looper.getMainLooper()).postDelayed(() -> {
                        if (webView != null) webView.loadUrl("https://appassets.androidplatform.net/index.html");
                    }, 1100);
                    return;
                }
                view.evaluateJavascript("(function(){"
                    + "document.body.classList.add('ng-android-app');"
                    + "const css='header, .top-nav, .main-nav, #main-navigation, .social-nav, nav[aria-label]:not(.ng-mobile-nav) {position:sticky!important;top:0!important;z-index:99999!important;} "
                    + ".ng-mobile-nav{position:fixed!important;top:58px!important;bottom:auto!important;z-index:100000!important;} "
                    + "body{padding-bottom:env(safe-area-inset-bottom);} "
                    + "body.ng-android-app #feedList .ng-feed-loading{font-size:0!important;padding:18px!important;} "
                    + "body.ng-android-app #feedList .ng-feed-loading:before{content:'';display:block;height:150px;border-radius:16px;background:linear-gradient(100deg,#e7f2fc 25%,#f7fbff 45%,#e7f2fc 65%);background-size:220% 100%;animation:ng-shimmer 1.25s linear infinite;} "
                    + "body.ng-android-app #feedList .ng-feed-loading:after{content:'';display:block;height:52px;margin-top:12px;border-radius:12px;background:linear-gradient(100deg,#e7f2fc 25%,#f7fbff 45%,#e7f2fc 65%);background-size:220% 100%;animation:ng-shimmer 1.25s linear infinite;} "
                    + "@keyframes ng-shimmer{to{background-position:-220% 0;}}';"
                    + "let st=document.getElementById('nextgen-native-topnav');"
                    + "if(!st){st=document.createElement('style');st.id='nextgen-native-topnav';document.head.appendChild(st);}st.textContent=css;"
                    + "})();", null);
            }
        });

        webView.loadUrl("https://appassets.androidplatform.net/splash.html");
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST && pendingFileCallback != null) {
            Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            pendingFileCallback.onReceiveValue(results);
            pendingFileCallback = null;
        }
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (pendingFileCallback != null) {
            pendingFileCallback.onReceiveValue(null);
            pendingFileCallback = null;
        }
        if (webView != null) { webView.destroy(); webView = null; }
        super.onDestroy();
    }
}
