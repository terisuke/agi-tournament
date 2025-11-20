// 固定モデルID定義

import type { ModelId } from '@/types';

export const TOURNAMENT_MODELS: readonly ModelId[] = [
  'openai/gpt-5.1',
  'x-ai/grok-4.1-fast',
  'google/gemini-3-pro-preview',
  'anthropic/claude-sonnet-4.5'
] as const;

export const MODEL_DISPLAY_NAMES: Record<ModelId, string> = {
  'openai/gpt-5.1': 'GPT-5.1',
  'x-ai/grok-4.1-fast': 'Grok 4.1 Fast',
  'google/gemini-3-pro-preview': 'Gemini 3 Pro',
  'anthropic/claude-sonnet-4.5': 'Claude Sonnet 4.5'
};

