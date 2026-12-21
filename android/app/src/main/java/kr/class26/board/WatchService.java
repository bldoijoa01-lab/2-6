package kr.class26.board;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;
import java.util.Scanner;
import org.json.JSONObject;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;

/** 앱 화면이 꺼져 있거나 다른 앱(유튜브·PPT 등)이 떠 있어도 서버를 계속 확인하다가,
 *  새 방송·학생 호출·교실 공지가 오면 다른 앱 맨 위에 2분간 오른쪽으로 흐르는 상단 공지 라인을 띄우고 소리로 알려 줌 */
public class WatchService extends Service {
    private static volatile WatchService inst = null;
    private volatile boolean run = false;
    private Thread th;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private View tickerView = null;
    private Runnable tickerHideRun = null;
    private volatile String lastOverlayErr = "";
    private String tickerKind = "";
    private boolean tickerForceShow = false;

    static void onForegroundChanged(final boolean fg) {
        final WatchService s = inst;
        if (s == null) return;
        s.ui.post(() -> {
            if (s.tickerView != null) s.tickerView.setVisibility((fg && !s.tickerForceShow) ? View.GONE : View.VISIBLE);
        });
    }

    static void testOverlay(final String text) {
        final WatchService s = inst;
        if (s != null) s.showTopTickerOverlay(text, 12, "test", true);
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent i, int f, int id) {
        inst = this;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(new NotificationChannel("watch", "방송 대기", NotificationManager.IMPORTANCE_LOW));
        Notification.Builder nb = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, "watch") : new Notification.Builder(this);
        nb.setContentTitle("2-6 전자칠판").setContentText("방송을 기다리는 중").setSmallIcon(android.R.drawable.ic_dialog_info);
        startForeground(1, nb.build());
        arm(this, 3 * 60 * 1000L);   // 서비스가 죽어도 3분 안에 되살리는 감시 알람
        if (!run) {
            run = true;
            th = new Thread(this::loop, "watch"); th.start();
        }
        return START_STICKY;
    }

    /** 앱을 최근 앱에서 밀어 끄면 곧바로 서비스를 다시 살림 */
    @Override public void onTaskRemoved(Intent root) { arm(this, 1500); super.onTaskRemoved(root); }

    static void arm(Context c, long ms) {
        try {
            android.app.AlarmManager am = (android.app.AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            Intent bi = new Intent(c, BootReceiver.class).setAction("kr.class26.board.REVIVE");
            PendingIntent pi = PendingIntent.getBroadcast(c, 21, bi, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            long at = SystemClock.elapsedRealtime() + ms;
            if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(android.app.AlarmManager.ELAPSED_REALTIME_WAKEUP, at, pi);
            else am.set(android.app.AlarmManager.ELAPSED_REALTIME_WAKEUP, at, pi);
        } catch (Exception e) { }
    }

    @Override public void onDestroy() {
        if (inst == this) inst = null;
        run = false;
        if (th != null) th.interrupt();
        ui.post(this::hideTopTicker);
        if (tts != null) { try { tts.stop(); tts.shutdown(); } catch (Exception e) { } tts = null; ttsReady = false; }
        super.onDestroy();
    }

    private void loop() {
        while (run) {
            try { check(); } catch (Exception e) { /* 네트워크가 잠깐 끊겨도 계속 */ }
            AutoUpdate.maybe(this);   // 수업 시간이 아닐 때 새 버전이 있으면 스스로 업데이트
            try { Thread.sleep(3000); } catch (InterruptedException e) { return; }
        }
    }

    private boolean fsiOk() {
        if (Build.VERSION.SDK_INT < 34) return true;
        try { return ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).canUseFullScreenIntent(); } catch (Exception e) { return false; }
    }

    private long lastCmd = Long.MIN_VALUE;

    /** 원격으로 다른 앱 켜기: 바로 실행해 보고, 백그라운드 실행이 막히면 '눌러서 열기' 알림으로 대신 */
    private void launchApp(String pkg) {
        if (pkg == null || !pkg.matches("[A-Za-z0-9_.]{3,100}")) return;
        Intent li = getPackageManager().getLaunchIntentForPackage(pkg);
        if (li == null) { notifyOnly("📱 앱을 찾지 못했어요", pkg + " 가 칠판에 설치돼 있지 않아요", null); return; }
        li.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
        try { startActivity(li); } catch (Exception e) { /* 아래 알림으로 */ }
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(new NotificationChannel("ann", "긴급 방송", NotificationManager.IMPORTANCE_HIGH));
        PendingIntent pi = PendingIntent.getActivity(this, 7, li, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder nb = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, "ann") : new Notification.Builder(this);
        nb.setContentTitle("📱 앱 열기").setContentText("눌러서 열기 (자동으로 안 열리면)").setSmallIcon(android.R.drawable.ic_dialog_info).setContentIntent(pi).setFullScreenIntent(pi, true).setAutoCancel(true);
        nm.notify(7, nb.build());
    }

    private void check() throws Exception {
        String tok = Cfg.token(this); if (tok.isEmpty()) return;
        HttpURLConnection c = (HttpURLConnection) new URL(Cfg.BASE + "/api/kiosk/poll").openConnection();
        c.setConnectTimeout(8000); c.setReadTimeout(8000); c.setRequestMethod("POST"); c.setDoOutput(true);
        c.setRequestProperty("authorization", "Bearer " + tok); c.setRequestProperty("content-type", "application/json");
        JSONObject pb = new JSONObject(); pb.put("since", lastCmd == Long.MIN_VALUE ? Math.max(-1, Cfg.lastCmd(this)) : lastCmd);
        JSONObject ap = new JSONObject(); ap.put("ov", Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(this)); ap.put("fsi", fsiOk()); try { ap.put("v", getPackageManager().getPackageInfo(getPackageName(), 0).versionCode); } catch (Exception e) { }
        ap.put("annSeen", Cfg.launched(this)); ap.put("ntcSeen", Cfg.launchedNtc(this));
        ap.put("ovErr", lastOverlayErr); ap.put("ovOn", tickerView != null); ap.put("fg", MainActivity.fg);
        ap.put("vol", curVolPct());
        ap.put("ttsOk", ttsReady);
        ap.put("ip", localIp());
        pb.put("apk", ap);
        OutputStream os = c.getOutputStream(); os.write(pb.toString().getBytes("UTF-8")); os.close();
        if (c.getResponseCode() != 200) return;
        InputStream is = c.getInputStream(); String body = new Scanner(is, "UTF-8").useDelimiter("\\A").next(); is.close();
        JSONObject o = new JSONObject(body);
        // 원격 명령(앱 켜기 등): 처음엔 현재 번호만 기억하고(옛 명령은 무시), 이후 새 명령만 처리
        long lastNow = o.optLong("last", 0);
        if (lastCmd == Long.MIN_VALUE) { lastCmd = Cfg.lastCmd(this); if (lastCmd < 0) { lastCmd = lastNow; Cfg.setLastCmd(this, lastCmd); } }   // 꺼져 있던 동안(2분 이내) 온 명령도 처리
        if (lastNow > 0 && lastNow < lastCmd) { lastCmd = 0; Cfg.setLastCmd(this, 0); }   // 서버 재시작으로 번호가 초기화된 경우 복구
        {
            org.json.JSONArray cmds = o.optJSONArray("cmds");
            if (cmds != null) for (int i = 0; i < cmds.length(); i++) {
                JSONObject cm = cmds.optJSONObject(i); if (cm == null) continue;
                long cid = cm.optLong("id"); if (cid <= lastCmd) continue;
                String cmdName = cm.optString("cmd");
                if ("launch".equals(cmdName)) { JSONObject ar = cm.optJSONObject("args"); launchApp(ar == null ? "" : ar.optString("pkg", "")); }
                else if ("vol".equals(cmdName)) { handleVol(cm.optJSONObject("args")); }
                else if ("wake".equals(cmdName)) {
                    Intent wi = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                    try { startActivity(wi); } catch (Exception e) { }
                }
                else if ("tts".equals(cmdName)) {
                    JSONObject ar = cm.optJSONObject("args");
                    String tt = ar == null ? "" : ar.optString("text", "").trim();
                    float rate = ar == null ? 1.0f : (float) ar.optDouble("rate", 1.0);
                    if (!tt.isEmpty()) { playChime(); speak(tt, rate); }
                }
                else if ("ttsstop".equals(cmdName)) {
                    stopSpeak();
                }
                else if ("banner".equals(cmdName)) {
                    JSONObject ar = cm.optJSONObject("args");
                    String bt = ar == null ? "" : ar.optString("text", "").trim();
                    if (!bt.isEmpty()) showTopTickerOverlay(bt, 120, "banner");
                    else if ("banner".equals(tickerKind)) ui.post(this::hideTopTicker);
                }
            }
            if (lastNow > lastCmd) { lastCmd = lastNow; Cfg.setLastCmd(this, lastCmd); }
        }
        JSONObject ann = o.optJSONObject("ann"), ntc = o.optJSONObject("ntc"), ca = o.optJSONObject("ca"), bell = o.optJSONObject("bell");
        if (ann != null) {
            long id = ann.optLong("id");
            if (id != 0 && id != Cfg.launched(this)) {
                Cfg.setLaunched(this, id);
                String tx = ann.optString("text");
                showTopTickerOverlay(tx, Math.max(120, ann.optInt("secs", 120)), "ann");
                wakeAndShow("📢 안내 방송", tx, ann.optBoolean("sound", true) ? "안내 방송입니다. " + tx : null);
            }
        }
        if (ntc != null) {
            long id = ntc.optLong("id");
            if (id != 0 && id != Cfg.launchedNtc(this)) {
                Cfg.setLaunchedNtc(this, id);
                String tx = ntc.optString("text");
                int secs = Math.max(20, ntc.optInt("secs", 120));
                showTopTickerOverlay(tx, secs, "ntc");
                playChime();
                notifyOnly("🔔 알림 방송", tx, ntc.optBoolean("tts", true) ? tx : null);
            }
        } else if ("ntc".equals(tickerKind)) {
            ui.post(this::hideTopTicker);
        }
        if (ca != null) {
            String sig = ca.optString("sig", "");
            if (!sig.isEmpty() && !sig.equals(Cfg.launchedCA(this)) && !Cfg.caDone(this, sig)) {
                Cfg.setLaunchedCA(this, sig); Cfg.caAdd(this, sig);
                String kind = ca.optString("kind", "post");
                boolean urgent = ca.optBoolean("urgent", false);
                boolean sound = ca.optBoolean("sound", true);
                String tx = ca.optString("text", "");
                String sp = ca.optString("speech", tx);
                int secs = Math.max(60, ca.optInt("secs", 120));
                showTopTickerOverlay(tx, secs, "ca");
                if (sound) playChime();
                // 학생 호출만 소리 내어 읽어 줌. 게시 공지는 차임 소리와 상단 글자만(읽어주기 없음)
                String spk = "call".equals(kind) && sound ? sp : null;
                if ("call".equals(kind) || urgent) {
                    wakeAndShow("call".equals(kind) ? "📣 학생 호출" : "🚨 긴급 공지", tx, spk);
                } else {
                    notifyOnly("📌 교실 공지", tx, null);
                }
            }
        }
        if (bell != null) {
            String sig = bell.optString("sig", "");
            if (!sig.isEmpty() && !sig.equals(Cfg.launchedBell(this))) {
                Cfg.setLaunchedBell(this, sig);
                String tx = bell.optString("text", "");
                int secs = Math.max(30, bell.optInt("secs", 110));
                showTopTickerOverlay(tx, secs, "bell");
                playChime();
            }
        }
    }

    private int lastNonZeroVol = -1;

    private int curVolPct() {
        try {
            AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
            int max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
            if (max <= 0) return 0;
            return Math.round(am.getStreamVolume(AudioManager.STREAM_MUSIC) * 100f / max);
        } catch (Exception e) { return -1; }
    }

    private String localIp() {
        try {
            java.util.Enumeration<java.net.NetworkInterface> en = java.net.NetworkInterface.getNetworkInterfaces();
            while (en != null && en.hasMoreElements()) {
                java.net.NetworkInterface ni = en.nextElement();
                if (!ni.isUp() || ni.isLoopback()) continue;
                java.util.Enumeration<java.net.InetAddress> addrs = ni.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    java.net.InetAddress a = addrs.nextElement();
                    if (a instanceof java.net.Inet4Address && !a.isLoopbackAddress()) {
                        return a.getHostAddress();
                    }
                }
            }
        } catch (Exception e) { }
        return "";
    }

    private void handleVol(JSONObject ar) {
        if (ar == null) return;
        try {
            AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
            String act = ar.optString("act", "");
            int max = Math.max(1, am.getStreamMaxVolume(AudioManager.STREAM_MUSIC));
            int cur = am.getStreamVolume(AudioManager.STREAM_MUSIC);
            int nMax = Math.max(1, am.getStreamMaxVolume(AudioManager.STREAM_NOTIFICATION));
            if ("up".equals(act)) {
                am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_RAISE, AudioManager.FLAG_SHOW_UI);
            } else if ("down".equals(act)) {
                am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_LOWER, AudioManager.FLAG_SHOW_UI);
            } else if ("mute".equals(act)) {
                if (cur > 0) {
                    lastNonZeroVol = cur;
                    am.setStreamVolume(AudioManager.STREAM_MUSIC, 0, AudioManager.FLAG_SHOW_UI);
                    am.setStreamVolume(AudioManager.STREAM_NOTIFICATION, 0, 0);
                } else {
                    int restore = lastNonZeroVol > 0 ? Math.min(max, lastNonZeroVol) : Math.max(1, max / 2);
                    am.setStreamVolume(AudioManager.STREAM_MUSIC, restore, AudioManager.FLAG_SHOW_UI);
                    am.setStreamVolume(AudioManager.STREAM_NOTIFICATION, Math.max(1, nMax / 2), 0);
                }
            } else if ("set".equals(act)) {
                int pct = Math.max(0, Math.min(100, ar.optInt("pct", 50)));
                int v = Math.round(max * pct / 100f);
                if (v > 0) lastNonZeroVol = v;
                am.setStreamVolume(AudioManager.STREAM_MUSIC, v, AudioManager.FLAG_SHOW_UI);
            }
        } catch (Exception e) { }
    }

    private void playChime() {
        try {
            final ToneGenerator tg = new ToneGenerator(AudioManager.STREAM_NOTIFICATION, 95);
            tg.startTone(ToneGenerator.TONE_PROP_BEEP2, 320);
            ui.postDelayed(() -> { try { tg.release(); } catch (Exception e) { } }, 450);
        } catch (Exception e) { }
    }

    // ---- 다른 앱(PPT·유튜브 등) 화면을 가리지 않고 화면 맨 위에만 2분 동안 오른쪽으로 흐르는 OS 오버레이 띠 ----
    private void hideTopTicker() {
        tickerKind = "";
        tickerForceShow = false;
        if (tickerHideRun != null) { ui.removeCallbacks(tickerHideRun); tickerHideRun = null; }
        if (tickerView != null) {
            try { ((WindowManager) getSystemService(WINDOW_SERVICE)).removeView(tickerView); } catch (Exception e) { }
            tickerView = null;
        }
    }

    private void showTopTickerOverlay(final String text, final int secs, final String kind) {
        showTopTickerOverlay(text, secs, kind, false);
    }

    private void showTopTickerOverlay(final String text, final int secs, final String kind, final boolean forceShow) {
        if (text == null || text.isEmpty()) return;
        ui.post(() -> {
            hideTopTicker();
            if (Build.VERSION.SDK_INT >= 23 && !Settings.canDrawOverlays(WatchService.this)) {
                lastOverlayErr = "PermissionDenied: 다른 앱 위에 표시 권한 없음";
                return;
            }
            try {
                final WindowManager wm = (WindowManager) getSystemService(WINDOW_SERVICE);
                DisplayMetrics dm = getResources().getDisplayMetrics();
                final int barH = Math.max(56, Math.round(dm.heightPixels * 0.082f));
                TickerBarView v = new TickerBarView(WatchService.this, text, barH, secs * 1000L, kind, forceShow);
                v.setVisibility((MainActivity.fg && !forceShow) ? View.GONE : View.VISIBLE);
                int type = Build.VERSION.SDK_INT >= 26
                    ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                    : WindowManager.LayoutParams.TYPE_PHONE;
                WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                    WindowManager.LayoutParams.MATCH_PARENT, barH, type,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                        | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
                        | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
                        | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON,
                    PixelFormat.TRANSLUCENT
                );
                if (Build.VERSION.SDK_INT >= 28) {
                    lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
                }
                lp.gravity = Gravity.TOP | Gravity.FILL_HORIZONTAL;
                lp.x = 0; lp.y = 0;
                wm.addView(v, lp);
                lastOverlayErr = "";
                tickerKind = kind;
                tickerForceShow = forceShow;
                tickerView = v;
                tickerHideRun = this::hideTopTicker;
                ui.postDelayed(tickerHideRun, secs * 1000L);
            } catch (Exception e) {
                lastOverlayErr = e.getClass().getSimpleName() + (e.getMessage() != null ? ": " + e.getMessage() : "");
            }
        });
    }

    private final class TickerBarView extends View {
        private final String unit;
        private final String badgeLabel;
        private final boolean forceShow;
        private final Paint bgPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint topHiPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint trackPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint progPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint badgeBgPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint badgeTxtPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint textPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint closeBgPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint closeTxtPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final int barH;
        private final long durationMs;
        private final long endRealtime;
        private float unitW = 400f;
        private float badgeW = 120f;
        private float offset = 0f;
        private long lastMs = 0L;

        TickerBarView(Context ctx, String rawText, int h, long durationMs, String kind, boolean forceShow) {
            super(ctx);
            this.barH = h;
            this.durationMs = Math.max(1000L, durationMs);
            this.endRealtime = SystemClock.elapsedRealtime() + this.durationMs;
            this.forceShow = forceShow;
            this.badgeLabel = "ann".equals(kind) ? "🚨 긴급" : "ca".equals(kind) ? "📌 공지" : "bell".equals(kind) ? "⏰ 수업 예고" : "test".equals(kind) ? "🧪 테스트" : "🔔 알림";
            this.unit = rawText.replace('\n', ' ') + "     ●     ";
            bgPaint.setShader(new LinearGradient(0, 0, 0, h, 0xFFFFE570, 0xFFF4B62A, Shader.TileMode.CLAMP));
            topHiPaint.setColor(0x66FFFFFF);
            trackPaint.setColor(0x332B1F00);
            progPaint.setColor(0xFF7A4E00);
            badgeBgPaint.setColor(0xFF2B1F00);
            badgeTxtPaint.setColor(0xFFFFE570);
            badgeTxtPaint.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
            badgeTxtPaint.setTextSize(h * 0.34f);
            badgeTxtPaint.setTextAlign(Paint.Align.CENTER);
            textPaint.setColor(0xFF2B1F00);
            textPaint.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
            textPaint.setTextSize(h * 0.48f);
            closeBgPaint.setColor(0x28000000);
            closeTxtPaint.setColor(0xFF2B1F00);
            closeTxtPaint.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
            closeTxtPaint.setTextSize(h * 0.35f);
            closeTxtPaint.setTextAlign(Paint.Align.CENTER);
            unitW = Math.max(240f, textPaint.measureText(this.unit));
            badgeW = Math.max(h * 1.8f, badgeTxtPaint.measureText(this.badgeLabel) + h * 0.6f);
            offset = -unitW;
        }

        @Override protected void onDraw(Canvas c) {
            long now = SystemClock.elapsedRealtime();
            if (now >= endRealtime) { hideTopTicker(); return; }
            int w = getWidth(), h = getHeight();
            float dt = lastMs > 0 ? Math.min(0.1f, (now - lastMs) / 1000f) : 0f;
            lastMs = now;
            float speed = Math.max(220f, w / 6f); // 오른쪽으로 흐름: 화면 폭을 약 6초에 이동
            offset += speed * dt;
            if (offset >= 0f) offset -= unitW;

            if (forceShow || !MainActivity.fg) {
                float progH = Math.max(4f, h * 0.065f);
                float bodyH = h - progH;
                c.drawRect(0, 0, w, h, bgPaint);
                c.drawRect(0, 0, w, Math.max(2f, h * 0.03f), topHiPaint);
                c.drawRect(0, bodyH, w, h, trackPaint);
                float frac = Math.max(0f, Math.min(1f, (float) (endRealtime - now) / (float) durationMs));
                c.drawRect(0, bodyH, w * frac, h, progPaint);

                float padX = h * 0.22f;
                float btnW = h * 1.05f;
                float badgeLeft = padX;
                float badgeRight = badgeLeft + badgeW;

                // 배지와 닫기 버튼 사이 영역으로 텍스트 클리핑
                c.save();
                c.clipRect(badgeRight + padX * 0.5f, 0, w - btnW, bodyH);
                Paint.FontMetrics fm = textPaint.getFontMetrics();
                float baseY = bodyH / 2f - (fm.ascent + fm.descent) / 2f;
                for (float x = badgeRight + offset; x < w - btnW + unitW; x += unitW) {
                    c.drawText(unit, x, baseY, textPaint);
                }
                c.restore();

                // 왼쪽 상태 배지
                float bTop = bodyH * 0.16f, bBot = bodyH * 0.84f, r = (bBot - bTop) / 2f;
                c.drawRoundRect(badgeLeft, bTop, badgeRight, bBot, r, r, badgeBgPaint);
                Paint.FontMetrics bfm = badgeTxtPaint.getFontMetrics();
                float bY = bodyH / 2f - (bfm.ascent + bfm.descent) / 2f;
                c.drawText(badgeLabel, (badgeLeft + badgeRight) / 2f, bY, badgeTxtPaint);

                // 오른쪽 끝 원형 닫기(✕) 버튼
                float cx = w - btnW / 2f, cy = bodyH / 2f, cr = bodyH * 0.34f;
                c.drawCircle(cx, cy, cr, closeBgPaint);
                Paint.FontMetrics cfm = closeTxtPaint.getFontMetrics();
                float cY = cy - (cfm.ascent + cfm.descent) / 2f;
                c.drawText("✕", cx, cY, closeTxtPaint);
            }
            postInvalidateOnAnimation();
        }

        @Override public boolean onTouchEvent(MotionEvent ev) {
            if (ev.getAction() == MotionEvent.ACTION_UP && (forceShow || !MainActivity.fg)) {
                if (ev.getX() >= getWidth() - barH * 1.15f) {
                    hideTopTicker();
                } else if (!forceShow) {
                    Intent i = new Intent(getContext(), MainActivity.class)
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                    try { getContext().startActivity(i); } catch (Exception e) { }
                }
                return true;
            }
            return true;
        }
    }

    // ---- 음성 읽기(TTS): 포그라운드·백그라운드 모두 미디어 스트림으로 장문(최대 3,000자) 분할 낭독 ----
    private TextToSpeech tts; private boolean ttsReady = false; private String pendingSpeech = null; private float pendingRate = 1.0f;
    static void speakNow(final String text, final float rate) {
        final WatchService s = inst;
        if (s != null) s.speak(text, rate);
    }
    static void stopSpeakNow() {
        final WatchService s = inst;
        if (s != null) s.stopSpeak();
    }
    private void stopSpeak() {
        pendingSpeech = null;
        if (tts != null) { try { tts.stop(); } catch (Exception e) { } }
    }
    private void speak(final String text) { speak(text, 1.0f); }
    private void speak(final String text, final float rate) {
        if (text == null || text.trim().isEmpty()) return;
        final String clean = text.trim().length() > 3000 ? text.trim().substring(0, 3000) : text.trim();
        final float r = Math.max(0.6f, Math.min(1.6f, rate));
        if (tts == null) {
            pendingSpeech = clean; pendingRate = r;
            tts = new TextToSpeech(getApplicationContext(), new TextToSpeech.OnInitListener() { @Override public void onInit(int st) {
                if (st == TextToSpeech.SUCCESS) {
                    try { tts.setLanguage(Locale.KOREAN); } catch (Exception e) { }
                    if (Build.VERSION.SDK_INT >= 21) {
                        try {
                            tts.setAudioAttributes(new android.media.AudioAttributes.Builder()
                                .setUsage(android.media.AudioAttributes.USAGE_MEDIA)
                                .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SPEECH)
                                .build());
                        } catch (Exception e) { }
                    }
                    ttsReady = true;
                    if (pendingSpeech != null) {
                        String ps = pendingSpeech; float pr = pendingRate; pendingSpeech = null;
                        enqueueChunks(ps, pr);
                    }
                }
            } });
        } else if (ttsReady) {
            enqueueChunks(clean, r);
        } else {
            pendingSpeech = clean; pendingRate = r;
        }
    }
    private void enqueueChunks(String text, float rate) {
        try { tts.setSpeechRate(rate); } catch (Exception e) { }
        android.os.Bundle params = new android.os.Bundle();
        params.putInt(TextToSpeech.Engine.KEY_PARAM_STREAM, AudioManager.STREAM_MUSIC);
        params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, 1.0f);
        int len = text.length(), pos = 0, idx = 0;
        while (pos < len) {
            int end = Math.min(len, pos + 180);
            if (end < len) {
                int cut = -1;
                for (int i = end - 1; i > pos + 40; i--) {
                    char ch = text.charAt(i);
                    if (ch == '\n' || ch == '.' || ch == '!' || ch == '?') { cut = i + 1; break; }
                }
                if (cut < 0) {
                    for (int i = end - 1; i > pos + 60; i--) {
                        char ch = text.charAt(i);
                        if (ch == ',' || ch == ' ') { cut = i + 1; break; }
                    }
                }
                if (cut > pos) end = cut;
            }
            String part = text.substring(pos, end).trim();
            if (!part.isEmpty()) {
                int qMode = idx == 0 ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD;
                tts.speak(part, qMode, params, "ann_" + idx);
                idx++;
            }
            pos = end;
        }
    }

    private void notifyOnly(String title, String text, String speech) {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(new NotificationChannel("ann", "긴급 방송", NotificationManager.IMPORTANCE_HIGH));
        Intent i = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 3, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder nb = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, "ann") : new Notification.Builder(this);
        nb.setContentTitle(title).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text)).setSmallIcon(android.R.drawable.ic_dialog_info).setContentIntent(pi).setAutoCancel(true).setDefaults(Notification.DEFAULT_ALL).setPriority(Notification.PRIORITY_HIGH);
        nm.notify(4, nb.build());
        if (speech != null) speak(speech);
    }

    @SuppressWarnings("deprecation")
    private void wakeAndShow(String title, String text, String speech) {
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        PowerManager.WakeLock wl = pm.newWakeLock(PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP | PowerManager.ON_AFTER_RELEASE, "class26:ann");
        wl.acquire(60000);
        Intent i = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        try { startActivity(i); } catch (Exception e) { /* 백그라운드 실행이 막히면 아래 전체화면 알림으로 */ }
        // 보조: 전체 화면 알림 (잠금/대기 화면에서도 화면을 켜며 표시)
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(new NotificationChannel("ann", "긴급 방송", NotificationManager.IMPORTANCE_HIGH));
        PendingIntent pi = PendingIntent.getActivity(this, 2, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder nb = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, "ann") : new Notification.Builder(this);
        nb.setContentTitle(title).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text)).setSmallIcon(android.R.drawable.ic_dialog_alert).setContentIntent(pi).setFullScreenIntent(pi, true).setAutoCancel(true).setDefaults(Notification.DEFAULT_ALL).setPriority(Notification.PRIORITY_HIGH);
        nm.notify(2, nb.build());
        if (speech != null && !speech.isEmpty()) speak(speech);
    }
}
