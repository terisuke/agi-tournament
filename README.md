# AGI Tournament - AIモデル対戦アリーナ

Next.js + TypeScript + OpenRouter APIを使用した、AIモデル同士を競わせるトーナメントアプリケーションです。

## 📖 プロジェクト概要

このアプリケーションは、最新のAIモデル（GPT-5.1, Grok 4.1, Gemini 3 Pro, Claude Sonnet 4.5）を総当たり戦（Round-Robin）形式で対戦させ、**CHC理論（Chollet-Hernández-Cortés AGI Framework）** に基づいて審判AIが評価するシステムです。

### 主な機能

- 🤖 **4つの最新AIモデルの総当たり戦**
- ⚖️ **中立的な審判AIによる公平な評価**
- 📊 **CHC理論に基づくAGIスコア算出**（5つの次元で評価）
- 🎯 **カスタムテーマでの対戦**（ディベート、問題解決など）
- 💾 **ローカルストレージで履歴を保存**
- 🎨 **リアルタイムストリーミング表示**

## 🛠 技術スタック

- **フレームワーク**: Next.js 16 (App Router + API Routes)
- **言語**: TypeScript 5
- **UIライブラリ**: React 19
- **スタイリング**: Tailwind CSS 4
- **状態管理**: Zustand 5 (persist middleware)
- **API**: OpenRouter (統一LLM API) + Next.js API Routes（サーバーサイドプロキシ）
- **デプロイ**: Vercel/Netlify/Node.js環境対応

## 🚀 セットアップ手順

### 1. リポジトリのクローン

```bash
git clone <repository-url>
cd agi-tournament
```

### 2. 依存関係のインストール

```bash
npm install
# または
pnpm install
```

### 3. OpenRouter APIキーの取得

1. [OpenRouter](https://openrouter.ai/)にアクセスしてアカウントを作成
2. APIキーを発行
3. アプリケーション起動後、UIからAPIキーを入力（ローカルストレージに保存されます）

### 4. 開発サーバーの起動

```bash
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開いてください。

### ⚠️ 既存ユーザーへの注意

**GPT-5からGPT-5.1への更新により、古いトーナメントデータがある場合はエラーが発生する可能性があります。**

以下のいずれかの方法でデータをクリアしてください：

**方法1: ブラウザの開発者ツール（推奨）**

1. ブラウザでアプリを開く
2. F12キーを押して開発者ツールを開く
3. **Application** タブ（Chromeの場合）または **Storage** タブ（Firefoxの場合）を選択
4. **Local Storage** → `http://localhost:3000` を選択
5. **Clear All** をクリック
6. ページをリロード（F5）

**方法2: コンソールから実行**

1. ブラウザの開発者ツール（F12）を開く
2. **Console** タブを選択
3. 以下を実行：

```javascript
localStorage.clear();
location.reload();
```

## 📝 開発コマンド

```bash
# 開発サーバー起動
npm run dev

# プロダクションビルド（型チェック含む）
npm run build

# プロダクションサーバー起動
npm run start

# ESLint実行（コミット前に推奨）
npm run lint
```

## 📁 プロジェクト構造

```plaintext
agi-tournament/
├── app/                    # Next.js App Router
│   ├── api/               # API Routes（サーバーサイド）
│   │   └── chat/          # OpenRouter APIプロキシ
│   │       └── route.ts   # ストリーミング対応
│   ├── layout.tsx         # ルートレイアウト
│   ├── page.tsx           # メインページ（トーナメント画面）
│   └── globals.css        # Tailwindベーススタイル
├── components/            # Reactコンポーネント（全て'use client'）
│   ├── ApiKeyInput.tsx   # APIキー入力
│   ├── BattleArena.tsx   # 対戦表示
│   ├── JudgeResult.tsx   # 判定結果表示
│   ├── ModelStatus.tsx   # モデル状態チェック
│   ├── StandingsTable.tsx # 順位表
│   ├── TaskGenerator.tsx  # タスク生成
│   ├── ThemeSelector.tsx  # テーマ選択
│   └── TournamentBracket.tsx # トーナメント表
├── lib/                   # ビジネスロジック
│   ├── agi-criteria.ts   # CHC理論定義と審判プロンプト
│   ├── judge.ts          # 対戦実行・審判ロジック
│   ├── models.ts         # モデルID・表示名
│   ├── openrouter.ts     # OpenRouter APIクライアント
│   ├── prompts.ts        # プロンプト生成
│   ├── tasks.ts          # タスク生成
│   └── tournament.ts     # トーナメント管理
├── store/                 # Zustand状態管理
│   └── tournamentStore.ts # トーナメント状態
├── types/                 # TypeScript型定義
│   └── index.ts          # 型定義
└── public/                # 静的ファイル
```

## 🐛 開発中に遭遇したエラーと解決方法

### エラー1: ストリーミング中のGPT-5.1空レスポンスエラー

#### 問題

```plaintext
Error: Both player responses are required for judging
```

GPT-5.1でディベート対戦時に上記エラーが発生し、審判が実行されない。

#### 原因

OpenRouterのストリーミングAPI（SSE）では、**トークン送信開始後にエラーが発生した場合**、HTTPステータスコードは200のままで、エラーはSSEイベントとして送信されます：

```json
data: {
  "id": "...",
  "error": {"code": "server_error", "message": "..."},
  "choices": [{"delta": {"content": ""}, "finish_reason": "error"}]
}
```

**元のコード（lib/openrouter.ts）の問題点**：

- SSEチャンクの`error`フィールドをチェックしていない
- `finish_reason: "error"`を検出していない
- エラーが発生しても何もyieldせずに正常終了してしまう
- 結果として`player1Response = ""`のまま審判に渡され、エラーとなる

#### 解決策

**1. StreamingChunk型にerrorフィールド追加**（lib/openrouter.ts:32-44）

```typescript
export interface StreamingChunk {
  id: string;
  choices: Array<{
    delta: { content?: string };
    finish_reason?: string;
  }>;
  error?: {
    code: string;
    message: string;
  };
}
```

**2. ストリーミング中のエラー検出ロジック追加**（lib/openrouter.ts:220-234）

```typescript
const parsed: StreamingChunk = JSON.parse(data);

// OpenRouter mid-stream error detection
if (parsed.error) {
  throw new Error(
    `OpenRouter streaming error [${parsed.error.code}]: ${parsed.error.message}`
  );
}

// Check for error finish_reason
const finishReason = parsed.choices?.[0]?.finish_reason;
if (finishReason === 'error') {
  throw new Error(
    `Stream terminated with error finish_reason. Model: ${model}`
  );
}
```

**3. 自動フォールバック機構の実装**（lib/judge.ts:259-288）

```typescript
// エラーを保存
let stream1Error: Error | undefined = undefined;
let stream2Error: Error | undefined = undefined;

// ストリーミング後にチェック
if (player1Empty || player2Empty || stream1Error || stream2Error) {
  console.warn('Streaming failed, falling back to non-streaming mode');

  // 非ストリーミング版（リトライロジック付き）にフォールバック
  return executeMatch(apiKey, match, themeContent);
}
```

#### 効果

- ✅ ストリーミングエラーが正しく検出される
- ✅ エラー時は自動的に非ストリーミング版（指数バックオフリトライ付き）にフォールバック
- ✅ GPT-5.1などのモデルで一時的なエラーが発生しても、確実に応答を取得できる

### エラー2: TypeScript型推論エラー

#### 問題

```plaintext
Type error: Property 'message' does not exist on type 'never'.
  262 |       errorMessages.push(`${MODEL_DISPLAY_NAMES[match.player1]}: ${stream1Error.message}`);
```

#### 原因

TypeScriptのコントロールフロー分析がクロージャ内での変数再代入を正しく追跡できず、`stream1Error`が`never`型と推論されてしまう。

```typescript
let stream1Error: Error | undefined = undefined;

// Promise内で再代入
catch (error) {
  stream1Error = error instanceof Error ? error : new Error(String(error));
}

// 後でアクセス
if (stream1Error) {
  errorMessages.push(`... ${stream1Error.message}`); // ← ここでエラー
}
```

#### 解決策

**型アサーションを使用**（lib/judge.ts:262, 268）

```typescript
if (stream1Error) {
  errorMessages.push(
    `${MODEL_DISPLAY_NAMES[match.player1]}: ${(stream1Error as Error).message}`
  );
}

if (stream2Error) {
  errorMessages.push(
    `${MODEL_DISPLAY_NAMES[match.player2]}: ${(stream2Error as Error).message}`
  );
}
```

#### 効果

- ✅ TypeScriptコンパイルエラーが解消
- ✅ `npm run build`が成功

### エラー3: 審判の判定理由が目立たない（UI改善）

#### 問題

審判AIの判定理由（`reasoning`フィールド）は既にデータとして取得・表示されていたが、UIが地味で見逃しやすかった。

#### 解決策

**JudgeResultコンポーネントのUI大幅改善**（components/JudgeResult.tsx）

1. **審判モデル名を表示追加**

```tsx
<div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
  <div className="flex items-center gap-2">
    <span className="text-sm text-blue-700 font-medium">審判:</span>
    <span className="text-sm text-blue-900 font-semibold">
      {MODEL_DISPLAY_NAMES[currentMatch.judge]}
    </span>
  </div>
</div>
```

2. **判定理由を強調表示**

- 📄 アイコン付きヘッダー
- 左側に青いボーダーライン
- シャドウと背景色で強調
- `whitespace-pre-wrap`で改行を保持

3. **CHC詳細スコアの視覚化改善**

- プログレスバーでスコア表示
- 各次元ごとに色分け
- モデル名とスコアを並列表示

#### 効果

- ✅ 審判の判定理由が一目で分かる
- ✅ どのモデルが審判を担当したかが明確
- ✅ CHCスコアが視覚的に比較しやすい

### エラー4: CORSポリシー違反エラー（Failed to fetch）

#### 問題

```plaintext
Access to fetch at 'https://openrouter.ai/api/v1/chat/completions' from origin 'http://localhost:3000'
has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource.

TypeError: Failed to fetch
    at streamingChatCompletion (lib/openrouter.ts:174:26)
```

Gemini 3 Proなどのモデルの回答生成前にCORSエラーが発生し、全く応答が得られない。

#### 原因

**元の設定の問題点**：

1. `next.config.ts`に`output: 'export'`が設定されていた
   - これは完全静的サイト（Static Site Generation）としてビルドする設定
   - API Routes、Server-Side Rendering、Server Actionsが**全て使えない**

2. クライアント（ブラウザ）から直接OpenRouter APIを呼び出していた
   - ブラウザのセキュリティポリシーにより、異なるオリジン（localhost:3000 → openrouter.ai）への直接リクエストは、CORS（Cross-Origin Resource Sharing）ヘッダーが必要
   - OpenRouter APIがブラウザからの直接アクセス用のCORSヘッダーを返していない

**アーキテクチャの問題**：
```
[Browser] --X--> [OpenRouter API]  ❌ CORS Error
```

#### 解決策

**サーバーサイドプロキシを実装**

**1. 静的エクスポートを無効化**（next.config.ts）

```typescript
const nextConfig: NextConfig = {
  // output: 'export' を削除してAPI Routesを有効化
  images: {
    unoptimized: true,
  },
};
```

**2. API Routeの作成**（app/api/chat/route.ts）

OpenRouter APIへのリクエストをプロキシするサーバーサイドエンドポイントを作成：

```typescript
import { NextRequest } from 'next/server';

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { apiKey, ...requestBody } = body;

  // OpenRouter APIにリクエストを転送
  const response = await fetch(`${OPENROUTER_API_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
      'X-Title': 'AGI Tournament',
    },
    body: JSON.stringify(requestBody),
  });

  // ストリーミングレスポンスの場合はそのまま返す
  if (requestBody.stream) {
    return new Response(response.body, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  }

  const data = await response.json();
  return new Response(JSON.stringify(data), {
    status: response.status,
    headers: { 'Content-Type': 'application/json' },
  });
}
```

**3. クライアントコードの更新**（lib/openrouter.ts）

OpenRouter APIの直接呼び出しをローカルAPIルート経由に変更：

```typescript
// 変更前
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1';

const response = await fetch(`${OPENROUTER_API_URL}/chat/completions`, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ model, messages, ...options }),
});

// 変更後
const API_URL = '/api/chat';

const response = await fetch(API_URL, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    apiKey, // APIキーをボディに含める
    model,
    messages,
    ...options,
  }),
});
```

**新しいアーキテクチャ**：
```
[Browser] --> [Next.js API Route] --> [OpenRouter API] ✅ No CORS
```

#### 効果

- ✅ CORSエラーが完全に解消
- ✅ ストリーミングレスポンスも正常に動作
- ✅ サーバーサイドでAPIキーを処理するため、より安全
- ✅ APIリクエストがサーバーログに記録される（デバッグしやすい）

**注意点**：
- `output: 'export'`を削除したため、完全静的サイトではなくなりました
- デプロイには**Node.js環境が必要**（Vercel、Netlify、自前サーバーなど）
- GitHub Pagesなどの静的ホスティングには直接デプロイできません

### エラー5: 回答が途中で切れる（max_tokens制限）

#### 問題

GeminiやGPTの回答が途中で切れてしまい、議論の結論部分が欠落することがある。特にディベート形式で顕著。

#### 原因

**max_tokensの設定が小さすぎる**

元の設定では`max_tokens: 2000`でしたが、これは詳細な議論には不十分：

```typescript
// 元の設定（lib/judge.ts）
streamingChatCompletion(
  apiKey,
  match.player1,
  [{ role: 'user', content: prompt1 }],
  { temperature: 0.7, max_tokens: 2000 }  // ← 小さすぎる
);
```

**finish_reasonの意味**：
- `"stop"` - 自然に回答が完了（正常）
- `"length"` - **max_tokensに到達して強制終了**（これが問題）
- `"error"` - エラーが発生

**トークン数の目安**：
- 2000 tokens ≈ 1,500文字（日本語）/ 6,000文字（英語）
- 8000 tokens ≈ 6,000文字（日本語）/ 24,000文字（英語）

#### 解決策

**1. max_tokensを4倍に増加**（lib/judge.ts:167, 173, 223, 230）

```typescript
// ストリーミング版
const stream1 = streamingChatCompletion(
  apiKey,
  match.player1,
  [{ role: 'user', content: prompt1 }],
  { temperature: 0.7, max_tokens: 8000 }  // 2000 → 8000
);

// 非ストリーミング版
const [response1, response2] = await Promise.all([
  chatCompletionWithRetry(
    apiKey,
    match.player1,
    [{ role: 'user', content: validatedTask }],
    { temperature: 0.7, max_tokens: 8000 }  // 2000 → 8000
  ),
  // ...
]);
```

**2. finish_reasonのログ記録を追加**（lib/openrouter.ts:233-239）

デバッグ用に終了理由をコンソールに記録：

```typescript
// Log finish_reason for debugging (especially 'length' = truncated)
if (finishReason) {
  console.log(`[${model}] Stream finished with reason: ${finishReason}`);
  if (finishReason === 'length') {
    console.warn(`⚠️  [${model}] Response was truncated due to max_tokens limit!`);
  }
}
```

#### 効果

- ✅ 詳細な議論が最後まで完全に生成される
- ✅ ディベート形式でも十分な論理展開が可能
- ✅ コンソールログで切断原因を即座に診断可能
- ✅ 約6,000文字（日本語）まで対応

**診断例**：
```
[google/gemini-3-pro] Stream finished with reason: stop  // 正常終了
⚠️  [openai/gpt-5.1] Response was truncated due to max_tokens limit!  // 切断警告
```

## 🎯 CHC理論（AGI評価基準）

このアプリケーションは、Chollet-Hernández-Cortés AGI Frameworkに基づいて、AIモデルを以下の5つの次元で評価します：

1. **Frontier Concepts** - 新しい・稀な概念の理解度
2. **Skill Generalization** - スキルの新状況への適用能力
3. **Reasoning** - 推論・構成・探索能力
4. **Real-World Relevance** - 実世界での関連性・実用性
5. **Search Efficiency** - 効率的な解探索

各次元で0-100%のスコアが付けられ、総合AGIスコアと勝敗が決定されます。

## 🌐 デプロイ

このプロジェクトは**API Routes（サーバーサイドプロキシ）を使用**しているため、Node.js環境が必要です。

### Vercel（推奨）

```bash
# Vercelに直接デプロイ（自動的にAPI Routesが有効化されます）
vercel deploy
```

Vercelはゼロコンフィグでサポートされます。

### Netlify

```bash
# Netlify Functionsとして自動的にデプロイされます
netlify deploy --prod
```

### 自前サーバー（Docker）

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

```bash
docker build -t agi-tournament .
docker run -p 3000:3000 agi-tournament
```

### ⚠️ デプロイの注意点

- GitHub Pages、Cloudflare Pages、AWS S3などの**完全静的ホスティングには対応していません**
- API Routesが動作するNode.js環境（Vercel、Netlify、自前サーバーなど）が必須です

## 🔐 セキュリティ

- ⚠️ **APIキーは絶対にコミットしないでください**
- APIキーはローカルストレージに保存されます（Zustand persist middleware経由）
- 共有デモ環境では、サーバーサイドで環境変数からAPIキーを読み込む方式を推奨

## 🤝 コントリビューション

1. このリポジトリをフォーク
2. 機能ブランチを作成 (`git checkout -b feature/amazing-feature`)
3. 変更をコミット (`git commit -m 'Add some amazing feature'`)
4. ブランチにプッシュ (`git push origin feature/amazing-feature`)
5. プルリクエストを作成

**コミット前に必ず**：

```bash
npm run lint
npm run build
```

## 📄 ライセンス

このプロジェクトはMITライセンスの下で公開されています。

## 🙏 謝辞

- [OpenRouter](https://openrouter.ai/) - 統一LLM APIの提供
- [Next.js](https://nextjs.org/) - Reactフレームワーク
- [Tailwind CSS](https://tailwindcss.com/) - ユーティリティファーストCSS
- [Zustand](https://zustand-demo.pmnd.rs/) - 軽量状態管理

---

**開発者向け追加情報**: 詳細なアーキテクチャやコーディング規約は [CLAUDE.md](./CLAUDE.md) を参照してください。
