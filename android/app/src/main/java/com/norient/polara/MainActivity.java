package com.norient.polara;

import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.util.Locale;

/** The whole screen belongs to the game: no bars, up to the very edge and around the camera. The page hears where the notch is (--safe-top ...). */
public class MainActivity extends BridgeActivity {

    private static long gone = 0;
    private String safe = "";

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        Window w = getWindow();
        WindowCompat.setDecorFitsSystemWindows(w, false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams p = w.getAttributes();
            p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            w.setAttributes(p);
        }
        ViewCompat.setOnApplyWindowInsetsListener(w.getDecorView(), (v, in) -> {
            Insets edge = in.getInsets(WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.systemBars());
            v.setPadding(0, 0, 0, in.isVisible(WindowInsetsCompat.Type.ime()) ? in.getInsets(WindowInsetsCompat.Type.ime()).bottom : 0);
            float d = getResources().getDisplayMetrics().density;
            safe = String.format(
                Locale.US,
                "(function(s){s.setProperty('--safe-top','%.1fpx');s.setProperty('--safe-right','%.1fpx');s.setProperty('--safe-bottom','%.1fpx');s.setProperty('--safe-left','%.1fpx')})(document.documentElement.style)",
                edge.top / d, edge.right / d, edge.bottom / d, edge.left / d
            );
            tell();
            return new WindowInsetsCompat.Builder(in)
                .setInsets(WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.ime(), Insets.NONE)
                .build();
        });
        if (bridge != null) bridge.addWebViewListener(new com.getcapacitor.WebViewListener() {
            @Override
            public void onPageLoaded(android.webkit.WebView view) { tell(); }

            // Android may take the picture away from a game in the background when memory runs short. Then the game opens anew instead of falling over
            @Override
            public boolean onRenderProcessGone(android.webkit.WebView view, android.webkit.RenderProcessGoneDetail how) {
                long now = android.os.SystemClock.elapsedRealtime();
                if (gone != 0 && now - gone < 60000) return false;
                gone = now;
                getWindow().getDecorView().post(MainActivity.this::recreate);
                return true;
            }
        });
        if (bridge != null) bridge.getWebView().setOverScrollMode(View.OVER_SCROLL_NEVER);
        alone();
        steady();
    }

    @Override
    public void onWindowFocusChanged(boolean has) {
        super.onWindowFocusChanged(has);
        if (has) alone();
    }

    private void tell() {
        if (bridge != null && bridge.getWebView() != null && !safe.isEmpty()) bridge.getWebView().evaluateJavascript(safe, null);
    }

    // An even 60 pictures a second. Many phones jump between 60, 90 and 120 whenever a finger touches the screen: that costs up to twice the work and looks uneven
    private void steady() {
        try {
            android.view.Display d = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R ? getDisplay() : getWindowManager().getDefaultDisplay();
            if (d == null) return;
            android.view.Display.Mode now = d.getMode(), best = null;
            for (android.view.Display.Mode m : d.getSupportedModes()) {
                boolean same = m.getPhysicalWidth() == now.getPhysicalWidth() && m.getPhysicalHeight() == now.getPhysicalHeight();
                if (same && Math.abs(m.getRefreshRate() - 60f) < 1.5f) best = m;
            }
            if (best == null) return;
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.preferredRefreshRate = best.getRefreshRate();
            p.preferredDisplayModeId = best.getModeId();
            getWindow().setAttributes(p);
        } catch (RuntimeException e) {
            // then the phone decides
        }
    }

    private void alone() {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }
}
