# pc-app — Windows desktop app (Electron)

MessMate-র Windows ভার্সন — Electron দিয়ে বানানো, ভেতরে একই ওয়েব অ্যাপ বান্ডল করা থাকে।
ইন্টারনেট ছাড়াই চলে; সিঙ্ক চালু থাকলে Google Sheet-এর সাথে মেলে।

## গঠন

```
pc-app/
├─ package.json
├─ main.js              # BrowserWindow, single-instance lock, downloads, shortcuts
├─ build.py             # Electron unpack + rcedit + portable zip + NSIS installer
├─ installer.nsi        # NSIS installer script
├─ rcedit-patch.js      # exe-তে icon + version info বসায়
└─ tools/node_modules/  # rcedit (build dependency, Git-এ নেই)
```

## বিল্ড

```powershell
cd messmate
python pc-app\build.py
```

আউটপুট:

- `dist\MessMate-Setup-2.0.exe` — NSIS installer (প্রতি-ইউজার ইনস্টল, `%LOCALAPPDATA%\Programs\MessMate`)
- `dist\MessMate-PC-2.0.zip` — portable build, unzip করে `MessMate.exe` চালান

প্রয়োজন:

- Windows + Node.js/npm
- Electron-এর ক্যাশ করা zip (`%LOCALAPPDATA%\electron\Cache\...\electron-v*-win32-x64.zip`)
- NSIS (`%LOCALAPPDATA%\electron-builder\Cache\nsis-*\...\makensis.exe`)
- `tools\generated\messmate.ico` (না থাকলে `tools\make-icons.py` নিজে চালাবে)

> প্রথম বিল্ডে `rcedit` npm থেকে ইনস্টল হয়; NSIS-এর LZMA compression-এ installer বানাতে
> কয়েক মিনিট সময় লাগতে পারে।

## অ্যাপের আচরণ

- `file://.../resources/app/web/index.html` লোড হয় — PWA-র মতোই অফলাইন।
- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` — নিরাপদ WebView।
- একসাথে একটাই instance; আবার খুললে আগের উইন্ডো ফোকাস হয়।
- বাইরের লিংক ডিফল্ট ব্রাউজারে যায়; `F5`/`Ctrl+R` reload, `F12` DevTools।
- ডাউনলোড (JSON ব্যাকআপ/CSV) যায় `Downloads\`-এ।
- মেনু বার লুকানো; উইন্ডো শিরোনাম/আইকন MessMate।

## ডেটা

- `%APPDATA%\MessMate` — localStorage/IndexedDB, cache ইত্যাদি।
- Uninstall করলেও এই ফোল্ডার রাখা হয়, তাই আবার ইনস্টল করলে হিসাব ফিরে পাওয়া যায়।
- সম্পূর্ণ মুছতে চাইলে অ্যাপ বন্ধ করে `%APPDATA%\MessMate` ফোল্ডারটা মুছে দিন।

## আপডেট

`package.json` ও `installer.nsi`-র version বদলে আবার `python pc-app\build.py` চালান,
তারপর নতুন `MessMate-Setup-*.exe` GitHub Release-এ দিন। ইনস্টলার আগের ইনস্টলের ওপরেই
বসে, ডেটা অক্ষত থাকে।
