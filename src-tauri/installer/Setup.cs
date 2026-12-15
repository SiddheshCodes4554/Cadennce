using System;
using System.IO;
using System.Reflection;
using System.Diagnostics;
using System.Collections.Generic;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using Microsoft.Win32;

class Setup {
    const string Key = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\Cadennce";
    const string Runtime = @"Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
    static readonly Assembly Self = Assembly.GetExecutingAssembly();
    static readonly string VersionText = Self.GetName().Version.ToString(3);
#if TEST
    static readonly string Root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString());
    static string Folder(Environment.SpecialFolder f) { return Path.Combine(Root, f.ToString()); }
#else
    static string Folder(Environment.SpecialFolder f) { return Environment.GetFolderPath(f); }
#endif
    static readonly string Home = Path.Combine(Folder(Environment.SpecialFolder.LocalApplicationData), "Programs", "Cadennce");
    static readonly string App = Path.Combine(Home, "cadennce.exe");
    static readonly string Remove = Path.Combine(Home, "Uninstall.exe");
    static readonly string Menu = Path.Combine(Folder(Environment.SpecialFolder.Programs), "Cadennce.lnk");
    static readonly string Desktop = Path.Combine(Folder(Environment.SpecialFolder.DesktopDirectory), "Cadennce.lnk");

    static bool HasRuntime() {
        foreach (string root in new [] { @"HKEY_LOCAL_MACHINE\SOFTWARE\WOW6432Node\", @"HKEY_CURRENT_USER\Software\" }) {
            Version v;
            if (Version.TryParse(Registry.GetValue(root + Runtime, "pv", null) as string, out v) && v.Major > 0) return true;
        }
        return false;
    }

    static void CheckClosed() {
        foreach (Process p in Process.GetProcessesByName("cadennce")) {
            using (p) {
                try {
                    if (String.Equals(p.MainModule.FileName, App, StringComparison.OrdinalIgnoreCase))
                        throw new IOException("Close Cadennce and try again.");
                } catch (System.ComponentModel.Win32Exception) { }
            }
        }
    }

    static void Shortcut(string path, bool create) {
        if (!create && !File.Exists(path)) return;
        dynamic shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell", true));
        dynamic link = shell.CreateShortcut(path);
        if (File.Exists(path) && !String.Equals((string)link.TargetPath, App, StringComparison.OrdinalIgnoreCase)) {
            if (create) throw new IOException("Another shortcut already uses " + path + ". Rename it and try again.");
            return;
        }
        if (!create) { File.Delete(path); return; }
        link.TargetPath = App;
        link.WorkingDirectory = Home;
        link.Description = "Cadennce";
        link.Save();
        if (!File.Exists(path)) throw new IOException("Could not create " + path);
    }

#if !REMOVE
    static void Install(bool desktop) {
        CheckClosed();
        if (File.Exists(App) && new Version(FileVersionInfo.GetVersionInfo(App).FileVersion) > Self.GetName().Version)
            throw new IOException("A newer version of Cadennce is installed. Open it from Start to check for updates.");
        Directory.CreateDirectory(Home);
        var undo = new Stack<Action>();
        string stage = Path.Combine(Home, Guid.NewGuid().ToString());
        Directory.CreateDirectory(stage);
        try {
            foreach (string path in new [] { App, Remove }) {
                string file = Path.GetFileName(path);
                string next = Path.Combine(stage, file);
                string backup = next + ".old";
                using (Stream input = Self.GetManifestResourceStream(file))
                using (var output = File.Create(next)) input.CopyTo(output);
                if (File.Exists(path)) {
                    File.Replace(next, path, backup);
                    undo.Push(() => File.Replace(backup, path, null));
                } else {
                    File.Move(next, path);
                    undo.Push(() => File.Delete(path));
                }
            }
            foreach (string link in desktop ? new [] { Menu, Desktop } : new [] { Menu }) {
                bool existed = File.Exists(link);
                Shortcut(link, true);
                if (!existed) undo.Push(() => Shortcut(link, false));
            }
#if !TEST
            using (var key = Registry.CurrentUser.CreateSubKey(Key)) {
                key.SetValue("DisplayName", "Cadennce");
                key.SetValue("DisplayVersion", VersionText);
                key.SetValue("Publisher", "Cadennce Contributors");
                key.SetValue("InstallLocation", Home);
                key.SetValue("DisplayIcon", App);
                key.SetValue("UninstallString", "\"" + Remove + "\"");
                key.SetValue("NoModify", 1);
                key.SetValue("NoRepair", 1);
                key.SetValue("EstimatedSize", (int)((new FileInfo(App).Length + new FileInfo(Remove).Length) / 1024));
            }
#endif
        } catch {
            while (undo.Count > 0) undo.Pop()();
            throw;
        }
        foreach (string file in new [] { "cadennce.exe.old", "Uninstall.exe.old" }) File.Delete(Path.Combine(stage,file));
        Directory.Delete(stage);
    }
#endif

    static void Uninstall() {
        CheckClosed();
        Shortcut(Menu, false);
        Shortcut(Desktop, false);
        File.Delete(App);
#if TEST
        File.Delete(Remove);
#else
        // Windows permits renaming a running executable on the same volume.
        if (File.Exists(Remove)) {
            string temp = Directory.CreateDirectory(Path.Combine(Folder(Environment.SpecialFolder.LocalApplicationData), "Temp")).FullName;
            File.Move(Remove, Path.Combine(temp, "Cadennce-" + Guid.NewGuid() + ".tmp"));
        }
        Registry.CurrentUser.DeleteSubKey(Key, false);
#endif
        if (Directory.Exists(Home) && Directory.GetFileSystemEntries(Home).Length == 0) Directory.Delete(Home);
    }

    [STAThread]
    static int Main() {
        using (var guard = new System.Threading.Mutex(false, @"Local\Cadennce.Setup")) {
            if (!guard.WaitOne(0)) return 1;
            try { return Run(); }
            catch (Exception ex) {
#if TEST
                Console.Error.WriteLine(ex);
#else
                MessageBox.Show(ex.Message, "Cadennce Setup", MessageBoxButton.OK, MessageBoxImage.Error);
#endif
                return 1;
            } finally { guard.ReleaseMutex(); }
        }
    }

    static int Run() {
        Window w;
        using (var stream = Self.GetManifestResourceStream("Setup.xaml"))
            w = (Window)System.Windows.Markup.XamlReader.Load(stream);
        var vinyl = (Canvas)w.FindName("Vinyl");
        for (int r=74; r<202; r+=4) {
            var e = new System.Windows.Shapes.Ellipse { Width=r*2, Height=r*2, Stroke=Brushes.White, Opacity=.12 };
            Canvas.SetLeft(e,205-r); Canvas.SetTop(e,205-r); vinyl.Children.Add(e);
        }
        var action = (Button)w.FindName("Action");
        var cancel = (Button)w.FindName("Cancel");
        var desktop = (CheckBox)w.FindName("Desktop");
        var heading = (TextBlock)w.FindName("Heading");
        var body = (TextBlock)w.FindName("Body");
        var folder = (Border)w.FindName("Folder");
        var bar = (ProgressBar)w.FindName("Progress");
        ((TextBlock)w.FindName("Version")).Text = "WINDOWS  /  " + VersionText;
        ((TextBlock)w.FindName("Location")).Text = Home;
#if TEST
        var location = (TextBlock)w.FindName("Location");
        var panel = (Grid)w.Content;
        w.Content = null;
        panel.Resources = w.Resources;
        panel.Background = w.Background;
        panel.SetValue(TextBlock.ForegroundProperty,w.Foreground);
        panel.SetValue(TextBlock.FontFamilyProperty,w.FontFamily);
        panel.SetValue(TextBlock.FontSizeProperty,w.FontSize);

        location.Text = @"C:\Users\Alex\AppData\Local\Programs\Cadennce";
        panel.Measure(new Size(748,450)); panel.Arrange(new Rect(0,0,748,450)); panel.UpdateLayout();
        var image = new RenderTargetBitmap(748,450,96,96,PixelFormats.Pbgra32);
        image.Render(panel);
        var encoder = new PngBitmapEncoder();
        encoder.Frames.Add(BitmapFrame.Create(image));
        using (var output = File.Create(Path.Combine(Path.GetDirectoryName(Self.Location), "preview.png"))) encoder.Save(output);
        Directory.CreateDirectory(Path.GetDirectoryName(Menu));
        Directory.CreateDirectory(Path.GetDirectoryName(Desktop));
        Install(false);
        if (File.Exists(Desktop) || !File.Exists(Menu)) throw new Exception("Shortcut options failed");
        Install(true);
        if (!File.Exists(Desktop) || !File.Exists(Remove) || !File.Exists(App)) throw new Exception("Repair failed");
        dynamic shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell", true));
        foreach (var shortcut in new [] { Desktop, Menu }) {
            if (!String.Equals((string)shell.CreateShortcut(shortcut).TargetPath, App, StringComparison.OrdinalIgnoreCase))
                throw new Exception("Incorrect shortcut target");
        }
        Console.WriteLine("Installed and repaired " + App);
        Uninstall();
        if (Directory.Exists(Home) || File.Exists(Menu) || File.Exists(Desktop)) throw new Exception("Removal failed");
        Console.WriteLine("Uninstall passed");
        return 0;
#else
        bool done=false, busy=false;
        w.Closing += (s,e) => e.Cancel=busy;
        cancel.Click += (s,e) => w.Close();
#if REMOVE
        w.Title="Remove Cadennce";
        if (File.Exists(App)) ((TextBlock)w.FindName("Version")).Text = "WINDOWS  /  " + FileVersionInfo.GetVersionInfo(App).ProductVersion;
        heading.Text="Remove Cadennce?";
        body.Text="The app and its shortcuts will be removed. Your settings and lyrics cache will stay on this PC.";
        desktop.Visibility=Visibility.Collapsed;
        action.Content="Uninstall";
        action.IsDefault=false;
#else
        if (File.Exists(App)) {
            var installed = new Version(FileVersionInfo.GetVersionInfo(App).FileVersion);
            bool upgrading = installed < new Version(VersionText);
            heading.Text=upgrading ? "Update Cadennce" : "Reinstall Cadennce";
            if (upgrading) action.Content="Update to " + VersionText;
            body.Text="Close Cadennce before continuing. Your settings and lyrics cache will stay in place.";
            desktop.IsChecked=File.Exists(Desktop);
        }
#endif
        action.Click += async (s,e) => {
            try {
                if (done) {
#if !REMOVE
                    Process.Start(new ProcessStartInfo(App) { WorkingDirectory=Home });
#endif
                    w.Close();
                    return;
                }
#if !REMOVE
                if (!HasRuntime()) {
                    body.Text="Install Microsoft Edge WebView2 from Microsoft, then return here and try again.";
                    Process.Start("https://developer.microsoft.com/microsoft-edge/webview2/#download");
                    return;
                }
#endif
                busy=true;
                action.IsEnabled=cancel.IsEnabled=false;
                bool shortcut=desktop.IsChecked==true;
                folder.Visibility=desktop.Visibility=Visibility.Collapsed;
                bar.Visibility=Visibility.Visible;
#if REMOVE
                heading.Text="Removing Cadennce";
                await System.Threading.Tasks.Task.Run((Action)Uninstall);
                heading.Text="Cadennce removed";
                body.Text="Your preferences are saved for next time.";
                action.Content="Close";
                cancel.Visibility=Visibility.Collapsed;
#else
                heading.Text="Installing Cadennce";
                await System.Threading.Tasks.Task.Run(() => Install(shortcut));
                heading.Text="Ready to listen";
                body.Text="Find Cadennce in Start. Check for updates anytime in Settings under Playback & lyrics.";
                action.Content="Open Cadennce";
                cancel.Content="Close";
#endif
                done=true;
            } catch (Exception ex) {
                heading.Text=done ? "Could not open Cadennce" : "Setup paused";
                body.Text=ex.Message;
                action.Content="Try again";
            } finally {
                busy=false;
                action.IsEnabled=cancel.IsEnabled=true;
                bar.Visibility=Visibility.Collapsed;
            }
        };
        w.ShowDialog();
        return done ? 0 : 1;
#endif
    }
}
