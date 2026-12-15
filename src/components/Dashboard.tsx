import React, { useMemo } from 'react';
import { SupervisionRecord } from '../services/googleSheets';
import { Star, Layers, TrendingUp, Calendar } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { Language, translations } from '@/src/lib/i18n';

interface DashboardProps {
  data: SupervisionRecord[];
  lang: Language;
}

type LevelGroup = 'primary' | 'secondary' | 'other';

function classifyLevel(level: string): { group: LevelGroup; sortNum: number; shortLabel: string } {
  const lower = level.toLowerCase();
  const numMatch = level.match(/\d+/);
  const sortNum = numMatch ? Number(numMatch[0]) : Number.MAX_SAFE_INTEGER;

  if (
    level.includes('ประถม') ||
    lower.includes('primary') ||
    lower.includes('elementary') ||
    level.includes('小学')
  ) {
    const shortLabel = numMatch && level.includes('ประถม') ? `ป.${numMatch[0]}` : level;
    return { group: 'primary', sortNum, shortLabel };
  }

  if (
    level.includes('มัธยม') ||
    lower.includes('secondary') ||
    lower.includes('high') ||
    level.includes('中学') ||
    level.includes('高中')
  ) {
    const shortLabel = numMatch && level.includes('มัธยม') ? `ม.${numMatch[0]}` : level;
    return { group: 'secondary', sortNum, shortLabel };
  }

  if (level.includes('อนุบาล') && numMatch) {
    return { group: 'other', sortNum: sortNum - 100, shortLabel: `อ.${numMatch[0]}` };
  }

  return { group: 'other', sortNum, shortLabel: level };
}

export default function Dashboard({ data, lang }: DashboardProps) {
  const t = translations[lang].dashboard;

  const { stats, levelGroups, totalUniqueLevels, maxLevelCount } = useMemo(() => {
    const total = data.length;
    const avgScore =
      total > 0 ? data.reduce((acc, curr) => acc + curr.averageScore, 0) / total : 0;

    const levelCounts = new Map<string, number>();
    for (const item of data) {
      if (!item.level) continue;
      levelCounts.set(item.level, (levelCounts.get(item.level) ?? 0) + 1);
    }

    const items = Array.from(levelCounts.entries()).map(([level, count]) => {
      const meta = classifyLevel(level);
      return { level, count, ...meta };
    });

    items.sort((a, b) => {
      if (a.sortNum !== b.sortNum) return a.sortNum - b.sortNum;
      return a.level.localeCompare(b.level);
    });

    const primaryItems = items.filter((i) => i.group === 'primary');
    const secondaryItems = items.filter((i) => i.group === 'secondary');
    const otherItems = items.filter((i) => i.group === 'other');

    const groups: Array<{
      key: LevelGroup;
      title: string;
      subtotal: number;
      accentBg: string;
      accentBorder: string;
      accentText: string;
      barColor: string;
      dotColor: string;
      items: typeof items;
    }> = [];

    if (primaryItems.length > 0) {
      groups.push({
        key: 'primary',
        title: t.primaryGroup,
        subtotal: primaryItems.reduce((s, i) => s + i.count, 0),
        accentBg: 'bg-sky-50/60',
        accentBorder: 'border-sky-100',
        accentText: 'text-sky-700',
        barColor: 'bg-sky-500',
        dotColor: 'bg-sky-500',
        items: primaryItems,
      });
    }

    if (secondaryItems.length > 0) {
      groups.push({
        key: 'secondary',
        title: t.secondaryGroup,
        subtotal: secondaryItems.reduce((s, i) => s + i.count, 0),
        accentBg: 'bg-violet-50/60',
        accentBorder: 'border-violet-100',
        accentText: 'text-violet-700',
        barColor: 'bg-violet-500',
        dotColor: 'bg-violet-500',
        items: secondaryItems,
      });
    }

    if (otherItems.length > 0) {
      groups.push({
        key: 'other',
        title: t.otherGroup,
        subtotal: otherItems.reduce((s, i) => s + i.count, 0),
        accentBg: 'bg-emerald-50/60',
        accentBorder: 'border-emerald-100',
        accentText: 'text-emerald-700',
        barColor: 'bg-emerald-500',
        dotColor: 'bg-emerald-500',
        items: otherItems,
      });
    }

    const maxCount = items.reduce((m, i) => Math.max(m, i.count), 0);

    return {
      stats: [
        {
          label: t.totalCount,
          value: total,
          icon: Calendar,
          color: 'bg-blue-500',
          shadow: 'shadow-blue-100',
        },
        {
          label: t.avgScore,
          value: avgScore.toFixed(2),
          icon: Star,
          color: 'bg-amber-500',
          shadow: 'shadow-amber-100',
        },
      ],
      levelGroups: groups,
      totalUniqueLevels: items.length,
      maxLevelCount: maxCount,
    };
  }, [data, t]);

  const sortedData = useMemo(() => {
    return [...data].sort((a, b) => b.dateTimestamp - a.dateTimestamp);
  }, [data]);

  return (
    <div className="space-y-5 sm:space-y-8">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-800">{t.title}</h2>
        <p className="text-sm sm:text-base text-slate-500">{t.subtitle}</p>
      </div>

      {/* Stats Grid */}
      <div className="space-y-3 sm:space-y-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-6">
          {stats.map((stat, idx) => (
            <div
              key={idx}
              className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4"
            >
              <div
                className={cn(
                  'w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center text-white shadow-lg shrink-0',
                  stat.color,
                  stat.shadow
                )}
              >
                <stat.icon className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider sm:tracking-widest truncate">
                  {stat.label}
                </p>
                <p className="text-xl sm:text-2xl font-black text-slate-800">{stat.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Grade Level Breakdown Card */}
        <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-purple-500 shadow-lg shadow-purple-100 flex items-center justify-center text-white shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-slate-800 truncate">
                  {t.levelCount}
                </h3>
                <p className="text-xs text-slate-400">
                  {totalUniqueLevels} {t.gradesUnit}
                </p>
              </div>
            </div>
          </div>

          {levelGroups.length > 0 ? (
            <div
              className={cn(
                'grid grid-cols-1 gap-4 sm:gap-5',
                levelGroups.length > 1 && 'lg:grid-cols-2'
              )}
            >
              {levelGroups.map((group) => (
                <div
                  key={group.key}
                  className={cn(
                    'rounded-2xl border p-3.5 sm:p-4 space-y-3',
                    group.accentBg,
                    group.accentBorder
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={cn('w-2 h-2 rounded-full', group.dotColor)} />
                      <span className={cn('text-xs sm:text-sm font-bold', group.accentText)}>
                        {group.title}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-slate-500 bg-white/80 px-2.5 py-0.5 rounded-lg border border-slate-200/60">
                      {group.subtotal} {t.timesUnit}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {group.items.map((item) => {
                      const pct =
                        maxLevelCount > 0 ? Math.max(10, Math.round((item.count / maxLevelCount) * 100)) : 0;
                      return (
                        <div
                          key={item.level}
                          title={item.level}
                          className="bg-white rounded-xl border border-slate-200/70 p-3 shadow-2xs flex flex-col justify-between gap-2"
                        >
                          <div className="flex items-baseline justify-between gap-1.5">
                            <span className="text-sm sm:text-base font-bold text-slate-800 truncate">
                              {item.shortLabel}
                            </span>
                            <div className="flex items-baseline gap-1 shrink-0">
                              <span className={cn('text-base sm:text-lg font-black', group.accentText)}>
                                {item.count}
                              </span>
                              <span className="text-[11px] font-medium text-slate-400">
                                {t.timesUnit}
                              </span>
                            </div>
                          </div>
                          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={cn('h-full rounded-full transition-all duration-300', group.barColor)}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs sm:text-sm text-slate-400 italic">{t.noLevelData}</p>
          )}
        </div>
      </div>

      {/* Recent Table / Mobile Cards */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-800 flex items-center gap-2 text-sm sm:text-base">
              <TrendingUp className="w-4 h-4 text-emerald-500 shrink-0" />
              {t.recentTitle}
            </h3>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden divide-y divide-slate-100">
            {sortedData.length > 0 ? (
              sortedData.map((item, idx) => (
                <div key={idx} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">{item.teacher}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {t.supervisor}: {item.supervisor}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'text-sm font-bold px-2.5 py-1 rounded-lg shrink-0',
                        item.averageScore >= 4
                          ? 'bg-emerald-50 text-emerald-700'
                          : item.averageScore >= 3
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-rose-50 text-rose-700'
                      )}
                    >
                      {item.averageScore.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{item.date}</span>
                    <span>•</span>
                    <span className="px-2.5 py-0.5 bg-slate-100 text-slate-600 rounded-md font-bold">
                      {item.level}
                    </span>
                    <span>
                      {t.round} {item.round}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="px-4 py-10 text-center text-sm text-slate-400 italic">{t.empty}</div>
            )}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                    {t.date}
                  </th>
                  <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                    {t.supervisor}
                  </th>
                  <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                    {t.teacher}
                  </th>
                  <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                    {t.level}
                  </th>
                  <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-widest text-center">
                    {t.round}
                  </th>
                  <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-widest text-right">
                    {t.avgCol}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {sortedData.length > 0 ? (
                  sortedData.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 text-sm text-slate-600">{item.date}</td>
                      <td className="px-6 py-4 text-sm text-slate-800 font-semibold">
                        {item.supervisor}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">{item.teacher}</td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-md text-xs font-bold">
                          {item.level}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600 text-center">{item.round}</td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm font-bold text-slate-800">
                          {item.averageScore.toFixed(2)}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400 italic">
                      {t.empty}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
    </div>
  );
}
