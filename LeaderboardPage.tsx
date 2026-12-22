import { useEffect, useState } from 'react';
import { Award, Flame, Trophy } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { LeaderboardEntry } from '../types';

export function LeaderboardPage() {
  const { isAuthenticated } = useAuth();
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard')
      .then((res) => setLeaders(res.leaderboard))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load leaderboard.'))
      .finally(() => setLoading(false));
  }, []);

  const body = loading ? (
    <div className="h-80 rounded-xl bg-[#0D1B2A] border border-slate-800 animate-pulse" />
  ) : error ? (
    <div className="p-5 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
      {error}
    </div>
  ) : (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-3 gap-4">
        {leaders.slice(0, 3).map((leader) => (
          <div
            key={leader.id}
            className={`p-5 rounded-xl border ${
              leader.rank === 1
                ? 'bg-[#11243A] border-[#38BDF8]/40'
                : 'bg-[#0D1B2A] border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between text-xs text-[#94A3B8] mb-2">
              <span className="font-mono font-semibold text-[#38BDF8] tabular-nums">
                Rank #{leader.rank}
              </span>
              <Trophy className={`w-4 h-4 ${leader.rank === 1 ? 'text-amber-400' : 'text-[#94A3B8]'}`} />
            </div>
            <div className="font-display text-lg font-bold text-[#F8FAFC]">
              {leader.name}
              {leader.isDemo ? <span className="text-xs font-normal text-[#94A3B8] ml-1.5">Demo</span> : null}
            </div>
            <div className="text-xs text-[#94A3B8] mt-0.5">{leader.department}</div>
            <div className="mt-4 font-mono text-2xl font-bold text-[#38BDF8] tabular-nums">
              {leader.points} <span className="text-xs font-sans text-[#94A3B8]">pts</span>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl bg-[#0D1B2A] border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-[#94A3B8] border-b border-slate-800 bg-[#07111F]/50">
              <tr>
                <th className="px-6 py-3 font-medium">Rank</th>
                <th className="px-6 py-3 font-medium">Student</th>
                <th className="px-6 py-3 font-medium text-right">Points</th>
                <th className="px-6 py-3 font-medium text-right">Streak</th>
                <th className="px-6 py-3 font-medium text-right">Avg Quiz</th>
                <th className="px-6 py-3 font-medium text-right">Badges</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {leaders.map((row) => (
                <tr
                  key={row.id}
                  className={row.isCurrentUser ? 'bg-[#2563EB]/10' : 'hover:bg-[#11243A]/40'}
                >
                  <td className="px-6 py-3.5 font-mono text-[#38BDF8] tabular-nums">#{row.rank}</td>
                  <td className="px-6 py-3.5">
                    <div className="font-medium text-[#F8FAFC]">
                      {row.name}
                      {row.isCurrentUser ? ' (You)' : ''}
                      {row.isDemo ? ' · Demo' : ''}
                    </div>
                    <div className="text-xs text-[#94A3B8]">{row.department}</div>
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono font-semibold text-[#F8FAFC] tabular-nums">
                    {row.points}
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono text-[#CBD5E1] tabular-nums">
                    <span className="inline-flex items-center gap-1 justify-end">
                      <Flame className="w-3.5 h-3.5 text-amber-400" />
                      {row.streak}d
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono text-[#CBD5E1] tabular-nums">
                    {row.avgScore}%
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono text-[#CBD5E1] tabular-nums">
                    <span className="inline-flex items-center gap-1 justify-end">
                      <Award className="w-3.5 h-3.5 text-[#38BDF8]" />
                      {row.badgeCount}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  if (isAuthenticated) {
    return (
      <AppShell title="Student Leaderboard" breadcrumb="Gamification / Rankings">
        {body}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-[#07111F] text-[#F8FAFC]">
      <Navbar />
      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold text-[#F8FAFC]">Student Leaderboard</h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            Points are awarded solely for verified lesson completions, passed quizzes, and streaks. Sample profiles are clearly marked Demo.
          </p>
        </div>
        {body}
      </main>
    </div>
  );
}
