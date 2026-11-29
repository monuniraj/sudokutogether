package com.mologic.sudokusync;

import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.window.SplashScreenView;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NativeTTSPlugin.class);
        registerPlugin(AppBuildInfoPlugin.class);
        super.onCreate(savedInstanceState);

        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().addJavascriptInterface(new MoLogicStatusBarBridge(), "MoLogicStatusBar");
        }

        // Completely eliminate Android 12+ native splash exit wipe / slide-down animation
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            getSplashScreen().setOnExitAnimationListener(SplashScreenView::remove);
        }
    }

    private class MoLogicStatusBarBridge {
        @JavascriptInterface
        public void setDarkMode(final boolean isDark) {
            runOnUiThread(() -> {
                try {
                    if (getWindow() == null) return;
                    WindowInsetsControllerCompat controller =
                        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
                    if (controller != null) {
                        controller.setAppearanceLightStatusBars(!isDark);
                        controller.setAppearanceLightNavigationBars(!isDark);
                    }
                } catch (Exception ignored) { }
            });
        }
    }
}
