# MessMate — মেসের হিসাব

<p align="center">
  <img src="assets/icon-192.png" width="96" height="96" alt="MessMate logo" />
</p>

মেসের মিল, বাজার, ডিপোজিট আর খরচের হিসাব এক জায়গায় — ফোনে, কম্পিউটারে আর ব্রাউজারে।
অফলাইনেও চলে; চাইলে একই Google Sheet দিয়ে ফোন ও PC-র হিসাব সিঙ্ক থাকে।

**A simple, offline-first mess accounting app for phone, desktop and web.**
Bangla + English UI, ৳ currency, optional manager mode, and two-way Google Sheets sync.

[![Pages](https://github.com/bhl69-bn/messmate/actions/workflows/pages.yml/badge.svg)](https://github.com/bhl69-bn/messmate/actions/workflows/pages.yml)
[![Release](https://img.shields.io/github/v/release/bhl69-bn/messmate)](https://github.com/bhl69-bn/messmate/releases/latest)

## ডাউনলোড / Download

| কী | লিংক |
|---|---|
| 🌐 ওয়েব অ্যাপ (PWA) | https://bhl69-bn.github.io/messmate/ |
| 📱 Android APK | [MessMate-2.0.apk](https://github.com/bhl69-bn/messmate/releases/latest/download/MessMate-2.0.apk) |
| 💻 Windows installer | [MessMate-Setup-2.0.exe](https://github.com/bhl69-bn/messmate/releases/latest/download/MessMate-Setup-2.0.exe) |
| 🗂 সব release | https://github.com/bhl69-bn/messmate/releases |

> PC-তে ইনস্টল ছাড়া চাইলে repo-র `dist/MessMate-PC-2.0.zip` portable বিল্ডও ব্যবহার করা যায়
> (এটা Git-এ commit করা নেই, লোকাল বিল্ড)।

## ফিচার

- **মিল:** সকাল / দুপুর / রাত + গেস্ট মিল, প্রতিদিনের এন্ট্রি
- **টাকা:** ডিপোজিট, বাজার/মেস খরচ, অন্যান্য খরচ — ক্যাটাগরি সহ
- **হিসাব:** মিল রেট, মিল খরচ, ব্যালেন্স, দৈনিক/মাসিক ব্রেকডাউন, চার্ট
- **মেম্বার:** মেম্বার যোগ/এডিট, ম্যানেজার মোডে সবার হিসাব
- **অফলাইন:** সব ডেটা ডিভাইসেই থাকে, ইন্টারনেট ছাড়া পুরো অ্যাপ চলে
- **সিঙ্ক:** একই Google Sheet URL + Token দিলে ফোন ↔ PC দুই দিকের সিঙ্ক
- **ব্যাকআপ:** JSON ব্যাকআপ/রিস্টোর, CSV এক্সপোর্ট
- **ইনস্টল:** Android APK, Windows app, আর ব্রাউজারে PWA হিসেবে ইনস্টল

## ইনস্টল

### Android
1. [APK ডাউনলোড করুন](https://github.com/bhl69-bn/messmate/releases/latest/download/MessMate-2.0.apk)।
2. ফোনে ফাইলটা tap করুন → "Install unknown apps" অনুমতি দিন → Install।
3. হোম স্ক্রিনে কমলা **MessMate** আইকন পাবেন।

### Windows
1. [Setup ডাউনলোড করুন](https://github.com/bhl69-bn/messmate/releases/latest/download/MessMate-Setup-2.0.exe)।
2. ডাবল-ক্লিক → Install → "Open MessMate"।
3. ডেটা থাকে `%APPDATA%\MessMate`-এ; uninstall করলেও ওই ফোল্ডার মুছে যায় না।

### ব্রাউজার (PWA)
https://bhl69-bn.github.io/messmate/ খুলে Chrome/Edge-এ **Install app** চাপুন।
(অথবা `index.html` লোকাল সার্ভারে চালিয়ে ইনস্টল করুন।)

## সিঙ্ক চালু করা (একবার)

1. Google Sheet খুলুন → **Extensions → Apps Script**।
2. [`google-apps-script/Code.gs`](google-apps-script/Code.gs) পুরোটা পেস্ট করুন।
3. চাইলে **Project Settings → Script Properties**-এ `SYNC_TOKEN = your-secret` দিন।
4. **Deploy → New deployment → Web app** — *Execute as: Me*, *Who has access: Anyone* → Deploy।
5. `/exec` URL কপি করুন।
6. ফোন ও PC — দুই জায়গার **সেটিংস → সিঙ্ক**-এ একই **Sync URL** ও **Token** দিয়ে সেভ করুন।

এরপর যেকোনো ডিভাইসে এন্ট্রি যোগ/এডিট/ডিলিট করলে অ্যাপ খোলা বা "সিঙ্ক করুন" চাপলেই দুটো মিলে যায়।
নিয়ম: যে রেকর্ড পরে বদলানো হয়েছে সেটাই জেতে; ডিলিট করা রেকর্ড আর ফিরে আসে না।

বিস্তারিত: [`SETUP.md`](SETUP.md) · অ্যাপ ইনস্টল: [`APPS.md`](APPS.md)

## ডেটা কোথায় থাকে

| কোথায় | ডেটা |
|---|---|
| ব্রাউজার / PWA | `localStorage["messmate.db.v1"]` (origin অনুযায়ী আলাদা) |
| Android APK | অ্যাপের নিজের WebView storage |
| Windows app | `%APPDATA%\MessMate` |
| Google Sheet | মিরর/ব্যাকআপ (sync চালু থাকলে) |

- অ্যাপ **source of truth**; Sheet হলো sync/backup।
- ডোমেইন বা URL বদলালে আগের origin-এর লোকাল ডেটা দেখা যাবে না — JSON ব্যাকআপ নিন বা Sheet sync করুন।
- **সেটিংস → ডেটা** থেকে JSON ব্যাকআপ/রিস্টোর করা যায়।

## রিপো স্ট্রাকচার

```
messmate/
├─ index.html                 # অ্যাপ শেল
├─ manifest.webmanifest       # PWA identity
├─ sw.js                      # offline cache (messmate-v13)
├─ assets/                    # css, js, icons, logo
├─ google-apps-script/Code.gs # Sheets backend (v2.0)
├─ android-app/               # Android WebView wrapper + APK build
├─ pc-app/                    # Electron wrapper + NSIS installer build
├─ tools/                     # icon generator
├─ SETUP.md                   # Sheet/sync setup guide
└─ APPS.md                    # APK/PC app install guide
```

## ডেভেলপমেন্ট

কোনো build step নেই — স্ট্যাটিক ফাইল:

```powershell
cd messmate
python -m http.server 8080
# http://localhost:8080
```

ডেমো ডেটা দেখতে: `http://localhost:8080/?demo=1` (শুধু খালি ডেটাবেসে)।

## বিল্ড

প্রয়োজন: Python 3 + Pillow + NumPy, Node.js, Android SDK (`%LOCALAPPDATA%\Android\Sdk`), JDK 17+।

```powershell
python tools\make-icons.py      # সব আইকন (PWA/APK/PC)
python android-app\build.py     # → dist\MessMate-2.0.apk
python pc-app\build.py          # → dist\MessMate-Setup-2.0.exe + dist\MessMate-PC-2.0.zip
```

- [`android-app/README.md`](android-app/README.md)
- [`pc-app/README.md`](pc-app/README.md)
- [`google-apps-script/README.md`](google-apps-script/README.md)
- [`tools/README.md`](tools/README.md)

## নোট

- APK-টি self-signed (ব্যক্তিগত ব্যবহারের জন্য), Play Store-এর জন্য নয়।
- নতুন ভার্সনে সিঙ্ক করতে `assets/js/sync.js`-এর `SYNC_VERSION` আর `Code.gs`-এর `VERSION` মিলতে হবে (এখন `2.0`)।
- এটি একটি personal project; অনুমতি ছাড়া পুনঃপ্রকাশ/পুনঃবিতরণ করবেন না।
