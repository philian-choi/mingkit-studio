'use client';

import React from 'react';
import { Episode } from '@/types';
import { Play, FileText, Clock, MapPin, Sparkles } from 'lucide-react';

interface FeaturedEpisodesProps {
  episodes: Episode[];
  onOpenPrompter: (ep: Episode) => void;
  onEditScript: (ep: Episode) => void;
}

export function FeaturedEpisodes({
  episodes,
  onOpenPrompter,
  onEditScript,
}: FeaturedEpisodesProps) {
  const featured = episodes.filter((e) => e.number === 43 || e.number === 42 || e.number === 41);

  if (featured.length === 0) return null;

  return (
    <section className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <div className="p-1 rounded bg-amber-500/10 border border-amber-500/30">
            <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-900 dark:text-white tracking-tight">
              최근 주요 제작 대본 (Featured Episodes)
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              위스키씨어터클럽, 논현동 빈호, 여의도 스시도손 전편 수록
            </p>
          </div>
        </div>
        <span className="text-xs text-amber-600 dark:text-amber-500 font-medium">최신 3개 에피소드</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {featured.map((ep) => (
          <div
            key={ep.id}
            className="group relative flex flex-col justify-between p-5 rounded-lg bg-white dark:bg-[#121215] border border-zinc-200 dark:border-zinc-800 hover:border-amber-500/60 dark:hover:border-amber-500/60 transition-all"
          >
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                  EPISODE {ep.number}
                </span>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center space-x-1">
                  <MapPin className="w-3 h-3 text-zinc-400 dark:text-zinc-500 inline mr-0.5" />
                  {ep.location}
                </span>
              </div>

              <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 line-clamp-2 leading-snug group-hover:text-amber-600 dark:group-hover:text-amber-300 transition-colors mb-2">
                {ep.restaurant}
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 mb-3 leading-relaxed">
                {ep.title}
              </p>

              {/* Hook snippet */}
              <div className="p-2.5 rounded bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/80 mb-3">
                <span className="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-500 block mb-0.5">
                  0~5초 골든 훅 (Golden Hook)
                </span>
                <p className="text-[11px] text-zinc-700 dark:text-zinc-300 italic line-clamp-2 leading-relaxed">
                  "{ep.hook}"
                </p>
              </div>

              {/* Meta stats */}
              <div className="flex items-center space-x-3 text-[11px] text-zinc-500 dark:text-zinc-400 mb-4">
                <span className="flex items-center">
                  <Clock className="w-3 h-3 mr-1 text-zinc-400 dark:text-zinc-500" />
                  예상 {ep.estimatedTime}
                </span>
                <span>•</span>
                <span>{ep.narrationCharCount.toLocaleString()}자</span>
                <span>•</span>
                <span className="text-zinc-400 dark:text-zinc-500">{ep.category}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/60">
              <button
                onClick={() => onOpenPrompter(ep)}
                className="flex items-center justify-center space-x-1.5 py-2 px-3 rounded bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-black" />
                <span>프롬프터</span>
              </button>
              <button
                onClick={() => onEditScript(ep)}
                className="flex items-center justify-center space-x-1.5 py-2 px-3 rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-200 dark:border-zinc-700 text-xs font-medium transition-colors border cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>대본 편집</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
