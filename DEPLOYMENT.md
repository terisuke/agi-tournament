# Vercel デプロイガイド

このプロジェクトは**そのままVercelにデプロイ可能**です。

## 🚀 クイックスタート（推奨）

### 方法1: GitHub連携（自動デプロイ）

1. [Vercel](https://vercel.com)にログイン
2. **Add New** → **Project** をクリック
3. GitHubリポジトリ `terisuke/agi-tournament` を選択
4. **Deploy** をクリック

これだけで完了！プッシュするたびに自動デプロイされます。

### 方法2: Vercel CLIを使用

```bash
# Vercel CLIをインストール（初回のみ）
npm i -g vercel

# プロジェクトディレクトリで実行
vercel

# プロダクションデプロイ
vercel --prod
```

## ⚙️ 設定（オプション）

### 環境変数（任意）

Vercelダッシュボード → **Settings** → **Environment Variables** で設定：

| 変数名 | 値 | 必須 | 説明 |
|--------|-----|------|------|
| `NEXT_PUBLIC_SITE_URL` | `https://your-app.vercel.app` | ❌ 任意 | HTTP-Refererヘッダーに使用（デフォルト: localhost:3000） |

**注意**: APIキーはユーザーがブラウザで入力するため、環境変数設定は不要です。

### Vercel設定ファイル

`vercel.json` が既に含まれています：

```json
{
  "framework": "nextjs",
  "regions": ["hnd1"],  // 東京リージョン（日本ユーザー向け）
  "functions": {
    "app/api/**/*.ts": {
      "maxDuration": 60  // API Routeのタイムアウト60秒
    }
  }
}
```

#### リージョン変更（オプション）

デフォルトは東京（`hnd1`）ですが、他のリージョンも選択可能：

- `hnd1` - 東京（アジア太平洋）
- `iad1` - ワシントンD.C.（米国東部）
- `sfo1` - サンフランシスコ（米国西部）
- `fra1` - フランクフルト（ヨーロッパ）

## 📊 デプロイ後の確認

### 1. ビルドログを確認

Vercelダッシュボードで以下を確認：

```
✓ Compiled successfully
✓ Generating static pages (5/5)
Route (app)
┌ ○ /
├ ○ /_not-found
└ ƒ /api/chat
```

`ƒ /api/chat` が表示されていればAPI Routeが正常に動作しています。

### 2. アプリケーションにアクセス

```
https://your-app.vercel.app
```

### 3. 動作確認チェックリスト

- [ ] APIキー入力フォームが表示される
- [ ] OpenRouter APIキーを入力できる
- [ ] モデルステータスチェックが動作する
- [ ] トーナメントを開始できる
- [ ] ストリーミングレスポンスが表示される
- [ ] 審判の判定結果が表示される

## 🔧 トラブルシューティング

### エラー: "Function Execution Timeout"

**原因**: API Routeの実行時間が60秒を超えた

**解決策**:
1. `vercel.json` の `maxDuration` を調整（Pro/Enterprise プランで300秒まで可能）
2. または、非ストリーミング版を使用

### エラー: "CORS policy"

**原因**: API Routeが正しくデプロイされていない

**解決策**:
1. ビルドログで `/api/chat` が `ƒ` (Dynamic) として表示されているか確認
2. `next.config.ts` に `output: 'export'` が**ない**ことを確認

### エラー: モデルが応答しない

**原因**: APIキーが正しくない、またはクレジットが不足

**解決策**:
1. [OpenRouter](https://openrouter.ai) でAPIキーとクレジット残高を確認
2. ブラウザの開発者ツール（Console）でエラーメッセージを確認

## 📈 パフォーマンス最適化

### 推奨設定

```json
// vercel.json
{
  "regions": ["hnd1"],  // ユーザーに近いリージョンを選択
  "functions": {
    "app/api/**/*.ts": {
      "maxDuration": 60,
      "memory": 1024  // メモリを増やす（オプション）
    }
  }
}
```

### キャッシュ設定

API Routeはストリーミングを使用するため、キャッシュは不要です。

## 🌐 カスタムドメイン設定

Vercelダッシュボード → **Settings** → **Domains** で独自ドメインを追加：

```
your-domain.com
```

DNSレコードは自動的に設定されます。

## 📝 デプロイメモ

- **ビルド時間**: 約1-2分
- **コールドスタート**: 約500ms-1s（初回リクエスト）
- **レスポンス時間**: ストリーミング開始まで約2-3秒
- **同時接続**: Hobbyプラン: 100件、Pro: 1000件

## 🔐 セキュリティ

- APIキーはクライアント側（localStorage）に保存
- サーバーサイドではAPIキーを保存しない
- HTTPS自動有効（Vercel標準）

## 📚 参考リンク

- [Vercel Documentation](https://vercel.com/docs)
- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [OpenRouter API Docs](https://openrouter.ai/docs)
