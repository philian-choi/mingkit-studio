'use client';

import React from 'react';
import { Episode } from '@/types';
import { Play, FileText, Clock, MapPin, Copy, Check, Video } from 'lucide-react';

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
    <div className="flex flex-col justify-between p-4 sm:p-5 rounded-xl bg-white dark:bg-[#121215] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
      <div>
        {/* Top Badges */}
        <div className="flex items-center justify-between mb-2.5">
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

        {/* Clean Restaurant Name (No short description) */}
        <h4 className="font-extrabold text-base text-zinc-900 dark:text-zinc-100 line-clamp-1 mb-3 tracking-tight">
          {episode.restaurant}
        </h4>

        {/* Pacing Stats */}
        <div className="flex items-center space-x-2 text-[11px] text-zinc-500 dark:text-zinc-400 mb-4 bg-zinc-50 dark:bg-zinc-900/60 p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800/60">
          <span className="flex items-center font-medium text-zinc-800 dark:text-zinc-300">
            <Clock className="w-3 h-3 text-amber-500 mr-1" />
            {episode.estimatedTime}
          </span>
          <span className="text-zinc-300 dark:text-zinc-600">|</span>
          <span>낭독 {episode.narrationCharCount.toLocaleString()}자</span>
          {episode.tags && episode.tags.length > 0 && (
            <>
              <span className="text-zinc-300 dark:text-zinc-600">|</span>
              <span className="text-zinc-400 dark:text-zinc-500 truncate max-w-[90px]">#{episode.tags[0]}</span>
            </>
          )}
        </div>
      </div>

      {/* Buttons Row */}
      <div className="flex items-center space-x-2 pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
        {/* Prompter Button */}
        <button
          onClick={() => onOpenPrompter(episode)}
          className="flex-1 flex items-center justify-center space-x-1.5 py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition-colors cursor-pointer whitespace-nowrap min-h-[38px]"
        >
          <Play className="w-3.5 h-3.5 fill-black" />
          <span>프롬프터</span>
        </button>

        {/* YouTube Link Button (Active vs Disabled) */}
        {episode.youtubeUrl ? (
          <a
            href={episode.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/30 text-xs transition-colors cursor-pointer shrink-0 min-h-[38px] min-w-[38px]"
            title="유튜브 영상 시청 (새 창)"
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
            </svg>
          </a>
        ) : (
          <button
            disabled
            className="flex items-center justify-center p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800/40 text-zinc-400 dark:text-zinc-600 border border-zinc-200 dark:border-zinc-800/60 text-xs cursor-not-allowed opacity-40 shrink-0 min-h-[38px] min-w-[38px]"
            title="유튜브 미업로드 영상"
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
            </svg>
          </button>
        )}

        {/* Edit Script Button */}
        <button
          onClick={() => onEditScript(episode)}
          className="flex items-center justify-center p-2 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-300 dark:border-zinc-700 text-xs transition-colors border cursor-pointer shrink-0 min-h-[38px] min-w-[38px]"
          title="대본 편집 (Word 스타일 풀페이지)"
        >
          <FileText className="w-4 h-4" />
        </button>

        {/* Copy Script Button */}
        <button
          onClick={handleCopy}
          className="flex items-center justify-center p-2 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-300 dark:border-zinc-700 text-xs transition-colors border cursor-pointer shrink-0 min-h-[38px] min-w-[38px]"
          title="대본 복사"
        >
          {copied ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
