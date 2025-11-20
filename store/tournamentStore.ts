'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Tournament, Match, ModelStatus } from '@/types';

interface TournamentState {
  // APIキー
  apiKey: string | null;
  setApiKey: (key: string | null) => void;
  
  // モデルステータス
  modelStatuses: ModelStatus[];
  setModelStatuses: (statuses: ModelStatus[]) => void;
  
  // トーナメント
  tournament: Tournament | null;
  setTournament: (tournament: Tournament | null) => void;
  
  // 現在の対戦
  currentMatch: Match | null;
  setCurrentMatch: (match: Match | null) => void;
  
  // 対戦結果
  updateMatch: (matchId: string, updates: Partial<Match>) => void;
  
  // リセット
  reset: () => void;
}

const initialState = {
  apiKey: null,
  modelStatuses: [],
  tournament: null,
  currentMatch: null,
};

export const useTournamentStore = create<TournamentState>()(
  persist(
    (set) => ({
      ...initialState,
      
      setApiKey: (key) => set({ apiKey: key }),
      
      setModelStatuses: (statuses) => set({ modelStatuses: statuses }),
      
      setTournament: (tournament) => set({ tournament }),
      
      setCurrentMatch: (match) => set({ currentMatch: match }),
      
      updateMatch: (matchId, updates) =>
        set((state) => {
          if (!state.tournament) return state;
          
          const updatedMatches = state.tournament.matches.map((m) =>
            m.id === matchId ? { ...m, ...updates } : m
          );
          
          const updatedTournament = {
            ...state.tournament,
            matches: updatedMatches,
          };
          
          // 全対戦が完了したらトーナメントを完了にする
          const allCompleted = updatedMatches.every(
            (m) => m.status === 'completed'
          );
          if (allCompleted) {
            updatedTournament.status = 'completed';
          }
          
          return {
            tournament: updatedTournament,
            currentMatch:
              state.currentMatch?.id === matchId
                ? { ...state.currentMatch, ...updates }
                : state.currentMatch,
          };
        }),
      
      reset: () => set((state) => ({
        ...initialState,
        apiKey: state.apiKey, // APIキーは保持
      })),
    }),
    {
      name: 'agi-tournament-storage',
      partialize: (state) => ({
        apiKey: state.apiKey,
        tournament: state.tournament,
      }),
    }
  )
);

