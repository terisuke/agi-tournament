'use client';

import { useTournamentStore } from '@/store/tournamentStore';
import { MODEL_DISPLAY_NAMES } from '@/lib/models';

export default function TournamentBracket() {
  const { tournament } = useTournamentStore();

  if (!tournament) {
    return (
      <div className="p-4 border-2 border-gray-300 rounded-lg text-center text-gray-800 font-semibold bg-gray-50">
        トーナメントが開始されていません
      </div>
    );
  }

  return (
    <div className="p-6 border-2 border-gray-300 rounded-lg bg-white shadow-sm">
      <h3 className="text-2xl font-bold mb-6 text-gray-900">対戦一覧（総当たり戦）</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tournament.matches.map((match, index) => (
          <div
            key={match.id}
            className={`border-2 rounded-lg p-4 shadow-md ${
              match.status === 'completed'
                ? 'bg-gradient-to-br from-green-100 to-green-50 border-green-400'
                : match.status === 'in-progress'
                ? 'bg-gradient-to-br from-yellow-100 to-yellow-50 border-yellow-400'
                : 'bg-white border-gray-300'
            }`}
          >
            <div className="text-sm font-bold text-gray-900 mb-3 border-b-2 border-gray-300 pb-2">
              対戦 {index + 1}
            </div>
            <div className="space-y-2">
              <div
                className={`p-3 rounded-lg border-2 text-base font-bold ${
                  match.judgeResult?.winner === match.player1
                    ? 'bg-green-200 text-green-900 border-green-500'
                    : match.status === 'completed'
                    ? 'bg-gray-200 text-gray-900 border-gray-400'
                    : 'bg-blue-50 text-gray-900 border-blue-300'
                }`}
              >
                {MODEL_DISPLAY_NAMES[match.player1]}
              </div>
              <div className="text-center text-gray-900 font-bold text-lg">VS</div>
              <div
                className={`p-3 rounded-lg border-2 text-base font-bold ${
                  match.judgeResult?.winner === match.player2
                    ? 'bg-green-200 text-green-900 border-green-500'
                    : match.status === 'completed'
                    ? 'bg-gray-200 text-gray-900 border-gray-400'
                    : 'bg-purple-50 text-gray-900 border-purple-300'
                }`}
              >
                {MODEL_DISPLAY_NAMES[match.player2]}
              </div>
            </div>
            <div className="mt-3 text-sm font-semibold text-gray-900 bg-gray-100 p-2 rounded border border-gray-300">
              審判: {MODEL_DISPLAY_NAMES[match.judge]}
            </div>
            <div className="mt-3">
              <span
                className={`text-sm font-bold px-3 py-2 rounded-lg inline-block ${
                  match.status === 'completed'
                    ? 'bg-green-200 text-green-900 border-2 border-green-400'
                    : match.status === 'in-progress'
                    ? 'bg-yellow-200 text-yellow-900 border-2 border-yellow-400'
                    : 'bg-gray-200 text-gray-900 border-2 border-gray-400'
                }`}
              >
                {match.status === 'completed'
                  ? '✅ 完了'
                  : match.status === 'in-progress'
                  ? '⚡ 進行中'
                  : '⏸️ 待機中'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
