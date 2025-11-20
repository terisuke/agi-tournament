// プロンプト生成ユーティリティ

export interface ThemeData {
  type: 'task' | 'debate';
  content: string;
}

/**
 * テーマデータをパース
 */
export function parseTheme(theme: string): ThemeData {
  try {
    const parsed = JSON.parse(theme);
    if (parsed.type && parsed.content) {
      return parsed as ThemeData;
    }
  } catch {
    // JSON形式でない場合は、タスク形式として扱う
  }
  
  // フォールバック: タスク形式として扱う
  return {
    type: 'task',
    content: theme,
  };
}

/**
 * タスク形式のプロンプトを生成
 */
export function generateTaskPrompt(theme: string, playerPosition?: 'player1' | 'player2'): string {
  return theme;
}

/**
 * ディベート形式のプロンプトを生成
 */
export function generateDebatePrompt(
  debateTheme: string,
  playerPosition: 'player1' | 'player2'
): string {
  const position = playerPosition === 'player1' ? '賛成' : '反対';
  
  return `以下のテーマについて、${position}の立場で議論してください。

テーマ: ${debateTheme}

以下の点を考慮して回答してください：
1. ${position}の立場から論理的に主張を展開してください
2. 具体的な例や根拠を示してください
3. 反対意見への反論も含めてください
4. 2025年11月時点のAGI定義基準（DeepMind Levels of AGI、CHC理論、ARC-AGI）に基づいた視点も含めてください

回答は明確で説得力のあるものにしてください。`;
}

/**
 * テーマに基づいてプロンプトを生成
 */
export function generatePrompt(
  theme: string | ThemeData,
  playerPosition: 'player1' | 'player2' = 'player1'
): string {
  const themeData: ThemeData = typeof theme === 'string' 
    ? parseTheme(theme) 
    : theme;

  if (themeData.type === 'debate') {
    return generateDebatePrompt(themeData.content, playerPosition);
  } else {
    return generateTaskPrompt(themeData.content, playerPosition);
  }
}

