package kr.class26.board;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.os.Build;

import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Calendar;
import java.util.Scanner;
import java.util.TimeZone;

/** 백그라운드 자동 업데이트: 수업 시간이 아닐 때(평일 16시~다음날 7시, 주말 종일) 새 버전이 있으면 스스로 내려받아 설치.
 *  안드로이드 12+ 에서는 '사용자 확인 불필요' 로 요청하므로 (이 앱이 설치 담당일 때) 화면을 만지지 않아도 설치됨.
 *  처음 한 번은 시스템이 확인을 요구할 수 있음 → 그때는 칠판에 '눌러서 설치' 알림을 띄움. */
final class AutoUpdate {
    private static volatile boolean busy = false;
    private static long lastTry = 0;

    static boolean idleTime() {
        Calendar k = Calendar.getInstance(TimeZone.getTimeZone("Asia/Seoul"));
        int dow = k.get(Calendar.DAY_OF_WEEK), h = k.get(Calendar.HOUR_OF_DAY);
        if (dow == Calendar.SATURDAY || dow == Calendar.SUNDAY) return true;
        return h >= 16 || h < 7;
    }

    static void maybe(final Context c) {
        if (busy || !idleTime() || System.currentTimeMillis() - lastTry < 25 * 60 * 1000L) return;
        if (Build.VERSION.SDK_INT >= 26 && !c.getPackageManager().canRequestPackageInstalls()) return;
        lastTry = System.currentTimeMillis(); busy = true;
        new Thread(new Runnable() { @Override public void run() { try { run1(c); } catch (Exception e) { } finally { busy = false; } } }, "autoupd").start();
    }

    private static String get(String u) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(u).openConnection(); h.setConnectTimeout(10000); h.setReadTimeout(15000); h.setInstanceFollowRedirects(true);
        if (h.getResponseCode() != 200) return null;
        InputStream is = h.getInputStream(); String s = new Scanner(is, "UTF-8").useDelimiter("\\A").next(); is.close(); return s.trim();
    }

    private static void run1(Context c) throws Exception {
        String v = null; try { v = get(Updater.REL + "version"); } catch (Exception e) { }
        if (v == null || v.isEmpty()) v = get(Updater.REL2 + "version.txt"); if (v == null) return;
        if (Integer.parseInt(v.replaceAll("[^0-9]", "")) <= Updater.installed(c)) return;
        HttpURLConnection h = (HttpURLConnection) new URL(Updater.REL + "apk").openConnection(); h.setConnectTimeout(10000); h.setReadTimeout(60000); h.setInstanceFollowRedirects(true);
        if (h.getResponseCode() != 200) return;
        PackageInstaller pi = c.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        if (Build.VERSION.SDK_INT >= 31) sp.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id = pi.createSession(sp); PackageInstaller.Session s = pi.openSession(id);
        try {
            InputStream is = h.getInputStream(); OutputStream os = s.openWrite("update", 0, -1); byte[] buf = new byte[16384]; int n; while ((n = is.read(buf)) > 0) os.write(buf, 0, n); s.fsync(os); os.close(); is.close();
            Intent ri = new Intent(c, Result.class).setAction("kr.class26.board.UPD_RESULT");
            PendingIntent p = PendingIntent.getBroadcast(c, id, ri, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0));
            s.commit(p.getIntentSender());
        } finally { s.close(); }
    }

    /** 설치 결과를 받음: 시스템이 확인을 요구하면 '눌러서 설치' 알림을 띄움 */
    public static class Result extends BroadcastReceiver {
        @Override public void onReceive(Context c, Intent i) {
            int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, -1);
            if (st != PackageInstaller.STATUS_PENDING_USER_ACTION) return;
            Intent confirm = (Intent) i.getParcelableExtra(Intent.EXTRA_INTENT); if (confirm == null) return;
            confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try { c.startActivity(confirm); } catch (Exception e) { }
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(new NotificationChannel("ann", "긴급 방송", NotificationManager.IMPORTANCE_HIGH));
            PendingIntent pi = PendingIntent.getActivity(c, 9, confirm, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            Notification.Builder nb = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, "ann") : new Notification.Builder(c);
            nb.setContentTitle("⬆ 칠판 앱 업데이트").setContentText("눌러서 설치를 마쳐 주세요 (처음 한 번만 필요해요)").setSmallIcon(android.R.drawable.ic_dialog_info).setContentIntent(pi).setAutoCancel(true);
            nm.notify(9, nb.build());
        }
    }
}
