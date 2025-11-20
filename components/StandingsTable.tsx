'use client';

import { useTournamentStore } from '@/store/tournamentStore';
import { calculateStandings } from '@/lib/tournament';
import { MODEL_DISPLAY_NAMES } from '@/lib/models';

export default function StandingsTable() {
  const { tournament } = useTournamentStore();

  if (!tournament) {
    return null;
  }

  const standings = calculateStandings(tournament);

  if (standings.length === 0) {
    return (
      <div className="p-4 border-2 border-gray-300 rounded-lg text-center text-gray-700 font-medium bg-gray-50">
        まだ対戦結果がありません
      </div>
    );
  }

  return (
    <div className="p-6 border-2 border-gray-300 rounded-lg bg-white shadow-sm">
      <h3 className="text-xl font-bold mb-4 text-gray-900">順位表</h3>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-gradient-to-r from-gray-700 to-gray-800 text-white">
              <th className="border-2 border-gray-600 px-4 py-3 text-left font-bold">順位</th>
              <th className="border-2 border-gray-600 px-4 py-3 text-left font-bold">モデル</th>
              <th className="border-2 border-gray-600 px-4 py-3 text-center font-bold">勝</th>
              <th className="border-2 border-gray-600 px-4 py-3 text-center font-bold">負</th>
              <th className="border-2 border-gray-600 px-4 py-3 text-center font-bold">勝率</th>
              <th className="border-2 border-gray-600 px-4 py-3 text-center font-bold">平均AGIスコア</th>
            </tr>
          </thead>
          <tbody>
            {standings.map((standing, index) => {
              const totalMatches = standing.wins + standing.losses;
              const winRate = totalMatches > 0 
                ? ((standing.wins / totalMatches) * 100).toFixed(1)
                : '0.0';
              
              return (
                <tr
                  key={standing.modelId}
                  className={index === 0 ? 'bg-gradient-to-r from-yellow-100 to-yellow-50 font-bold' : index < 3 ? 'bg-gray-50' : 'hover:bg-gray-50'}
                >
                  <td className="border-2 border-gray-300 px-4 py-3 text-gray-900 font-bold">
                    {index === 0 ? '🥇 1位' : index === 1 ? '🥈 2位' : index === 2 ? '🥉 3位' : `${index + 1}位`}
                  </td>
                  <td className="border-2 border-gray-300 px-4 py-3 font-bold text-gray-900">
                    {MODEL_DISPLAY_NAMES[standing.modelId]}
                  </td>
                  <td className="border-2 border-gray-300 px-4 py-3 text-center text-green-700 font-bold text-base">
                    {standing.wins}
                  </td>
                  <td className="border-2 border-gray-300 px-4 py-3 text-center text-red-700 font-bold text-base">
                    {standing.losses}
                  </td>
                  <td className="border-2 border-gray-300 px-4 py-3 text-center text-gray-900 font-semibold">
                    {winRate}%
                  </td>
                  <td className="border-2 border-gray-300 px-4 py-3 text-center text-gray-900 font-semibold">
                    {standing.averageAgiScore.toFixed(1)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

