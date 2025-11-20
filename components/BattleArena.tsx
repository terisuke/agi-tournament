'use client';

import { useTournamentStore } from '@/store/tournamentStore';
import { MODEL_DISPLAY_NAMES } from '@/lib/models';

export default function BattleArena() {
  const { currentMatch } = useTournamentStore();

  if (!currentMatch) {
    return (
      <div className="p-4 border-2 border-gray-300 rounded-lg text-center text-gray-700 font-medium bg-gray-50">
        現在の対戦はありません
      </div>
    );
  }

  const isStreaming = currentMatch.status === 'in-progress' && 
    (!currentMatch.player1Response || !currentMatch.player2Response || 
     !currentMatch.judgeResult);

  return (
    <div className="p-6 border-2 border-gray-300 rounded-lg bg-white shadow-sm">
      <h3 className="text-xl font-bold mb-4 text-gray-900">対戦中</h3>

      {isStreaming && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center gap-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
            <span className="text-sm text-blue-800 font-medium">ストリーミング中...</span>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4 mb-4">
        {/* Player 1 */}
        <div className="border-2 border-gray-300 rounded-lg p-4 bg-gradient-to-br from-blue-50 to-white shadow-md">
          <h4 className="font-bold mb-3 text-gray-900 text-lg border-b-2 border-blue-300 pb-2">
            🔵 {MODEL_DISPLAY_NAMES[currentMatch.player1]}
          </h4>
          {currentMatch.player1Response ? (
            <div className="text-base whitespace-pre-wrap bg-white p-5 rounded-lg border-2 border-gray-300 min-h-[400px] max-h-[600px] overflow-y-auto text-gray-900 leading-relaxed shadow-inner">
              {currentMatch.player1Response}
              {isStreaming && (
                <span className="inline-block w-2 h-5 bg-blue-600 ml-1 animate-pulse"></span>
              )}
            </div>
          ) : (
            <div className="text-base text-gray-800 font-semibold min-h-[400px] flex items-center justify-center bg-white rounded-lg border-2 border-gray-300">
              <div className="flex items-center gap-3">
                <div className="animate-spin rounded-full h-6 w-6 border-b-3 border-blue-600"></div>
                <span>回答待ち...</span>
              </div>
            </div>
          )}
        </div>

        {/* Player 2 */}
        <div className="border-2 border-gray-300 rounded-lg p-4 bg-gradient-to-br from-purple-50 to-white shadow-md">
          <h4 className="font-bold mb-3 text-gray-900 text-lg border-b-2 border-purple-300 pb-2">
            🟣 {MODEL_DISPLAY_NAMES[currentMatch.player2]}
          </h4>
          {currentMatch.player2Response ? (
            <div className="text-base whitespace-pre-wrap bg-white p-5 rounded-lg border-2 border-gray-300 min-h-[400px] max-h-[600px] overflow-y-auto text-gray-900 leading-relaxed shadow-inner">
              {currentMatch.player2Response}
              {isStreaming && (
                <span className="inline-block w-2 h-5 bg-purple-600 ml-1 animate-pulse"></span>
              )}
            </div>
          ) : (
            <div className="text-base text-gray-800 font-semibold min-h-[400px] flex items-center justify-center bg-white rounded-lg border-2 border-gray-300">
              <div className="flex items-center gap-3">
                <div className="animate-spin rounded-full h-6 w-6 border-b-3 border-purple-600"></div>
                <span>回答待ち...</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Task */}
      {currentMatch.task && (
        <div className="mb-4 p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
          <h4 className="font-bold mb-2 text-gray-900">テーマ（タスク）</h4>
          <div className="text-sm whitespace-pre-wrap text-gray-800 leading-relaxed">{currentMatch.task}</div>
        </div>
      )}

      {/* Judge */}
      <div className="text-sm text-gray-900 font-semibold">
        審判: {MODEL_DISPLAY_NAMES[currentMatch.judge]}
      </div>
    </div>
  );
}
