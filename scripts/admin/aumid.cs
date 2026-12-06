// aumid.cs — 窓とショートカットの AppUserModelID を読む・書く (shortcut.mjs が PowerShell の Add-Type で読む)。
// タスクバーは同じ ID の物を 1 つのアイコンにまとめる。Chrome の --app の窓は置き場と URL から作った ID を持つので、
// 開いた窓から ID を読み、デスクトップ・タスクバーのショートカットに同じ ID を書く (オーナー 12-06「下のバーにリンクさせたら…」)。
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;

public static class ExileAumid {
  [StructLayout(LayoutKind.Sequential, Pack = 4)]
  public struct PROPERTYKEY { public Guid fmtid; public uint pid; }

  [StructLayout(LayoutKind.Explicit)]
  public struct PROPVARIANT { [FieldOffset(0)] public ushort vt; [FieldOffset(8)] public IntPtr p; [FieldOffset(16)] public IntPtr pad; }

  [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IPropertyStore {
    [PreserveSig] int GetCount(out uint c);
    [PreserveSig] int GetAt(uint i, out PROPERTYKEY k);
    [PreserveSig] int GetValue(ref PROPERTYKEY k, out PROPVARIANT v);
    [PreserveSig] int SetValue(ref PROPERTYKEY k, ref PROPVARIANT v);
    [PreserveSig] int Commit();
  }

  [DllImport("shell32.dll")] static extern int SHGetPropertyStoreForWindow(IntPtr hwnd, ref Guid riid, [MarshalAs(UnmanagedType.Interface)] out IPropertyStore ps);
  [DllImport("shell32.dll", CharSet = CharSet.Unicode)] static extern int SHGetPropertyStoreFromParsingName(string path, IntPtr bc, int flags, ref Guid riid, [MarshalAs(UnmanagedType.Interface)] out IPropertyStore ps);
  [DllImport("ole32.dll")] static extern int PropVariantClear(ref PROPVARIANT v);
  delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc f, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);

  static Guid IID = new Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99");
  static PROPERTYKEY KEY = new PROPERTYKEY { fmtid = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"), pid = 5 };

  static string Read(IPropertyStore ps) {
    PROPVARIANT v; var k = KEY;
    if (ps.GetValue(ref k, out v) != 0) return null;
    string s = v.vt == 31 ? Marshal.PtrToStringUni(v.p) : null;
    PropVariantClear(ref v);
    return s;
  }

  /// <summary>pids のどれかが持つ、見えていて題のある窓の ID (無ければ null)。close = 読んだ窓を閉じる</summary>
  public static string FromWindowOf(int[] pids, bool close) {
    var want = new HashSet<uint>(); foreach (var p in pids) want.Add((uint)p);
    string found = null;
    EnumWindows((h, l) => {
      if (!IsWindowVisible(h)) return true;
      uint pid; GetWindowThreadProcessId(h, out pid);
      if (!want.Contains(pid)) return true;
      var t = new StringBuilder(256); GetWindowText(h, t, 256);
      if (t.Length == 0) return true;
      IPropertyStore ps;
      if (SHGetPropertyStoreForWindow(h, ref IID, out ps) != 0) return true;
      found = Read(ps); Marshal.ReleaseComObject(ps);
      if (found == null) return true;
      if (close) PostMessage(h, 0x0010, IntPtr.Zero, IntPtr.Zero); // WM_CLOSE
      return false;
    }, IntPtr.Zero);
    return found;
  }

  public static string FromFile(string path) {
    IPropertyStore ps;
    if (SHGetPropertyStoreFromParsingName(path, IntPtr.Zero, 0, ref IID, out ps) != 0) return null;
    try { return Read(ps); } finally { Marshal.ReleaseComObject(ps); }
  }

  public static void ToFile(string path, string id) {
    IPropertyStore ps;
    int hr = SHGetPropertyStoreFromParsingName(path, IntPtr.Zero, 2 /* GPS_READWRITE */, ref IID, out ps);
    if (hr != 0) throw new Exception("ショートカットを開けない 0x" + hr.ToString("X"));
    try {
      var k = KEY;
      var v = new PROPVARIANT { vt = 31, p = Marshal.StringToCoTaskMemUni(id) };
      hr = ps.SetValue(ref k, ref v);
      PropVariantClear(ref v);
      if (hr < 0) throw new Exception("ID を書けない 0x" + hr.ToString("X"));
      hr = ps.Commit();
      if (hr < 0) throw new Exception("保存できない 0x" + hr.ToString("X"));
    } finally { Marshal.ReleaseComObject(ps); }
  }
}
