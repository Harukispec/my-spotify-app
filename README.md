# Spotify English Learner

電車で洋楽を聴きながら英語を勉強するとき、気になる歌詞があるたびに歌詞サイト・辞書・翻訳サイトをそれぞれ開き、検索し直す手間を減らしたいと思い制作した個人開発のWebアプリです。

Spotifyで聴いている曲の歌詞を自動で表示し、分からない単語はクリックして **Weblio** の英和辞典へ、文章やフレーズは範囲選択して **DeepL** の翻訳ページへ進めます。検索したい文字列があらかじめ入力されるため、コピー＆ペーストや曲名の手入力が不要になります。

## アプリのURL・使い方

- Vercelの公開先：[Spotify English Learner](https://my-spotify-app-ten.vercel.app/)
- ローカル起動後：[http://127.0.0.1:3000](http://127.0.0.1:3000)（起動した端末で利用）

1. アプリを開き、ブラウザの認証画面でアプリ用のユーザー名とパスワードを入力します。公開環境のユーザー名は `spotify-demo` です。パスワードは`ba5710e3d5ceea848216757442aa5ee5aa631563e5673c04`です。ローカルで起動する場合は、自分で設定した認証情報を使います。
2. アプリの「Spotifyと連携する」を選び、次の画面で「Sign in with Spotify」を押します。Spotifyの開発者設定で利用を許可されているアカウントで接続してください。
3. 同じSpotifyアカウントで、SpotifyアプリまたはWeb Playerから曲を再生します。再生中の曲と歌詞が自動で表示されます。反映を待たずに確認するには、画面の更新ボタンを使います。
4. 単語をクリックするとWeblioが開きます。歌詞の一節を範囲選択し、「DeepLで翻訳」を押すと翻訳ページが開きます。

再生中の曲が出ない場合は、SpotifyとWebアプリで使っているアカウントが同じか確認してください。歌詞がLRCLIBに登録されていない場合は、画面からGeniusで検索できます。アプリ用認証とSpotifyログインは別の手続きです。

## 主な機能

| 機能 | 内容 |
| --- | --- |
| Spotify連携 | 再生中の曲名・アーティスト・アルバム画像を表示。30秒間隔の自動更新処理と手動更新ボタンを用意 |
| 歌詞表示 | 再生中の曲が切り替わったときに、LRCLIBから歌詞を取得 |
| 単語検索 | 歌詞中の単語をクリックすると、Weblioの検索結果を別タブで表示 |
| 文章翻訳 | 選択した歌詞の範囲に翻訳ボタンを表示し、DeepLのページを別タブで開く |
| 手動検索 | LRCLIBに歌詞がない場合も、Geniusの検索ページから原文を探せる |

## データの流れ

```mermaid
flowchart TD
    A["ブラウザ（Spotifyログイン済み）"] -->|"再生情報を取得"| B["Spotify Web API"]
    B -->|"曲ID・曲名・アーティスト名"| A
    A -->|"曲名・アーティスト名"| C["Next.js 歌詞検索API /api/lyrics"]
    C -->|"曲名を正規化して検索"| D["LRCLIB API"]
    D -->|"JSON（plainLyrics）"| C
    C -->|"歌詞・Genius検索URL"| E["画面に歌詞を表示"]
    E -->|"単語クリック"| F["Weblio"]
    E -->|"文章を範囲選択"| G["DeepL"]
```

### 実装のポイント

- **曲IDによる切り替え判定**：Spotifyの再生情報を確認し、直前の曲IDと異なる場合に歌詞検索を実行。同じ曲では歌詞検索を繰り返さないようにしている。
- **曲名の正規化**：フロントエンドと歌詞検索APIで、曲名の ` - Remix` や ` (feat. ...)` などの接尾部分を切り落とし、検索用の曲名を生成する。Spotifyへのリクエストでは英語表記を優先するヘッダーも指定している。
- **未登録曲への対応**：LRCLIBが404を返す場合や歌詞が登録されていない場合は、その旨とGeniusの検索URLを返す。Geniusは現在、歌詞の自動取得ではなく手動検索のためのリンクとして利用している。
- **辞書・翻訳への連携**：歌詞を単語に分け、記号を取り除いた検索語をURLに組み込む。文章の翻訳はブラウザの選択範囲と座標を取得してボタンを表示し、選択した文字列をDeepLのURLへ渡す。Weblio・DeepLのAPIを呼び出す方式ではない。

## 開発時の試行錯誤

当初はGeniusを利用して歌詞ページのHTMLから歌詞部分を抽出していた。しかし、ローカル環境では取得できても、Vercel上からGeniusの歌詞ページを取得する際にHTTP 403が発生した。アクセス制御による拒否の可能性を考え、HTMLの取得・解析に依存する方式から、歌詞をJSONで返すLRCLIB APIへ切り替えた。

現在はレスポンスの `plainLyrics` を利用しているため、HTMLから歌詞以外の要素を取り除く処理が不要になった。なお、403が発生した具体的な判定条件までは確認できていない。

### 開発の進め方

Spotifyで再生中の曲から歌詞を表示し、単語検索や文章翻訳へ移れるという利用の流れを自分で考えた。詳細なコードの生成やエラー解消の多くはAIツールを活用し、実際に動かして機能を確認しながら開発を進めた。

Spotifyとの連携がうまくいかなかった際には、SpotifyアプリとWebアプリのログイン中のアカウントアイコンが異なることから、別々のアカウントを使用していたことに気づいて解決した。

## 技術構成と主要コード

| 技術・ファイル | 役割 |
| --- | --- |
| Next.js（App Router）・React・TypeScript | Webアプリの画面とAPIの実装 |
| [`app/page.tsx`](app/page.tsx) | 再生情報の取得・曲ID比較・歌詞表示・辞書と翻訳へのリンク |
| [`app/api/lyrics/route.ts`](app/api/lyrics/route.ts) | 曲名の正規化・LRCLIBへの問い合わせ・Genius検索URLの生成 |
| [`app/api/auth/[...nextauth]/route.ts`](app/api/auth/%5B...nextauth%5D/route.ts) | NextAuth.jsによるSpotify認証・アクセストークン更新 |
| [`app/layout.tsx`](app/layout.tsx) | 全ページ共通のレイアウトと、サーバーで取得したログインセッションの受け渡し |
| [`app/context/NextAuthProvider.tsx`](app/context/NextAuthProvider.tsx) | 画面からSpotifyのログイン状態を参照できるよう、NextAuthのSessionProviderで囲む |
| [`proxy.ts`](proxy.ts) | ブラウザからのリクエストに対するBasic認証 |
| [`app/globals.css`](app/globals.css) | アプリ全体のスタイル |
| [`package.json`](package.json) | 使用しているライブラリ・開発コマンド |
| Vercel | 開発時のホスティング・デプロイ先 |

## ローカル開発

```bash
git clone https://github.com/Harukispec/my-spotify-app.git
cd my-spotify-app
npm ci
```

[Spotify Developer Dashboard](https://developer.spotify.com/dashboard)で自分のWeb APIアプリを設定し、Redirect URIに `http://127.0.0.1:3000/api/auth/callback/spotify` を登録します。開発モードで別のSpotifyアカウントを使う場合は、アプリのユーザー管理で利用を許可します。

プロジェクト直下に `.env.local` を作り、Spotifyのアプリ設定からClient IDとClient Secretを入力します。`NEXTAUTH_SECRET` にはランダムに生成した値を、`BASIC_AUTH_USER` と `BASIC_AUTH_PASSWORD` にはローカルで使う任意のユーザー名とパスワードを設定します。`.env.local` はGitにコミットしません。

```dotenv
SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
NEXTAUTH_SECRET=
NEXTAUTH_URL=http://127.0.0.1:3000
BASIC_AUTH_USER=
BASIC_AUTH_PASSWORD=
```

```bash
npm run dev -- --hostname 127.0.0.1 --port 3000
```

起動後は [http://127.0.0.1:3000](http://127.0.0.1:3000) を開いてください。

開発時のチェックコマンド

```bash
npm run lint
npm run build
```
