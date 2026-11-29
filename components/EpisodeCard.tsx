'use client';

import React from 'react';
import { Episode } from '@/types';
import { Play, FileText, Clock, MapPin, Copy, Check } from 'lucide-react';

interface EpisodeCardProps {
  episode: Episode;
  onOpenPrompter: (ep: Episode) => void;
  onEditScript: (ep: Episode) => void;
}

export function EpisodeCard({ episode, onOpenPrompter, onEditScript }: EpisodeCardProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(episode.narration || episode.markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col justify-between p-4 rounded-lg bg-white dark:bg-[#121215] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
      <div>
        {/* Top Badges */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
              EP {episode.number}
            </span>
            <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-500">
              {episode.category}
            </span>
          </div>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center">
            <MapPin className="w-3 h-3 text-zinc-400 dark:text-zinc-500 mr-1" />
            {episode.location}
          </span>
        </div>

        {/* Title & Restaurant */}
        <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 line-clamp-1 mb-1">
          {episode.restaurant}
        </h4>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed mb-3">
          {episode.title}
        </p>

        {/* Pacing Stats */}
        <div className="flex items-center space-x-2.5 text-[11px] text-zinc-500 dark:text-zinc-400 mb-3 bg-zinc-50 dark:bg-zinc-900/60 p-2 rounded border border-zinc-200 dark:border-zinc-800/60">
          <span className="flex items-center font-medium text-zinc-800 dark:text-zinc-300">
            <Clock className="w-3 h-3 text-amber-500 mr-1" />
            {episode.estimatedTime}
          </span>
          <span className="text-zinc-300 dark:text-zinc-600">|</span>
          <span>낭독 {episode.narrationCharCount.toLocaleString()}자</span>
          {episode.tags && episode.tags.length > 0 && (
            <>
              <span className="text-zinc-300 dark:text-zinc-600">|</span>
              <span className="text-zinc-400 dark:text-zinc-500 truncate max-w-[100px]">#{episode.tags[0]}</span>
            </>
          )}
        </div>
      </div>

      {/* Buttons */}
      <div className="flex items-center space-x-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
        <button
          onClick={() => onOpenPrompter(episode)}
          className="flex-1 flex items-center justify-center space-x-1.5 py-1.5 px-3 rounded bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
        >
          <Play className="w-3.5 h-3.5 fill-black" />
          <span>프롬프터</span>
        </button>
        <button
          onClick={() => onEditScript(episode)}
          className="flex items-center justify-center p-1.5 rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-300 dark:border-zinc-700 text-xs transition-colors border cursor-pointer shrink-0"
          title="대본 편집"
        >
          <FileText className="w-4 h-4" />
        </button>
        <button
          onClick={handleCopy}
          className="flex items-center justify-center p-1.5 rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-300 dark:border-zinc-700 text-xs transition-colors border cursor-pointer shrink-0"
          title="대본 복사"
        >
          {copied ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
