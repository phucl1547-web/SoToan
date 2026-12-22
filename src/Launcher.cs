using System;
using System.IO;
using System.Diagnostics;
using System.Windows.Forms;
class Launcher {
    [STAThread]
    static void Main(){
        string file=Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "app","index.html");
        if(!File.Exists(file)){
            MessageBox.Show("Hãy đặt SoToan.exe cạnh thư mục app và mở lại.","Sổ Toán");
            return;
        }
        string[] roots={ Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),
            Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData)};
        try {
            foreach(string root in roots) {
                string edge=Path.Combine(root,@"Microsoft\Edge\Application\msedge.exe");
                if (!File.Exists(edge)) continue;
                string profile=Path.Combine(roots[2],"SoToan","DuLieu");
                string options="--app=\""+new Uri(file).AbsoluteUri+"\" --user-data-dir=\""+profile+"\" --no-first-run --start-maximized";
                Process.Start(new ProcessStartInfo(edge, options) { UseShellExecute=false });
                return;
            }
            MessageBox.Show("Không tìm thấy Microsoft Edge. Có thể dùng trình duyệt Chromium để mở app\\index.html. Sổ lưu riêng theo hồ sơ trình duyệt.","Sổ Toán");
        } catch (Exception e) { MessageBox.Show("Không thể mở ứng dụng. "+e.Message,"Sổ Toán"); }
    }
}
