# google-apps-script — Google Sheets sync backend

`Code.gs` হলো MessMate-র Google Sheets backend। এটা Apps Script Web App হিসেবে deploy করে
অ্যাপের **Sync URL** বানানো হয়। অ্যাপের ডেটা এই স্ক্রিপ্ট দিয়ে Sheet-এ লেখা হয়, আর অন্য
ডিভাইস `pull` করে সেই ডেটা নিয়ে নিজের সাথে merge করে।

- Backend version: **2.0** (`const VERSION = '2.0'`)
- App-side version: `assets/js/sync.js`-এর `SYNC_VERSION` — **দুটো একই থাকতে হবে**।
- Spreadsheet: যে Sheet-এ স্ক্রিপ্ট bound, সেটাই ব্যবহার হয় (`getActiveSpreadsheet()`).

## সেটআপ

1. Google Sheet খুলুন → **Extensions → Apps Script**।
2. এডিটরের সবকিছু মুছে `Code.gs`-এর পুরোটা পেস্ট করুন → Save।
3. চাইলে টোকেন দিন:
   - **Project Settings → Script Properties → Add script property**
   - Property: `SYNC_TOKEN`, Value: আপনার গোপন পাসওয়ার্ড
   - অথবা `Code.gs`-এর উপরে `const SYNC_TOKEN = '...'` সরাসরি বসান (কম নিরাপদ)।
4. **Deploy → New deployment → Web app**
   - Description: `MessMate 2.0`
   - **Execute as: Me**
   - **Who has access: Anyone**
   - Deploy → Authorize access → Allow।
5. `/exec`-এ শেষ হওয়া URL কপি করুন ( `/dev` নয়)।
6. MessMate অ্যাপ → **সেটিংস → সিঙ্ক** → Sync URL + Token দিয়ে Save → **সিঙ্ক করুন**।

> ⚠️ কোড বদলালে **New deployment** (বা Manage deployments → Edit → New version) করতে হবে।
> শুধু Save করলে `/exec` পুরোনো কোডই চালাবে।

## কীভাবে কাজ করে

```
অ্যাপ খোলে / সিঙ্ক চাপে
        │
        ├─ GET  ?action=pull&token=...&callback=...   → Sheet-এর সব ডেটা
        ├─ লোকাল + Sheet ডেটা merge (timestamp অনুযায়ী)
        └─ POST snapshot (JSON)                        → Sheet-এ লেখা
```

- **Pull** (`doGet`, `action=pull`): `{ok, version, serverTime, data:{members, deposits,
  meals, expenses, months, deleted, settings}}` ফেরত দেয়। Apps Script CORS header দেয় না,
  তাই অ্যাপ JSONP (`callback=`) দিয়ে পড়ে।
- **Push** (`doPost`): অ্যাপের snapshot নিয়ে raw sync tab + readable tab লেখে। POST
  cross-origin response পড়া যায় না, তাই অ্যাপ `no-cors` POST করে JSONP pull দিয়ে verify করে।
- **Merge rule**: যে রেকর্ডের `Updated` timestamp নতুন, সেটাই থাকে। ডিলিট করা রেকর্ড
  `Deleted` tab-এ tombstone হিসেবে যায়, তাই আবার ফিরে আসে না।

## Sheet tab

| Tab | ধরন | কী থাকে |
|---|---|---|
| `Deposits` | sync | Id, Date, Member, Member Id, Amount, Method, Note, Updated |
| `Meals` | sync | Id, Date, Member, Member Id, Breakfast, Lunch, Dinner, Guest, Total, Updated |
| `Expenses` | sync | Id, Date, Amount, Category, Category Id, Note, Updated |
| `Members` | sync | Id, Name, Active, Updated |
| `Months` | sync | Month, Mode, Mess Bazar, Mess Meals, Rate, Updated |
| `Deleted` | sync | Kind, Id, Updated (tombstone) |
| `Monthly` | readable | মাসিক সারাংশ |
| `Manager` | readable | ম্যানেজার মোডের মেম্বার-প্রতি হিসাব |
| `Daily` | readable | দৈনিক মিল/খরচ/ব্যালেন্স |
| `Settings` | readable | Mess Name, User Name, Last Sync ইত্যাদি |

- `Monthly` / `Manager` / `Daily` / `Settings` অ্যাপ হিসাব করে পাঠায় — এগুলো শুধু পড়ার জন্য।
- প্রথম sync-এ ট্যাবগুলো নিজে নিজে তৈরি হয়; হেডার সহ নতুন tab বসে।
- ডিফল্ট `Sheet1` খালি থাকলে স্ক্রিপ্ট নিজে পরিষ্কার করে।

## টোকেন

- `SYNC_TOKEN` খালি থাকলে যেকেউ URL জানলে পড়তে/লিখতে পারবে — শুধু ব্যক্তিগত ব্যবহারে ঠিক।
- টোকেন দিলে প্রতিটা request-এ `token` লাগবে; ভুল হলে `{ok:false,error:'...'}`।
- টোকেন URL-এ যায় (query string), তাই শুধু বিশ্বস্ত ডিভাইসে ব্যবহার করুন।
- টোকেন বদলালে অ্যাপের সেটিংসেও নতুন টোকেন দিন।

## যাচাই

ব্রাউজারে খুলুন (URL ও টোকেন বসিয়ে):

```
https://script.google.com/macros/s/XXXX/exec?action=pull&token=YOUR_TOKEN
```

সফল হলে `{"ok":true,"app":"MessMate","version":"2.0",...}` দেখবেন। ভুল টোকেন হলে
`{"ok":false,"error":"..."}`।

অ্যাপে **"স্ক্রিপ্ট পুরোনো"** দেখালে:

- Apps Script-এ `VERSION` এখনও `2.0` কিনা দেখুন।
- **New deployment / New version** করা হয়েছে কিনা দেখুন।
- `/exec` URL ব্যবহার করছেন কিনা (`/dev` নয়)।

## ডেটা নিরাপত্তা

- Sheet-ই একমাত্র কপি নয় — অ্যাপের লোকাল ডেটাই source of truth। মাঝে মাঝে
  **সেটিংস → ডেটা → JSON ব্যাকআপ** নিন।
- `Deleted` tab মুছবেন না; এটা delete-কে সব ডিভাইসে ছড়ায়।
- `Monthly`/`Manager`/`Daily` tab হাতে এডিট করলে পরের sync-এ অ্যাপের হিসাবে আবার লেখা হবে।
- শুধু sync tab-এর `Id`/`Updated` কলাম হাতে বদলাবেন না।

## ফাইল

- `Code.gs` — সম্পূর্ণ backend (doGet, doPost, pull/write helpers, formatting)
- বিস্তারিত সেটআপ: [`../SETUP.md`](../SETUP.md)
- অ্যাপ ইনস্টল: [`../APPS.md`](../APPS.md)
