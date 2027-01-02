# opent1

**[繁體中文](README.md) | [English](README.en.md)**

OpenT1，即 T1 Alarm。網站：https://opent1.dawnstudio.app/
此為粉絲製作的產品，與 T1 Entertainment & Sports 並無關係。

## 檔案
- `index.html` — 頁面（EN / 繁中）。
- `alarm.js` — Alarm 核心：讀取 `alarm.json`，篩選後 render。無須 build，亦無 dependency。
- `alarm.json` — feed。`items`（新聞 / 里程碑）及 `fixtures`（賽事）。
- `scripts/feed.mjs` — 從 Riot 賽程頁（https://lolesports.com/en-US/leagues/lck）讀取 T1 賽果及賽程，寫入 `alarm.json`，並將同一 render 寫入 `index.html`。`.github/workflows/feed.yml` 每小時執行，無須人手。
- `test.js` — `node test.js`。每次 push 至 `main` 前須執行：push 即 deploy，CI 同時執行，紅燈不會攔截。經 board ship gate（agent-board 之 `tools/scope-gate/scope.js ship`）則會先跑，紅燈即拒絕。

## Tests 強制執行的規則
- 只收 T1 及 Faker（`topic` 為 `t1` 或 `faker`）。
- 每個 item 有且只有一個真確度標籤：`official` / `rumour` / `unverified`（官方 / 傳聞 / 未證實）。
- `source` 屬 T1 或 Riot 官方 host 或帳號，方可標為 `official`（見 `alarm.js` 的 `OFFICIAL_HOSTS`）。
  item 自稱 official 而來源不符，一律剔除，永不顯示。
- 賽事絕不虛構：每場均須有官方 `source`，以及帶 timezone 的 `start`。
  沒有賽事時，頁面顯示「準備中 / in preparation」。
- 時間以瀏覽者自身的 timezone 顯示。

## 新增 feed 內容
Item：`{ "id", "topic": "t1"|"faker", "label", "date": "YYYY-MM-DD" or ISO time with zone, "title": { "en", "zh" }, "source": "https://..." }`
Fixture：`{ "start": "2027-01-15T08:00:00Z", "opponent", "event", "source": "https://lolesports.com/...", "result": "2-1" (optional) }`
賽事自動加入：id 為 `match-…` 的 item 及全部 `fixtures` 均由 `scripts/feed.mjs` 管理，切勿人手修改。其他消息可人手加入，`updated` 不須改動；執行 `node scripts/feed.mjs`（同時 render `index.html`）及 `node test.js`，commit，push 至 `main`（即 deploy）。
確實讀到官方來源，`updated` 才會更新。讀取失敗或頁面結構已變，`feed` workflow 即亮紅燈，且不寫入任何資料；逾兩日，頁面會向訪客說明資料已舊，每日的 `smoke` workflow 亦會亮紅燈。

## 論壇（應援區）
OpenT1 不自設論壇。應援區是 OpenQ 上的 `opent1` 房間；OpenQ 是 Dawn 的共用論壇
（https://openq.dawnstudio.app/opent1 — 使用同一個 Dawn 帳號，可選擇是否登入；須遵守 OpenQ 的規則）。
每場有官方來源的賽事均連結至比賽日討論串 `opent1-YYYYMMDD-<opponent>`（日期以 UTC 計算，
故各 timezone 的人均進入同一房間）。論壇帖文屬粉絲言論，永不帶真確度標籤。
`alarm.js` 的 `FORUM_ORIGIN` / `FORUM_ROOM` 是這些設定的唯一所在；`test.js` 將其鎖定。
