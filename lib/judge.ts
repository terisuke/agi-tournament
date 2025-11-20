// 審判システム

import type { Match, JudgeResult, ModelId } from '@/types';
import { chatCompletionWithRetry, streamingChatCompletion } from './openrouter';
import { generateJudgePrompt } from './agi-criteria';
import { MODEL_DISPLAY_NAMES } from './models';
import { generatePrompt, parseTheme, type ThemeData } from './prompts';

/**
 * マークダウンコードブロックからJSONを抽出
 * 一部のAIモデルは ```json ... ``` 形式で返すため
 */
function extractJSON(content: string): string {
  // マークダウンのコードブロックを除去
  const codeBlockMatch = content.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (codeBlockMatch) {
    return codeBlockMatch[1].trim();
  }

  // コードブロックがない場合は、最初の { から最後の } までを抽出
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    return jsonMatch[0].trim();
  }

  // どちらにも該当しない場合は元の文字列を返す
  return content.trim();
}

/**
 * モデルがresponse_format パラメータをサポートしているかチェック
 * OpenAIとGoogleはサポート、AnthropicとX.AIは非サポート
 */
function supportsResponseFormat(modelId: ModelId): boolean {
  return modelId.startsWith('openai/') || modelId.startsWith('google/');
}

/**
 * 審判AIに判定を依頼
 */
export async function judgeMatch(
  apiKey: string,
  match: Match,
  task: string
): Promise<JudgeResult> {
  if (!match.player1Response || !match.player2Response) {
    throw new Error('Both player responses are required for judging');
  }
  
  const judgePrompt = generateJudgePrompt(
    task,
    MODEL_DISPLAY_NAMES[match.player1],
    MODEL_DISPLAY_NAMES[match.player2],
    match.player1Response,
    match.player2Response
  );
  
  try {
    // モデルがresponse_formatをサポートしている場合のみ追加
    const options: {
      temperature: number;
      max_tokens?: number;
      response_format?: { type: string };
    } = {
      temperature: 0.3,
      max_tokens: 8000,
    };

    // OpenAIとGoogleのみresponse_formatをサポート
    if (supportsResponseFormat(match.judge)) {
      options.response_format = { type: 'json_object' };
    }

    const response = await chatCompletionWithRetry(
      apiKey,
      match.judge,
      [
        {
          role: 'system',
          content: 'You are an expert AI judge evaluating AI models based on AGI criteria. You MUST respond with ONLY valid JSON, without any markdown code blocks or additional text.',
        },
        {
          role: 'user',
          content: judgePrompt,
        },
      ],
      options
    );

    const rawContent = response.choices[0]?.message?.content || '{}';

    // マークダウンコードブロックを除去してJSONを抽出
    const content = extractJSON(rawContent);

    console.log('Judge raw response:', rawContent.substring(0, 200));
    console.log('Extracted JSON:', content.substring(0, 200));

    const result = JSON.parse(content) as {
      winner: 'Model A' | 'Model B';
      reasoning: string;
      agi_score_comparison: {
        model_a: number;
        model_b: number;
      };
      chc_scores?: Record<string, { model_a: number; model_b: number }>;
    };
    
    // "Model A" / "Model B" を実際のモデルIDに変換
    const winner: ModelId =
      result.winner === 'Model A' ? match.player1 : match.player2;
    
    // chc_scoresをmodelA/modelB形式に変換
    const chcScores = result.chc_scores
      ? Object.fromEntries(
          Object.entries(result.chc_scores).map(([key, value]) => [
            key,
            {
              modelA: value.model_a ?? 0,
              modelB: value.model_b ?? 0,
            },
          ])
        )
      : undefined;

    return {
      winner,
      reasoning: result.reasoning || 'No reasoning provided',
      agiScoreComparison: {
        modelA: result.agi_score_comparison?.model_a ?? 0,
        modelB: result.agi_score_comparison?.model_b ?? 0,
      },
      chcScores,
    };
  } catch (error) {
    // JSONパースエラーやその他のエラーの場合、詳細ログを出力
    console.error('Judge error:', error);
    console.error('Failed to parse judge response. Raw content may contain markdown.');

    // 簡単なヒューリスティック: より長い回答を勝者とする（フォールバック）
    const winner: ModelId =
      (match.player1Response?.length || 0) >= (match.player2Response?.length || 0)
        ? match.player1
        : match.player2;

    return {
      winner,
      reasoning: `審判エラーが発生しました: ${error instanceof Error ? error.message : 'Unknown error'}。フォールバック判定として、回答の長さで選択しました。`,
      agiScoreComparison: {
        modelA: 50,
        modelB: 50,
      },
    };
  }
}

/**
 * タスクの検証
 */
function validateTask(task: string | undefined): string {
  if (!task || typeof task !== 'string' || task.trim().length === 0) {
    throw new Error('タスクが設定されていません。OpenRouter APIは空のメッセージコンテンツを許可しません。');
  }
  if (task.trim().length < 10) {
    throw new Error('タスクが短すぎます。最低10文字以上のタスクを設定してください。');
  }
  return task.trim();
}

/**
 * 対戦を実行（両モデルに質問し、審判が判定）
 */
export async function executeMatch(
  apiKey: string,
  match: Match,
  task: string
): Promise<Match> {
  // タスクを検証
  const validatedTask = validateTask(task);
  
  // 両モデルに並列で質問
  // max_tokensを8000に増やして長い回答に対応
  const [response1, response2] = await Promise.all([
    chatCompletionWithRetry(
      apiKey,
      match.player1,
      [{ role: 'user', content: validatedTask }],
      { temperature: 0.7, max_tokens: 8000 }
    ),
    chatCompletionWithRetry(
      apiKey,
      match.player2,
      [{ role: 'user', content: validatedTask }],
      { temperature: 0.7, max_tokens: 8000 }
    ),
  ]);
  
  const updatedMatch: Match = {
    ...match,
    task: validatedTask,
    player1Response: response1.choices[0]?.message?.content || '',
    player2Response: response2.choices[0]?.message?.content || '',
    status: 'in-progress',
  };
  
  // 審判が判定
  const judgeResult = await judgeMatch(apiKey, updatedMatch, validatedTask);
  
  return {
    ...updatedMatch,
    judgeResult,
    status: 'completed',
  };
}

/**
 * ストリーミング対応の対戦実行
 * 各モデルの回答をストリーミングで取得し、リアルタイムで更新
 */
export async function executeMatchStreaming(
  apiKey: string,
  match: Match,
  task: string,
  onUpdate: (updatedMatch: Match) => void
): Promise<Match> {
  // タスクを検証
  const validatedTask = validateTask(task);
  
  // テーマデータをパース
  const themeData = parseTheme(validatedTask);
  
  // プロンプトを生成（ディベート形式の場合は立場を分ける）
  const prompt1 = generatePrompt(themeData, 'player1');
  const prompt2 = generatePrompt(themeData, 'player2');
  
  let player1Response = '';
  let player2Response = '';

  // ストリーミングジェネレータを作成
  // max_tokensを8000に増やして長い回答に対応
  const stream1 = streamingChatCompletion(
    apiKey,
    match.player1,
    [{ role: 'user', content: prompt1 }],
    { temperature: 0.7, max_tokens: 8000 }
  );

  const stream2 = streamingChatCompletion(
    apiKey,
    match.player2,
    [{ role: 'user', content: prompt2 }],
    { temperature: 0.7, max_tokens: 8000 }
  );

  // エラーを保存するための変数（型を明示的に宣言）
  let stream1Error: Error | undefined = undefined;
  let stream2Error: Error | undefined = undefined;

  // 両ストリームを並列処理
  const processStreams = async () => {
    const promises = [
      (async () => {
        try {
          for await (const chunk of stream1) {
            player1Response += chunk;
            const updatedMatch: Match = {
              ...match,
              task: validatedTask,
              player1Response,
              player2Response,
              status: 'in-progress',
            };
            onUpdate(updatedMatch);
          }
        } catch (error) {
          stream1Error = error instanceof Error ? error : new Error(String(error));
          console.error(`Player 1 (${MODEL_DISPLAY_NAMES[match.player1]}) streaming error:`, stream1Error);
        }
      })(),
      (async () => {
        try {
          for await (const chunk of stream2) {
            player2Response += chunk;
            const updatedMatch: Match = {
              ...match,
              task: validatedTask,
              player1Response,
              player2Response,
              status: 'in-progress',
            };
            onUpdate(updatedMatch);
          }
        } catch (error) {
          stream2Error = error instanceof Error ? error : new Error(String(error));
          console.error(`Player 2 (${MODEL_DISPLAY_NAMES[match.player2]}) streaming error:`, stream2Error);
        }
      })(),
    ];

    await Promise.all(promises);
  };

  await processStreams();

  // ストリーミングエラーまたは空レスポンスのチェック
  const player1Empty = !player1Response.trim();
  const player2Empty = !player2Response.trim();

  // どちらかのレスポンスが空、またはエラーが発生した場合は非ストリーミング版にフォールバック
  if (player1Empty || player2Empty || stream1Error || stream2Error) {
    const errorMessages: string[] = [];

    if (stream1Error) {
      errorMessages.push(`${MODEL_DISPLAY_NAMES[match.player1]}: ${(stream1Error as Error).message}`);
    } else if (player1Empty) {
      errorMessages.push(`${MODEL_DISPLAY_NAMES[match.player1]}: Empty response`);
    }

    if (stream2Error) {
      errorMessages.push(`${MODEL_DISPLAY_NAMES[match.player2]}: ${(stream2Error as Error).message}`);
    } else if (player2Empty) {
      errorMessages.push(`${MODEL_DISPLAY_NAMES[match.player2]}: Empty response`);
    }

    console.warn(
      'Streaming failed, falling back to non-streaming mode:',
      errorMessages.join('; ')
    );

    // 非ストリーミング版で再試行
    // テーマコンテンツを使用して実行
    const themeContent = themeData.content;
    return executeMatch(apiKey, match, themeContent);
  }

  // 最終的なマッチ状態
  const finalMatch: Match = {
    ...match,
    task: validatedTask,
    player1Response: player1Response.trim(),
    player2Response: player2Response.trim(),
    status: 'in-progress',
  };

  // 審判が判定（非ストリーミング）
  // 審判には元のテーマコンテンツを渡す
  const themeContent = themeData.content;
  const judgeResult = await judgeMatch(apiKey, finalMatch, themeContent);

  return {
    ...finalMatch,
    judgeResult,
    status: 'completed',
  };
}

