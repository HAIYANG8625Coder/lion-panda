# Google Play listing

Copy these into Play Console. Character limits are Google's. Images are in `store/google-play/`.

## App details

| Field | Value |
|---|---|
| Package name | `com.haiyang8625.lionpanda` |
| Default language | English (United Kingdom) or English (United States) |
| Second language | Chinese (Simplified), `zh-CN` |
| App or game | App |
| Free or paid | Free |
| Category | Finance |
| Contact email | your developer email (Play shows it on the store page) |
| Privacy policy | https://github.com/HAIYANG8625Coder/lion-panda/blob/main/PRIVACY.md |
| Website (optional) | https://github.com/HAIYANG8625Coder/lion-panda |

## Graphics

| Asset | File | Google's rule |
|---|---|---|
| App icon | `google-play/icon-512.png` | 512 × 512 PNG |
| Feature graphic | `google-play/feature-graphic.png` | 1024 × 500 |
| Phone screenshots (English) | `google-play/en/1-home.png` … `4-records.png` | 2–8 images, 1080 × 1920 |
| Phone screenshots (Chinese) | `google-play/zh/1-home.png` … `4-records.png` | same |

To redraw the framed screenshots and the feature graphic, see `store/google-play/compose.js`.

---

## English

**App name** (30): `Lion & Panda: SGD CNY Budget`

**Short description** (80):
Offline expense tracker for SGD and CNY. Record by tap or by voice.

**Full description** (4000):
Lion & Panda is a simple, private money tracker for people who live between Singapore and China.

RECORD IN SECONDS
• Number pad, category and account on one screen
• Say it instead: "lunch 12.50 credit card, Grab 8 cash" becomes two records. Works in English and Chinese.
• Transfers between accounts, including SGD ↔ CNY at your own rate
• Recurring items such as rent, subscriptions and salary are added on their day

SEE WHERE IT WENT
• This month's spending, income and net, per currency or combined
• Search and filter every record
• Monthly charts: by category, by day, and compared with last month

STAY ON BUDGET
• A monthly budget for each currency, plus limits per category
• Amber at 80%, red when you go over, and a reminder as you save

YOURS ONLY
• Works fully offline. Your records never leave your phone.
• No account, no ads, no tracking
• App lock with a passcode and fingerprint or face unlock
• Export to CSV, back up to a file and restore on a new phone

Chinese and English, light and dark mode.

---

## 简体中文

**应用名称**（30）：`狮熊账本 - 新币人民币记账`

**简短说明**（80）：
新币和人民币离线记账，点一下或说一句就记好。

**完整说明**（4000）：
狮熊账本是一款简单、私密的记账 App，适合在新加坡和中国之间生活的人。

几秒记一笔
• 数字键盘、分类、账户在同一个页面
• 也可以直接说：「午饭 12块5 信用卡，打车 8 块现金」会变成两笔记录。中文英文都行。
• 账户之间转账，包括按你自己的汇率在新币和人民币之间换算
• 房租、订阅、工资等定期项目到日子自动记上

看清钱去哪了
• 本月支出、收入、结余，分货币或合计
• 所有记录都能搜索和筛选
• 月度图表：按分类、按天，以及和上月对比

守住预算
• 每种货币一个月度预算，还可以给分类设上限
• 用到 80% 变黄，超出变红，记账时会提醒

只属于你
• 完全离线，记录不离开手机
• 不用注册，没有广告，没有追踪
• 应用锁，支持密码和指纹或面部解锁
• 导出 CSV，备份到文件，换手机时恢复

中英文界面，浅色和深色模式。

---

## App content (Policy → App content)

| Form | Answer |
|---|---|
| Privacy policy | The URL above |
| Ads | No, the app has no ads |
| App access | All functionality is available without special access (no login) |
| Content rating | Run the IARC questionnaire, category **Utility, productivity, communication or other**. Answer **No** to every content question (no violence, user interaction, sharing location, purchases, gambling). Expected rating: Everyone / 3+. |
| Target audience | **18 and over** (a money app; this also keeps it out of the Families programme) |
| News app | No |
| Government app | No |
| Financial features | Choose the option for **budgeting / personal finance management** only. The app gives no loans, payments, banking, crypto or investment services. |
| Health | No |
| Data safety | See below |

### Data safety

- Does your app collect or share any of the required user data types? **No.**
- Reason: the app has no server and no analytics. Records, accounts and settings are stored only on the device in SQLite; the passcode is kept in the Android Keystore through secure storage.
- Voice entry uses Android's built-in speech recognition (`RECORD_AUDIO`). The audio goes to the speech service on the phone (Google's, on most phones), not to the developer, so it is not "collected" by the app. If Google asks, say so in the explanation box.
- Encryption in transit: not applicable (no data is sent).
- Users can delete their data: yes, Me → Backup & restore → Erase all data, or by uninstalling.

### Permissions the app uses

| Permission | Why |
|---|---|
| `RECORD_AUDIO` | Voice entry, only while the mic button is on |
| `USE_BIOMETRIC`, `USE_FINGERPRINT` | Optional fingerprint or face unlock for the app lock |
| `VIBRATE` | Small haptic feedback on taps |
| `INTERNET`, `ACCESS_NETWORK_STATE` | Added by React Native; the app's own code makes no network requests |

## Release

1. **Upload key.** Create it once and keep it safe (see README → "Android release"). Without it Play can't accept the bundle.
2. **Build:** `cd android && ./gradlew bundleRelease` → `android/app/build/outputs/bundle/release/app-release.aab`
3. **Play App Signing:** accept Google's default. Google keeps the app-signing key; your upload key only signs what you upload, and Google can reset it if you lose it.
4. **Closed test first.** New personal developer accounts must run a closed test with **at least 12 testers opted in for 14 days in a row** before they can apply for production access. Create a closed testing track, add the testers' Google account emails (or a Google Group), upload the `.aab`, and send them the opt-in link.
5. After the 14 days: Dashboard → **Apply for production**, answer the questions about the test, then roll out to production.

Raise `android.versionCode` in `app.json` for every upload, and `version` for user-visible releases.
