'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Episode } from '@/types';
import { loadEpisodes, syncAndDeployEpisode } from '@/lib/storage';
import { TeleprompterModal } from '@/components/TeleprompterModal';
import {
  ArrowLeft,
  Save,
  Play,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Highlighter,
  Sparkles,
  RefreshCw,
  Check,
  AlertCircle,
  Sun,
  Moon,
  Undo,
  Redo,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Type,
  Maximize2,
  FileText,
  Code,
  Tag,
  MapPin,
  Clock,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function EditEpisodeClient({ id }: { id: string }) {
  const router = useRouter();

  const [episode, setEpisode] = useState<Episode | null>(null);
  const [allEpisodes, setAllEpisodes] = useState<Episode[]>([]);
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'rich' | 'markdown'>('rich');

  // Theme
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Formatting state
  const [fontFamily, setFontFamily] = useState('Pretendard');
  const [fontSize, setFontSize] = useState('18px');
  const [lineHeight, setLineHeight] = useState('2.0');
  const [textColor, setTextColor] = useState('#ffffff');
  const [isPrompterOpen, setIsPrompterOpen] = useState(false);

  // Deploy / Save status
  const [isSaving, setIsSaving] = useState(false);
  const [saveResult, setSaveResult] = useState<{
    success: boolean;
    message: string;
    warning?: string;
  } | null>(null);

  const editorRef = useRef<HTMLDivElement>(null);

  // Load episode and theme
  useEffect(() => {
    const list = loadEpisodes();
    setAllEpisodes(list);

    const target = list.find((e) => e.id === id);
    if (target) {
      setEpisode({ ...target });
    } else if (id === 'new') {
      const nextNum = list.length > 0 ? Math.max(...list.map((e) => e.number)) + 1 : 44;
      setEpisode({
        id: `ep${nextNum}`,
        number: nextNum,
        title: `Ep${nextNum}. 신규 미식 다큐멘터리`,
        restaurant: '신규 식당',
        location: '서울',
        category: '미식 다큐',
        hook: '첫 5초 시청자를 사로잡는 강력한 훅 문장',
        charCount: 0,
        narrationCharCount: 0,
        estimatedTime: '3분 00초',
        featured: false,
        tags: ['신규', '밍킷'],
        markdown: `# Ep${nextNum}. 신규 에피소드\n\n대본 내용을 입력하세요.`,
        narration: '여기에 나레이션 낭독용 스크립트를 작성하세요 마침표 없이 리듬감 있게 발화하도록 구성합니다',
      });
    }

    const savedTheme = localStorage.getItem('mingkit_theme') as 'dark' | 'light' | null;
    if (savedTheme) {
      setTheme(savedTheme);
      if (savedTheme === 'light') {
        document.documentElement.classList.remove('dark');
        setTextColor('#18181b');
      } else {
        document.documentElement.classList.add('dark');
        setTextColor('#f4f4f5');
      }
    } else {
      document.documentElement.classList.add('dark');
    }

    setMounted(true);
  }, [id]);

  // Set initial content in rich editor
  useEffect(() => {
    if (editorRef.current && episode) {
      if (!editorRef.current.innerHTML.trim() || editorRef.current.innerText.trim() === '') {
        const initialHtml = (episode.narration || episode.markdown)
          .split('\n\n')
          .map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`)
          .join('');
        editorRef.current.innerHTML = initialHtml;
      }
    }
  }, [episode]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('mingkit_theme', next);
    if (next === 'light') {
      document.documentElement.classList.remove('dark');
      setTextColor('#18181b');
    } else {
      document.documentElement.classList.add('dark');
      setTextColor('#f4f4f5');
    }
  };

  // Rich Text Execution
  const executeCommand = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
    if (editorRef.current) {
      editorRef.current.focus();
    }
  };

  // Word & Char counts
  const currentNarrationText = editorRef.current ? editorRef.current.innerText || '' : episode?.narration || '';
  const charCount = currentNarrationText.replace(/\s+/g, '').length;
  const wordCount = currentNarrationText.trim() ? currentNarrationText.trim().split(/\s+/).length : 0;
  const estMins = Math.floor(charCount / 330);
  const estSecs = Math.floor(((charCount % 330) / 330) * 60);
  const estTimeStr = `${estMins}분 ${estSecs.toString().padStart(2, '0')}초`;

  // Mingkit AVD: Remove periods in rich editor
  const handleRemovePeriods = () => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    const cleaned = html.replace(/\./g, ' ');
    editorRef.current.innerHTML = cleaned;
    if (episode) {
      setEpisode({ ...episode, narration: editorRef.current.innerText });
    }
  };

  // Save & Deploy
  const handleSaveAndDeploy = async () => {
    if (!episode) return;
    setIsSaving(true);
    setSaveResult(null);

    const narrationContent = editorRef.current ? editorRef.current.innerText : episode.narration;

    const updated: Episode = {
      ...episode,
      narration: narrationContent,
      charCount: episode.markdown.length,
      narrationCharCount: narrationContent.replace(/\s+/g, '').length,
      estimatedTime: estTimeStr,
      updatedAt: new Date().toISOString(),
    };

    try {
      const res = await syncAndDeployEpisode(updated, allEpisodes);
      setSaveResult({
        success: res.success,
        message: res.message || '저장 및 Vercel 배포 트리거 완료',
        warning: res.warning,
      });

      if (res.success) {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.8 },
        });
      }
    } catch (err: any) {
      setSaveResult({
        success: false,
        message: err.message || '저장 중 오류 발생',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (!mounted || !episode) {
    return (
      <div className="min-h-screen bg-[var(--background)] flex items-center justify-center text-sm text-zinc-500">
        에디터 로딩 중...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col transition-colors">
      {/* 1. Word-style Top Navigation & Document Title Header */}
      <header className="sticky top-0 z-40 w-full bg-white dark:bg-[#0f0f12] border-b border-zinc-200 dark:border-zinc-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          {/* Back & Document Name */}
          <div className="flex items-center space-x-3 min-w-0">
            <button
              onClick={() => router.push('/')}
              className="p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
              title="홈으로 돌아가기"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-500 text-black shrink-0">
              EP {episode.number}
            </span>

            <input
              type="text"
              value={episode.restaurant}
              onChange={(e) => setEpisode({ ...episode, restaurant: e.target.value })}
              className="font-bold text-sm text-zinc-900 dark:text-zinc-100 bg-transparent border-b border-transparent hover:border-zinc-300 dark:hover:border-zinc-700 focus:border-amber-500 outline-none px-1 py-0.5 truncate max-w-[140px] sm:max-w-[200px]"
              title="식당 / 장소명"
            />

            <span className="text-zinc-400 dark:text-zinc-600 hidden sm:inline">|</span>

            <input
              type="text"
              value={episode.title}
              onChange={(e) => setEpisode({ ...episode, title: e.target.value })}
              className="text-xs text-zinc-600 dark:text-zinc-400 bg-transparent border-b border-transparent hover:border-zinc-300 dark:hover:border-zinc-700 focus:border-amber-500 outline-none px-1 py-0.5 truncate hidden md:inline max-w-sm"
              placeholder="영상 풀 타이틀 입력"
            />
          </div>

          {/* Right: Actions */}
          <div className="flex items-center space-x-1.5 sm:space-x-2.5 shrink-0">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-md bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
              title={theme === 'dark' ? '라이트 모드' : '다크 모드'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Launch Prompter Button */}
            <button
              onClick={() => setIsPrompterOpen(true)}
              className="flex items-center space-x-1 sm:space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-amber-600 dark:text-amber-400 text-xs font-bold border border-zinc-200 dark:border-zinc-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-amber-500 shrink-0" />
              <span>프롬프터<span className="hidden sm:inline">에서 읽기</span></span>
            </button>

            {/* Save & Deploy to Vercel */}
            <button
              onClick={handleSaveAndDeploy}
              disabled={isSaving}
              className="flex items-center space-x-1.5 sm:space-x-2 px-3 sm:px-4 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-400 text-black font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              {isSaving ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                  <span>배포 중...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 shrink-0" />
                  <span>저장<span className="hidden sm:inline"> 및 Vercel 배포</span></span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 2. Microsoft Word Style Formatting Ribbon Toolbar */}
        <div className="bg-zinc-50 dark:bg-[#151518] border-t border-zinc-200 dark:border-zinc-800/80 px-4 sm:px-6 py-2 overflow-x-auto prompter-scroll">
          <div className="max-w-7xl mx-auto flex items-center space-x-1 sm:space-x-2 min-w-max text-xs">
            {/* Undo / Redo */}
            <div className="flex items-center space-x-0.5 pr-2 border-r border-zinc-200 dark:border-zinc-800">
              <button
                onClick={() => executeCommand('undo')}
                className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                title="실행 취소 (Ctrl+Z)"
              >
                <Undo className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => executeCommand('redo')}
                className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                title="다시 실행 (Ctrl+Y)"
              >
                <Redo className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Font Family Selector */}
            <div className="pr-2 border-r border-zinc-200 dark:border-zinc-800">
              <select
                value={fontFamily}
                onChange={(e) => {
                  setFontFamily(e.target.value);
                  executeCommand('fontName', e.target.value);
                }}
                className="px-2 py-1 rounded bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-800 dark:text-zinc-200 outline-none"
              >
                <option value="Pretendard">Pretendard</option>
                <option value="Apple SD Gothic Neo">Apple 산돌고딕</option>
                <option value="Nanum Myeongjo">나눔명조 (Serif)</option>
                <option value="Batang">바탕체 (Classic)</option>
                <option value="Courier New">모노스페이스</option>
              </select>
            </div>

            {/* Font Size Selector */}
            <div className="pr-2 border-r border-zinc-200 dark:border-zinc-800 flex items-center space-x-1">
              <select
                value={fontSize}
                onChange={(e) => setFontSize(e.target.value)}
                className="px-2 py-1 rounded bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-800 dark:text-zinc-200 outline-none"
                title="글자 크기"
              >
                <option value="15px">15px</option>
                <option value="16px">16px</option>
                <option value="18px">18px (권장)</option>
                <option value="20px">20px</option>
                <option value="24px">24px</option>
                <option value="28px">28px</option>
                <option value="32px">32px</option>
              </select>
            </div>

            {/* Line Height Selector */}
            <div className="pr-2 border-r border-zinc-200 dark:border-zinc-800 flex items-center space-x-1">
              <span className="text-[11px] text-zinc-500 hidden md:inline">줄간격:</span>
              <select
                value={lineHeight}
                onChange={(e) => setLineHeight(e.target.value)}
                className="px-2 py-1 rounded bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-800 dark:text-zinc-200 outline-none"
                title="줄간격 (Line Spacing)"
              >
                <option value="1.6">1.6 배</option>
                <option value="1.8">1.8 배</option>
                <option value="2.0">2.0 배 (낭독 표준)</option>
                <option value="2.2">2.2 배</option>
                <option value="2.5">2.5 배</option>
              </select>
            </div>

            {/* Basic Formatting: Bold, Italic, Underline, Strikethrough */}
            <div className="flex items-center space-x-0.5 pr-2 border-r border-zinc-200 dark:border-zinc-800">
              <button
                onClick={() => executeCommand('bold')}
                className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-bold"
                title="굵게 (Ctrl+B)"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => executeCommand('italic')}
                className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 italic"
                title="기울임 (Ctrl+I)"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => executeCommand('underline')}
                className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 underline"
                title="밑줄 (Ctrl+U)"
              >
                <Underline className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => executeCommand('strikeThrough')}
                className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200"
                title="취소선"
              >
                <Strikethrough className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Text Alignment */}
            <div className="flex items-center space-x-0.5 pr-2 border-r border-zinc-200 dark:border-zinc-800">
              <button
                onClick={() => executeCommand('justifyLeft')}
                className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200"
                title="좌측 정렬"
              >
                <AlignLeft className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => executeCommand('justifyCenter')}
                className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200"
                title="가운데 정렬"
              >
                <AlignCenter className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => executeCommand('justifyRight')}
                className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200"
                title="우측 정렬"
              >
                <AlignRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => executeCommand('justifyFull')}
                className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200"
                title="양쪽 맞춤"
              >
                <AlignJustify className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Highlighting Presets */}
            <div className="flex items-center space-x-1 pr-2 border-r border-zinc-200 dark:border-zinc-800">
              <Highlighter className="w-3.5 h-3.5 text-zinc-500" />
              <button
                onClick={() => executeCommand('hiliteColor', '#f59e0b40')}
                className="w-4 h-4 rounded bg-amber-500/40 border border-amber-500"
                title="황금색 형광펜 (골든 훅 / 강조)"
              />
              <button
                onClick={() => executeCommand('hiliteColor', '#10b98140')}
                className="w-4 h-4 rounded bg-emerald-500/40 border border-emerald-500"
                title="초록색 형광펜 (호흡 전환)"
              />
              <button
                onClick={() => executeCommand('hiliteColor', 'transparent')}
                className="px-1 text-[10px] text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                title="형광펜 지우기"
              >
                지움
              </button>
            </div>

            {/* Mingkit Special Tools */}
            <div className="flex items-center space-x-1.5 pl-1">
              <button
                onClick={handleRemovePeriods}
                className="flex items-center space-x-1 px-2.5 py-1 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/30 transition-colors font-bold text-[11px] whitespace-nowrap cursor-pointer"
                title="밍킷 규칙: 자막 및 나레이션의 온점('.')을 100% 제거"
              >
                <Sparkles className="w-3 h-3" />
                <span>마침표 100% 제거</span>
              </button>

              <button
                onClick={() => executeCommand('formatBlock', '<h1>')}
                className="px-2 py-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-[11px] font-bold text-zinc-700 dark:text-zinc-300"
                title="대제목"
              >
                H1
              </button>
              <button
                onClick={() => executeCommand('formatBlock', '<h2>')}
                className="px-2 py-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-[11px] font-bold text-zinc-700 dark:text-zinc-300"
                title="중제목"
              >
                H2
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* 3. Main Document Canvas Workspace (Full Page) */}
      <main className="flex-1 py-8 px-4 sm:px-6 lg:px-8 flex justify-center">
        <div className="w-full max-w-4xl flex flex-col space-y-6">
          {/* Metadata Bar */}
          <div className="p-4 rounded-xl bg-white dark:bg-[#121215] border border-zinc-200 dark:border-zinc-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-[11px] font-medium text-zinc-500 block mb-1">식당 / 장소</span>
              <input
                type="text"
                value={episode.restaurant}
                onChange={(e) => setEpisode({ ...episode, restaurant: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-white focus:border-amber-500 outline-none"
              />
            </div>
            <div>
              <span className="text-[11px] font-medium text-zinc-500 block mb-1">지역 / 위치</span>
              <input
                type="text"
                value={episode.location}
                onChange={(e) => setEpisode({ ...episode, location: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-white focus:border-amber-500 outline-none"
              />
            </div>
            <div>
              <span className="text-[11px] font-medium text-zinc-500 block mb-1">카테고리</span>
              <input
                type="text"
                value={episode.category}
                onChange={(e) => setEpisode({ ...episode, category: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-white focus:border-amber-500 outline-none"
              />
            </div>
            <div>
              <span className="text-[11px] font-medium text-zinc-500 block mb-1">태그 (쉼표 구분)</span>
              <input
                type="text"
                value={episode.tags?.join(', ') || ''}
                onChange={(e) =>
                  setEpisode({
                    ...episode,
                    tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
                  })
                }
                className="w-full px-2.5 py-1.5 rounded bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-white focus:border-amber-500 outline-none"
              />
            </div>
          </div>

          {/* Mode Switch Tabs */}
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2">
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setActiveTab('rich')}
                className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'rich'
                    ? 'bg-amber-500 text-black'
                    : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>나레이션 워드 편집기 (WYSIWYG)</span>
              </button>
              <button
                onClick={() => setActiveTab('markdown')}
                className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'markdown'
                    ? 'bg-amber-500 text-black'
                    : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                }`}
              >
                <Code className="w-3.5 h-3.5" />
                <span>대본 전체 Markdown</span>
              </button>
            </div>

            <div className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center space-x-3">
              <span>{charCount.toLocaleString()}자</span>
              <span>•</span>
              <span>{wordCount.toLocaleString()}단어</span>
              <span>•</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400">
                예상 낭독 시간: {estTimeStr}
              </span>
            </div>
          </div>

          {/* Document Sheet Canvas (Word Paper Style, NO SHADOWS) */}
          <div className="min-h-[70vh] rounded-xl bg-white dark:bg-[#121215] border border-zinc-200 dark:border-zinc-800 p-4 sm:p-8 md:p-14 transition-colors">
            {activeTab === 'rich' ? (
              <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                className="outline-none min-h-[60vh] text-zinc-900 dark:text-zinc-100 leading-relaxed font-sans"
                style={{
                  fontFamily: fontFamily,
                  fontSize: fontSize,
                  lineHeight: lineHeight,
                }}
              />
            ) : (
              <textarea
                value={episode.markdown}
                onChange={(e) => setEpisode({ ...episode, markdown: e.target.value })}
                rows={25}
                className="w-full bg-transparent text-zinc-900 dark:text-zinc-100 font-mono text-sm leading-relaxed outline-none resize-y"
                placeholder="# Ep 제목\n\n대본 전체 내용을 Markdown으로 입력하세요..."
              />
            )}
          </div>

          {/* Save Status Banner */}
          {saveResult && (
            <div
              className={`p-3.5 rounded-lg border text-xs flex items-center justify-between ${
                saveResult.success
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-500/50 text-emerald-800 dark:text-emerald-300'
                  : 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-500/50 text-red-800 dark:text-red-300'
              }`}
            >
              <div className="flex items-center space-x-2">
                {saveResult.success ? (
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
                )}
                <span className="font-medium">{saveResult.message}</span>
              </div>
              {saveResult.warning && (
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">{saveResult.warning}</span>
              )}
            </div>
          )}
        </div>
      </main>

      {/* 4. Bottom Sticky Status Bar */}
      <footer className="h-10 px-6 bg-zinc-50 dark:bg-[#0f0f12] border-t border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center justify-between z-30">
        <div className="flex items-center space-x-4">
          <span>문서 페이지: 1 / 1</span>
          <span>글자 수(공백 제외): <strong className="text-zinc-800 dark:text-zinc-200">{charCount.toLocaleString()}</strong>자</span>
          <span>예상 러닝타임: <strong className="text-amber-600 dark:text-amber-400">{estTimeStr}</strong></span>
        </div>

        <div className="text-zinc-400 dark:text-zinc-500">
          * '저장 및 Vercel 자동 배포' 클릭 시 GitHub 커밋 & Vercel 프로덕션 즉시 반영
        </div>
      </footer>

      {/* Teleprompter Modal */}
      {isPrompterOpen && (
        <TeleprompterModal
          episode={{
            ...episode,
            narration: editorRef.current ? editorRef.current.innerText : episode.narration,
          }}
          onClose={() => setIsPrompterOpen(false)}
        />
      )}
    </div>
  );
}
