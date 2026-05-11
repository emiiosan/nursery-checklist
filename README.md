# 🌸 保育園見学チェックリスト

スマホ・PC・夫婦間でデータを共有できる保育園見学アプリです。

---

## 📦 ファイル構成

```
nursery-app/
├── src/
│   ├── app/
│   │   ├── api/gardens/route.ts   ← データ保存API
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   └── NurseryApp.tsx         ← メイン画面
│   └── lib/
│       └── data.ts                ← チェックリスト・採点データ定義
├── .env.local.example             ← 環境変数テンプレート
├── next.config.mjs
├── package.json
└── tsconfig.json
```

---

## 🚀 Vercelへのデプロイ手順（初心者向け）

### ステップ1: GitHubにコードをアップロードする

1. [github.com](https://github.com) にアクセスして、アカウントを作成（または既存アカウントでログイン）
2. 右上の「＋」→「New repository」をクリック
3. Repository name に `nursery-checklist` と入力
4. 「Create repository」をクリック
5. 表示される「uploading an existing file」リンクをクリック
6. **このフォルダの中身を全部ドラッグ＆ドロップ**（`nursery-app` フォルダの中身を選択）
7. 「Commit changes」をクリック

### ステップ2: Vercelアカウントを作成する

1. [vercel.com](https://vercel.com) にアクセス
2. 「Sign Up」→「Continue with GitHub」でGitHubアカウントと連携

### ステップ3: Vercel KV（データベース）を作成する

1. Vercelにログイン後、ダッシュボードの「Storage」タブをクリック
2. 「Create Database」→「KV」を選択
3. データベース名: `nursery-kv`（なんでもOK）
4. Region: `Tokyo (hnd1)` を選択 → 「Create」
5. 作成後、「.env.local」タブを開く
6. `KV_REST_API_URL` と `KV_REST_API_TOKEN` の値をメモしておく（後で使います）

### ステップ4: GitHubのリポジトリをVercelにデプロイする

1. Vercelダッシュボードで「Add New...」→「Project」
2. GitHubの `nursery-checklist` リポジトリを選択して「Import」
3. 設定画面が出るので、そのまま「Deploy」をクリック（設定変更不要）
4. デプロイ完了まで1〜2分待つ

### ステップ5: 環境変数を設定する

1. デプロイ完了後、プロジェクトの「Settings」→「Environment Variables」を開く
2. 以下の2つを追加する：

   | Name | Value |
   |------|-------|
   | `KV_REST_API_URL` | ステップ3でメモしたURL |
   | `KV_REST_API_TOKEN` | ステップ3でメモしたToken |

3. 追加したら「Save」

### ステップ6: 再デプロイする

1. 「Deployments」タブを開く
2. 最新のデプロイの右にある「...」→「Redeploy」をクリック
3. 完了したら表示されるURL（例: `https://nursery-checklist-xxx.vercel.app`）にアクセス！

---

## 💡 使い方

1. アプリを開くと「合言葉」の入力画面が表示される
2. **夫婦で同じ合言葉**（例: `yamada2025`）を決めて入力
3. 同じ合言葉を入力すれば、どのデバイスからでも同じデータにアクセスできる
4. データは入力のたびに自動保存される（「保存済」と表示される）

> ⚠️ 合言葉はメモしておいてください。忘れると同じデータにアクセスできなくなります。

---

## 🔧 ローカルで動かす場合（任意）

```bash
# 1. 依存パッケージをインストール
npm install

# 2. .env.local を作成
cp .env.local.example .env.local
# → KV_REST_API_URL と KV_REST_API_TOKEN を記入

# 3. 起動
npm run dev

# → http://localhost:3000 でアクセス
```
