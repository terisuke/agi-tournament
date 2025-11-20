// トーナメントロジック（総当たり戦）

import type { Match, Tournament, ModelId, ModelStanding } from '@/types';
import { TOURNAMENT_MODELS } from './models';

/**
 * 対戦モデル以外から審判をランダムに選択
 */
export function selectJudge(
  player1: ModelId,
  player2: ModelId,
  usedJudges: ModelId[] = []
): ModelId {
  const availableJudges = TOURNAMENT_MODELS.filter(
    (model) => model !== player1 && model !== player2 && !usedJudges.includes(model)
  );
  
  if (availableJudges.length === 0) {
    // フォールバック: 使用済みでも選択
    const fallbackJudges = TOURNAMENT_MODELS.filter(
      (model) => model !== player1 && model !== player2
    );
    return fallbackJudges[Math.floor(Math.random() * fallbackJudges.length)];
  }
  
  return availableJudges[Math.floor(Math.random() * availableJudges.length)];
}

/**
 * テーマの検証
 */
export function validateTheme(theme: string | undefined): string {
  if (!theme || typeof theme !== 'string' || theme.trim().length === 0) {
    throw new Error('テーマが設定されていません。テーマを選択してください。');
  }
  // 最小トークン数の要件を満たすため、最低限の長さをチェック
  if (theme.trim().length < 10) {
    throw new Error('テーマが短すぎます。最低10文字以上のテーマを入力してください。');
  }
  return theme.trim();
}

/**
 * 新しいトーナメントを生成（総当たり戦）
 * 4モデルから2つを選ぶ全組み合わせ（6通り）を生成
 */
export function createTournament(theme: string): Tournament {
  // テーマを検証
  const validatedTheme = validateTheme(theme);
  
  const matches: Match[] = [];
  const usedJudges: ModelId[] = [];
  
  // 4モデルから2つを選ぶ全組み合わせを生成
  for (let i = 0; i < TOURNAMENT_MODELS.length; i++) {
    for (let j = i + 1; j < TOURNAMENT_MODELS.length; j++) {
      const player1 = TOURNAMENT_MODELS[i];
      const player2 = TOURNAMENT_MODELS[j];
      
      const judge = selectJudge(player1, player2, usedJudges);
      usedJudges.push(judge);
      
      const match: Match = {
        id: `match-${Date.now()}-${matches.length + 1}`,
        round: 'round-robin',
        player1,
        player2,
        judge,
        task: theme,
        status: 'pending',
      };
      
      matches.push(match);
    }
  }
  
  return {
    id: `tournament-${Date.now()}`,
    theme: validatedTheme,
    matches,
    status: 'not-started',
    createdAt: Date.now(),
  };
}

/**
 * 次の対戦を取得
 */
export function getNextMatch(tournament: Tournament): Match | null {
  const incompleteMatch = tournament.matches.find(
    (m) => m.status !== 'completed'
  );
  
  return incompleteMatch || null;
}

/**
 * 順位を計算
 */
export function calculateStandings(tournament: Tournament): ModelStanding[] {
  const standingsMap = new Map<ModelId, {
    wins: number;
    losses: number;
    totalAgiScore: number;
    matchCount: number;
  }>();
  
  // 初期化
  TOURNAMENT_MODELS.forEach((modelId) => {
    standingsMap.set(modelId, {
      wins: 0,
      losses: 0,
      totalAgiScore: 0,
      matchCount: 0,
    });
  });
  
  // 各対戦の結果を集計
  tournament.matches.forEach((match) => {
    if (!match.judgeResult) return;

    const result = match.judgeResult;
    const winner = result.winner;
    const loser = winner === match.player1 ? match.player2 : match.player1;

    // 古いモデルID（gpt-5など）が残っている場合はスキップ
    if (!standingsMap.has(winner) || !standingsMap.has(loser)) {
      console.warn(`Skipping match with unknown model IDs: winner=${winner}, loser=${loser}`);
      return;
    }

    // 勝敗を記録
    const winnerStats = standingsMap.get(winner)!;
    winnerStats.wins++;
    winnerStats.totalAgiScore += winner === match.player1
      ? result.agiScoreComparison.modelA
      : result.agiScoreComparison.modelB;
    winnerStats.matchCount++;

    const loserStats = standingsMap.get(loser)!;
    loserStats.losses++;
    loserStats.totalAgiScore += loser === match.player1
      ? result.agiScoreComparison.modelA
      : result.agiScoreComparison.modelB;
    loserStats.matchCount++;
  });
  
  // ModelStanding形式に変換
  const standings: ModelStanding[] = Array.from(standingsMap.entries()).map(
    ([modelId, stats]) => ({
      modelId,
      wins: stats.wins,
      losses: stats.losses,
      totalAgiScore: stats.totalAgiScore,
      averageAgiScore: stats.matchCount > 0 
        ? stats.totalAgiScore / stats.matchCount 
        : 0,
    })
  );
  
  // 順位付け: 勝率優先、次に平均AGIスコア
  standings.sort((a, b) => {
    const winRateA = a.wins + a.losses > 0 ? a.wins / (a.wins + a.losses) : 0;
    const winRateB = b.wins + b.losses > 0 ? b.wins / (b.wins + b.losses) : 0;
    
    if (winRateA !== winRateB) {
      return winRateB - winRateA; // 勝率の高い順
    }
    
    return b.averageAgiScore - a.averageAgiScore; // 平均AGIスコアの高い順
  });
  
  return standings;
}

/**
 * トーナメントの勝者を決定（総当たり戦では順位1位）
 */
export function determineWinner(tournament: Tournament): ModelId | undefined {
  const standings = calculateStandings(tournament);
  if (standings.length === 0) {
    return undefined;
  }
  
  return standings[0].modelId;
}
