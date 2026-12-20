# android-app — Android APK (WebView wrapper)

একই MessMate ওয়েব অ্যাপকে অফলাইনে চালানোর জন্য একটা হালকা Android WebView wrapper।
কোনো React Native/Flutter নেই — শুধু একটা `Activity` + WebView, আর অ্যাপের ভেতরে বান্ডল করা
`index.html` + `assets/` লোড হয় (`file:///android_asset/index.html`)।

## গঠন

```
android-app/
├─ AndroidManifest.xml              # package com.messmate.app, minSdk 29, targetSdk 34
├─ src/com/messmate/app/MainActivity.java
├─ res/
│  ├─ values/{strings,colors,styles}.xml
│  ├─ mipmap-*/                     # legacy, round ও adaptive foreground আইকন
│  └─ mipmap-anydpi-v26/            # adaptive icon XML
├─ keystore/                        # signing key (গুরুত্বপূর্ণ!)
└─ build.py                         # Gradle ছাড়া aapt2 + javac + d8 + apksigner বিল্ড
```

## বিল্ড

```powershell
cd messmate
python tools\make-icons.py     # আইকন রিফ্রেশ (ঐচ্ছিক)
python android-app\build.py    # → dist\MessMate-2.0.apk
```

প্রয়োজন:

- Android SDK — `%LOCALAPPDATA%\Android\Sdk` (build-tools 36, platform android-37 বা সদৃশ)
- JDK 17+ (Android Studio-র bundled JBR-ও চলবে)
- Python 3

স্ক্রিপ্ট নিজেই JDK/SDK টুল খুঁজে নেয়, `aapt2 compile/link` → `javac` → `d8` → `zipalign` →
`apksigner sign` করে। প্রতিবার রিসোর্স/অ্যাসেট (`index.html`, `assets/js/*.js`, `assets/styles.css`,
আইকন) নতুন করে কপি হয়, তাই ওয়েব অ্যাপ বদলালে শুধু আবার বিল্ড করলেই APK আপডেট হয়।

## অ্যাপের আচরণ

- `localStorage` + DOM storage চালু — অ্যাপ বন্ধ/আপডেট করলেও হিসাব থাকে।
- ব্যাকআপ ডাউনলোড যায় `Downloads/MessMate/`-এ (`MessMateNative.saveFile` bridge)।
- রিস্টোরের জন্য ফোনের ফাইল পিকার খোলে (`onShowFileChooser`)।
- বাইরের লিংক (https) ডিফল্ট ব্রাউজারে খোলে; `file://` ভেতরেই থাকে।
- ব্যাক বাটন WebView history-তে যায়, না থাকলে অ্যাপ বন্ধ হয়।
- Service worker `file://`-এ চলে না — অফলাইন ক্ষমতা আসে বান্ডল করা অ্যাসেট থেকেই।

## সাইনিং key

`keystore/messmate-release.jks` (alias `messmate`) দিয়ে APK সাইন হয়। বিস্তারিত
`keystore/README.txt`-এ।

> ⚠️ ভবিষ্যতের APK **একই key** দিয়ে সাইন করতে হবে, নইলে ফোনে আপডেট বসবে না
> ("App not installed") এবং লোকাল ডেটা হারাতে হবে। এই key + পাসওয়ার্ড হারাবেন না।
> এটি ব্যক্তিগত/self-signed key — Play Store বা পাবলিক ডিস্ট্রিবিউশনের জন্য নতুন key
> (বা Play App Signing) ব্যবহার করুন।

## আপডেট

`versionCode`/`versionName` বদলাতে চাইলে `AndroidManifest.xml` আর `build.py`-র `VERSION`
একসাথে বদলান, তারপর নতুন APK বিল্ড করে GitHub Release-এ আপলোড করুন।
