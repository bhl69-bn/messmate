# tools — icon generator

`make-icons.py` আসল MessMate লোগো থেকে ওয়েব, Android ও Windows-এর সব আইকন একসাথে বানায়।
আইকনের মাস্টার সোর্স: `assets/logo-master.png` (না থাকলে `assets/image.png`)।

```powershell
cd messmate
python tools\make-icons.py
```

প্রয়োজন: Python 3, Pillow, NumPy।

## কী কী তৈরি হয়

| আউটপুট | ব্যবহার |
|---|---|
| `assets/icon-192.png` | PWA / Android home screen |
| `assets/icon-512.png` | PWA install / splash |
| `assets/icon-maskable-512.png` | Android adaptive / maskable (full-bleed orange) |
| `assets/icon.svg` | SVG wrapper (ভেতরে 512 PNG embed) |
| `tools/generated/launcher-512.png` | rcedit/NSIS/README preview |
| `tools/generated/messmate.ico` | Windows exe + installer icon (multi-size) |
| `android-app/res/mipmap-*/...` | legacy, round, adaptive foreground |

## কীভাবে কাজ করে

1. লোগোর কমলা squircle-এর bounding box খুঁজে square crop করে।
2. লোগোর নিজের কমলা রঙ sample করে (বর্তমানে `#EB4903`)।
3. বর্ডার থেকে flood-fill করে সাদা/ধূসর ব্যাকগ্রাউন্ড transparent করে।
4. সাধারণ আইকনে rounded-square (squircle) রাখে; maskable/adaptive-এ শুধু ভেতরের
   white egg + smile mark নিয়ে পরিষ্কার কমলা ব্যাকগ্রাউন্ডে বসায় (safe zone মেনে)।
5. Android-এর সব density (mdpi→xxxhdpi), round icon, adaptive foreground ও background
   color (`res/values/colors.xml`) লিখে দেয়।
6. Windows `.ico`-তে 16, 24, 32, 48, 64, 128, 256 px ভেরিয়েন্ট রাখে।

## লোগো বদলাতে

1. নতুন লোগো `assets/logo-master.png` হিসেবে রাখুন (কমপক্ষে 1024×1024, কমলা squircle)।
2. `python tools\make-icons.py` চালান।
3. তারপর APK/PC আবার বিল্ড করুন:
   ```powershell
   python android-app\build.py
   python pc-app\build.py
   ```

> `.ai` সোর্স: `C:\Users\MSI\Desktop\Softilo (Safin)\MESSMATE LOGO.ai` — 16x রেন্ডার করে
> `assets/logo-master.png` বানানো হয়েছে (PyMuPDF)। `.ai` ফাইলটা repo-তে নেই।

## নোট

- `tools/generated/` ও `pc-app/tools/node_modules/` Git-এ commit করা নেই।
- `assets/image.png` শুধু fallback; আসল সোর্স `logo-master.png`।
- আইকন বদলালে `sw.js`-এর cache version বাড়ান (যেমন `messmate-v13` → `v14`), নাহলে
  পুরোনো PWA cache-এ আইকন থেকে যেতে পারে।
- Windows Explorer পুরোনো আইকন দেখালে icon cache refresh করুন বা shortcut re-pin করুন।
