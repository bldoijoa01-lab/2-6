package kr.class26.board;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.PowerManager;
import android.provider.Settings;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** 전자칠판 화면(웹)을 전체 화면으로 보여 주는 앱. 방송이 오면 WatchService가 이 화면을 맨 앞으로 올림 */
public class MainActivity extends Activity {
    static volatile boolean fg = false;
    private WebView web;
    private android.webkit.PermissionRequest pendingPermReq = null;
    private NativeStt nstt = null;
    private NativeBasic nbas = null;
    private final Handler h = new Handler();
    private final Runnable syncTok = new Runnable() {
        @Override public void run() {
            if (web != null) web.evaluateJavascript("(function(){try{return localStorage.getItem('tok26')||''}catch(e){return ''}})()", v -> {
                if (v != null) { String t = v.replace("\"", ""); if (t.length() > 8) Cfg.setToken(MainActivity.this, t); }
            });
            h.postDelayed(this, 60000);
        }
    };

    private final Runnable retryLoad = new Runnable() { @Override public void run() { if (web != null) web.loadUrl(Cfg.BASE + "/"); } };

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON | WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Bridge(), "AndroidApp");   // 칠판 설정 화면에서 앱 버전 확인·업데이트 확인
        web.setDownloadListener(new android.webkit.DownloadListener() { @Override public void onDownloadStart(String u, String ua, String cd, String mime, long len) { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch (Exception e) { } } });   // 앱 안에서 다운로드 링크를 누르면 기본 브라우저로 넘겨서 받음
        web.setWebViewClient(new WebViewClient() {
            // 메인 페이지 로드 실패(와이파이 끊김 등) → 안내 화면을 보여주고 10초마다 자동 재시도
            @Override public void onReceivedError(WebView v, android.webkit.WebResourceRequest rq, android.webkit.WebResourceError er) {
                if (rq != null && rq.isForMainFrame()) {
                    v.loadDataWithBaseURL(Cfg.BASE + "/", "<html><body style='margin:0;background:#0b1020;color:#e8ecf5;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center'><div><div style='font-size:42px;font-weight:800'>네트워크 연결을 확인하는 중…</div><div style='margin-top:14px;opacity:.7;font-size:22px'>연결되면 자동으로 다시 불러옵니다</div></div></body></html>", "text/html", "utf-8", null);
                    h.removeCallbacks(retryLoad);
                    h.postDelayed(retryLoad, 10000);
                }
            }
            // 렌더러 프로세스가 죽거나 메모리 부족으로 종료되면 WebView를 다시 만들어 복구
            @Override public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) {
                h.post(() -> recreate());
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(final android.webkit.PermissionRequest req) {
                runOnUiThread(() -> {
                    boolean wantAudio = false;
                    for (String r : req.getResources()) {
                        if (android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) wantAudio = true;
                    }
                    if (!wantAudio) { req.deny(); return; }
                    if (Build.VERSION.SDK_INT < 23 || checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == android.content.pm.PackageManager.PERMISSION_GRANTED) {
                        req.grant(req.getResources());
                    } else {
                        if (pendingPermReq != null) { try { pendingPermReq.deny(); } catch (Exception ignored) { } }
                        pendingPermReq = req;
                        requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO}, 2);
                    }
                });
            }
        });
        setContentView(web);
        web.loadUrl(Cfg.BASE + "/");
        h.postDelayed(syncTok, 8000);
        h.postDelayed(new Runnable() { @Override public void run() { Updater.check(MainActivity.this); h.postDelayed(this, 6 * 3600 * 1000L); } }, 20000);   // 켜진 뒤 20초 후, 이후 6시간마다 새 버전 확인
        askPermissions();
        startWatch();
    }

    public class Bridge {
        @JavascriptInterface public int version() { return Updater.installed(MainActivity.this); }
        @JavascriptInterface public void checkUpdate() { runOnUiThread(() -> Updater.check(MainActivity.this, true)); }
        @JavascriptInterface public boolean canDrawOverlays() { return Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(MainActivity.this); }
        @JavascriptInterface public boolean canInstallPackages() { return Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls(); }
        @JavascriptInterface public void openOverlaySettings() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
                } catch (Exception e) {
                    try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); } catch (Exception ignored) { }
                }
            });
        }
        // ---- 앱 안 고성능 받아쓰기(끊김 없는 녹음 + 서버 Whisper) ----
        @JavascriptInterface public boolean sttAvailable() { return NativeStt.available(); }
        @JavascriptInterface public void sttStart() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) != android.content.pm.PackageManager.PERMISSION_GRANTED) { requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO}, 3); web.evaluateJavascript("window.__sttEvent&&window.__sttEvent({type:'err',msg:'마이크 권한을 허용한 뒤 다시 눌러 주세요'})", null); return; }
                if (nstt == null) { NativeStt.init(MainActivity.this); nstt = new NativeStt(web); }
                nstt.start();
            });
        }
        @JavascriptInterface public void sttStop() { runOnUiThread(() -> { if (nstt != null) nstt.stop(); if (nbas != null) nbas.stop(); }); }
        // ---- 앱 안 '기본 인식'(안드로이드 기본 음성 인식: 말하는 대로 바로 글자) ----
        @JavascriptInterface public boolean sttBasicAvailable() { return NativeBasic.available(MainActivity.this); }
        @JavascriptInterface public void sttBasicStart() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) != android.content.pm.PackageManager.PERMISSION_GRANTED) { requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO}, 3); web.evaluateJavascript("window.__sttEvent&&window.__sttEvent({type:'err',msg:'마이크 권한을 허용한 뒤 다시 눌러 주세요'})", null); return; }
                if (nbas == null) nbas = new NativeBasic(MainActivity.this, web);
                nbas.start();
            });
        }
        @JavascriptInterface public void testOverlay() {
            runOnUiThread(() -> WatchService.testOverlay("다른 앱 위 상단 공지 테스트입니다 · 정상 작동 중!"));
        }
        @JavascriptInterface public void speak(String text, float rate) {
            WatchService.speakNow(text, rate);
        }
        @JavascriptInterface public void stopSpeak() {
            WatchService.stopSpeakNow();
        }
    }

    private void startWatch() {
        Intent i = new Intent(this, WatchService.class);
        if (Build.VERSION.SDK_INT >= 26) startForegroundService(i); else startService(i);
    }

    /** 처음 한 번씩만: 알림 허용 → 다른 앱 위에 표시 → 배터리 절전 예외. 허용할 수 없는 칠판이면 건너뛰어도 소리·알림·음성 방송은 동작함 */
    private void askPermissions() {
        try {
            if (Build.VERSION.SDK_INT >= 33 && !Cfg.asked(this, "notif")) { Cfg.setAsked(this, "notif"); requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1); return; }
            if (!Settings.canDrawOverlays(this) && !Cfg.asked(this, "overlay")) { Cfg.setAsked(this, "overlay"); startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName()))); return; }
            PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
            if (Build.VERSION.SDK_INT >= 23 && !pm.isIgnoringBatteryOptimizations(getPackageName()) && !Cfg.asked(this, "battery")) { Cfg.setAsked(this, "battery"); startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName()))); }
        } catch (Exception e) { /* 설정 화면이 없거나 막힌 기기는 건너뜀 */ }
    }

    @Override public void onRequestPermissionsResult(int rc, String[] perms, int[] res) {
        super.onRequestPermissionsResult(rc, perms, res);
        if (rc == 2 && pendingPermReq != null) {
            android.webkit.PermissionRequest r = pendingPermReq;
            pendingPermReq = null;
            if (res.length > 0 && res[0] == android.content.pm.PackageManager.PERMISSION_GRANTED) {
                try { r.grant(r.getResources()); } catch (Exception e) { }
            } else {
                try { r.deny(); } catch (Exception e) { }
            }
        }
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); if (web != null) web.evaluateJavascript("try{window.dispatchEvent(new Event('focus'))}catch(e){}", null); }
    @Override protected void onResume() { super.onResume(); fg = true; WatchService.onForegroundChanged(true); immersive(); askPermissions(); }
    @Override protected void onPause() { fg = false; WatchService.onForegroundChanged(false); super.onPause(); }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) immersive(); }
    private void immersive() { getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE); }
    @Override public void onBackPressed() { if (web != null && web.canGoBack()) web.goBack(); }
    @Override protected void onDestroy() { h.removeCallbacksAndMessages(null); if (web != null) web.destroy(); super.onDestroy(); }
}
