# NTS サブページ追加ファイル

## 追加されるページ
- about.html
- tournament.html
- match.html
- rules.html
- entry.html
- stream.html
- news.html

## 導入方法
1. ZIP内のHTML 7ファイルを、既存 `nts-official` リポジトリのルート（`index.html` と同じ階層）へ追加します。
2. `css/subpages.css` を既存の `css` フォルダへ追加します。
3. `js/subpages.js` を既存の `js` フォルダへ追加します。
4. GitHubへCommit / Pushし、各ページを確認します。

## 既存トップページへのリンク
既存 `index.html` のナビゲーションに以下のリンクを追加してください。
- `about.html`
- `tournament.html`
- `match.html`
- `rules.html`
- `entry.html`
- `stream.html`
- `news.html`

トップページ側のCSSやHTMLはこのZIPでは上書きしません。

## Firebase連携
`js/subpages.js` は既存 `js/firebase.js` から `db` を読み込みます。
以下のFirestoreコレクションを読み取ります。
- `tournaments`（`public: true` の大会）
- `matches`（`public: true` の試合）
- `news`（`public: true` のお知らせ）

各ページはデータが未登録の場合、架空の大会・試合結果を表示せず「公開情報なし」と表示します。
Firestore Security Rulesで、公開対象ドキュメントの読み取りのみを許可する設定が必要です。
`tournaments` / `matches` / `news` のクエリは `public == true` と日付の並び替えを使うため、Firestoreからインデックス作成を求められた場合は表示される案内に従ってください。

## 注意
- TwitchチャンネルURL、Discord招待URL、応募フォームURLは未確定のため、リンクを捏造せず未掲載にしています。
- 大会要項のDraftに基づくページです。正式公開前に最新の大会規約・運営方針と照合してください。
- エントリーフォーム自体はまだ接続していません。各大会の告知で指定する応募方法を案内するページです。
