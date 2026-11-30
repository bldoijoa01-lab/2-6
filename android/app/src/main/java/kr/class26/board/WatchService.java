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
import android.speech.tts.TextToSpeech;

/** 앱 화면이 꺼져 있거나 다른 앱(유튜브 등)이 떠 있어도 서버를 계속 확인하다가, 새 긴급 방송이 오면 화면을 켜고 칠판 화면을 맨 앞으로 올림 */
public class WatchService extends Service {
    private volatile boolean run = false;
    private Thread th;

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent i, int f, int id) {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(new NotificationChannel("watch", "방송 대기", NotificationManager.IMPORTANCE_LOW));
        Notification.Builder nb = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, "watch") : new Notification.Builder(this);
        nb.setContentTitle("2-6 전자칠판").setContentText("방송을 기다리는 중").setSmallIcon(android.R.drawable.ic_dialog_info);
        startForeground(1, nb.build());
        if (!run) {
            run = true;
            th = new Thread(this::loop, "watch"); th.start();
        }
        return START_STICKY;
    }

    @Override public void onDestroy() { run = false; if (th != null) th.interrupt(); super.onDestroy(); }

    private void loop() {
        while (run) {
            try { check(); } catch (Exception e) { /* 네트워크가 잠깐 끊겨도 계속 */ }
            try { Thread.sleep(5000); } catch (InterruptedException e) { return; }
        }
    }

    private void check() throws Exception {
        String tok = Cfg.token(this); if (tok.isEmpty()) return;
        HttpURLConnection c = (HttpURLConnection) new URL(Cfg.BASE + "/api/kiosk/poll").openConnection();
        c.setConnectTimeout(8000); c.setReadTimeout(8000); c.setRequestMethod("POST"); c.setDoOutput(true);
        c.setRequestProperty("authorization", "Bearer " + tok); c.setRequestProperty("content-type", "application/json");
        OutputStream os = c.getOutputStream(); os.write("{}".getBytes("UTF-8")); os.close();
        if (c.getResponseCode() != 200) return;
        InputStream is = c.getInputStream(); String body = new Scanner(is, "UTF-8").useDelimiter("\\A").next(); is.close();
        JSONObject o = new JSONObject(body);
        JSONObject ann = o.optJSONObject("ann"), ntc = o.optJSONObject("ntc");
        if (ann != null) {
            long id = ann.optLong("id");
            if (id > Cfg.launched(this)) { Cfg.setLaunched(this, id); wakeAndShow(ann.optString("text"), ann.optBoolean("sound", true)); }
        }
        if (ntc != null) {
            long id = ntc.optLong("id");
            if (id > Cfg.launchedNtc(this)) { Cfg.setLaunchedNtc(this, id); notifyOnly("🔔 알림", ntc.optString("text"), ntc.optBoolean("tts", true) ? ntc.optString("text") : null); }
        }
    }

    // ---- 음성 읽기(TTS): '다른 앱 위에 표시'를 허용할 수 없는 칠판에서도 소리와 알림으로 방송을 전달 ----
    private TextToSpeech tts; private boolean ttsReady = false; private String pendingSpeech = null;
    private void speak(final String text) {
        if (text == null || text.isEmpty()) return;
        if (tts == null) {
            pendingSpeech = text;
            tts = new TextToSpeech(getApplicationContext(), new TextToSpeech.OnInitListener() { @Override public void onInit(int st) {
                if (st == TextToSpeech.SUCCESS) { try { tts.setLanguage(Locale.KOREAN); } catch (Exception e) { } ttsReady = true; if (pendingSpeech != null) { tts.speak(pendingSpeech, TextToSpeech.QUEUE_FLUSH, null, "ann"); pendingSpeech = null; } }
            } });
        } else if (ttsReady) { tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "ann"); } else { pendingSpeech = text; }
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
    private void wakeAndShow(String text, boolean sound) {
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
        nb.setContentTitle("📢 안내 방송").setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text)).setSmallIcon(android.R.drawable.ic_dialog_alert).setContentIntent(pi).setFullScreenIntent(pi, true).setAutoCancel(true).setDefaults(Notification.DEFAULT_ALL).setPriority(Notification.PRIORITY_HIGH);
        nm.notify(2, nb.build());
        if (sound) speak("안내 방송입니다. " + text);
    }
}
