'use client';

import { useEffect, useState } from 'react';
import { useTournamentStore } from '@/store/tournamentStore';
import { checkModelsAvailability } from '@/lib/openrouter';
import { TOURNAMENT_MODELS, MODEL_DISPLAY_NAMES } from '@/lib/models';
import type { ModelStatus } from '@/types';

export default function ModelStatusCheck() {
  const { apiKey, modelStatuses, setModelStatuses } = useTournamentStore();
  const [isChecking, setIsChecking] = useState(false);

  const handleCheck = async () => {
    if (!apiKey) {
      alert('APIキーを設定してください');
      return;
    }

    setIsChecking(true);
    try {
      const statuses = await checkModelsAvailability(apiKey, TOURNAMENT_MODELS);
      setModelStatuses(statuses);
    } catch (error) {
      console.error('Model check error:', error);
      alert('モデルの確認中にエラーが発生しました');
    } finally {
      setIsChecking(false);
    }
  };

  const allAvailable = modelStatuses.length > 0 && modelStatuses.every((s) => s.available);

  return (
    <div className="p-6 border-2 border-gray-300 rounded-lg bg-white shadow-md">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-2xl font-bold text-gray-900">🤖 モデルステータス</h3>
        <button
          onClick={handleCheck}
          disabled={!apiKey || isChecking}
          className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-lg hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg transition-all transform hover:scale-105"
        >
          {isChecking ? '⏳ 確認中...' : '🔍 確認'}
        </button>
      </div>

      {modelStatuses.length === 0 ? (
        <p className="text-base text-gray-800 font-semibold bg-blue-50 p-4 rounded-lg border-2 border-blue-200">
          💡 「確認」ボタンをクリックしてモデルの利用可能性を確認してください
        </p>
      ) : (
        <div className="space-y-3">
          {modelStatuses.map((status) => (
            <div
              key={status.modelId}
              className={`p-4 rounded-lg border-2 shadow-sm ${
                status.available
                  ? 'bg-gradient-to-r from-green-50 to-green-100 border-green-300'
                  : 'bg-gradient-to-r from-red-50 to-red-100 border-red-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-gray-900 text-lg">
                    {MODEL_DISPLAY_NAMES[status.modelId]}
                  </p>
                  <p className="text-sm text-gray-700 font-medium mt-1">{status.modelId}</p>
                </div>
                <div className="flex items-center gap-2">
                  {status.available ? (
                    <span className="px-4 py-2 text-sm font-bold bg-green-200 text-green-900 rounded-lg border-2 border-green-400 shadow">
                      ✅ 利用可能
                    </span>
                  ) : (
                    <span className="px-4 py-2 text-sm font-bold bg-red-200 text-red-900 rounded-lg border-2 border-red-400 shadow">
                      ❌ 利用不可
                    </span>
                  )}
                </div>
              </div>
              {status.error && (
                <p className="text-sm text-red-900 font-bold mt-2 bg-red-200 p-2 rounded border border-red-400">{status.error}</p>
              )}
            </div>
          ))}
          {allAvailable && (
            <div className="mt-4 p-4 bg-gradient-to-r from-green-100 to-emerald-100 rounded-lg border-2 border-green-400 shadow-md">
              <p className="text-base font-bold text-green-900">
                🎉 すべてのモデルが利用可能です。トーナメントを開始できます。
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

