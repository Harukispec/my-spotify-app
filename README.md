# 🎵 Spotify English Learner

Next.jsとSpotify APIを活用した、音楽連動型・英語学習Webアプリケーションです。

---

## 🚀 Live Demo (本番環境)

本アプリは以下のURLから実際に動作を体験いただけます。

👉 **[アプリをブラウザで開く](https://my-spotify-app-ten.vercel.app/)**

### 🔒 ログイン情報（Basic認証）
現在開発中のため、セキュリティ保護（DDoS・不正アクセス対策）としてBasic認証を導入しています。アクセス時に以下の情報を入力してください。

- **ユーザー名**: `listener`
- **パスワード**: `spotify`

（※Basic認証を通過後、画面の「サインイン」からご自身のSpotifyアカウントで連携（ログイン）を行ってください）

---

## ⚠️ ご利用に関する注意事項 (Important Note)

本アプリケーションは現在、Spotify APIの制限（Development Mode）により、**事前に管理者が許可したSpotifyアカウント（メールアドレス）でのみログインが可能**となっております。

ホワイトリストに登録されていないアカウントでログインしようとした場合、Spotifyの認証画面でエラー弾かれてしまい、機能をご利用いただけません。
もし本アプリの動作を試してみたい場合は、お手数ですが製作者までご連絡いただき、Spotifyに登録しているメールアドレスをお知らせください。

---

## 🛠️ 技術スタック

- **フレームワーク**: Next.js (App Router)
- **認証**: NextAuth.js (Spotify Provider)
- **API**: Spotify Web API
- **インフラ/ホスティング**: Vercel
- **言語**: TypeScript

---

## 💻 開発環境の立ち上げ方 (Getting Started)

ローカル環境でこのプロジェクトを動かす手順です。

1. リポジトリをクローンし、依存パッケージをインストールします。
```bash
npm install
