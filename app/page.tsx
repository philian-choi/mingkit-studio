'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Episode, CategoryFilter } from '@/types';
import { loadEpisodes, syncAndDeployEpisode } from '@/lib/storage';
import { Navbar } from '@/components/Navbar';
import { FeaturedEpisodes } from '@/components/FeaturedEpisodes';
import { EpisodeCard } from '@/components/EpisodeCard';
import { TeleprompterModal } from '@/components/TeleprompterModal';
import { ScriptEditorModal } from '@/components/ScriptEditorModal';
import { Search, Filter, Sparkles, BookOpen, Mic, Film } from 'lucide-react';
import confetti from 'canvas-confetti';

const CATEGORIES: CategoryFilter[] = [
  '전체',
  '위스키 & 바',
  '파인다이닝 & 와인',
  '오마카세 & 스시',
  '한우 & 고기구이',
  '면 & 라멘',
  '노포 & 한식',
];

export default function Home() {
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('전체');

  // Modals
  const [prompterEpisode, setPrompterEpisode] = useState<Episode | null>(null);
  const [editorEpisode, setEditorEpisode] = useState<Episode | null>(null);

  // Deployment Status
  const [deployStatus, setDeployStatus] = useState<string>('');
  const [isDeploying, setIsDeploying] = useState<boolean>(false);

  useEffect(() => {
    setEpisodes(loadEpisodes());
    setMounted(true);
  }, []);

  // Filter episodes
  const filteredEpisodes = useMemo(() => {
    return episodes.filter((ep) => {
      // Category filter
      if (selectedCategory !== '전체') {
        const matchesCategory =
          ep.category.includes(selectedCategory.replace(' & ', '')) ||
          (selectedCategory === '위스키 & 바' && (ep.category.includes('위스키') || ep.category.includes('바'))) ||
          (selectedCategory === '파인다이닝 & 와인' && (ep.category.includes('파인다이닝') || ep.category.includes('와인') || ep.category.includes('프렌치') || ep.category.includes('이탈리안'))) ||
          (selectedCategory === '오마카세 & 스시' && (ep.category.includes('오마카세') || ep.category.includes('스시'))) ||
          (selectedCategory === '한우 & 고기구이' && (ep.category.includes('한우') || ep.category.includes('고기') || ep.category.includes('돼지') || ep.category.includes('장어') || ep.category.includes('닭갈비'))) ||
          (selectedCategory === '면 & 라멘' && (ep.category.includes('냉면') || ep.category.includes('라멘') || ep.category.includes('칼국수') || ep.category.includes('쌀국수'))) ||
          (selectedCategory === '노포 & 한식' && (ep.category.includes('노포') || ep.category.includes('한식') || ep.category.includes('순대국') || ep.category.includes('부대찌개') || ep.category.includes('해산물')));
        if (!matchesCategory) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesQuery =
          ep.title.toLowerCase().includes(q) ||
          ep.restaurant.toLowerCase().includes(q) ||
          ep.location.toLowerCase().includes(q) ||
          ep.number.toString() === q ||
          ep.tags?.some((t) => t.toLowerCase().includes(q));
        if (!matchesQuery) return false;
      }

      return true;
    });
  }, [episodes, selectedCategory, searchQuery]);

  // Handle Save & Deploy
  const handleSaveEpisode = async (updated: Episode) => {
    setIsDeploying(true);
    setDeployStatus('GitHub 커밋 및 Vercel 배포 트리거 중...');

    const res = await syncAndDeployEpisode(updated, episodes);

    // Update state
    setEpisodes((prev) => {
      const idx = prev.findIndex((e) => e.id === updated.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = updated;
        return next;
      }
      return [updated, ...prev];
    });

    if (res.success) {
      setDeployStatus(res.message);
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.8 },
      });
      setTimeout(() => {
        setIsDeploying(false);
      }, 3000);
    } else {
      setDeployStatus('배포 실패: ' + res.message);
      setIsDeploying(false);
    }

    return res;
  };

  // Create new script template
  const handleNewScript = () => {
    const nextNumber = episodes.length > 0 ? Math.max(...episodes.map((e) => e.number)) + 1 : 44;
    const newEp: Episode = {
      id: `ep${nextNumber}`,
      number: nextNumber,
      title: `Ep${nextNumber}. 신규 식당/바 탐방 — 밍킷 미식 다큐멘터리`,
      restaurant: `신규 식당`,
      location: `서울`,
      category: `미식 다큐`,
      hook: `첫 5초 시청자를 사로잡는 강력한 훅 문장을 작성하세요`,
      charCount: 0,
      narrationCharCount: 0,
      estimatedTime: '3분 00초',
      featured: false,
      tags: ['신규', '밍킷'],
      markdown: `# Ep${nextNumber}. 신규 에피소드\n\n대본 내용을 입력하세요.`,
      narration: `여기에 나레이션 녹음용 텍스트를 입력하세요 마침표 없이 리듬감 있게 발화하도록 작성합니다`,
    };

    setEditorEpisode(newEp);
  };

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
        <div className="text-zinc-500 text-sm font-medium">밍킷 스튜디오 로딩 중...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-[#f4f4f5] flex flex-col">
      {/* Top Navbar */}
      <Navbar
        totalCount={episodes.length}
        onNewScript={handleNewScript}
        deployStatus={deployStatus}
        isDeploying={isDeploying}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Banner / Studio Intro */}
        <div className="mb-8 p-6 rounded-xl bg-zinc-950 border border-zinc-800">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2 text-xs font-bold text-amber-500 mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>MINGKIT ARCHIVE & PROMPTER SUITE</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mb-2">
                밍킷 미식 다큐멘터리 대본 스튜디오
              </h1>
              <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
                지금까지 제작된 <strong className="text-zinc-200">{episodes.length}편</strong>의 풀 다큐 대본을 한곳에서 확인하고, 
                전문 프롬프터 속도 제어 & 마이크 실시간 음성 녹음 기능으로 완벽한 나레이션을 완성하세요.
              </p>
            </div>

            <div className="flex items-center space-x-3 text-xs">
              <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center space-x-2.5">
                <Mic className="w-4 h-4 text-amber-400" />
                <div>
                  <div className="text-zinc-400 text-[10px]">스튜디오 기능</div>
                  <div className="font-bold text-zinc-200">마이크 음성 녹음</div>
                </div>
              </div>
              <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center space-x-2.5">
                <Film className="w-4 h-4 text-amber-400" />
                <div>
                  <div className="text-zinc-400 text-[10px]">배포 파이프라인</div>
                  <div className="font-bold text-zinc-200">저장 시 Vercel 즉시 배포</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Featured Section (Ep43, Ep42, Ep41) */}
        <FeaturedEpisodes
          episodes={episodes}
          onOpenPrompter={(ep) => setPrompterEpisode(ep)}
          onEditScript={(ep) => setEditorEpisode(ep)}
        />

        {/* Search & Category Filter Section */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                placeholder="식당명, 지역(여의도, 마포, 삿포로 등), 대본 내용 검색..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#121215] border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:border-amber-500 outline-none"
              />
            </div>

            <span className="text-xs text-zinc-500">
              검색 결과: <strong className="text-zinc-200">{filteredEpisodes.length}개</strong> 에피소드
            </span>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 prompter-scroll">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                  selectedCategory === cat
                    ? 'bg-amber-500 text-black border-amber-500 font-bold'
                    : 'bg-[#121215] text-zinc-400 border-zinc-800 hover:text-zinc-200 hover:border-zinc-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* All Episodes Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEpisodes.map((ep) => (
            <EpisodeCard
              key={ep.id}
              episode={ep}
              onOpenPrompter={(e) => setPrompterEpisode(e)}
              onEditScript={(e) => setEditorEpisode(e)}
            />
          ))}
        </div>

        {filteredEpisodes.length === 0 && (
          <div className="py-20 text-center">
            <p className="text-sm text-zinc-500">검색 조건에 맞는 대본이 없습니다.</p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-16 py-8 border-t border-zinc-800 bg-[#09090b] text-center text-xs text-zinc-500">
        <p className="mb-1 font-semibold text-zinc-400">MINGKIT FOOD DOCUMENTARY STUDIO</p>
        <p>43 Episodes Archive • Live Teleprompter & Voice Recording • Automatic Vercel Pipeline</p>
      </footer>

      {/* Teleprompter Modal */}
      {prompterEpisode && (
        <TeleprompterModal
          episode={prompterEpisode}
          onClose={() => setPrompterEpisode(null)}
        />
      )}

      {/* Script Editor Modal */}
      {editorEpisode && (
        <ScriptEditorModal
          episode={editorEpisode}
          allEpisodes={episodes}
          onClose={() => setEditorEpisode(null)}
          onSave={handleSaveEpisode}
          onLaunchPrompter={(ep) => {
            setEditorEpisode(null);
            setPrompterEpisode(ep);
          }}
        />
      )}
    </div>
  );
}
