// トーナメント関連の型定義

export type ModelId =
  | 'openai/gpt-5.1'
  | 'x-ai/grok-4.1-fast'
  | 'google/gemini-3-pro-preview'
  | 'anthropic/claude-sonnet-4.5';

export interface Match {
  id: string;
  round: 'round-robin'; // 総当たり戦のみ
  player1: ModelId;
  player2: ModelId;
  judge: ModelId;
  task: string;
  player1Response?: string;
  player2Response?: string;
  judgeResult?: JudgeResult;
  status: 'pending' | 'in-progress' | 'completed';
}

export interface JudgeResult {
  winner: ModelId;
  reasoning: string;
  agiScoreComparison: {
    modelA: number;
    modelB: number;
  };
  chcScores?: {
    [key: string]: {
      modelA: number;
      modelB: number;
    };
  };
}

export interface ModelStanding {
  modelId: ModelId;
  wins: number;
  losses: number;
  totalAgiScore: number;
  averageAgiScore: number;
}

export interface Tournament {
  id: string;
  theme: string; // トーナメント全体のテーマ
  matches: Match[];
  status: 'not-started' | 'in-progress' | 'completed';
  standings?: ModelStanding[]; // 順位表
  winner?: ModelId; // 優勝者（総当たり戦では順位1位）
  createdAt: number;
}

export interface ModelStatus {
  modelId: ModelId;
  available: boolean;
  error?: string;
}

