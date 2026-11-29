'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Episode, CategoryFilter } from '@/types';
import { loadEpisodes } from '@/lib/storage';
import { Navbar } from '@/components/Navbar';
import { FeaturedEpisodes } from '@/components/FeaturedEpisodes';
import { EpisodeCard } from '@/components/EpisodeCard';
import { TeleprompterModal } from '@/components/TeleprompterModal';
import { Search } from 'lucide-react';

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
  const router = useRouter();
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('전체');

  // Theme State (Dark / Light)
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Prompter Modal
  const [prompterEpisode, setPrompterEpisode] = useState<Episode | null>(null);

  useEffect(() => {
    setEpisodes(loadEpisodes());
    // Load theme
    const savedTheme = localStorage.getItem('mingkit_theme') as 'dark' | 'light' | null;
    if (savedTheme) {
      setTheme(savedTheme);
      if (savedTheme === 'light') {
        document.documentElement.classList.remove('dark');
      } else {
        document.documentElement.classList.add('dark');
      }
    } else {
      document.documentElement.classList.add('dark');
    }
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('mingkit_theme', nextTheme);
    if (nextTheme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  };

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

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col transition-colors">
      {/* Top Navbar */}
      <Navbar
        totalCount={episodes.length}
        onNewScript={() => router.push('/edit/new')}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Featured Section (Ep43, Ep42, Ep41) */}
        <FeaturedEpisodes
          episodes={episodes}
          onOpenPrompter={(ep) => setPrompterEpisode(ep)}
          onEditScript={(ep) => router.push(`/edit/${ep.id}`)}
        />

        {/* Search & Category Filter Section */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
              <input
                type="text"
                placeholder="식당명, 지역(여의도, 마포, 삿포로 등), 대본 내용 검색..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-lg bg-white dark:bg-[#121215] border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:border-amber-500 outline-none transition-colors"
              />
            </div>

            <span className="text-xs text-zinc-500">
              검색 결과: <strong className="text-zinc-800 dark:text-zinc-200">{filteredEpisodes.length}개</strong> 에피소드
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
                    : 'bg-white dark:bg-[#121215] text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-700'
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
              onEditScript={(e) => router.push(`/edit/${e.id}`)}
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
      <footer className="mt-16 py-8 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090b] text-center text-xs text-zinc-500 transition-colors">
        <p className="mb-1 font-semibold text-zinc-700 dark:text-zinc-400">MINGKIT FOOD DOCUMENTARY STUDIO</p>
        <p>43 Episodes Archive • Live Teleprompter & Voice Recording • Automatic Vercel Pipeline</p>
      </footer>

      {/* Teleprompter Modal */}
      {prompterEpisode && (
        <TeleprompterModal
          episode={prompterEpisode}
          onClose={() => setPrompterEpisode(null)}
        />
      )}
    </div>
  );
}
