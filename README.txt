NTS STEP 03 - Firebase Admin

【追加ファイル】
- admin.html
- css/admin.css
- js/admin.js
- firestore.rules

【導入】
1. admin.html をリポジトリのルート（index.htmlと同じ階層）へ追加
2. admin.css を既存 css/ へ追加
3. admin.js を既存 js/ へ追加
4. Firebase Console > Firestore Database > Rules に firestore.rules の内容を反映
5. Authentication > Users で管理者用メールアドレス・パスワードのユーザーを作成
6. 作成したユーザーの UID をコピー
7. Firestore の admins コレクションに UID と同じドキュメントIDでドキュメントを作成
   - active : boolean true
   例: admins / {コピーしたUID} / active = true
8. GitHub Pagesで /admin.html を開いてログイン確認

【重要なセキュリティ】
- admins/{uid} はFirebase Consoleから手動作成します。クライアントから管理者登録はできません。
- 管理者判定はFirestore Security Rulesでも行います。画面を隠すだけの制御ではありません。
- FirestoreのAPIキーはWebアプリ設定情報であり、権限保護はSecurity Rulesで行います。
- このルールはadmins, tournaments, matches, news以外のコレクションを拒否します。既存コレクションを使っている場合は、適用前にルールを統合してください。
- FirestoreのRulesを置き換える場合、既存の他機能のアクセスに影響する可能性があります。NTS専用Firebaseプロジェクトであることを確認してください。

【Firestoreデータ】
tournaments: title, date(Timestamp), statusLabel, format, teams, public(boolean)
matches: teamA, teamB, score, round, map, date(Timestamp), public(boolean)
news: title, summary, public(boolean), createdAt(Timestamp)

公開ページ側の読み込みクエリは public == true の文書を対象にしています。
Firestoreインデックス作成を求められた場合は、Firebase Consoleのエラーに表示されるリンクから作成してください。

【リンク】
トップページ等から管理者用リンクを設置する場合は href="./admin.html" を使用します。
