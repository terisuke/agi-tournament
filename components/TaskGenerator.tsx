'use client';

import { getRandomTask } from '@/lib/tasks';
import { useState } from 'react';

interface TaskGeneratorProps {
  onTaskGenerated: (task: string) => void;
}

export default function TaskGenerator({ onTaskGenerated }: TaskGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = () => {
    setIsGenerating(true);
    const task = getRandomTask();
    onTaskGenerated(`${task.title}\n\n${task.description}`);
    setIsGenerating(false);
  };

  return (
    <div className="p-4 border rounded-lg">
      <button
        onClick={handleGenerate}
        disabled={isGenerating}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
      >
        {isGenerating ? '生成中...' : 'ランダムタスクを生成'}
      </button>
    </div>
  );
}

