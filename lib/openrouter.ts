// OpenRouter API クライアント

import type { ModelId } from '@/types';

// ローカルAPIルートを使用（CORS回避のため）
const API_URL = '/api/chat';

export interface OpenRouterResponse {
  id: string;
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface ModelAvailability {
  modelId: ModelId;
  available: boolean;
  error?: string;
}

/**
 * ストリーミングチャンクの型定義
 */
export interface StreamingChunk {
  id: string;
  choices: Array<{
    delta: {
      content?: string;
    };
    finish_reason?: string;
  }>;
  error?: {
    code: string;
    message: string;
  };
}

/**
 * OpenRouter APIにチャット完了リクエストを送信
 */
export async function chatCompletion(
  apiKey: string,
  model: string,
  messages: Array<{ role: string; content: string }>,
  options?: {
    temperature?: number;
    max_tokens?: number;
    response_format?: { type: string };
  }
): Promise<OpenRouterResponse> {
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

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(`OpenRouter API error: ${JSON.stringify(error)}`);
  }

  return response.json();
}

/**
 * モデルの利用可能性をチェック
 */
export async function checkModelAvailability(
  apiKey: string,
  modelId: ModelId
): Promise<ModelAvailability> {
  try {
    // 簡単なテストリクエストを送信してモデルが利用可能か確認
    // GPT-5.1（Azure経由）では最小値が16のため、16に設定
    await chatCompletion(
      apiKey,
      modelId,
      [{ role: 'user', content: 'test' }],
      { max_tokens: 16 }
    );
    return { modelId, available: true };
  } catch (error) {
    return {
      modelId,
      available: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * 複数のモデルの利用可能性を一括チェック
 */
export async function checkModelsAvailability(
  apiKey: string,
  modelIds: readonly ModelId[]
): Promise<ModelAvailability[]> {
  const checks = modelIds.map((modelId) =>
    checkModelAvailability(apiKey, modelId)
  );
  return Promise.all(checks);
}

/**
 * リトライ機能付きチャット完了
 */
export async function chatCompletionWithRetry(
  apiKey: string,
  model: string,
  messages: Array<{ role: string; content: string }>,
  options?: {
    temperature?: number;
    max_tokens?: number;
    response_format?: { type: string };
  },
  maxRetries: number = 3
): Promise<OpenRouterResponse> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await chatCompletion(apiKey, model, messages, options);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      // 指数バックオフでリトライ
      if (attempt < maxRetries - 1) {
        await new Promise((resolve) =>
          setTimeout(resolve, Math.pow(2, attempt) * 1000)
        );
      }
    }
  }

  throw lastError || new Error('Max retries exceeded');
}

/**
 * ストリーミングチャット完了（公式ドキュメントに基づく実装）
 * SSE形式でレスポンスを受信し、chunk.choices[0].delta.contentをyield
 */
export async function* streamingChatCompletion(
  apiKey: string,
  model: string,
  messages: Array<{ role: string; content: string }>,
  options?: {
    temperature?: number;
    max_tokens?: number;
  }
): AsyncGenerator<string, void, unknown> {
  // メッセージコンテンツの検証
  for (const msg of messages) {
    if (!msg.content || typeof msg.content !== 'string' || msg.content.trim().length === 0) {
      throw new Error('メッセージコンテンツが空です。OpenRouter APIは空のコンテンツを許可しません。');
    }
  }

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      apiKey, // APIキーをボディに含める
      model,
      messages,
      stream: true, // ストリーミングを有効化
      ...options,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(`OpenRouter API error: ${JSON.stringify(error)}`);
  }

  if (!response.body) {
    throw new Error('Response body is null');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') {
            return;
          }

          try {
            const parsed: StreamingChunk = JSON.parse(data);

            // OpenRouter mid-stream error detection
            // https://openrouter.ai/docs/api-reference/streaming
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

            // Log finish_reason for debugging (especially 'length' = truncated)
            if (finishReason) {
              console.log(`[${model}] Stream finished with reason: ${finishReason}`);
              if (finishReason === 'length') {
                console.warn(`⚠️  [${model}] Response was truncated due to max_tokens limit!`);
              }
            }

            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              yield content;
            }
          } catch (e) {
            // Re-throw errors (including our detected streaming errors)
            if (e instanceof Error && e.message.includes('OpenRouter')) {
              throw e;
            }
            // Ignore JSON parse errors (incomplete chunks from SSE)
            continue;
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

