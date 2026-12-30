# コメント翻訳の設定（初回のみ）

既存のチャットアプリやアカウント全体のAccess設定を変更しないでください。Cloudflareの無料プランを維持します。

1. [Cloudflare dashboard](https://dash.cloudflare.com/) → Workers & Pages → Create application → Create Worker / Hello World。名前は `idle-comments`。
2. 新規Workerだけの Access タブで production workers.dev URL を保護し、Allowポリシーを自分のメールアドレスのみに設定。プレビューURLは無効にするか保護してください。アカウント全体には適用しません。
3. Workerの Settings → Variables and Secrets で `OWNER_EMAIL`（Accessで許可したメールアドレス）と `YOUTUBE_API_KEY`（YouTube Data API v3用のキー、Secret）を追加。キーはGitHubやコード、チャットに貼らないこと。既存キーがHTTPリファラー制限付きの場合、新規のAPI制限「YouTube Data API v3」のキーを作成してください。アプリケーション制限はWorkerからのサーバーアクセスを許容する必要があります。
4. Bindings → Add → Workers AI → Variable name: `AI`。有料プランに変更しないこと。
5. Edit code で [comments.js](comments.js) を丸ごとコピーして既存のHello Worldを置換し、Deploy。Accessログイン後、WorkerのURLに `?v=動画ID` を付けて取得と翻訳を試してください。未認証ではAPIを利用できません。
6. [GitHubのActions Variables](https://github.com/akahearth/idle-archive/settings/variables/actions) に `COMMENTS_WORKER_URL` を追加。値は新規WorkerのHTTPS本番URL（例: https://idle-comments.example.workers.dev）。URLは公開情報です。
7. [GitHub Actions](https://github.com/akahearth/idle-archive/actions/workflows/update.yml) から Run workflow を実行し、完了後に動画一覧を再読み込みすると、各カードにコメントボタンが出ます。変数未設定時はボタンを出しません。

韓国語・英語の公開トップレベルコメントを20件ずつ取得し、翻訳は操作時だけ最大20件ずつ実行。コメントや翻訳の永続保存なし。コメント並び順の「人気順」はYouTubeの関連度順で、いいね数順ではありません。韓国語・英語の判定は簡易判定です。1200文字超のコメントは先頭のみ翻訳します。YouTube APIとWorkers AIの無料枠は他の用途と共有される場合があります。無料枠を超えた場合はエラー表示となります。

公式資料: [Worker Access](https://developers.cloudflare.com/workers/configuration/cloudflare-access/)、[AIモデル](https://developers.cloudflare.com/workers-ai/models/m2m100-1.2b/)、[AI料金](https://developers.cloudflare.com/workers-ai/platform/pricing/)。

## コメントの概要（任意）

「コメントの概要も生成する」は初期状態OFF。一括翻訳の対象（最大20件）の原文だけをGemma 4で日本語要約します。対象ごとにAIリクエストを1回追加し、概要生成失敗時も翻訳結果は残します。既存のWorkers AIバインディングを使用するので追加のAPIキーは不要です。Workers AIの無料枠を翻訳と共有し、全コメントの傾向を示すものではありません。概要は永続保存しません。
