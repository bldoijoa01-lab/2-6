package kr.class26.board;

import android.content.Context;
import android.content.SharedPreferences;

/** 설정/공유 값 (서버 주소, 칠판 로그인 토큰, 마지막으로 띄운 방송 번호) */
final class Cfg {
    static final String BASE = "https://class-26.bldoijoa01.workers.dev";
    private static SharedPreferences p(Context c) { return c.getSharedPreferences("board", Context.MODE_PRIVATE); }
    static String token(Context c) { return p(c).getString("tok", ""); }
    static void setToken(Context c, String t) { p(c).edit().putString("tok", t == null ? "" : t).apply(); }
    static long launched(Context c) { return p(c).getLong("annLaunched", 0); }
    static void setLaunched(Context c, long id) { p(c).edit().putLong("annLaunched", id).apply(); }
    static boolean asked(Context c, String k) { return p(c).getBoolean("asked_" + k, false); }
    static void setAsked(Context c, String k) { p(c).edit().putBoolean("asked_" + k, true).apply(); }
    static long launchedNtc(Context c) { return p(c).getLong("ntcLaunched", 0); }
    static void setLaunchedNtc(Context c, long id) { p(c).edit().putLong("ntcLaunched", id).apply(); }
    static String launchedCA(Context c) { return p(c).getString("caLaunched", ""); }
    /** 이미 울린 교실 알림 목록(최근 30개) — 호출이 끝나 옛 공지가 다시 맨 위로 와도 다시 울리지 않게 */
    static boolean caDone(Context c, String sig) { return ("\n" + p(c).getString("caList", "") + "\n").contains("\n" + sig + "\n"); }
    static void caAdd(Context c, String sig) { String[] a = p(c).getString("caList", "").split("\n"); StringBuilder sb = new StringBuilder(); int from = Math.max(0, a.length - 29); for (int i = from; i < a.length; i++) if (!a[i].isEmpty()) sb.append(a[i]).append('\n'); sb.append(sig); p(c).edit().putString("caList", sb.toString()).apply(); }
    static void setLaunchedCA(Context c, String sig) { p(c).edit().putString("caLaunched", sig == null ? "" : sig).apply(); }
    static long lastCmd(Context c) { return p(c).getLong("lastCmd", -1); }
    static void setLastCmd(Context c, long id) { p(c).edit().putLong("lastCmd", id).apply(); }
    static String launchedBell(Context c) { return p(c).getString("bellLaunched", ""); }
    static void setLaunchedBell(Context c, String sig) { p(c).edit().putString("bellLaunched", sig == null ? "" : sig).apply(); }
}
