'use client';

import { useState } from 'react';
import { useTournamentStore } from '@/store/tournamentStore';

export default function ApiKeyInput() {
  const { apiKey, setApiKey } = useTournamentStore();
  const [inputValue, setInputValue] = useState(apiKey || '');
  const [isVisible, setIsVisible] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      setApiKey(inputValue.trim());
    }
  };

  const handleClear = () => {
    setInputValue('');
    setApiKey(null);
  };

  if (apiKey) {
    return (
      <div className="p-5 border-2 border-green-400 rounded-lg bg-gradient-to-r from-green-100 to-green-50 shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-base font-bold text-green-900">
              ✅ APIキーが設定されています
            </p>
            <p className="text-sm text-green-800 mt-2 font-semibold">
              {apiKey.substring(0, 8)}...
            </p>
          </div>
          <button
            onClick={handleClear}
            className="px-4 py-2 text-base font-bold bg-red-200 text-red-900 rounded-lg hover:bg-red-300 border-2 border-red-400 shadow transition-all"
          >
            🗑️ 削除
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 border-2 border-gray-300 rounded-lg bg-white shadow-sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-base font-bold mb-3 text-gray-900">
            🔑 OpenRouter APIキー
          </label>
          <div className="flex gap-3">
            <input
              type={isVisible ? 'text' : 'password'}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="sk-or-v1-..."
              className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 font-medium"
            />
            <button
              type="button"
              onClick={() => setIsVisible(!isVisible)}
              className="px-4 py-3 border-2 border-gray-300 rounded-lg hover:bg-gray-100 font-semibold text-gray-900 transition-all"
            >
              {isVisible ? '👁️ 非表示' : '👁️‍🗨️ 表示'}
            </button>
          </div>
          <p className="text-sm text-gray-800 mt-2 font-medium bg-blue-50 p-3 rounded border border-blue-200">
            💡 APIキーはブラウザのlocalStorageに保存されます
          </p>
        </div>
        <button
          type="submit"
          disabled={!inputValue.trim()}
          className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-lg hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg transition-all text-base"
        >
          💾 保存
        </button>
      </form>
    </div>
  );
}

