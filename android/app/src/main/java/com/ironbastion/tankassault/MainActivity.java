package com.ironbastion.tankassault;

import android.annotation.SuppressLint;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.activity.OnBackPressedCallback;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;

import com.yandex.mobile.ads.common.AdError;
import com.yandex.mobile.ads.common.AdRequestConfiguration;
import com.yandex.mobile.ads.common.AdRequestError;
import com.yandex.mobile.ads.common.ImpressionData;
import com.yandex.mobile.ads.common.MobileAds;
import com.yandex.mobile.ads.interstitial.InterstitialAd;
import com.yandex.mobile.ads.interstitial.InterstitialAdEventListener;
import com.yandex.mobile.ads.interstitial.InterstitialAdLoadListener;
import com.yandex.mobile.ads.interstitial.InterstitialAdLoader;
import com.yandex.mobile.ads.rewarded.Reward;
import com.yandex.mobile.ads.rewarded.RewardedAd;
import com.yandex.mobile.ads.rewarded.RewardedAdEventListener;
import com.yandex.mobile.ads.rewarded.RewardedAdLoadListener;
import com.yandex.mobile.ads.rewarded.RewardedAdLoader;

import java.util.Locale;

public class MainActivity extends AppCompatActivity {
    private static final String TAG = "IronBastion";
    private static final String GAME_ENTRY_URL = "https://appassets.androidplatform.net/assets/www/index.html";

    private WebView webView;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    @Nullable
    private RewardedAdLoader rewardedAdLoader;
    @Nullable
    private RewardedAd rewardedAd;
    private boolean rewardedLoading = false;

    @Nullable
    private InterstitialAdLoader interstitialAdLoader;
    @Nullable
    private InterstitialAd interstitialAd;
    private boolean interstitialLoading = false;

    private long lastBackPressMs = 0L;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Immersive full-bleed edge-to-edge display (keeps screen awake during combat)
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        applyImmersiveMode();

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#0c1114"));
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        // Serve offline assets/www/* over a secure HTTPS origin so ES Modules & localStorage work 100% offline!
        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Nullable
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri != null && "appassets.androidplatform.net".equalsIgnoreCase(uri.getHost())) {
                    return false;
                }
                if (uri != null && ("http".equalsIgnoreCase(uri.getScheme()) || "https".equalsIgnoreCase(uri.getScheme()))) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (Exception ignored) {
                    }
                    return true;
                }
                return true;
            }
        });

        webView.addJavascriptInterface(new NativeBridge(), "IronBastionNative");
        webView.loadUrl(GAME_ENTRY_URL);

        // Initialize Yandex Mobile Ads SDK (РСЯ — Rewarded Video & Interstitial for RuStore monetization)
        initYandexMobileAds();

        // Hardware Back Button integration with in-game modals & pause menu
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView == null) {
                    finish();
                    return;
                }
                webView.evaluateJavascript(
                        "(function(){return window.__ibOnBackPressed ? !!window.__ibOnBackPressed() : false;})()",
                        result -> {
                            if ("true".equals(result)) {
                                return;
                            }
                            long now = System.currentTimeMillis();
                            if (now - lastBackPressMs < 2000L) {
                                finish();
                            } else {
                                lastBackPressMs = now;
                                boolean isRu = Locale.getDefault().getLanguage().startsWith("ru");
                                Toast.makeText(
                                        MainActivity.this,
                                        isRu ? "Нажмите «Назад» ещё раз для выхода" : "Press Back again to exit",
                                        Toast.LENGTH_SHORT
                                ).show();
                            }
                        }
                );
            }
        });
    }

    private void applyImmersiveMode() {
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.hide(WindowInsetsCompat.Type.systemBars());
            controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyImmersiveMode();
        }
    }

    private void initYandexMobileAds() {
        MobileAds.initialize(this, () -> {
            Log.i(TAG, "Yandex Mobile Ads SDK initialized");
            setupAdLoaders();
            preloadRewardedAd();
            preloadInterstitialAd();
        });
    }

    private void setupAdLoaders() {
        rewardedAdLoader = new RewardedAdLoader(this);
        rewardedAdLoader.setAdLoadListener(new RewardedAdLoadListener() {
            @Override
            public void onAdLoaded(@NonNull RewardedAd ad) {
                rewardedLoading = false;
                rewardedAd = ad;
                Log.i(TAG, "Rewarded ad ready");
            }

            @Override
            public void onAdFailedToLoad(@NonNull AdRequestError error) {
                rewardedLoading = false;
                rewardedAd = null;
                Log.w(TAG, "Rewarded ad failed to load: " + error.getDescription());
                mainHandler.postDelayed(() -> preloadRewardedAd(), 18000L);
            }
        });

        interstitialAdLoader = new InterstitialAdLoader(this);
        interstitialAdLoader.setAdLoadListener(new InterstitialAdLoadListener() {
            @Override
            public void onAdLoaded(@NonNull InterstitialAd ad) {
                interstitialLoading = false;
                interstitialAd = ad;
                Log.i(TAG, "Interstitial ad ready");
            }

            @Override
            public void onAdFailedToLoad(@NonNull AdRequestError error) {
                interstitialLoading = false;
                interstitialAd = null;
                Log.w(TAG, "Interstitial ad failed to load: " + error.getDescription());
                mainHandler.postDelayed(() -> preloadInterstitialAd(), 25000L);
            }
        });
    }

    private void preloadRewardedAd() {
        if (rewardedAdLoader == null || rewardedAd != null || rewardedLoading || isFinishing() || isDestroyed()) {
            return;
        }
        rewardedLoading = true;
        AdRequestConfiguration config = new AdRequestConfiguration.Builder(BuildConfig.YANDEX_REWARDED_ID).build();
        rewardedAdLoader.loadAd(config);
    }

    private void preloadInterstitialAd() {
        if (interstitialAdLoader == null || interstitialAd != null || interstitialLoading || isFinishing() || isDestroyed()) {
            return;
        }
        interstitialLoading = true;
        AdRequestConfiguration config = new AdRequestConfiguration.Builder(BuildConfig.YANDEX_INTERSTITIAL_ID).build();
        interstitialAdLoader.loadAd(config);
    }

    private void evalJs(String js) {
        mainHandler.post(() -> {
            if (webView != null && !isFinishing() && !isDestroyed()) {
                webView.evaluateJavascript(js, null);
            }
        });
    }

    private boolean hasNetworkConnection() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return false;
            Network net = cm.getActiveNetwork();
            if (net == null) return false;
            NetworkCapabilities caps = cm.getNetworkCapabilities(net);
            return caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        } catch (Exception e) {
            return false;
        }
    }

    private class NativeBridge {
        @JavascriptInterface
        public void showRewarded(final String reason) {
            mainHandler.post(() -> {
                if (rewardedAd == null) {
                    preloadRewardedAd();
                    boolean online = hasNetworkConnection();
                    boolean isRu = Locale.getDefault().getLanguage().startsWith("ru");
                    String msg = online
                            ? (isRu ? "Реклама загружается, попробуйте через пару секунд" : "Ad is loading, please try again in a moment")
                            : (isRu ? "Для бонусной рекламы нужен интернет" : "Internet connection required for rewarded video");
                    Toast.makeText(MainActivity.this, msg, Toast.LENGTH_SHORT).show();
                    evalJs("window.__ibNativeRewardResult && window.__ibNativeRewardResult(false);");
                    return;
                }

                final RewardedAd adToShow = rewardedAd;
                rewardedAd = null;
                final boolean[] rewardedFlag = {false};

                adToShow.setAdEventListener(new RewardedAdEventListener() {
                    @Override
                    public void onAdShown() {
                        evalJs("window.__ibNativeAdStart && window.__ibNativeAdStart('rewarded');");
                    }

                    @Override
                    public void onAdFailedToShow(@NonNull AdError adError) {
                        adToShow.setAdEventListener(null);
                        evalJs("window.__ibNativeAdEnd && window.__ibNativeAdEnd('rewarded');");
                        evalJs("window.__ibNativeRewardResult && window.__ibNativeRewardResult(false);");
                        preloadRewardedAd();
                    }

                    @Override
                    public void onAdDismissed() {
                        adToShow.setAdEventListener(null);
                        applyImmersiveMode();
                        evalJs("window.__ibNativeAdEnd && window.__ibNativeAdEnd('rewarded');");
                        evalJs("window.__ibNativeRewardResult && window.__ibNativeRewardResult(" + rewardedFlag[0] + ");");
                        preloadRewardedAd();
                    }

                    @Override
                    public void onAdClicked() {
                    }

                    @Override
                    public void onAdImpression(@Nullable ImpressionData impressionData) {
                    }

                    @Override
                    public void onRewarded(@NonNull Reward reward) {
                        rewardedFlag[0] = true;
                    }
                });

                adToShow.show(MainActivity.this);
            });
        }

        @JavascriptInterface
        public void showInterstitial() {
            mainHandler.post(() -> {
                if (interstitialAd == null) {
                    preloadInterstitialAd();
                    evalJs("window.__ibNativeInterstitialClosed && window.__ibNativeInterstitialClosed(false);");
                    return;
                }

                final InterstitialAd adToShow = interstitialAd;
                interstitialAd = null;

                adToShow.setAdEventListener(new InterstitialAdEventListener() {
                    @Override
                    public void onAdShown() {
                        evalJs("window.__ibNativeAdStart && window.__ibNativeAdStart('interstitial');");
                    }

                    @Override
                    public void onAdFailedToShow(@NonNull AdError adError) {
                        adToShow.setAdEventListener(null);
                        evalJs("window.__ibNativeAdEnd && window.__ibNativeAdEnd('interstitial');");
                        evalJs("window.__ibNativeInterstitialClosed && window.__ibNativeInterstitialClosed(false);");
                        preloadInterstitialAd();
                    }

                    @Override
                    public void onAdDismissed() {
                        adToShow.setAdEventListener(null);
                        applyImmersiveMode();
                        evalJs("window.__ibNativeAdEnd && window.__ibNativeAdEnd('interstitial');");
                        evalJs("window.__ibNativeInterstitialClosed && window.__ibNativeInterstitialClosed(true);");
                        preloadInterstitialAd();
                    }

                    @Override
                    public void onAdClicked() {
                    }

                    @Override
                    public void onAdImpression(@Nullable ImpressionData impressionData) {
                    }
                });

                adToShow.show(MainActivity.this);
            });
        }

        @JavascriptInterface
        public boolean isOnline() {
            return hasNetworkConnection();
        }

        @JavascriptInterface
        public String getAppVersion() {
            return BuildConfig.VERSION_NAME;
        }

        @JavascriptInterface
        public void openExternalUrl(final String url) {
            if (url == null || !(url.startsWith("https://") || url.startsWith("http://"))) return;
            mainHandler.post(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Exception ignored) {
                }
            });
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        applyImmersiveMode();
        if (webView != null) {
            webView.onResume();
            webView.resumeTimers();
        }
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
            webView.pauseTimers();
        }
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        mainHandler.removeCallbacksAndMessages(null);
        if (rewardedAdLoader != null) {
            rewardedAdLoader.setAdLoadListener(null);
            rewardedAdLoader = null;
        }
        if (rewardedAd != null) {
            rewardedAd.setAdEventListener(null);
            rewardedAd = null;
        }
        if (interstitialAdLoader != null) {
            interstitialAdLoader.setAdLoadListener(null);
            interstitialAdLoader = null;
        }
        if (interstitialAd != null) {
            interstitialAd.setAdEventListener(null);
            interstitialAd = null;
        }
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
