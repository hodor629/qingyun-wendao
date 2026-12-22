using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace QingyunLauncher
{
    public class FileEntry
    {
        public string Path { get; set; }
        public long Size { get; set; }
        public string Sha256 { get; set; }
    }

    public class Manifest
    {
        public string Game { get; set; }
        public string Version { get; set; }
        public string MinLauncherVersion { get; set; }
        public string Changelog { get; set; }
        public long TotalSize { get; set; }
        public List<FileEntry> Files { get; set; }
        public Manifest() { Files = new List<FileEntry>(); }
    }

    public class LocalVersion
    {
        public string Version { get; set; }
        public string LastUpdated { get; set; }
        public LocalVersion() { Version = "0.0.0"; LastUpdated = ""; }
    }

    public class Config
    {
        public string UpdateUrl { get; set; }
        public string GameExe { get; set; }
        public Config() { UpdateUrl = "https://qingyun-wendao.673424645.workers.dev/release"; GameExe = "Qingyun.exe"; }
    }

    // 轻量 JSON 解析辅助类（不依赖任何第三方第三方库，兼容 .NET 4.0）
    public static class MiniJson
    {
        public static Config ParseConfig(string json)
        {
            var cfg = new Config();
            if (string.IsNullOrEmpty(json)) return cfg;
            var u = ExtractString(json, "UpdateUrl");
            if (!string.IsNullOrEmpty(u)) cfg.UpdateUrl = u;
            var e = ExtractString(json, "GameExe");
            if (!string.IsNullOrEmpty(e)) cfg.GameExe = e;
            return cfg;
        }

        public static LocalVersion ParseLocalVersion(string json)
        {
            var lv = new LocalVersion();
            if (string.IsNullOrEmpty(json)) return lv;
            var v = ExtractString(json, "version");
            if (!string.IsNullOrEmpty(v)) lv.Version = v;
            var lu = ExtractString(json, "last_updated");
            if (!string.IsNullOrEmpty(lu)) lv.LastUpdated = lu;
            return lv;
        }

        public static Manifest ParseManifest(string json)
        {
            var m = new Manifest();
            m.Game = ExtractString(json, "game");
            m.Version = ExtractString(json, "version");
            m.Changelog = ExtractString(json, "changelog");
            m.TotalSize = ExtractLong(json, "total_size");

            // 解析 files 数组
            int idxFiles = json.IndexOf("\"files\"");
            if (idxFiles >= 0)
            {
                int arrStart = json.IndexOf('[', idxFiles);
                int arrEnd = json.IndexOf(']', arrStart);
                if (arrStart >= 0 && arrEnd > arrStart)
                {
                    string arrContent = json.Substring(arrStart + 1, arrEnd - arrStart - 1);
                    string[] items = arrContent.Split(new string[] { "}," }, StringSplitOptions.RemoveEmptyEntries);
                    foreach (var rawItem in items)
                    {
                        var fe = new FileEntry();
                        fe.Path = ExtractString(rawItem, "path");
                        fe.Size = ExtractLong(rawItem, "size");
                        fe.Sha256 = ExtractString(rawItem, "sha256");
                        if (!string.IsNullOrEmpty(fe.Path))
                        {
                            m.Files.Add(fe);
                        }
                    }
                }
            }
            return m;
        }

        private static string ExtractString(string src, string key)
        {
            string target = "\"" + key + "\"";
            int idx = src.IndexOf(target, StringComparison.OrdinalIgnoreCase);
            if (idx < 0) return "";
            int colon = src.IndexOf(':', idx + target.Length);
            if (colon < 0) return "";
            int q1 = src.IndexOf('\"', colon + 1);
            if (q1 < 0) return "";
            int q2 = src.IndexOf('\"', q1 + 1);
            if (q2 < 0) return "";
            return src.Substring(q1 + 1, q2 - q1 - 1).Replace("\\/", "/").Replace("\\n", "\r\n").Replace("\\\\", "\\");
        }

        private static long ExtractLong(string src, string key)
        {
            string target = "\"" + key + "\"";
            int idx = src.IndexOf(target, StringComparison.OrdinalIgnoreCase);
            if (idx < 0) return 0;
            int colon = src.IndexOf(':', idx + target.Length);
            if (colon < 0) return 0;
            int end = src.IndexOfAny(new char[] { ',', '}', '\r', '\n' }, colon + 1);
            if (end < 0) end = src.Length;
            string numStr = src.Substring(colon + 1, end - colon - 1).Trim();
            long val;
            if (long.TryParse(numStr, out val)) return val;
            return 0;
        }
    }

    public class LauncherCore
    {
        public string AppDir { get; private set; }
        public Config Configuration { get; private set; }
        public LocalVersion CurrentVersion { get; private set; }
        public Manifest RemoteManifest { get; private set; }

        public event Action<string> OnStatusChanged;
        public event Action<int, string> OnProgressChanged;

        public LauncherCore(string baseDir = null)
        {
            AppDir = baseDir ?? AppDomain.CurrentDomain.BaseDirectory;
            LoadConfig();
            LoadLocalVersion();
        }

        private void LoadConfig()
        {
            string cfgFile = Path.Combine(AppDir, "launcher_config.json");
            if (File.Exists(cfgFile))
            {
                try
                {
                    Configuration = MiniJson.ParseConfig(File.ReadAllText(cfgFile, Encoding.UTF8));
                }
                catch
                {
                    Configuration = new Config();
                }
            }
            else
            {
                Configuration = new Config();
            }

            // 环境变量重写支持（方便测试与自动化部署）
            string envUrl = Environment.GetEnvironmentVariable("QINGYUN_UPDATE_URL");
            if (!string.IsNullOrEmpty(envUrl))
            {
                Configuration.UpdateUrl = envUrl.TrimEnd('/');
            }
        }

        private void LoadLocalVersion()
        {
            string vFile = Path.Combine(AppDir, "version.json");
            if (File.Exists(vFile))
            {
                try
                {
                    CurrentVersion = MiniJson.ParseLocalVersion(File.ReadAllText(vFile, Encoding.UTF8));
                }
                catch
                {
                    CurrentVersion = new LocalVersion();
                }
            }
            else
            {
                CurrentVersion = new LocalVersion();
            }
        }

        public bool CheckForUpdates(out string error)
        {
            error = "";
            if (OnStatusChanged != null) OnStatusChanged("正在连接更新服务器，检查最新版本...");
            try
            {
                string manifestUrl = Configuration.UpdateUrl.TrimEnd('/') + "/manifest.json";
                using (var client = new WebClient())
                {
                    client.Encoding = Encoding.UTF8;
                    client.Headers.Add("User-Agent", "QingyunLauncher/0.2.0");
                    string json = client.DownloadString(manifestUrl);
                    RemoteManifest = MiniJson.ParseManifest(json);
                }

                if (string.IsNullOrEmpty(RemoteManifest.Version))
                {
                    error = "无法解析远端更新清单内容";
                    return false;
                }
                return true;
            }
            catch (Exception ex)
            {
                error = ex.Message;
                return false;
            }
        }

        public List<FileEntry> GetFilesToUpdate()
        {
            var needUpdate = new List<FileEntry>();
            if (RemoteManifest == null) return needUpdate;

            foreach (var fe in RemoteManifest.Files)
            {
                string localFile = Path.Combine(AppDir, fe.Path.Replace('/', Path.DirectorySeparatorChar));
                if (!File.Exists(localFile))
                {
                    needUpdate.Add(fe);
                    continue;
                }

                var fi = new FileInfo(localFile);
                if (fi.Length != fe.Size)
                {
                    needUpdate.Add(fe);
                    continue;
                }

                string localSha = ComputeFileSha256(localFile);
                if (!string.Equals(localSha, fe.Sha256, StringComparison.OrdinalIgnoreCase))
                {
                    needUpdate.Add(fe);
                }
            }
            return needUpdate;
        }

        public bool PerformUpdate(List<FileEntry> files, out string error)
        {
            error = "";
            string backupDir = Path.Combine(AppDir, "backup");
            var backedUpFiles = new List<Tuple<string, string>>();
            var downloadedFiles = new List<Tuple<string, string>>();

            try
            {
                if (!Directory.Exists(backupDir))
                {
                    Directory.CreateDirectory(backupDir);
                }

                int totalCount = files.Count;
                int current = 0;

                // 阶段 1：下载到 .tmp 临时文件并校验哈希
                foreach (var fe in files)
                {
                    current++;
                    int percent = (int)((current - 1) * 100.0 / totalCount);
                    if (OnProgressChanged != null) OnProgressChanged(percent, string.Format("下载中 ({0}/{1}): {2}", current, totalCount, fe.Path));

                    string remoteUrl = Configuration.UpdateUrl.TrimEnd('/') + "/" + fe.Path;
                    string destPath = Path.Combine(AppDir, fe.Path.Replace('/', Path.DirectorySeparatorChar));
                    string destDir = Path.GetDirectoryName(destPath);
                    if (!Directory.Exists(destDir)) Directory.CreateDirectory(destDir);

                    string tmpFile = destPath + ".tmp";
                    using (var client = new WebClient())
                    {
                        client.Headers.Add("User-Agent", "QingyunLauncher/0.2.0");
                        client.DownloadFile(remoteUrl, tmpFile);
                    }

                    // 完整性校验
                    string downloadedSha = ComputeFileSha256(tmpFile);
                    if (!string.Equals(downloadedSha, fe.Sha256, StringComparison.OrdinalIgnoreCase))
                    {
                        File.Delete(tmpFile);
                        throw new InvalidOperationException(string.Format("文件哈希校验失败: {0} (期望 {1}, 实际 {2})", fe.Path, fe.Sha256, downloadedSha));
                    }

                    downloadedFiles.Add(Tuple.Create(tmpFile, destPath));
                }

                if (OnProgressChanged != null) OnProgressChanged(90, "校验通过，正在应用更新并备份旧版本...");

                // 阶段 2：备份原文件并原子替换
                foreach (var pair in downloadedFiles)
                {
                    string tmpFile = pair.Item1;
                    string destPath = pair.Item2;

                    if (File.Exists(destPath))
                    {
                        string relPath = destPath.Substring(AppDir.Length).TrimStart(Path.DirectorySeparatorChar);
                        string bkpPath = Path.Combine(backupDir, relPath);
                        string bkpDir = Path.GetDirectoryName(bkpPath);
                        if (!Directory.Exists(bkpDir)) Directory.CreateDirectory(bkpDir);

                        if (File.Exists(bkpPath)) File.Delete(bkpPath);
                        File.Copy(destPath, bkpPath, true);
                        backedUpFiles.Add(Tuple.Create(destPath, bkpPath));

                        File.Delete(destPath);
                    }

                    File.Move(tmpFile, destPath);
                }

                // 阶段 3：更新本地版本记录
                string vJson = string.Format("{{\n  \"version\": \"{0}\",\n  \"last_updated\": \"{1:yyyy-MM-dd HH:mm:ss}\"\n}}",
                    RemoteManifest.Version, DateTime.Now);
                File.WriteAllText(Path.Combine(AppDir, "version.json"), vJson, new UTF8Encoding(false));
                CurrentVersion.Version = RemoteManifest.Version;

                if (OnProgressChanged != null) OnProgressChanged(100, "更新完成！");
                if (OnStatusChanged != null) OnStatusChanged(string.Format("已就绪 · 当前版本: V{0}", RemoteManifest.Version));
                return true;
            }
            catch (Exception ex)
            {
                error = ex.Message;
                if (OnStatusChanged != null) OnStatusChanged("更新发生异常，正在回滚历史文件...");

                // 回滚
                foreach (var pair in backedUpFiles)
                {
                    try
                    {
                        string original = pair.Item1;
                        string backed = pair.Item2;
                        if (File.Exists(backed))
                        {
                            if (File.Exists(original)) File.Delete(original);
                            File.Move(backed, original);
                        }
                    }
                    catch { }
                }

                // 清理多余的 tmp 文件
                foreach (var pair in downloadedFiles)
                {
                    try { if (File.Exists(pair.Item1)) File.Delete(pair.Item1); } catch { }
                }

                return false;
            }
        }

        public bool CanLaunchGame()
        {
            string exe = Path.Combine(AppDir, Configuration.GameExe);
            return File.Exists(exe);
        }

        public void LaunchGame()
        {
            string exe = Path.Combine(AppDir, Configuration.GameExe);
            if (File.Exists(exe))
            {
                var psi = new ProcessStartInfo
                {
                    FileName = exe,
                    WorkingDirectory = AppDir,
                    UseShellExecute = true
                };
                Process.Start(psi);
            }
            else
            {
                throw new FileNotFoundException("未找到主游戏可执行文件: " + exe);
            }
        }

        public static string ComputeFileSha256(string path)
        {
            using (var sha = SHA256.Create())
            using (var stream = File.OpenRead(path))
            {
                byte[] hash = sha.ComputeHash(stream);
                var sb = new StringBuilder();
                for (int i = 0; i < hash.Length; i++)
                {
                    sb.Append(hash[i].ToString("x2"));
                }
                return sb.ToString();
            }
        }
    }

    public class MainForm : Form
    {
        private LauncherCore core;
        private Label lblTitle;
        private Label lblVersion;
        private Label lblChangelog;
        private Label lblStatus;
        private ProgressBar prgBar;
        private Button btnAction;
        private Button btnOffline;

        private List<FileEntry> pendingUpdates;

        public MainForm(LauncherCore coreInstance)
        {
            this.core = coreInstance;
            InitializeUi();
        }

        private void InitializeUi()
        {
            this.Text = "青云问道 · 客户端启动器";
            this.Size = new Size(620, 420);
            this.StartPosition = FormStartPosition.CenterScreen;
            this.FormBorderStyle = FormBorderStyle.FixedSingle;
            this.MaximizeBox = false;
            this.BackColor = Color.FromArgb(16, 41, 43); // #10292B 国风墨绿
            this.ForeColor = Color.FromArgb(248, 230, 180); // #F8E6B4 金黄米白

            lblTitle = new Label
            {
                Text = "青云问道",
                Font = new Font("SimSun", 24, FontStyle.Bold),
                ForeColor = Color.FromArgb(232, 207, 142),
                Location = new Point(30, 25),
                AutoSize = true
            };

            lblVersion = new Label
            {
                Text = "本地版本: V" + core.CurrentVersion.Version,
                Font = new Font("SimSun", 10),
                ForeColor = Color.FromArgb(180, 200, 190),
                Location = new Point(35, 75),
                AutoSize = true
            };

            var grpLog = new GroupBox
            {
                Text = "最新仙途纪事 / 更新说明",
                Font = new Font("SimSun", 10),
                ForeColor = Color.FromArgb(210, 190, 150),
                Location = new Point(30, 105),
                Size = new Size(545, 170)
            };

            lblChangelog = new Label
            {
                Text = "正在连接仙途...",
                Font = new Font("SimSun", 9.5f),
                ForeColor = Color.FromArgb(240, 235, 220),
                Location = new Point(15, 25),
                Size = new Size(515, 130),
                AutoEllipsis = true
            };
            grpLog.Controls.Add(lblChangelog);

            lblStatus = new Label
            {
                Text = "准备就绪",
                Font = new Font("SimSun", 9.5f),
                ForeColor = Color.FromArgb(200, 215, 210),
                Location = new Point(30, 290),
                Size = new Size(545, 20)
            };

            prgBar = new ProgressBar
            {
                Location = new Point(30, 315),
                Size = new Size(545, 18),
                Style = ProgressBarStyle.Continuous,
                Value = 0
            };

            btnAction = new Button
            {
                Text = "检查更新",
                Font = new Font("SimSun", 11, FontStyle.Bold),
                BackColor = Color.FromArgb(23, 54, 50),
                ForeColor = Color.FromArgb(248, 230, 180),
                FlatStyle = FlatStyle.Flat,
                Location = new Point(445, 345),
                Size = new Size(130, 32),
                Cursor = Cursors.Hand
            };
            btnAction.FlatAppearance.BorderColor = Color.FromArgb(181, 158, 101);
            btnAction.Click += BtnAction_Click;

            btnOffline = new Button
            {
                Text = "离线进入",
                Font = new Font("SimSun", 10),
                BackColor = Color.FromArgb(16, 41, 43),
                ForeColor = Color.FromArgb(180, 170, 150),
                FlatStyle = FlatStyle.Flat,
                Location = new Point(335, 345),
                Size = new Size(100, 32),
                Visible = false,
                Cursor = Cursors.Hand
            };
            btnOffline.FlatAppearance.BorderColor = Color.FromArgb(100, 100, 100);
            btnOffline.Click += (s, e) => LaunchGameSafe();

            this.Controls.Add(lblTitle);
            this.Controls.Add(lblVersion);
            this.Controls.Add(grpLog);
            this.Controls.Add(lblStatus);
            this.Controls.Add(prgBar);
            this.Controls.Add(btnAction);
            this.Controls.Add(btnOffline);

            core.OnStatusChanged += text =>
            {
                if (this.InvokeRequired) this.Invoke(new Action(() => lblStatus.Text = text));
                else lblStatus.Text = text;
            };

            core.OnProgressChanged += (val, desc) =>
            {
                if (this.InvokeRequired)
                {
                    this.Invoke(new Action(() =>
                    {
                        prgBar.Value = Math.Min(100, Math.Max(0, val));
                        lblStatus.Text = desc;
                    }));
                }
                else
                {
                    prgBar.Value = Math.Min(100, Math.Max(0, val));
                    lblStatus.Text = desc;
                }
            };

            this.Shown += (s, e) => StartUpdateCheckBackground();
        }

        private void StartUpdateCheckBackground()
        {
            var bg = new BackgroundWorker();
            bg.DoWork += (s, e) =>
            {
                string err;
                bool ok = core.CheckForUpdates(out err);
                e.Result = new Tuple<bool, string>(ok, err);
            };
            bg.RunWorkerCompleted += (s, e) =>
            {
                btnAction.Enabled = true;
                var res = (Tuple<bool, string>)e.Result;
                if (!res.Item1)
                {
                    lblStatus.Text = "无法连接更新服务 (" + res.Item2 + ")";
                    lblChangelog.Text = "当前处于离线状态。已为您准备离线启动选项。";
                    if (core.CanLaunchGame())
                    {
                        btnAction.Text = "进入游戏";
                    }
                    else
                    {
                        btnAction.Text = "重试检查";
                    }
                    return;
                }

                lblChangelog.Text = "【最新版本 V" + core.RemoteManifest.Version + "】\r\n" + core.RemoteManifest.Changelog;
                pendingUpdates = core.GetFilesToUpdate();

                if (pendingUpdates.Count == 0)
                {
                    lblStatus.Text = core.CanLaunchGame() ? ("当前已是最新版本 V" + core.RemoteManifest.Version + "，可直接开始游戏。") : ("已同步至最新版本 V" + core.RemoteManifest.Version + "（将启动器放至游戏目录即可启动）");
                    prgBar.Value = 100;
                    btnAction.Text = "进入游戏";
                }
                else
                {
                    long totalBytes = 0;
                    foreach (var f in pendingUpdates) totalBytes += f.Size;
                    lblStatus.Text = string.Format("发现新版本 V{0}，需更新 {1} 个文件 (共 {2:N0} KB)",
                        core.RemoteManifest.Version, pendingUpdates.Count, totalBytes / 1024);
                    btnAction.Text = "立即更新";
                    if (core.CanLaunchGame())
                    {
                        btnOffline.Visible = true;
                    }
                }
            };
            bg.RunWorkerAsync();
        }

        private void BtnAction_Click(object sender, EventArgs e)
        {
            if (btnAction.Text == "进入游戏")
            {
                LaunchGameSafe();
                return;
            }

            if (btnAction.Text == "重试检查" || btnAction.Text == "检查更新")
            {
                btnAction.Enabled = false;
                lblStatus.Text = "正在重新连接更新服务器...";
                StartUpdateCheckBackground();
                return;
            }

            if (btnAction.Text == "立即更新" || btnAction.Text == "重试更新")
            {
                btnAction.Enabled = false;
                btnOffline.Enabled = false;

                var bg = new BackgroundWorker();
                bg.DoWork += (s, ev) =>
                {
                    string err;
                    bool ok = core.PerformUpdate(pendingUpdates, out err);
                    ev.Result = new Tuple<bool, string>(ok, err);
                };
                bg.RunWorkerCompleted += (s, ev) =>
                {
                    btnAction.Enabled = true;
                    btnOffline.Enabled = true;
                    var res = (Tuple<bool, string>)ev.Result;
                    if (res.Item1)
                    {
                        lblVersion.Text = "本地版本: V" + core.CurrentVersion.Version;
                        btnAction.Text = "进入游戏";
                        btnOffline.Visible = false;
                    }
                    else
                    {
                        MessageBox.Show("更新失败: " + res.Item2 + "\r\n已自动保留/恢复原有版本。", "更新提示", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                        btnAction.Text = "重试更新";
                        if (core.CanLaunchGame())
                        {
                            btnOffline.Visible = true;
                        }
                    }
                };
                bg.RunWorkerAsync();
            }
        }

        private void LaunchGameSafe()
        {
            try
            {
                core.LaunchGame();
                Application.Exit();
            }
            catch (Exception ex)
            {
                MessageBox.Show("启动游戏失败: " + ex.Message, "错误", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }
    }

    class Program
    {
        [STAThread]
        static int Main(string[] args)
        {
            // 启用现代 TLS 1.2 / TLS 1.1 协议，防止请求 GitHub/HTTPS 报未能创建 SSL/TLS 安全通道
            try
            {
                // 3072 = Tls12, 768 = Tls11
                ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072 | (SecurityProtocolType)768 | SecurityProtocolType.Tls;
            }
            catch { }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            // 命令行无头模式（专用于 CI/CD 与自动化验收测试）
            if (args.Length > 0)
            {
                return RunHeadless(args);
            }

            var core = new LauncherCore();
            Application.Run(new MainForm(core));
            return 0;
        }

        private static int RunHeadless(string[] args)
        {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            for (int i = 0; i < args.Length; i++)
            {
                if (args[i] == "--dir" && i + 1 < args.Length)
                {
                    baseDir = args[i + 1];
                }
            }

            var core = new LauncherCore(baseDir);
            core.OnStatusChanged += s => Console.WriteLine("[Status] " + s);
            core.OnProgressChanged += (p, s) => Console.WriteLine(string.Format("[Progress {0}%] {1}", p, s));

            if (Array.Exists(args, a => a == "--check-only"))
            {
                string err;
                if (!core.CheckForUpdates(out err))
                {
                    Console.Error.WriteLine("[Error] 检查失败: " + err);
                    return 1;
                }
                var list = core.GetFilesToUpdate();
                Console.WriteLine(string.Format("[Result] 最新版本={0}, 需要更新的文件数={1}", core.RemoteManifest.Version, list.Count));
                return 0;
            }

            if (Array.Exists(args, a => a == "--update-and-exit"))
            {
                string err;
                if (!core.CheckForUpdates(out err))
                {
                    Console.Error.WriteLine("[Error] 检查失败: " + err);
                    return 1;
                }
                var list = core.GetFilesToUpdate();
                if (list.Count == 0)
                {
                    Console.WriteLine("[Result] 已是最新版本");
                    return 0;
                }
                if (!core.PerformUpdate(list, out err))
                {
                    Console.Error.WriteLine("[Error] 更新执行失败: " + err);
                    return 2;
                }
                Console.WriteLine("[Result] 更新成功，当前版本: " + core.CurrentVersion.Version);
                return 0;
            }

            Console.WriteLine("未知命令行参数");
            return 0;
        }
    }
}
