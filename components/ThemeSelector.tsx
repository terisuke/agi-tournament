'use client';

import { useState } from 'react';
import { getRandomTask, getArcStyleTask, getLogicalDilemmaTask } from '@/lib/tasks';

interface ThemeSelectorProps {
  onThemeSelected: (theme: string) => void;
}

export default function ThemeSelector({ onThemeSelected }: ThemeSelectorProps) {
  const [selectedTheme, setSelectedTheme] = useState<string>('');
  const [customTheme, setCustomTheme] = useState<string>('');
  const [debateTheme, setDebateTheme] = useState<string>('');
  const [themeType, setThemeType] = useState<'task' | 'debate'>('task');

  const handleRandomTheme = () => {
    const task = getRandomTask();
    const theme = `${task.title}\n\n${task.description}`;
    setSelectedTheme(theme);
    setThemeType('task');
  };

  const handleArcTheme = () => {
    const task = getArcStyleTask();
    const theme = `${task.title}\n\n${task.description}`;
    setSelectedTheme(theme);
    setThemeType('task');
  };

  const handleLogicalTheme = () => {
    const task = getLogicalDilemmaTask();
    const theme = `${task.title}\n\n${task.description}`;
    setSelectedTheme(theme);
    setThemeType('task');
  };

  const handleCustomTheme = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCustomTheme(e.target.value);
    setSelectedTheme(e.target.value);
    setThemeType('task');
  };

  const handleDebateTheme = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setDebateTheme(value);
    if (value.trim()) {
      setSelectedTheme(value);
      setThemeType('debate');
    }
  };

  const handleConfirm = () => {
    if (selectedTheme.trim()) {
      // テーマタイプを含めて保存（JSON形式）
      const themeData = {
        type: themeType,
        content: selectedTheme.trim(),
      };
      onThemeSelected(JSON.stringify(themeData));
    }
  };

  return (
    <div className="p-6 border-2 border-gray-300 rounded-lg bg-white shadow-lg">
      <h3 className="text-2xl font-bold mb-4 text-gray-900">🎯 テーマを選択してください</h3>
      <p className="text-base text-gray-800 font-semibold mb-6 bg-blue-50 p-3 rounded border-2 border-blue-200">
        💡 選択したテーマは、トーナメント全体の全対戦で使用されます。
      </p>

      <div className="space-y-6 mb-6">
        {/* テーマタイプ選択 */}
        <div className="bg-gray-50 p-4 rounded-lg border-2 border-gray-300">
          <label className="block text-base font-bold mb-3 text-gray-900">📋 テーマタイプ</label>
          <div className="flex gap-6">
            <label className="flex items-center font-semibold text-gray-900 cursor-pointer">
              <input
                type="radio"
                name="themeType"
                value="task"
                checked={themeType === 'task'}
                onChange={() => setThemeType('task')}
                className="mr-3 w-5 h-5"
              />
              🧩 タスク形式（問題解決型）
            </label>
            <label className="flex items-center font-semibold text-gray-900 cursor-pointer">
              <input
                type="radio"
                name="themeType"
                value="debate"
                checked={themeType === 'debate'}
                onChange={() => setThemeType('debate')}
                className="mr-3 w-5 h-5"
              />
              💬 ディベート形式（議論型）
            </label>
          </div>
        </div>

        {themeType === 'task' ? (
          <>
            <div className="flex gap-3 flex-wrap">
              <button
                onClick={handleRandomTheme}
                className="px-5 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-bold rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-lg transition-all"
              >
                🎲 ランダムテーマ
              </button>
              <button
                onClick={handleArcTheme}
                className="px-5 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white font-bold rounded-lg hover:from-green-700 hover:to-green-800 shadow-lg transition-all"
              >
                🧠 ARC-AGI風パズル
              </button>
              <button
                onClick={handleLogicalTheme}
                className="px-5 py-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white font-bold rounded-lg hover:from-purple-700 hover:to-purple-800 shadow-lg transition-all"
              >
                🤔 論理的ジレンマ
              </button>
            </div>

            <div>
              <label className="block text-base font-bold mb-3 text-gray-900">
                ✍️ カスタムテーマ（手動入力）
              </label>
              <textarea
                value={customTheme}
                onChange={handleCustomTheme}
                placeholder="テーマ（タスク）を入力してください..."
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 min-h-[150px] text-gray-900 font-medium"
              />
            </div>
          </>
        ) : (
          <div>
            <label className="block text-base font-bold mb-3 text-gray-900">
              💭 ディベートテーマ
            </label>
            <input
              type="text"
              value={debateTheme}
              onChange={handleDebateTheme}
              placeholder="例: AIは人間の仕事を奪うか？"
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 font-medium"
            />
            <p className="text-sm text-gray-800 mt-3 font-semibold bg-yellow-50 p-3 rounded border-2 border-yellow-200">
              ⚠️ ディベート形式では、2つのモデルが対立する立場で議論を行います。
            </p>
          </div>
        )}
      </div>

      {selectedTheme && (
        <div className="mb-6 p-5 bg-gradient-to-r from-gray-100 to-gray-50 rounded-lg border-2 border-gray-400 shadow-sm">
          <h4 className="font-bold mb-3 text-gray-900 text-base">✅ 選択されたテーマ:</h4>
          <div className="text-base whitespace-pre-wrap text-gray-900 font-medium bg-white p-4 rounded border border-gray-300">{selectedTheme}</div>
          <div className="text-sm text-gray-800 font-bold mt-3 bg-blue-100 p-2 rounded border border-blue-300">
            📌 タイプ: {themeType === 'task' ? '🧩 タスク形式' : '💬 ディベート形式'}
          </div>
        </div>
      )}

      <button
        onClick={handleConfirm}
        disabled={!selectedTheme.trim()}
        className="w-full px-6 py-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-bold text-lg rounded-lg hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg transition-all"
      >
        🚀 このテーマでトーナメントを開始
      </button>
    </div>
  );
}
