'use client';

import { useState } from 'react';
import { useTournamentStore } from '@/store/tournamentStore';
import {
  createTournament,
  getNextMatch,
  determineWinner,
  calculateStandings,
} from '@/lib/tournament';
import { executeMatch, executeMatchStreaming } from '@/lib/judge';
import type { Tournament } from '@/types';
import ApiKeyInput from '@/components/ApiKeyInput';
import ModelStatusCheck from '@/components/ModelStatus';
import TournamentBracket from '@/components/TournamentBracket';
import BattleArena from '@/components/BattleArena';
import JudgeResult from '@/components/JudgeResult';
import ThemeSelector from '@/components/ThemeSelector';
import StandingsTable from '@/components/StandingsTable';
import { MODEL_DISPLAY_NAMES } from '@/lib/models';

export default function Home() {
  const {
    apiKey,
    tournament,
    currentMatch,
    setTournament,
    setCurrentMatch,
    updateMatch,
    reset,
  } = useTournamentStore();
  const [isRunning, setIsRunning] = useState(false);
  const [showThemeSelector, setShowThemeSelector] = useState(false);

  const handleStartTournament = () => {
    if (!apiKey) {
      alert('APIキーを設定してください');
      return;
    }
    setShowThemeSelector(true);
  };

  const handleThemeSelected = (theme: string) => {
    // テーマの検証
    if (!theme || theme.trim().length === 0) {
      alert('テーマを選択してください。');
      return;
    }

    const newTournament = createTournament(theme);
    setTournament(newTournament);
    setCurrentMatch(null);
    setShowThemeSelector(false);
  };

  const handleReset = () => {
    if (confirm('トーナメントをリセットしますか？APIキーは保持されます。')) {
      reset();
      setShowThemeSelector(false);
    }
  };

  const handleRunNextMatch = async () => {
    if (!tournament || !apiKey) {
      return;
    }

    setIsRunning(true);
    try {
      const nextMatch = getNextMatch(tournament);
      if (!nextMatch) {
        // トーナメント完了
        const winner = determineWinner(tournament);
        const standings = calculateStandings(tournament);
        if (tournament) {
          setTournament({ 
            ...tournament, 
            winner,
            standings,
            status: 'completed',
          });
        }
        setIsRunning(false);
        return;
      }

      setCurrentMatch(nextMatch);

      // トーナメントのテーマを使用（match.taskを優先、なければtournament.theme）
      let task = nextMatch.task || tournament.theme;
      
      // テーマの検証
      if (!task || task.trim().length === 0) {
        throw new Error('テーマが設定されていません。トーナメントを再作成してください。');
      }
      
      task = task.trim();

      // ストリーミングで対戦を実行
      const completedMatch = await executeMatchStreaming(
        apiKey,
        nextMatch,
        task,
        (updatedMatch) => {
          // リアルタイムでマッチを更新
          updateMatch(updatedMatch.id, updatedMatch);
          setCurrentMatch(updatedMatch);
        }
      );

      // 最終的なマッチを更新
      updateMatch(completedMatch.id, completedMatch);
      setCurrentMatch(completedMatch);

      // 順位を計算
      const standings = calculateStandings(tournament);

      // トーナメントを更新
      const updatedTournament: Tournament = {
        ...tournament,
        matches: tournament.matches.map((m) =>
          m.id === completedMatch.id ? completedMatch : m
        ),
        standings,
        status: 'in-progress',
      };

      // 全対戦が完了したか確認
      const allCompleted = updatedTournament.matches.every(
        (m) => m.status === 'completed'
      );
      
      if (allCompleted) {
        const winner = determineWinner(updatedTournament);
        updatedTournament.winner = winner;
        updatedTournament.status = 'completed';
      }

      setTournament(updatedTournament);

      // 次のマッチがあるか確認
      const next = getNextMatch(updatedTournament);
      if (!next) {
        const finalWinner = determineWinner(updatedTournament);
        const finalStandings = calculateStandings(updatedTournament);
        setTournament({ 
          ...updatedTournament, 
          winner: finalWinner,
          standings: finalStandings,
          status: 'completed',
        });
      }
    } catch (error) {
      console.error('Match execution error:', error);
      alert(`対戦の実行中にエラーが発生しました: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-100 via-blue-50 to-purple-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 bg-white p-6 rounded-lg shadow-lg border-2 border-gray-300">
          <h1 className="text-5xl font-bold text-gray-900 mb-3">
            🏆 AGI Tournament 🏆
          </h1>
          <p className="text-xl text-gray-800 font-semibold">
            2025年11月AGI定義基準に基づくAIモデル総当たり戦
          </p>
        </div>

        <div className="space-y-6">
          {/* APIキー入力 */}
          <ApiKeyInput />

          {/* モデルステータス確認 */}
          {apiKey && <ModelStatusCheck />}

          {/* テーマ選択 */}
          {showThemeSelector && (
            <ThemeSelector onThemeSelected={handleThemeSelected} />
          )}

          {/* トーナメントが存在しない場合、テーマ選択を表示 */}
          {!showThemeSelector && !tournament && apiKey && (
            <div className="p-6 border-2 border-yellow-400 rounded-lg bg-gradient-to-r from-yellow-50 to-amber-50 shadow-md">
              <p className="text-base text-gray-800 font-semibold mb-4">
                トーナメントを開始するには、まずテーマを選択してください。
              </p>
              <button
                onClick={() => setShowThemeSelector(true)}
                className="px-6 py-3 bg-gradient-to-r from-yellow-600 to-amber-600 text-white font-bold rounded-lg hover:from-yellow-700 hover:to-amber-700 shadow-lg transition-all transform hover:scale-105"
              >
                テーマを選択
              </button>
            </div>
          )}

          {/* トーナメントコントロール */}
          {!showThemeSelector && (
            <div className="p-6 border-2 border-gray-300 rounded-lg bg-white shadow-sm">
              <div className="flex gap-4 items-center">
                {!tournament && (
                  <button
                    onClick={handleStartTournament}
                    disabled={!apiKey || isRunning}
                    className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-bold rounded-lg hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg transition-all transform hover:scale-105"
                  >
                    🚀 トーナメント開始
                  </button>
                )}
                {tournament && tournament.status !== 'completed' && (
                  <button
                    onClick={handleRunNextMatch}
                    disabled={!apiKey || isRunning}
                    className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-lg hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg transition-all transform hover:scale-105"
                  >
                    {isRunning ? '⏳ 実行中...' : '▶️ 次の対戦を実行'}
                  </button>
                )}
                {tournament && (
                  <button
                    onClick={handleReset}
                    disabled={isRunning}
                    className="px-6 py-3 bg-gradient-to-r from-red-600 to-pink-600 text-white font-bold rounded-lg hover:from-red-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg transition-all transform hover:scale-105"
                  >
                    🔄 リセット
                  </button>
                )}
                <div className="flex-1">
                  {tournament && (
                    <span
                      className={`px-4 py-2 rounded-lg text-sm font-bold ${
                        tournament.status === 'completed'
                          ? 'bg-green-200 text-green-900 border-2 border-green-400'
                          : tournament.status === 'in-progress'
                          ? 'bg-yellow-200 text-yellow-900 border-2 border-yellow-400'
                          : 'bg-gray-200 text-gray-900 border-2 border-gray-400'
                      }`}
                    >
                      {tournament.status === 'completed'
                        ? '✅ 完了'
                        : tournament.status === 'in-progress'
                        ? '⚡ 進行中'
                        : '⏸️ 未開始'}
                    </span>
                  )}
                </div>
              </div>
              {tournament && (
                <div className="mt-4 p-4 bg-gradient-to-r from-blue-100 to-blue-50 rounded-lg border-2 border-blue-300 shadow-sm">
                  <p className="text-base font-bold text-blue-900">
                    🎯 テーマ: {tournament.theme ? tournament.theme.split('\n')[0] : '未設定'}
                  </p>
                  <p className="text-sm text-blue-900 font-semibold mt-2 bg-white px-3 py-1 rounded border border-blue-200 inline-block">
                    📊 残り対戦数: {tournament.matches.filter(m => m.status !== 'completed').length} / {tournament.matches.length}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* 順位表 */}
          {tournament && <StandingsTable />}

          {/* トーナメントブラケット */}
          {tournament && <TournamentBracket />}

          {/* バトルアリーナ */}
          {currentMatch && <BattleArena />}

          {/* 判定結果 */}
          {currentMatch && <JudgeResult />}

          {/* 優勝者表示 */}
          {tournament && tournament.winner && tournament.standings && tournament.standings.length > 0 && (
            <div className="p-8 bg-gradient-to-br from-yellow-200 via-yellow-100 to-amber-100 border-4 border-yellow-500 rounded-lg text-center shadow-2xl">
              <p className="text-4xl font-bold text-yellow-900 mb-4">
                🏆 優勝 🏆
              </p>
              <p className="text-3xl font-bold text-yellow-950">
                {MODEL_DISPLAY_NAMES[tournament.winner]}
              </p>
              <p className="text-base text-yellow-900 font-bold mt-4 bg-white px-4 py-2 rounded-lg border-2 border-yellow-400 inline-block">
                勝率: {((tournament.standings[0].wins / (tournament.standings[0].wins + tournament.standings[0].losses)) * 100).toFixed(1)}% |
                平均AGIスコア: {tournament.standings[0].averageAgiScore.toFixed(1)}
              </p>
              <div className="mt-6">
                <button
                  onClick={handleReset}
                  className="px-8 py-4 bg-gradient-to-r from-red-600 to-pink-600 text-white font-bold rounded-lg hover:from-red-700 hover:to-pink-700 shadow-xl transition-all transform hover:scale-105 text-lg"
                >
                  🔄 トーナメントをリセット
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
