'use client';

import { useTournamentStore } from '@/store/tournamentStore';
import { MODEL_DISPLAY_NAMES } from '@/lib/models';

export default function JudgeResult() {
  const { currentMatch } = useTournamentStore();

  if (!currentMatch || !currentMatch.judgeResult) {
    return null;
  }

  const result = currentMatch.judgeResult;

  return (
    <div className="p-6 border-2 border-gray-300 rounded-lg bg-white shadow-md">
      <h3 className="text-2xl font-bold mb-6 text-gray-900">🏅 判定結果</h3>

      {/* 審判モデル表示 */}
      <div className="mb-4 p-4 bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-blue-300 rounded-lg shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-base text-gray-900 font-bold">審判:</span>
          <span className="text-base text-blue-900 font-bold">
            {MODEL_DISPLAY_NAMES[currentMatch.judge]}
          </span>
        </div>
      </div>

      {/* 勝者表示 */}
      <div className="mb-4 p-5 bg-gradient-to-r from-green-100 to-emerald-100 border-2 border-green-400 rounded-lg shadow-md">
        <div className="flex items-center justify-between mb-2">
          <span className="font-bold text-gray-900 text-lg">🏆 勝者</span>
          <span className="text-xl font-bold text-green-900">
            {MODEL_DISPLAY_NAMES[result.winner]}
          </span>
        </div>
      </div>

      {/* 判定理由（より目立つデザイン） */}
      <div className="mb-4 p-5 bg-white border-l-4 border-blue-500 rounded-lg shadow-md">
        <h4 className="font-bold text-gray-900 mb-3 flex items-center gap-2 text-lg">
          <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          📝 判定理由
        </h4>
        <div className="text-base text-gray-900 leading-relaxed whitespace-pre-wrap bg-gray-50 p-4 rounded border-2 border-gray-300">
          {result.reasoning}
        </div>
      </div>

      <div className="mb-4 p-5 bg-gradient-to-r from-gray-50 to-gray-100 border-2 border-gray-300 rounded-lg shadow-md">
        <h4 className="font-bold mb-4 text-gray-900 text-lg">📊 AGIスコア比較</h4>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-gray-900 text-base">{MODEL_DISPLAY_NAMES[currentMatch.player1]}</span>
            <div className="flex items-center gap-2">
              <div className="w-32 bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full"
                  style={{
                    width: `${result.agiScoreComparison.modelA}%`,
                  }}
                ></div>
              </div>
              <span className="text-base font-bold text-gray-900">
                {result.agiScoreComparison.modelA}%
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-bold text-gray-900 text-base">{MODEL_DISPLAY_NAMES[currentMatch.player2]}</span>
            <div className="flex items-center gap-2">
              <div className="w-32 bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full"
                  style={{
                    width: `${result.agiScoreComparison.modelB}%`,
                  }}
                ></div>
              </div>
              <span className="text-base font-bold text-gray-900">
                {result.agiScoreComparison.modelB}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {result.chcScores && Object.keys(result.chcScores).length > 0 && (
        <div className="p-5 bg-gradient-to-r from-purple-50 to-purple-100 border-2 border-purple-300 rounded-lg shadow-md">
          <h4 className="font-bold text-gray-900 mb-4 flex items-center gap-2 text-lg">
            <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            🧠 CHC理論 詳細スコア
          </h4>
          <div className="space-y-4">
            {Object.entries(result.chcScores).map(([domain, scores]) => (
              <div key={domain} className="border-l-4 border-purple-400 pl-4 py-2 bg-white rounded shadow-sm">
                <div className="font-bold text-gray-900 mb-3 text-base">{domain}</div>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-gray-900 font-bold w-32 flex-shrink-0">
                      {MODEL_DISPLAY_NAMES[currentMatch.player1]}
                    </span>
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-purple-600 h-2 rounded-full transition-all"
                        style={{ width: `${scores.modelA}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-bold text-purple-900 w-12 text-right">
                      {scores.modelA}%
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-gray-900 font-bold w-32 flex-shrink-0">
                      {MODEL_DISPLAY_NAMES[currentMatch.player2]}
                    </span>
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-purple-600 h-2 rounded-full transition-all"
                        style={{ width: `${scores.modelB}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-bold text-purple-900 w-12 text-right">
                      {scores.modelB}%
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

