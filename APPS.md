# MessMate — Phone (APK) ও PC অ্যাপ

দুইটাই একই MessMate অ্যাপ (v2.0), ভেতরে আপনার ডেটা phone ও PC-তে আলাদাভাবে সেভ থাকে
(`localStorage`), আর একই Google Sheet sync URL দিলে দুই ডিভাইসের হিসাব নিজে নিজে মিলে যায়।

তৈরি ফাইলগুলো `dist/` ফোল্ডারে আছে:

| ফাইল | কী | কীভাবে ব্যবহার |
|---|---|---|
| `dist/MessMate-2.0.apk` | Android অ্যাপ (ইন্টারনেট ছাড়াও চলে) | ফোনে পাঠিয়ে tap করে Install (Unknown sources allow) |
| `dist/MessMate-Setup-2.0.exe` | Windows installer | ডাবল-ক্লিক → Install → Desktop/Start Menu-তে MessMate আইকন |
| `dist/MessMate-PC-2.0.zip` | Portable PC অ্যাপ | যেকোনো ফোল্ডারে unzip করে `MessMate.exe` চালান (install লাগে না) |

> **নোট:** ফোনে আগে থেকে PWA (Chrome-এ "Install app") দিয়ে ইনস্টল করা থাকলে সেটাও কাজ করবে।
> APK আর PC অ্যাপ একই `index.html` + `assets/` ব্যবহার করে, তাই ভবিষ্যতে কোনো ফিচার বদলালে
> `python android-app/build.py` আর `python pc-app/build.py` চালালেই নতুন বিল্ড হবে।

## ১. ফোনে APK ইনস্টল

1. `MessMate-2.0.apk` ফোনে কপি করুন (USB, WhatsApp, Google Drive — যা সুবিধা)।
2. ফাইল ম্যানেজার থেকে tap করুন → "Install unknown apps" চাইলে 허রণ দিন → Install।
3. হোম স্ক্রিনে কমলা **MessMate** আইকন আসবে। এতে ইন্টারনেট ছাড়াও মিল, বাজার, ডিপোজিট, হিসাব সব চলে।

## ২. PC অ্যাপ ইনস্টল

- **Installer:** `MessMate-Setup-2.0.exe` ডাবল-ক্লিক → Install → "Open MessMate"।
  ইনস্টল হয় `%LOCALAPPDATA%\Programs\MessMate`-এ, Uninstaller সহ।
- **Portable:** `MessMate-PC-2.0.zip` unzip করে `MessMate.exe` চালান।
- PC-তে ডেটা থাকে `%APPDATA%\MessMate` ফোল্ডারে — অ্যাপ বন্ধ, আপডেট বা reinstall করলেও মুছে যায় না।
  Uninstall করলেও এই ফোল্ডার রাখা হয়, তাই আবার ইনস্টল করলে হিসাব ফিরে পাবেন।

## ৩. ফোন ও PC-তে sync চালু করা (একবার)

1. Google Sheet + Apps Script আগের মতো সেট করুন — `SETUP.md` দেখুন (v2.0-এর নতুন `Code.gs` অবশ্যই নতুন version হিসেবে deploy করবেন)।
2. দুই ডিভাইসেই **সেটিংস → সিঙ্ক**-এ একই **Sync URL** আর **Token** বসিয়ে "সেভ" ও "সিঙ্ক করুন"।
3. ফোনে হিসাব যোগ করলে PC-তে অ্যাপ খুললেই (বা "সিঙ্ক করুন" চাপলেই) সেটা চলে আসে — উল্টোটাও তাই।
4. ডেটা মেলানোর নিয়ম: যে রেকর্ডটা পরে বদলানো হয়েছে সেটাই জেতে; কেউ ডিলিট করলে সেটাও সব ডিভাইসে ডিলিট হয়।

## ৪. ডেটা ব্যাকআপ

**সেটিংস → ডেটা → ব্যাকআপ (JSON)** চাপলে ফাইল সেভ হয়:

- ফোন (APK): `Downloads/MessMate/messmate-backup-তারিখ.json`
- PC অ্যাপ: `Downloads\messmate-backup-তারিখ.json`
- ব্রাউজার/PWA: স্বাভাবিক download

**রিস্টোর:** সেটিংস → ডেটা → রিস্টোর → ফাইল বেছে নিন (APK-তে ফোনের ফাইল পিকার খুলবে)।

## ৫. আবার বিল্ড করতে চাইলে (ডেভেলপারের জন্য)

দরকার: Node.js, Python 3 + Pillow, Android SDK (`%LOCALAPPDATA%\Android\Sdk`), JDK 17+।

```powershell
cd C:\Users\MSI\Desktop\IMS\messmate
python tools\make-icons.py        # আইকন (ওয়েব + APK + PC) নতুন করে বানায়
python android-app\build.py       # → dist\MessMate-2.0.apk
python pc-app\build.py            # → dist\MessMate-Setup-2.0.exe + dist\MessMate-PC-2.0.zip
```

- APK-এর signing key: `android-app/keystore/messmate-release.jks` (alias `messmate`, password `messmate2026`)।
  **এই ফাইলটি মুছবেন না** — ভবিষ্যতের APK আপডেট একই key দিয়ে সাইন না করলে ফোনে "App not installed"
  আসবে আর আগের ডেটা হারাবেন। Key-এর তথ্য `android-app/keystore/README.txt`-এ আছে।
- PC-অ্যাপ Electron দিয়ে বানানো; বিল্ডের জন্য দরকারি Electron zip, NSIS আর `rcedit` এই মেশিনেই ক্যাশ/ইনস্টল আছে।
- আসল লোগো (`assets/image.png`) থেকে আইকন তৈরি হয়। আরও পরিষ্কার ভেক্টর রেন্ডারের জন্য
  `assets/logo-master.png` (আপনার `MESSMATE LOGO.ai` থেকে 1024px-এ রেন্ডার করা) ব্যবহার হয়;
  লোগো বদলালে `python tools\make-icons.py` চালিয়ে আবার বিল্ড করুন।
- লোগোর নিজের কমলা রঙ `#EB4903` — অ্যাপের বাটন/হেডারে আগের কমলা প্যালেটই আছে।
