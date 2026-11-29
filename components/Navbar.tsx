'use client';

import React from 'react';
import { Film, Plus, Sparkles, ExternalLink, RefreshCw } from 'lucide-react';

interface NavbarProps {
  totalCount: number;
  onNewScript: () => void;
  deployStatus?: string;
  isDeploying?: boolean;
}

export function Navbar({ totalCount, onNewScript, deployStatus, isDeploying }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 w-full bg-[#09090b]/95 backdrop-blur border-b border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Left: Brand */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-zinc-900 border border-zinc-700 flex items-center justify-center text-amber-500 font-bold text-lg">
            <Film className="w-5 h-5 text-amber-500" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-extrabold text-base tracking-tight text-white">MINGKIT STUDIO</span>
              <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                PROMPTER
              </span>
            </div>
            <p className="text-xs text-zinc-400">밍킷 푸드 다큐멘터리 대본 아카이브 & 녹음 스튜디오</p>
          </div>
        </div>

        {/* Right: Actions & Status */}
        <div className="flex items-center space-x-3">
          {/* Vercel Status Badge */}
          <div className="hidden md:flex items-center space-x-2 px-3 py-1.5 rounded-md bg-zinc-900 border border-zinc-800 text-xs">
            {isDeploying ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                <span className="text-amber-300 font-medium">Vercel 배포 진행 중...</span>
              </>
            ) : deployStatus ? (
              <>
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-zinc-300 font-medium">{deployStatus}</span>
              </>
            ) : (
              <>
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-zinc-400">Vercel 배포 준비 완료</span>
              </>
            )}
          </div>

          <div className="hidden sm:flex items-center px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-xs text-zinc-400">
            총 <span className="text-amber-400 font-bold ml-1 mr-0.5">{totalCount}편</span> 수록
          </div>

          <button
            onClick={onNewScript}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>새 대본 작성</span>
          </button>
        </div>
      </div>
    </header>
  );
}
