# i-dle Archive
i-dle公式YouTubeチャンネル（UCritGVo7pLJLUS8wEu32vow）とUnited CUBE（UC3lz95UPhKJW1aS3_za6SuQ）のi-dle関連動画を統合した非公式動画ライブラリ。iPhone向け、ブラウザのみで利用可能です。

## 初回セットアップ（約10分）
1. GitHubで **新規** リポジトリ `idle-archive` を作成します。GitHub FreeでPagesを使う場合は **Public** を選びます。中身のコードと公開動画情報が一般公開されます。既存リポジトリにはアップロードしないでください。
2. このディレクトリの中身をリポジトリのルートに配置します。隠しディレクトリ `.github/workflows/update.yml` も必須です。
   - Gitが使えるPCなら、このフォルダで次を実行します（空のリポジトリを作った場合）：
     ```sh
     git init -b main
     git add .
     git commit -m "Create i-dle Archive"
     git remote add origin https://github.com/＜ユーザー名＞/idle-archive.git
     git push -u origin main
     ```
   - README付きで作成済みなら、まずリポジトリをcloneしてこの中身をコピーし、commit/pushします。
3. [Google Cloud Console](https://console.cloud.google.com/) でプロジェクトを作成（課金を有効にしない）。「APIとサービス」→「ライブラリ」から **YouTube Data API v3** を有効化。「認証情報」→「認証情報を作成」→「APIキー」。キーのAPI制限をYouTube Data API v3に限定します。GitHubのホストはIPが変動するので、IP固定制限は設定しないでください。
4. GitHubのリポジトリ → **Settings → Secrets and variables → Actions → Secrets → New repository secret** で `YOUTUBE_API_KEY` を登録。キーをコードやREADMEやチャットへ貼らないでください。
5. 日本語自動翻訳を使う場合のみ、[Google AI Studio](https://aistudio.google.com/apikey) で課金を有効化していない無料枠プロジェクトのAPIキーを発行し、同じGitHub画面で `GEMINI_API_KEY` を登録します。続けて **Variables** タブに `GEMINI_MODEL` を追加し、AI Studioで無料枠かつgenerateContent対応と確認したモデルID（例: `gemini-3.5-flash-lite`。利用可能性はプロジェクトによります）を指定。未設定ならGeminiを呼び出しません。必要に応じて `GEMINI_MAX_REQUESTS`（既定10・上限20・0で停止）を指定します。モデルの有料フォールバックはありません。
6. **Settings → Pages → Build and deployment → Source → GitHub Actions** を選択。
7. **Actions → Update and publish archive → Run workflow** を実行。完了すると Pages のURLが表示されます（通常 `https://＜ユーザー名＞.github.io/idle-archive/`）。
8. iPhoneのBraveでページを開き、必要なら共有メニューからホーム画面へ追加（OS・BraveバージョンによってはSafariの共有メニューが必要）。
   「▶ Brave」はiOSのBrave用カスタムURLスキームを使います。機種・OS・ブラウザによって開かない場合は通常のYouTubeリンクを長押し、URLをコピーしてBraveで開きます。iOS設定からBraveをデフォルトブラウザに設定することもできますが、通常URLはYouTubeアプリへ転送される場合があります。

## 動作仕様
- 両チャンネルのuploadsプレイリストを最後までページングし、動画IDを50件ずつvideos.listで取得。United CUBEはタイトルのグループ名、専用シリーズと説明欄の公式リンクをもとに抽出し、他アーティスト・合同企画・明示的ソロなどは原則除外。出演内容は確認していないため誤分類や取りこぼしがあり得ます。手動修正は scripts/update.py の CUBE_INCLUDE / CUBE_EXCLUDE に動画IDを追加（除外優先）。動画ID単位で重複を除去し、投稿元絞り込みに対応。公開動画のみに限定。削除・非公開・限定公開は次回更新時に除外。
- 日時は日本時間表示。視聴回数は取得時点の生値。取得不可の場合は非公開表示。サムネイルはYouTubeの配信URLを参照し、動画・音声は保存しません。
- 表示タイトルに韓国語が残っている場合、動画ごとの「日本語に翻訳」から新しいタブでGoogle翻訳（韓国語→日本語）を開けます。選択した原題のみを送信します。Gemini APIキー不要。翻訳結果はアプリ内には保存しません。
- 日本語タイトルがYouTube APIで提供されていれば優先。その他はGeminiを明示設定した時だけ20件ずつ翻訳し、新しい順に1回の更新で既定最大200件。前回正常公開したPagesデータから、原題が同じものの翻訳のみ再利用（既存データは30日以内に限る）。翻訳エラー・上限超過時には原文で閲覧可能。
- 定期更新は行いません。管理者による明示的な更新指示として `.github/manual-refresh.txt` を変更した場合のみ、GitHub Actions の push トリガーでも同じ手動更新を実行できます（通常のコード変更では更新されません）。アプリの「情報を更新」からGitHub Actionsを開き、GitHubにログインして「Run workflow」を押すと、任意のタイミングで全公開動画の情報を取得・再公開します。処理完了後、アプリに戻って「再読み込み」を押してください。公開済みデータの読み込みはAPIを消費しません。
- YouTube APIの消費量は、おおむね 各チャンネルで 1 + 2 × ceil(動画数 / 50) の合計。各3,000本なら約242単位/回。実際の割当はGoogle Cloudコンソールで確認してください。
- 初期表示と条件リセット時は古い順・Shorts候補非表示です。表示条件はページを開き直すと初期設定に戻り、視聴済みとお気に入りは引き続き保存されます。
- Shortsは公式APIに確実な公開判別フィールドがないため、#shorts等の明示や秒数（投稿日に関係なく60秒以下）から推定します。ハッシュタグが明示された場合は60秒超でも候補になります。通常の短い横長動画も候補に入る可能性があります。
- 活動期はリリース月基準の概算。ソロや日本活動などの厳密な活動期とは異なる場合があります。2026年以降は年次項目となり、新しいリリースごとの詳細な分類には手動メンテナンスが必要です。
- 検索は原題・訳・分類・活動期、題名中のメンバー名（日英韓の別名）を対象にします。動画内容の実際の出演判定はしません。
- 視聴済み・お気に入りは手動チェックで、現在の端末・ブラウザのみに保存。同期なし。Brave再生自体では自動チェックしません。
- Git履歴にAPI由来の再生回数やサムネイルURLを保存せず、最新デプロイ成果物だけを使います。YouTube APIの更新原則に合わせて30日以内の手動更新をお願いします。30日更新されなければUIでは非表示になります。長期間更新しない場合はPagesの公開を停止してください。
- APIキーなしで実データは表示されません。テストでは架空の動画データのみを使用。API実接続とiPhone/Braveでの遷移は、設定後に実機検証が必要です。
- 利用規約：[YouTube API Developer Policies](https://developers.google.com/youtube/terms/developer-policies)、[YouTube Data API quota](https://developers.google.com/youtube/v3/determine_quota_cost)、[GitHub Pages Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。
- **非公式、非収益の個人用プロジェクトです。** 一般向けに公開運用する場合はYouTube APIの要件・ブランドガイドラインを改めて確認してください。

## 開発・テスト
Python 3.12 / Node.js 20以上推奨。依存パッケージ不要。
```sh
python -m unittest discover -s tests
node --test tests/core.test.mjs
python -m http.server 8000 --directory site
```
ブラウザで `http://localhost:8000` を開きます。初期状態はデータ未取得です。実データ取得時は環境変数でAPIキーを渡して `python scripts/update.py` を実行します。取得後の公開成果物はGitの対象外のdist/へ出力されます。実データのローカルプレビューには `python -m http.server 8000 --directory dist` を使います。


## コメント翻訳（オプション）

Cloudflare Workerを利用した個人用コメント翻訳の設定は [worker/README.md](worker/README.md) を参照してください。既存の動画取得、手動更新の仕様は変更しません。
