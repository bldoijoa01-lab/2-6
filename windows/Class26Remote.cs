using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Net.Http;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace Class26Remote
{
    internal static class Program
    {
        [DllImport("user32.dll")]
        private static extern bool SetProcessDPIAware();

        [STAThread]
        private static void Main()
        {
            try { SetProcessDPIAware(); } catch { }
            ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new MainForm());
        }
    }

    internal sealed class MainForm : Form
    {
        private const string BaseUrl = "https://class-26.bldoijoa01.workers.dev";
        private const int WM_HOTKEY = 0x0312;
        private const uint MOD_ALT = 0x0001;
        private const uint MOD_CONTROL = 0x0002;
        private const uint MOD_SHIFT = 0x0004;

        [DllImport("user32.dll")]
        private static extern bool RegisterHotKey(IntPtr hWnd, int id, uint fsModifiers, uint vk);

        [DllImport("user32.dll")]
        private static extern bool UnregisterHotKey(IntPtr hWnd, int id);

        [DllImport("dwmapi.dll")]
        private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

        private static readonly Color BgRoot = Color.FromArgb(15, 17, 23);
        private static readonly Color BgCard = Color.FromArgb(22, 27, 38);
        private static readonly Color BgInput = Color.FromArgb(30, 37, 54);
        private static readonly Color BorderSubtle = Color.FromArgb(46, 56, 80);
        private static readonly Color TextMain = Color.FromArgb(248, 250, 252);
        private static readonly Color TextMuted = Color.FromArgb(148, 163, 184);
        private static readonly Color AccentIndigo = Color.FromArgb(79, 70, 229);
        private static readonly Color AccentDanger = Color.FromArgb(220, 38, 38);
        private static readonly Color AccentEmerald = Color.FromArgb(16, 185, 129);
        private static readonly Color AccentAmber = Color.FromArgb(245, 158, 11);

        private readonly HttpClient http = new HttpClient();
        private readonly JavaScriptSerializer json = new JavaScriptSerializer();
        private readonly string appDir;
        private readonly string tokenPath;
        private readonly string adbPath;
        private Process scrcpyProc = null;

        private string token = "";
        private bool isLocked = false;
        private bool isBlackout = false;
        private bool allowExit = false;
        private bool trayTipShown = false;

        private NotifyIcon tray;
        private Icon appIcon;
        private Timer pollTimer;

        // Login UI
        private Panel loginPanel;
        private TextBox tbName;
        private TextBox tbNum;
        private TextBox tbPw;
        private Label lblLoginErr;
        private Button btnLogin;

        // Dashboard UI
        private Panel dashPanel;
        private sealed class SectionEntry
        {
            public Panel Card;
            public Label Header;
            public FlowLayoutPanel Flow;
        }
        private readonly List<SectionEntry> sections = new List<SectionEntry>();
        private Panel scrollBody;
        private Button btnKillNow;
        private Label lblConn;
        private Label lblApk;
        private Label lblToast;
        private Panel warnBanner;
        private Label lblWarn;
        private Button btnLock;
        private Button btnBlackout;
        private Label lblVol;
        private TextBox tbNotice;
        private ComboBox cbNoticeMin;
        private CheckBox chkNoticeTts;
        private TextBox tbAnn;
        private TextBox tbTts;
        private Label lblTtsCnt;
        private ComboBox cbTtsRate;
        private TextBox tbTimerMin;
        private TextBox tbTimerLbl;
        private TextBox tbVoteQ;
        private TextBox tbVoteOpts;
        private TextBox tbPkg;
        private TextBox tbAdbAddr;
        private ComboBox cbMirrorQual;
        private Button btnMirrorStart;

        private readonly Dictionary<string, Button> modeButtons = new Dictionary<string, Button>();

        public MainForm()
        {
            appDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Class26Remote");
            if (!Directory.Exists(appDir)) Directory.CreateDirectory(appDir);
            tokenPath = Path.Combine(appDir, "token.txt");
            adbPath = Path.Combine(appDir, "adb_ip.txt");
            if (File.Exists(tokenPath))
            {
                try { token = File.ReadAllText(tokenPath, Encoding.UTF8).Trim(); } catch { token = ""; }
            }

            http.Timeout = TimeSpan.FromSeconds(10);
            json.MaxJsonLength = 4 * 1024 * 1024;

            Text = "2-6 전자칠판 원격 컨트롤러";
            Width = 860;
            Height = 760;
            MinimumSize = new Size(720, 620);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = BgRoot;
            ForeColor = TextMain;
            Font = new Font("Malgun Gothic", 9.5f, FontStyle.Regular);

            appIcon = CreateBadgeIcon();
            Icon = appIcon;

            BuildTray();
            BuildLoginUI();
            BuildDashUI();

            pollTimer = new Timer();
            pollTimer.Interval = 3500;
            pollTimer.Tick += delegate { RefreshState(); };

            ShowView();
        }

        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            try
            {
                int dark = 1;
                DwmSetWindowAttribute(Handle, 20, ref dark, sizeof(int));
            }
            catch { }
            try
            {
                RegisterHotKey(Handle, 1, MOD_CONTROL | MOD_SHIFT, (uint)Keys.X);
                RegisterHotKey(Handle, 2, MOD_CONTROL | MOD_SHIFT, (uint)Keys.B);
                RegisterHotKey(Handle, 3, MOD_CONTROL | MOD_SHIFT, (uint)Keys.L);
                RegisterHotKey(Handle, 4, MOD_CONTROL | MOD_SHIFT, (uint)Keys.M);
                RegisterHotKey(Handle, 5, MOD_CONTROL | MOD_SHIFT, (uint)Keys.V);
            }
            catch { }
        }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == WM_HOTKEY)
            {
                int id = m.WParam.ToInt32();
                if (!string.IsNullOrEmpty(token))
                {
                    if (id == 1) SendCmd("exitall", null, "단축키: 강제 종료");
                    else if (id == 2) SendCmd("blackout", new Dictionary<string, object> { { "on", !isBlackout } }, isBlackout ? "단축키: 화면 켜기" : "단축키: 화면 가리기");
                    else if (id == 3) SendCmd("lock", new Dictionary<string, object> { { "on", !isLocked } }, isLocked ? "단축키: 잠금 해제" : "단축키: 터치 잠금");
                    else if (id == 4) SendCmd("vol", new Dictionary<string, object> { { "act", "mute" } }, "단축키: 음소거 토글");
                    else if (id == 5) StartMirror();
                }
            }
            base.WndProc(ref m);
        }

        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            if (!allowExit && e.CloseReason == CloseReason.UserClosing)
            {
                e.Cancel = true;
                Hide();
                if (!trayTipShown)
                {
                    trayTipShown = true;
                    tray.ShowBalloonTip(2000, "2-6 원격 컨트롤러", "트레이에서 계속 실행 중입니다. 단축키(Ctrl+Shift+X/B/L/M/V)가 작동합니다.", ToolTipIcon.Info);
                }
                return;
            }
            try
            {
                UnregisterHotKey(Handle, 1);
                UnregisterHotKey(Handle, 2);
                UnregisterHotKey(Handle, 3);
                UnregisterHotKey(Handle, 4);
                UnregisterHotKey(Handle, 5);
            }
            catch { }
            if (tray != null) tray.Visible = false;
            base.OnFormClosing(e);
        }

        private Icon CreateBadgeIcon()
        {
            Bitmap bmp = new Bitmap(32, 32);
            using (Graphics g = Graphics.FromImage(bmp))
            {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                using (Brush bg = new SolidBrush(AccentIndigo))
                    g.FillEllipse(bg, 1, 1, 30, 30);
                using (Font f = new Font("Malgun Gothic", 9.5f, FontStyle.Bold))
                using (StringFormat sf = new StringFormat { Alignment = StringAlignment.Center, LineAlignment = StringAlignment.Center })
                    g.DrawString("2-6", f, Brushes.White, new RectangleF(0, 0, 32, 32), sf);
            }
            return Icon.FromHandle(bmp.GetHicon());
        }

        private void BuildTray()
        {
            ContextMenuStrip menu = new ContextMenuStrip();
            menu.Items.Add("열기", null, delegate { ShowFromTray(); });
            menu.Items.Add("🖥 화면 미러링 시작 (Ctrl+Shift+V)", null, delegate { StartMirror(); });
            menu.Items.Add("🛑 게임·팝업 강제 종료 (Ctrl+Shift+X)", null, delegate { SendCmd("exitall", null, "강제 종료"); });
            menu.Items.Add("⬛ 화면 가리기 토글 (Ctrl+Shift+B)", null, delegate { SendCmd("blackout", new Dictionary<string, object> { { "on", !isBlackout } }, "화면 가리기 토글"); });
            menu.Items.Add("🔇 음소거 토글 (Ctrl+Shift+M)", null, delegate { SendCmd("vol", new Dictionary<string, object> { { "act", "mute" } }, "음소거 토글"); });
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("완전 종료", null, delegate { allowExit = true; Close(); });

            tray = new NotifyIcon();
            tray.Icon = appIcon;
            tray.Text = "2-6 전자칠판 원격 컨트롤러";
            tray.ContextMenuStrip = menu;
            tray.Visible = true;
            tray.DoubleClick += delegate { ShowFromTray(); };
        }

        private void ShowFromTray()
        {
            Show();
            WindowState = FormWindowState.Normal;
            Activate();
            RefreshState();
        }

        private void ShowView()
        {
            bool logged = !string.IsNullOrEmpty(token);
            loginPanel.Visible = !logged;
            dashPanel.Visible = logged;
            if (logged)
            {
                LayoutCards();
                pollTimer.Start();
                RefreshState();
            }
            else
            {
                pollTimer.Stop();
            }
        }

        private void BuildLoginUI()
        {
            loginPanel = new Panel { Dock = DockStyle.Fill, BackColor = BgRoot };
            Panel card = new Panel
            {
                Width = 380,
                Height = 360,
                BackColor = BgCard,
                Padding = new Padding(24)
            };
            card.Paint += delegate(object s, PaintEventArgs pe)
            {
                using (Pen p = new Pen(BorderSubtle, 1))
                    pe.Graphics.DrawRectangle(p, 0, 0, card.Width - 1, card.Height - 1);
            };

            Label title = new Label { Text = "2-6 전자칠판 원격 컨트롤러", Font = new Font("Malgun Gothic", 14f, FontStyle.Bold), ForeColor = TextMain, AutoSize = true, Left = 28, Top = 26 };
            Label sub = new Label { Text = "교사 또는 관리자 계정으로 로그인하세요", ForeColor = TextMuted, AutoSize = true, Left = 28, Top = 60 };

            Label l1 = new Label { Text = "이름", ForeColor = TextMuted, AutoSize = true, Left = 28, Top = 100 };
            tbName = MakeInput(28, 120, 324);

            Label l2 = new Label { Text = "번호", ForeColor = TextMuted, AutoSize = true, Left = 28, Top = 158 };
            tbNum = MakeInput(28, 178, 324);

            Label l3 = new Label { Text = "비밀번호", ForeColor = TextMuted, AutoSize = true, Left = 28, Top = 216 };
            tbPw = MakeInput(28, 236, 324);
            tbPw.UseSystemPasswordChar = true;
            tbPw.KeyDown += delegate(object s, KeyEventArgs ke) { if (ke.KeyCode == Keys.Enter) DoLogin(); };

            lblLoginErr = new Label { Text = "", ForeColor = Color.FromArgb(252, 165, 165), AutoSize = true, Left = 28, Top = 274 };
            btnLogin = MakeButton("로그인", AccentIndigo, 324, 38);
            btnLogin.Left = 28;
            btnLogin.Top = 300;
            btnLogin.Click += delegate { DoLogin(); };

            card.Controls.AddRange(new Control[] { title, sub, l1, tbName, l2, tbNum, l3, tbPw, lblLoginErr, btnLogin });
            loginPanel.Controls.Add(card);
            loginPanel.Resize += delegate
            {
                card.Left = Math.Max(16, (loginPanel.ClientSize.Width - card.Width) / 2);
                card.Top = Math.Max(16, (loginPanel.ClientSize.Height - card.Height) / 2);
            };
            Controls.Add(loginPanel);
        }

        private void BuildDashUI()
        {
            dashPanel = new Panel { Dock = DockStyle.Fill, BackColor = BgRoot };

            // Top bar
            Panel topBar = new Panel { Dock = DockStyle.Top, Height = 58, BackColor = BgCard, Padding = new Padding(16, 10, 16, 10) };
            lblConn = new Label { Text = "연결 확인 중...", Font = new Font("Malgun Gothic", 10.5f, FontStyle.Bold), ForeColor = TextMain, AutoSize = true, Left = 16, Top = 10 };
            lblApk = new Label { Text = "", ForeColor = TextMuted, AutoSize = true, Left = 16, Top = 33 };
            Button btnLogout = MakeButton("로그아웃", BgInput, 86, 32);
            btnLogout.Anchor = AnchorStyles.Top | AnchorStyles.Right;
            btnLogout.Left = topBar.Width - 102;
            btnLogout.Top = 13;
            btnLogout.Click += delegate
            {
                token = "";
                try { if (File.Exists(tokenPath)) File.Delete(tokenPath); } catch { }
                ShowView();
            };
            topBar.Controls.AddRange(new Control[] { lblConn, lblApk, btnLogout });

            // Bottom toast + hotkey bar
            Panel bottomBar = new Panel { Dock = DockStyle.Bottom, Height = 54, BackColor = BgCard };
            lblToast = new Label { Text = "준비됨", ForeColor = AccentEmerald, AutoSize = true, Left = 16, Top = 8 };
            Label lblHotkeys = new Label
            {
                Text = "단축키:  Ctrl+Shift+V 화면미러링  |  Ctrl+Shift+X 강제종료  |  Ctrl+Shift+B 가리기  |  Ctrl+Shift+L 잠금  |  Ctrl+Shift+M 음소거",
                ForeColor = TextMuted,
                AutoSize = true,
                Left = 16,
                Top = 30
            };
            bottomBar.Controls.AddRange(new Control[] { lblToast, lblHotkeys });

            scrollBody = new Panel
            {
                Dock = DockStyle.Fill,
                AutoScroll = true,
                BackColor = BgRoot
            };

            // Live game warning banner
            warnBanner = new Panel { Width = 780, Height = 48, BackColor = Color.FromArgb(65, 22, 28), Visible = false };
            lblWarn = new Label { Text = "", Font = new Font("Malgun Gothic", 10f, FontStyle.Bold), ForeColor = Color.FromArgb(254, 202, 202), AutoSize = true, Left = 14, Top = 14 };
            btnKillNow = MakeButton("🛑 즉시 강제 종료", AccentDanger, 150, 32);
            btnKillNow.Top = 8;
            btnKillNow.Left = 616;
            btnKillNow.Click += delegate { SendCmd("exitall", null, "강제 종료"); };
            warnBanner.Controls.AddRange(new Control[] { lblWarn, btnKillNow });
            scrollBody.Controls.Add(warnBanner);

            // 1. Instant control
            FlowLayoutPanel pInstant = AddSection("⚡ 즉시 원격 통제");
            Button bKill = MakeButton("🛑 게임·팝업 강제 종료", AccentDanger, 178, 34);
            bKill.Click += delegate { SendCmd("exitall", null, "강제 종료"); };
            Button bWake = MakeButton("🏠 칠판 앱 복귀", AccentIndigo, 134, 34);
            bWake.Click += delegate { SendCmd("wake", null, "칠판 앱 복귀"); SendCmd("exitall", null, "복귀 완료"); };
            btnLock = MakeButton("🔒 터치 잠금", BgInput, 120, 34);
            btnLock.Click += delegate { SendCmd("lock", new Dictionary<string, object> { { "on", !isLocked } }, isLocked ? "잠금 해제" : "터치 잠금"); };
            btnBlackout = MakeButton("⬛ 화면 가리기", BgInput, 124, 34);
            btnBlackout.Click += delegate { SendCmd("blackout", new Dictionary<string, object> { { "on", !isBlackout } }, isBlackout ? "화면 켜기" : "화면 가리기"); };
            Button bDark = MakeButton("🌙 다크", BgInput, 80, 34);
            bDark.Click += delegate { SendCmd("theme", new Dictionary<string, object> { { "theme", "dark" } }, "다크 모드"); };
            Button bLight = MakeButton("☀ 라이트", BgInput, 86, 34);
            bLight.Click += delegate { SendCmd("theme", new Dictionary<string, object> { { "theme", "light" } }, "라이트 모드"); };
            Button bChime = MakeButton("🔔 딩동", BgInput, 78, 34);
            bChime.Click += delegate { SendCmd("chime", null, "딩동"); };
            Button bReload = MakeButton("🔄 새로고침", BgInput, 98, 34);
            bReload.Click += delegate { SendCmd("reload", null, "화면 새로고침"); };
            pInstant.Controls.AddRange(new Control[] { bKill, bWake, btnLock, btnBlackout, bDark, bLight, bChime, bReload });

            // 1.5. Live Screen Mirroring (ADB + scrcpy)
            FlowLayoutPanel pMirror = AddSection("🖥 칠판 화면 60fps 실시간 미러링 & 마우스 직접 조종 (ADB + scrcpy)");
            tbAdbAddr = MakeInput(0, 0, 175);
            if (File.Exists(adbPath))
            {
                try { tbAdbAddr.Text = File.ReadAllText(adbPath, Encoding.UTF8).Trim(); } catch { }
            }
            cbMirrorQual = new ComboBox { Width = 132, DropDownStyle = ComboBoxStyle.DropDownList, BackColor = BgInput, ForeColor = TextMain, FlatStyle = FlatStyle.Flat, Margin = new Padding(4, 4, 4, 4) };
            cbMirrorQual.Items.AddRange(new object[] { "1080p · 60fps", "720p · 60fps", "720p · 30fps" });
            cbMirrorQual.SelectedIndex = 0;
            btnMirrorStart = MakeButton("🖥 화면 미러링 시작", AccentIndigo, 152, 34);
            btnMirrorStart.Click += delegate { StartMirror(); };
            Button btnPair = MakeButton("🔗 무선 페어링", BgInput, 114, 34);
            btnPair.Click += delegate { ShowPairDialog(); };
            Button btnAutoFind = MakeButton("🔍 자동 찾기", BgInput, 110, 34);
            btnAutoFind.Click += delegate { AutoFindAdb(); };
            Button btnPin5555 = MakeButton("📌 5555 고정", BgInput, 110, 34);
            btnPin5555.Click += delegate { PinPort5555(); };
            Button btnMirrorStop = MakeButton("🔌 미러링 종료", BgInput, 114, 34);
            btnMirrorStop.Click += delegate { StopMirror(); };
            Button btnMirrorHelp = MakeButton("❓ 1회 설정 방법", BgInput, 120, 34);
            btnMirrorHelp.Click += delegate
            {
                MessageBox.Show(
                    "전자칠판에서 딱 한 번만 설정하면 PC에서 마우스·키보드로 100% 조종할 수 있습니다.\n\n" +
                    "1) 전자칠판 [설정 → 태블릿/기기 정보 → 빌드 번호] 7번 터치 (개발자 옵션 활성화)\n" +
                    "2) [설정 → 개발자 옵션] 에서 '무선 디버깅' 또는 '네트워크 ADB' 켜기\n" +
                    "   (Android 11 이상은 처음 1회만 '무선 페어링' 버튼으로 6자리 코드 입력)\n" +
                    "3) 다음날 칠판을 다시 켰을 땐 포트가 바뀌어도 [🔍 자동 찾기] 또는 [🖥 화면 미러링 시작]만 누르면 자동으로 새 포트를 찾습니다!\n" +
                    "   (연결 후 [📌 5555 고정]을 누르면 그날 동안은 포트가 :5555로 고정됩니다)",
                    "칠판 화면 실시간 미러링 설정 안내",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information
                );
            };
            pMirror.Controls.AddRange(new Control[] { tbAdbAddr, cbMirrorQual, btnMirrorStart, btnAutoFind, btnPin5555, btnPair, btnMirrorStop, btnMirrorHelp });

            // 2. Modes
            FlowLayoutPanel pModes = AddSection("📺 화면 전환");
            string[][] modes = new string[][] {
                new string[] { "today", "🏠 오늘", "" },
                new string[] { "clean", "🧹 청소", "" },
                new string[] { "jongrye", "🌅 조회", "jo" },
                new string[] { "jongrye", "📣 종례", "jong" },
                new string[] { "study", "📖 자습", "" },
                new string[] { "vote", "📊 투표", "" },
                new string[] { "alert", "🔔 알림", "" },
                new string[] { "dday", "⏳ 디데이", "" },
                new string[] { "seat", "🪑 자리", "" },
                new string[] { "pick", "🎲 발표자", "" },
                new string[] { "group", "👥 모둠", "" },
                new string[] { "board", "💬 의견 보드", "" },
                new string[] { "game", "🎮 미니게임", "" }
            };
            foreach (string[] m in modes)
            {
                string mCode = m[0], mLabel = m[1], mView = m[2];
                Button mb = MakeButton(mLabel, BgInput, 102, 32);
                mb.Click += delegate
                {
                    Dictionary<string, object> args = new Dictionary<string, object> { { "m", mCode } };
                    if (!string.IsNullOrEmpty(mView)) args["view"] = mView;
                    SendCmd("mode", args, mLabel + " 화면");
                };
                modeButtons[mCode + mView] = mb;
                pModes.Controls.Add(mb);
            }

            // 3. Volume & App Launch
            FlowLayoutPanel pVol = AddSection("🔊 볼륨 조절 & 📱 앱 켜기");
            Button bMute = MakeButton("🔇 음소거/해제", BgInput, 118, 32);
            bMute.Click += delegate { SendCmd("vol", new Dictionary<string, object> { { "act", "mute" } }, "음소거/해제"); };
            Button bVDown = MakeButton("🔉 -", BgInput, 64, 32);
            bVDown.Click += delegate { SendCmd("vol", new Dictionary<string, object> { { "act", "down" } }, "볼륨 내림"); };
            Button bVUp = MakeButton("🔊 +", BgInput, 64, 32);
            bVUp.Click += delegate { SendCmd("vol", new Dictionary<string, object> { { "act", "up" } }, "볼륨 올림"); };
            Button bV50 = MakeButton("50%", BgInput, 56, 32);
            bV50.Click += delegate { SendCmd("vol", new Dictionary<string, object> { { "act", "set" }, { "pct", 50 } }, "볼륨 50%"); };
            Button bV100 = MakeButton("100%", BgInput, 62, 32);
            bV100.Click += delegate { SendCmd("vol", new Dictionary<string, object> { { "act", "set" }, { "pct", 100 } }, "볼륨 100%"); };
            lblVol = new Label { Text = "볼륨: —", ForeColor = TextMuted, AutoSize = true, Margin = new Padding(6, 8, 12, 0) };

            Button bYt = MakeButton("▶ 유튜브", BgInput, 86, 32);
            bYt.Click += delegate { SendCmd("launch", new Dictionary<string, object> { { "pkg", "com.google.android.youtube" } }, "유튜브 켜기"); };
            Button bChr = MakeButton("🌐 크롬", BgInput, 78, 32);
            bChr.Click += delegate { SendCmd("launch", new Dictionary<string, object> { { "pkg", "com.android.chrome" } }, "크롬 켜기"); };
            tbPkg = MakeInput(0, 0, 160);
            tbPkg.Margin = new Padding(4, 4, 4, 4);
            Button bPkg = MakeButton("앱 켜기", BgInput, 74, 32);
            bPkg.Click += delegate { string p = tbPkg.Text.Trim(); if (!string.IsNullOrEmpty(p)) SendCmd("launch", new Dictionary<string, object> { { "pkg", p } }, p + " 켜기"); };
            pVol.Controls.AddRange(new Control[] { bMute, bVDown, bVUp, bV50, bV100, lblVol, bYt, bChr, tbPkg, bPkg });

            // 4. Notice & Emergency Broadcast
            FlowLayoutPanel pMsg = AddSection("🔔 알림 방송 (상단 띠) & 📢 긴급 방송 (전체화면)");
            tbNotice = MakeInput(0, 0, 420);
            cbNoticeMin = new ComboBox { Width = 78, DropDownStyle = ComboBoxStyle.DropDownList, BackColor = BgInput, ForeColor = TextMain, FlatStyle = FlatStyle.Flat, Margin = new Padding(4, 4, 4, 4) };
            cbNoticeMin.Items.AddRange(new object[] { "1분", "2분", "3분" });
            cbNoticeMin.SelectedIndex = 1;
            chkNoticeTts = new CheckBox { Text = "읽어 주기", Checked = true, ForeColor = TextMain, AutoSize = true, Margin = new Padding(6, 7, 6, 0) };
            Button bSendNtc = MakeButton("🔔 알림 보내기", AccentIndigo, 114, 32);
            bSendNtc.Click += delegate
            {
                string t = tbNotice.Text.Trim();
                if (string.IsNullOrEmpty(t)) return;
                int secs = cbNoticeMin.SelectedIndex == 0 ? 60 : cbNoticeMin.SelectedIndex == 2 ? 180 : 120;
                SendCmd("notice", new Dictionary<string, object> { { "text", t }, { "secs", secs }, { "tts", chkNoticeTts.Checked } }, "알림 방송 전송");
                tbNotice.Text = "";
            };
            Button bClrNtc = MakeButton("✕ 내리기", BgInput, 82, 32);
            bClrNtc.Click += delegate { SendCmd("ntcclear", null, "알림 내림"); };

            tbAnn = MakeInput(0, 0, 520);
            Button bSendAnn = MakeButton("📢 긴급 방송", AccentDanger, 112, 32);
            bSendAnn.Click += delegate
            {
                string t = tbAnn.Text.Trim();
                if (string.IsNullOrEmpty(t)) return;
                SendCmd("announce", new Dictionary<string, object> { { "text", t }, { "secs", 0 }, { "ttl", 30 }, { "sound", true } }, "긴급 방송 전송");
                tbAnn.Text = "";
            };
            Button bClrAnn = MakeButton("✕ 방송 내리기", BgInput, 108, 32);
            bClrAnn.Click += delegate { SendCmd("annclear", null, "긴급 방송 내림"); };
            pMsg.Controls.AddRange(new Control[] { tbNotice, cbNoticeMin, chkNoticeTts, bSendNtc, bClrNtc, tbAnn, bSendAnn, bClrAnn });

            // 5. Long TTS
            FlowLayoutPanel pTts = AddSection("🗣 칠판으로 말하기 (TTS · 최대 3,000자)");
            tbTts = new TextBox
            {
                Width = 748,
                Height = 82,
                Multiline = true,
                MaxLength = 3000,
                ScrollBars = ScrollBars.Vertical,
                BackColor = BgInput,
                ForeColor = TextMain,
                BorderStyle = BorderStyle.FixedSingle,
                Margin = new Padding(4)
            };
            lblTtsCnt = new Label { Text = "0 / 3,000자", ForeColor = TextMuted, AutoSize = true, Margin = new Padding(6, 9, 8, 0) };
            tbTts.TextChanged += delegate { lblTtsCnt.Text = tbTts.Text.Length + " / 3,000자"; };
            cbTtsRate = new ComboBox { Width = 115, DropDownStyle = ComboBoxStyle.DropDownList, BackColor = BgInput, ForeColor = TextMain, FlatStyle = FlatStyle.Flat, Margin = new Padding(4, 4, 4, 4) };
            cbTtsRate.Items.AddRange(new object[] { "천천히 (0.8×)", "보통 (1.0×)", "빠르게 (1.2×)" });
            cbTtsRate.SelectedIndex = 1;
            Button bSpeak = MakeButton("🗣 읽어 주기", AccentIndigo, 114, 32);
            bSpeak.Click += delegate
            {
                string t = tbTts.Text.Trim();
                if (string.IsNullOrEmpty(t)) return;
                double rate = cbTtsRate.SelectedIndex == 0 ? 0.8 : cbTtsRate.SelectedIndex == 2 ? 1.2 : 1.0;
                SendCmd("tts", new Dictionary<string, object> { { "text", t }, { "rate", rate } }, "칠판 음성 읽기");
            };
            Button bStopSpeak = MakeButton("🔇 말하기 중지", BgInput, 114, 32);
            bStopSpeak.Click += delegate { SendCmd("ttsstop", null, "말하기 중지"); };
            pTts.Controls.AddRange(new Control[] { tbTts, cbTtsRate, lblTtsCnt, bSpeak, bStopSpeak });

            // 6. Timer & Quick Vote
            FlowLayoutPanel pExtra = AddSection("⏱ 원격 타이머 & 📊 실시간 퀵 투표");
            tbTimerMin = MakeInput(0, 0, 56);
            tbTimerMin.Text = "5";
            tbTimerLbl = MakeInput(0, 0, 140);
            tbTimerLbl.Text = "모둠 활동";
            Button bT1 = MakeButton("1분", BgInput, 54, 32); bT1.Click += delegate { SendCmd("timer", new Dictionary<string, object> { { "secs", 60 }, { "label", "1분 타이머" } }, "1분 타이머"); };
            Button bT3 = MakeButton("3분", BgInput, 54, 32); bT3.Click += delegate { SendCmd("timer", new Dictionary<string, object> { { "secs", 180 }, { "label", "3분 타이머" } }, "3분 타이머"); };
            Button bT5 = MakeButton("5분", BgInput, 54, 32); bT5.Click += delegate { SendCmd("timer", new Dictionary<string, object> { { "secs", 300 }, { "label", "5분 타이머" } }, "5분 타이머"); };
            Button bTGo = MakeButton("▶ 시작", AccentIndigo, 72, 32);
            bTGo.Click += delegate
            {
                int mins = 5;
                int.TryParse(tbTimerMin.Text.Trim(), out mins);
                if (mins < 1) mins = 1;
                if (mins > 120) mins = 120;
                string lb = tbTimerLbl.Text.Trim();
                if (string.IsNullOrEmpty(lb)) lb = mins + "분 타이머";
                SendCmd("timer", new Dictionary<string, object> { { "secs", mins * 60 }, { "label", lb } }, mins + "분 타이머");
            };
            Button bTClr = MakeButton("✕ 닫기", BgInput, 68, 32); bTClr.Click += delegate { SendCmd("timer", new Dictionary<string, object> { { "secs", 0 } }, "타이머 닫기"); };

            tbVoteQ = MakeInput(0, 0, 260);
            tbVoteOpts = MakeInput(0, 0, 220);
            Button bOx = MakeButton("OX", BgInput, 50, 32); bOx.Click += delegate { tbVoteOpts.Text = "O, X"; };
            Button bVoteGo = MakeButton("📊 투표 시작", AccentIndigo, 102, 32);
            bVoteGo.Click += delegate { StartVote(); };
            Button bVoteEnd = MakeButton("✕ 종료", BgInput, 72, 32);
            bVoteEnd.Click += delegate { PostVote(new Dictionary<string, object> { { "action", "clear" } }, "투표 종료"); };
            pExtra.Controls.AddRange(new Control[] { bT1, bT3, bT5, tbTimerMin, tbTimerLbl, bTGo, bTClr, tbVoteQ, tbVoteOpts, bOx, bVoteGo, bVoteEnd });

            scrollBody.Resize += delegate { LayoutCards(); };

            dashPanel.Controls.Add(scrollBody);
            dashPanel.Controls.Add(topBar);
            dashPanel.Controls.Add(bottomBar);
            Controls.Add(dashPanel);
            LayoutCards();
        }

        private FlowLayoutPanel AddSection(string title)
        {
            Panel card = new Panel { BackColor = BgCard };
            card.Paint += delegate(object s, PaintEventArgs pe)
            {
                using (Pen p = new Pen(BorderSubtle, 1))
                    pe.Graphics.DrawRectangle(p, 0, 0, card.Width - 1, card.Height - 1);
            };
            Label hdr = new Label { Text = title, Font = new Font("Malgun Gothic", 9.5f, FontStyle.Bold), ForeColor = TextMuted, AutoSize = true, Left = 14, Top = 10 };
            FlowLayoutPanel flow = new FlowLayoutPanel { Left = 10, Top = 34, WrapContents = true, AutoSize = false, BackColor = BgCard };
            card.Controls.Add(hdr);
            card.Controls.Add(flow);
            scrollBody.Controls.Add(card);
            sections.Add(new SectionEntry { Card = card, Header = hdr, Flow = flow });
            return flow;
        }

        private void LayoutCards()
        {
            if (scrollBody == null || sections.Count == 0) return;
            int cw = Math.Max(600, scrollBody.ClientSize.Width - 36);
            int y = 12;
            scrollBody.SuspendLayout();
            if (warnBanner != null && warnBanner.Visible)
            {
                warnBanner.SetBounds(16, y, cw, 48);
                if (btnKillNow != null) btnKillNow.Left = cw - btnKillNow.Width - 14;
                y += 58;
            }
            if (tbTts != null) tbTts.Width = Math.Max(300, cw - 30);
            foreach (SectionEntry s in sections)
            {
                int fw = Math.Max(200, cw - 20);
                s.Flow.Width = fw;
                Size pref = s.Flow.GetPreferredSize(new Size(fw, 0));
                int fh = Math.Max(36, pref.Height);
                s.Flow.SetBounds(10, 34, fw, fh);
                int ch = s.Flow.Top + fh + 10;
                s.Card.SetBounds(16, y, cw, ch);
                y += ch + 10;
            }
            scrollBody.AutoScrollMinSize = new Size(0, y + 8);
            scrollBody.ResumeLayout(true);
        }

        private TextBox MakeInput(int left, int top, int width)
        {
            return new TextBox
            {
                Left = left,
                Top = top,
                Width = width,
                Height = 28,
                BackColor = BgInput,
                ForeColor = TextMain,
                BorderStyle = BorderStyle.FixedSingle,
                Margin = new Padding(4, 5, 4, 4)
            };
        }

        private Button MakeButton(string text, Color bg, int w, int h)
        {
            Button b = new Button
            {
                Text = text,
                Width = w,
                Height = h,
                BackColor = bg,
                ForeColor = TextMain,
                FlatStyle = FlatStyle.Flat,
                Cursor = Cursors.Hand,
                Margin = new Padding(4, 3, 4, 3)
            };
            b.FlatAppearance.BorderColor = BorderSubtle;
            b.FlatAppearance.BorderSize = 1;
            return b;
        }

        private void SetToast(string msg, bool ok)
        {
            lblToast.ForeColor = ok ? AccentEmerald : Color.FromArgb(252, 165, 165);
            lblToast.Text = msg;
        }

        private async Task<Dictionary<string, object>> PostJson(string path, object body, bool withAuth)
        {
            string payload = json.Serialize(body ?? new Dictionary<string, object>());
            HttpRequestMessage req = new HttpRequestMessage(HttpMethod.Post, BaseUrl + path);
            req.Content = new StringContent(payload, Encoding.UTF8, "application/json");
            if (withAuth && !string.IsNullOrEmpty(token))
                req.Headers.TryAddWithoutValidation("authorization", "Bearer " + token);

            HttpResponseMessage res = await http.SendAsync(req);
            string txt = await res.Content.ReadAsStringAsync();
            if (res.StatusCode == HttpStatusCode.Unauthorized && withAuth)
            {
                token = "";
                try { if (File.Exists(tokenPath)) File.Delete(tokenPath); } catch { }
                ShowView();
                return null;
            }
            return json.Deserialize<Dictionary<string, object>>(txt);
        }

        private async void DoLogin()
        {
            btnLogin.Enabled = false;
            lblLoginErr.Text = "";
            try
            {
                int num = 0;
                int.TryParse(tbNum.Text.Trim(), out num);
                Dictionary<string, object> res = await PostJson("/api/login", new Dictionary<string, object> {
                    { "name", tbName.Text.Trim() },
                    { "number", num },
                    { "secret", tbPw.Text }
                }, false);
                if (res != null && res.ContainsKey("token") && res["token"] != null)
                {
                    token = Convert.ToString(res["token"]);
                    File.WriteAllText(tokenPath, token, Encoding.UTF8);
                    tbPw.Text = "";
                    ShowView();
                }
                else
                {
                    lblLoginErr.Text = "이름·번호·비밀번호를 확인해 주세요.";
                }
            }
            catch (Exception ex)
            {
                lblLoginErr.Text = "연결 오류: " + ex.Message;
            }
            finally
            {
                btnLogin.Enabled = true;
            }
        }

        private async void SendCmd(string cmd, Dictionary<string, object> args, string label)
        {
            if (string.IsNullOrEmpty(token)) return;
            try
            {
                Dictionary<string, object> res = await PostJson("/api/kiosk/cmd", new Dictionary<string, object> {
                    { "cmd", cmd },
                    { "args", args ?? new Dictionary<string, object>() }
                }, true);
                if (res != null && res.ContainsKey("ok") && Convert.ToBoolean(res["ok"]))
                {
                    SetToast("✅ " + label + " 전송 완료 (2~3초 안에 반영)", true);
                    RefreshState();
                }
                else
                {
                    SetToast("⚠ " + label + " 실패 (교사/관리자 계정인지 확인)", false);
                }
            }
            catch (Exception ex)
            {
                SetToast("⚠ 연결 오류: " + ex.Message, false);
            }
        }

        private async void StartVote()
        {
            string q = tbVoteQ.Text.Trim();
            string[] raw = tbVoteOpts.Text.Split(',');
            List<string> opts = new List<string>();
            foreach (string s in raw) { string t = s.Trim(); if (!string.IsNullOrEmpty(t)) opts.Add(t); }
            if (string.IsNullOrEmpty(q) || opts.Count < 2)
            {
                SetToast("⚠ 투표 질문과 선택지 2개 이상을 입력하세요", false);
                return;
            }
            await PostVote(new Dictionary<string, object> { { "action", "start" }, { "q", q }, { "opts", opts } }, "투표 시작");
            SendCmd("mode", new Dictionary<string, object> { { "m", "vote" } }, "투표 화면");
        }

        private async Task PostVote(Dictionary<string, object> body, string label)
        {
            try
            {
                Dictionary<string, object> res = await PostJson("/api/vote", body, true);
                if (res != null && res.ContainsKey("ok") && Convert.ToBoolean(res["ok"]))
                    SetToast("✅ " + label + " 완료", true);
                else
                    SetToast("⚠ " + label + " 실패", false);
            }
            catch (Exception ex)
            {
                SetToast("⚠ 연결 오류: " + ex.Message, false);
            }
        }

        private async void RefreshState()
        {
            if (string.IsNullOrEmpty(token)) return;
            try
            {
                Dictionary<string, object> j = await PostJson("/api/kiosk/state", new Dictionary<string, object>(), true);
                if (j == null) return;
                bool online = j.ContainsKey("online") && Convert.ToBoolean(j["online"]);
                lblConn.Text = online ? "🟢 전자칠판 연결됨" : "🔴 전자칠판 꺼져 있음 / 연결 대기";
                lblConn.ForeColor = online ? AccentEmerald : Color.FromArgb(252, 165, 165);

                Dictionary<string, object> apk = j.ContainsKey("apk") ? j["apk"] as Dictionary<string, object> : null;
                if (apk == null)
                {
                    lblApk.Text = "📱 APK: 연결 안 됨";
                    lblVol.Text = "볼륨: —";
                }
                else
                {
                    string v = apk.ContainsKey("v") ? Convert.ToString(apk["v"]) : "?";
                    bool ov = apk.ContainsKey("ov") && Convert.ToBoolean(apk["ov"]);
                    string vol = apk.ContainsKey("vol") && apk["vol"] != null ? Convert.ToString(apk["vol"]) + "%" : "—";
                    string ip = apk.ContainsKey("ip") && apk["ip"] != null ? Convert.ToString(apk["ip"]) : "";
                    lblApk.Text = "📱 APK v" + v + " · 오버레이 " + (ov ? "✅" : "❌") + " · 볼륨 " + vol + (!string.IsNullOrEmpty(ip) ? " · IP " + ip : "");
                    lblVol.Text = "볼륨: " + vol;
                    if (!string.IsNullOrEmpty(ip) && string.IsNullOrEmpty(tbAdbAddr.Text.Trim()))
                        tbAdbAddr.Text = ip + ":5555";
                }

                bool wasWarn = warnBanner.Visible;
                Dictionary<string, object> st = online && j.ContainsKey("state") ? j["state"] as Dictionary<string, object> : null;
                if (st != null)
                {
                    isLocked = st.ContainsKey("locked") && Convert.ToBoolean(st["locked"]);
                    isBlackout = st.ContainsKey("blackout") && Convert.ToBoolean(st["blackout"]);
                    btnLock.Text = isLocked ? "🔓 잠금 해제" : "🔒 터치 잠금";
                    btnLock.BackColor = isLocked ? AccentAmber : BgInput;
                    btnBlackout.Text = isBlackout ? "☀ 화면 켜기" : "⬛ 화면 가리기";
                    btnBlackout.BackColor = isBlackout ? AccentAmber : BgInput;

                    string actGame = st.ContainsKey("activeGame") ? Convert.ToString(st["activeGame"]) : "";
                    bool boardOpen = st.ContainsKey("boardOpen") && Convert.ToBoolean(st["boardOpen"]);
                    string running = !string.IsNullOrEmpty(actGame) ? actGame : (boardOpen ? "의견 보드" : "");
                    if (!string.IsNullOrEmpty(running))
                    {
                        lblWarn.Text = "🎮 지금 칠판에서 실행 중: " + running;
                        warnBanner.Visible = true;
                    }
                    else
                    {
                        warnBanner.Visible = false;
                    }

                    string curMode = st.ContainsKey("mode") ? Convert.ToString(st["mode"]) : "";
                    foreach (KeyValuePair<string, Button> kv in modeButtons)
                        kv.Value.BackColor = kv.Key.StartsWith(curMode) ? AccentIndigo : BgInput;
                }
                else
                {
                    warnBanner.Visible = false;
                }
                if (warnBanner.Visible != wasWarn) LayoutCards();
            }
            catch { }
        }

        private string FindTool(string exeName)
        {
            string local = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, exeName);
            if (File.Exists(local)) return local;
            string scDir = Path.Combine(appDir, "scrcpy");
            if (!Directory.Exists(scDir)) return null;
            string[] hits = Directory.GetFiles(scDir, exeName, SearchOption.AllDirectories);
            return hits.Length > 0 ? hits[0] : null;
        }

        private async Task<bool> EnsureScrcpy()
        {
            if (FindTool("scrcpy.exe") != null && FindTool("adb.exe") != null) return true;
            SetToast("⬇ scrcpy 공식 파일 최초 다운로드 중... (약 10~20초)", true);
            string scDir = Path.Combine(appDir, "scrcpy");
            string zipPath = Path.Combine(appDir, "scrcpy.zip");
            try
            {
                using (HttpClient dlHttp = new HttpClient())
                {
                    dlHttp.Timeout = TimeSpan.FromSeconds(90);
                    HttpRequestMessage req = new HttpRequestMessage(HttpMethod.Get, "https://api.github.com/repos/Genymobile/scrcpy/releases/latest");
                    req.Headers.TryAddWithoutValidation("User-Agent", "Class26Remote");
                    HttpResponseMessage res = await dlHttp.SendAsync(req);
                    if (!res.IsSuccessStatusCode)
                    {
                        SetToast("⚠ GitHub API 응답 오류 (" + (int)res.StatusCode + ")", false);
                        return false;
                    }
                    string body = await res.Content.ReadAsStringAsync();
                    Dictionary<string, object> rel = json.Deserialize<Dictionary<string, object>>(body);
                    IEnumerable assets = rel != null && rel.ContainsKey("assets") ? rel["assets"] as IEnumerable : null;
                    string dlUrl = null;
                    if (assets != null)
                    {
                        foreach (object obj in assets)
                        {
                            Dictionary<string, object> a = obj as Dictionary<string, object>;
                            if (a == null || !a.ContainsKey("name")) continue;
                            string nm = Convert.ToString(a["name"]);
                            if (nm.StartsWith("scrcpy-win64-") && nm.EndsWith(".zip"))
                            {
                                dlUrl = Convert.ToString(a["browser_download_url"]);
                                break;
                            }
                        }
                    }
                    if (string.IsNullOrEmpty(dlUrl))
                    {
                        SetToast("⚠ scrcpy 다운로드 주소를 찾지 못했어요", false);
                        return false;
                    }
                    HttpRequestMessage dreq = new HttpRequestMessage(HttpMethod.Get, dlUrl);
                    dreq.Headers.TryAddWithoutValidation("User-Agent", "Class26Remote");
                    HttpResponseMessage dres = await dlHttp.SendAsync(dreq);
                    if (!dres.IsSuccessStatusCode)
                    {
                        SetToast("⚠ scrcpy 파일 다운로드 실패 (" + (int)dres.StatusCode + ")", false);
                        return false;
                    }
                    byte[] bytes = await dres.Content.ReadAsByteArrayAsync();
                    File.WriteAllBytes(zipPath, bytes);
                }
                if (Directory.Exists(scDir)) Directory.Delete(scDir, true);
                ZipFile.ExtractToDirectory(zipPath, scDir);
                try { File.Delete(zipPath); } catch { }
                bool ok = FindTool("scrcpy.exe") != null && FindTool("adb.exe") != null;
                if (!ok) SetToast("⚠ scrcpy 압축 해제 후 실행 파일을 찾지 못했어요", false);
                return ok;
            }
            catch (Exception ex)
            {
                SetToast("⚠ scrcpy 준비 실패: " + ex.Message, false);
                return false;
            }
        }

        private void EnsureAdbServer(string adb)
        {
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo
                {
                    FileName = adb,
                    Arguments = "start-server",
                    UseShellExecute = false,
                    CreateNoWindow = true
                };
                using (Process p = Process.Start(psi))
                {
                    if (p != null) p.WaitForExit(5000);
                }
            }
            catch { }
        }

        private Task<string> RunCmdCapture(string exe, string args)
        {
            return Task.Run(delegate
            {
                StringBuilder sb = new StringBuilder();
                object sync = new object();
                ProcessStartInfo psi = new ProcessStartInfo
                {
                    FileName = exe,
                    Arguments = args,
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    RedirectStandardOutput = true,
                    RedirectStandardError = true
                };
                using (Process p = new Process { StartInfo = psi })
                {
                    p.OutputDataReceived += delegate(object s, DataReceivedEventArgs e)
                    {
                        if (e.Data != null) lock (sync) sb.AppendLine(e.Data);
                    };
                    p.ErrorDataReceived += delegate(object s, DataReceivedEventArgs e)
                    {
                        if (e.Data != null) lock (sync) sb.AppendLine(e.Data);
                    };
                    p.Start();
                    p.BeginOutputReadLine();
                    p.BeginErrorReadLine();
                    bool exited = p.WaitForExit(12000);
                    if (!exited)
                    {
                        try { p.Kill(); } catch { }
                        lock (sync) sb.AppendLine("(시간 초과: 같은 Wi-Fi 및 IP:포트를 확인하세요)");
                    }
                    else
                    {
                        p.WaitForExit();
                    }
                }
                lock (sync) return sb.ToString().Trim();
            });
        }

        private async Task<string> DiscoverMdnsAdb(string adb)
        {
            string outTxt = await RunCmdCapture(adb, "mdns services");
            if (string.IsNullOrEmpty(outTxt)) return null;
            string[] lines = outTxt.Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries);
            foreach (string line in lines)
            {
                if (line.IndexOf("_adb-tls-connect._tcp", StringComparison.OrdinalIgnoreCase) < 0) continue;
                var m = System.Text.RegularExpressions.Regex.Match(line, @"(\d{1,3}(?:\.\d{1,3}){3}:\d{2,5})");
                if (m.Success) return m.Groups[1].Value;
            }
            return null;
        }

        private async void AutoFindAdb()
        {
            if (!await EnsureScrcpy()) return;
            string adb = FindTool("adb.exe");
            SetToast("🔍 같은 Wi-Fi에서 전자칠판 ADB 포트 찾는 중...", true);
            await Task.Run(delegate { EnsureAdbServer(adb); });
            string found = await DiscoverMdnsAdb(adb);
            if (!string.IsNullOrEmpty(found))
            {
                tbAdbAddr.Text = found;
                try { File.WriteAllText(adbPath, found, Encoding.UTF8); } catch { }
                SetToast("✅ 전자칠판 자동 발견: " + found, true);
            }
            else
            {
                SetToast("⚠ 자동 탐색 실패 (칠판 무선 디버깅이 켜져 있는지 확인하세요)", false);
            }
        }

        private async void PinPort5555()
        {
            string addr = tbAdbAddr != null ? tbAdbAddr.Text.Trim() : "";
            if (string.IsNullOrEmpty(addr))
            {
                SetToast("⚠ 먼저 IP:포트를 입력하거나 [자동 찾기]를 누르세요", false);
                return;
            }
            if (addr.IndexOf(':') < 0) addr = addr + ":5555";
            if (!await EnsureScrcpy()) return;
            string adb = FindTool("adb.exe");
            SetToast("📌 포트를 5555로 고정하는 중...", true);
            await Task.Run(delegate { EnsureAdbServer(adb); });
            await RunCmdCapture(adb, "connect " + addr);
            string outTxt = await RunCmdCapture(adb, "-s " + addr + " tcpip 5555");
            string ipOnly = addr.Split(':')[0];
            string fixedAddr = ipOnly + ":5555";
            await Task.Delay(1200);
            string conn = await RunCmdCapture(adb, "connect " + fixedAddr);
            if (conn.IndexOf("connected", StringComparison.OrdinalIgnoreCase) >= 0 ||
                conn.IndexOf("already", StringComparison.OrdinalIgnoreCase) >= 0)
            {
                tbAdbAddr.Text = fixedAddr;
                try { File.WriteAllText(adbPath, fixedAddr, Encoding.UTF8); } catch { }
                SetToast("✅ 5555 포트 고정 완료 (" + fixedAddr + ")", true);
            }
            else
            {
                SetToast("⚠ 5555 고정 실패: " + (string.IsNullOrEmpty(outTxt) ? conn : outTxt).Replace("\r", " ").Replace("\n", " "), false);
            }
        }

        private async void StartMirror()
        {
            string addr = tbAdbAddr != null ? tbAdbAddr.Text.Trim() : "";
            btnMirrorStart.Enabled = false;
            try
            {
                if (!await EnsureScrcpy()) return;
                string adb = FindTool("adb.exe");
                string scrcpy = FindTool("scrcpy.exe");
                await Task.Run(delegate { EnsureAdbServer(adb); });
                if (string.IsNullOrEmpty(addr))
                {
                    SetToast("🔍 전자칠판 주소 자동 탐색 중...", true);
                    addr = await DiscoverMdnsAdb(adb) ?? "";
                    if (string.IsNullOrEmpty(addr))
                    {
                        SetToast("⚠ 전자칠판 IP:포트(예: 192.168.0.50:5555)를 입력하세요", false);
                        return;
                    }
                    tbAdbAddr.Text = addr;
                }
                if (addr.IndexOf(':') < 0) addr = addr + ":5555";
                try { File.WriteAllText(adbPath, addr, Encoding.UTF8); } catch { }
                SetToast("🔗 전자칠판 ADB 연결 중 (" + addr + ")...", true);
                string res = await RunCmdCapture(adb, "connect " + addr);
                if (res.IndexOf("connected", StringComparison.OrdinalIgnoreCase) < 0 &&
                    res.IndexOf("already", StringComparison.OrdinalIgnoreCase) < 0)
                {
                    SetToast("🔍 기존 포트 연결 안 됨 → 새 포트 자동 탐색 중...", true);
                    string found = await DiscoverMdnsAdb(adb);
                    if (!string.IsNullOrEmpty(found) && found != addr)
                    {
                        addr = found;
                        tbAdbAddr.Text = addr;
                        try { File.WriteAllText(adbPath, addr, Encoding.UTF8); } catch { }
                        res = await RunCmdCapture(adb, "connect " + addr);
                    }
                }
                if (res.IndexOf("connected", StringComparison.OrdinalIgnoreCase) < 0 &&
                    res.IndexOf("already", StringComparison.OrdinalIgnoreCase) < 0)
                {
                    SetToast("⚠ ADB 연결 실패: " + res.Replace("\r", " ").Replace("\n", " "), false);
                    return;
                }
                if (scrcpyProc != null && !scrcpyProc.HasExited)
                {
                    try { scrcpyProc.Kill(); } catch { }
                }
                int maxSize = cbMirrorQual.SelectedIndex == 0 ? 1920 : 1280;
                int maxFps = cbMirrorQual.SelectedIndex == 2 ? 30 : 60;
                ProcessStartInfo psi = new ProcessStartInfo
                {
                    FileName = scrcpy,
                    Arguments = "-s " + addr + " --window-title=\"2-6 전자칠판 실시간 조종\" --max-size=" + maxSize + " --max-fps=" + maxFps + " --video-bit-rate=8M --stay-awake",
                    UseShellExecute = false,
                    CreateNoWindow = true
                };
                scrcpyProc = Process.Start(psi);
                SetToast("🖥 실시간 미러링 시작됨 (" + maxSize + "p · " + maxFps + "fps)", true);
            }
            catch (Exception ex)
            {
                SetToast("⚠ 미러링 오류: " + ex.Message, false);
            }
            finally
            {
                btnMirrorStart.Enabled = true;
            }
        }

        private async void StopMirror()
        {
            if (scrcpyProc != null && !scrcpyProc.HasExited)
            {
                try { scrcpyProc.Kill(); } catch { }
            }
            scrcpyProc = null;
            string adb = FindTool("adb.exe");
            string addr = tbAdbAddr != null ? tbAdbAddr.Text.Trim() : "";
            if (!string.IsNullOrEmpty(adb) && !string.IsNullOrEmpty(addr))
            {
                if (addr.IndexOf(':') < 0) addr = addr + ":5555";
                try { await RunCmdCapture(adb, "disconnect " + addr); } catch { }
            }
            SetToast("🔌 미러링을 종료했습니다", true);
        }

        private async void ShowPairDialog()
        {
            Form dlg = new Form
            {
                Text = "Android 11+ 무선 디버깅 페어링",
                Width = 360,
                Height = 230,
                FormBorderStyle = FormBorderStyle.FixedDialog,
                StartPosition = FormStartPosition.CenterParent,
                BackColor = BgCard,
                ForeColor = TextMain,
                MaximizeBox = false,
                MinimizeBox = false
            };
            Label l1 = new Label { Text = "페어링 IP:포트 (예: 192.168.0.50:37123)", ForeColor = TextMuted, AutoSize = true, Left = 20, Top = 18 };
            TextBox tAddr = MakeInput(20, 40, 304);
            Label l2 = new Label { Text = "6자리 페어링 코드", ForeColor = TextMuted, AutoSize = true, Left = 20, Top = 80 };
            TextBox tCode = MakeInput(20, 102, 304);
            Button bOk = MakeButton("🔗 페어링 실행", AccentIndigo, 304, 34);
            bOk.Left = 20; bOk.Top = 144;
            bool okClicked = false;
            bOk.Click += delegate { okClicked = true; dlg.Close(); };
            dlg.AcceptButton = bOk;
            dlg.Controls.AddRange(new Control[] { l1, tAddr, l2, tCode, bOk });
            dlg.ShowDialog(this);
            if (!okClicked) return;

            string pAddr = tAddr.Text.Trim(), pCode = tCode.Text.Trim();
            if (string.IsNullOrEmpty(pAddr) || string.IsNullOrEmpty(pCode))
            {
                SetToast("⚠ 페어링 IP:포트와 6자리 코드를 모두 입력하세요", false);
                return;
            }
            if (!await EnsureScrcpy())
            {
                MessageBox.Show(lblToast.Text, "scrcpy 준비 실패", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }
            string adb = FindTool("adb.exe");
            SetToast("🔗 무선 페어링 실행 중 (" + pAddr + ")...", true);
            await Task.Run(delegate { EnsureAdbServer(adb); });
            string outTxt = await RunCmdCapture(adb, "pair " + pAddr + " " + pCode);
            bool paired = outTxt.IndexOf("Successfully paired", StringComparison.OrdinalIgnoreCase) >= 0;
            SetToast(paired ? "✅ 무선 페어링 완료!" : "⚠ 무선 페어링 실패", paired);
            string msg = string.IsNullOrEmpty(outTxt) ? "(응답 없음)" : outTxt;
            if (paired)
                msg += "\n\n이제 대시보드 입력칸에 '무선 디버깅' 메인 화면의 IP:포트(페어링 포트와 다른 번호)를 입력하고 [화면 미러링 시작]을 누르세요.";
            MessageBox.Show(msg, "페어링 결과", MessageBoxButtons.OK, paired ? MessageBoxIcon.Information : MessageBoxIcon.Warning);
        }
    }
}
