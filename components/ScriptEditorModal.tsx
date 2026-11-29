'use client';

import React, { useState } from 'react';
import { Episode } from '@/types';
import {
  X,
  Save,
  Play,
  Sparkles,
  Check,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

interface ScriptEditorModalProps {
  episode: Episode;
  allEpisodes: Episode[];
  onClose: () => void;
  onSave: (updated: Episode) => Promise<any>;
  onLaunchPrompter: (ep: Episode) => void;
}

export function ScriptEditorModal({
  episode,
  allEpisodes,
  onClose,
  onSave,
  onLaunchPrompter,
}: ScriptEditorModalProps) {
  // Form State
  const [formData, setFormData] = useState<Episode>({ ...episode });
  const [activeTab, setActiveTab] = useState<'narration' | 'markdown'>('narration');
  const [isSaving, setIsSaving] = useState(false);
  const [saveResult, setSaveResult] = useState<{
    success: boolean;
    message: string;
    warning?: string;
  } | null>(null);

  // Stats calculation
  const charCount = formData.narration
    ? formData.narration.replace(/\s+/g, '').length
    : formData.markdown.replace(/\s+/g, '').length;
  const estMins = Math.floor(charCount / 330);
  const estSecs = Math.floor(((charCount % 330) / 330) * 60);
  const estTimeStr = `${estMins}분 ${estSecs.toString().padStart(2, '0')}초`;

  // Remove periods button (Mingkit rule)
  const handleRemovePeriods = () => {
    const cleaned = formData.narration.replace(/\./g, ' ');
    setFormData((prev) => ({
      ...prev,
      narration: cleaned,
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveResult(null);

    const updated: Episode = {
      ...formData,
      charCount: formData.markdown.length,
      narrationCharCount: charCount,
      estimatedTime: estTimeStr,
      updatedAt: new Date().toISOString(),
    };

    try {
      const res = await onSave(updated);
      setSaveResult({
        success: res.success,
        message: res.message || '저장 및 Vercel 배포 완료',
        warning: res.warning,
      });
    } catch (err: any) {
      setSaveResult({
        success: false,
        message: err.message || '저장 실패',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-5xl bg-white dark:bg-[#121215] border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="h-14 px-6 bg-zinc-50 dark:bg-zinc-900/90 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-500 text-black">
              EP {formData.number}
            </span>
            <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100 truncate max-w-md">
              대본 편집 및 Vercel 배포 스튜디오
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => onLaunchPrompter(formData)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-amber-600 dark:text-amber-400 text-xs font-semibold border border-zinc-200 dark:border-zinc-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-amber-500" />
              <span>프롬프터에서 읽기</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-zinc-50 dark:bg-zinc-900/40 p-4 rounded-lg border border-zinc-200 dark:border-zinc-800/80">
            <div>
              <label className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 block mb-1">
                에피소드 번호
              </label>
              <input
                type="number"
                value={formData.number}
                onChange={(e) =>
                  setFormData({ ...formData, number: Number(e.target.value) })
                }
                className="w-full px-2.5 py-1.5 rounded bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-900 dark:text-white focus:border-amber-500 outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 block mb-1">식당 / 장소명</label>
              <input
                type="text"
                value={formData.restaurant}
                onChange={(e) => setFormData({ ...formData, restaurant: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-900 dark:text-white focus:border-amber-500 outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 block mb-1">지역 / 위치</label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-900 dark:text-white focus:border-amber-500 outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 block mb-1">카테고리</label>
              <input
                type="text"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-900 dark:text-white focus:border-amber-500 outline-none"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 block mb-1">
                영상 풀 타이틀
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-1.5 rounded bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-900 dark:text-white focus:border-amber-500 outline-none"
              />
            </div>
          </div>

          {/* Editor Tabs & Quick Tools */}
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2">
            <div className="flex space-x-2">
              <button
                onClick={() => setActiveTab('narration')}
                className={`px-3 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'narration'
                    ? 'bg-amber-500 text-black'
                    : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                }`}
              >
                나레이션 전용 (낭독/프롬프터용)
              </button>
              <button
                onClick={() => setActiveTab('markdown')}
                className={`px-3 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'markdown'
                    ? 'bg-amber-500 text-black'
                    : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                }`}
              >
                대본 원문 전체 (Markdown)
              </button>
            </div>

            <div className="flex items-center space-x-3 text-xs">
              {activeTab === 'narration' && (
                <button
                  onClick={handleRemovePeriods}
                  className="flex items-center space-x-1 px-2.5 py-1 rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-amber-600 dark:text-amber-400 border border-zinc-200 dark:border-zinc-700 transition-colors cursor-pointer"
                  title="밍킷 규칙: 자막 및 나레이션의 마침표('.')를 100% 제거"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>마침표 100% 제거</span>
                </button>
              )}
              <span className="text-zinc-500 dark:text-zinc-400">
                {charCount.toLocaleString()}자 (예상 낭독 시간: {estTimeStr})
              </span>
            </div>
          </div>

          {/* Textarea Area */}
          <div>
            {activeTab === 'narration' ? (
              <textarea
                value={formData.narration}
                onChange={(e) => setFormData({ ...formData, narration: e.target.value })}
                rows={16}
                placeholder="나레이션 전용 낭독 스크립트를 입력하세요..."
                className="w-full p-4 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm leading-relaxed font-sans focus:border-amber-500 outline-none resize-y"
              />
            ) : (
              <textarea
                value={formData.markdown}
                onChange={(e) => setFormData({ ...formData, markdown: e.target.value })}
                rows={16}
                placeholder="# Ep 제목\n\n대본 전체 내용을 Markdown으로 입력하세요..."
                className="w-full p-4 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm leading-relaxed font-mono focus:border-amber-500 outline-none resize-y"
              />
            )}
          </div>

          {/* Save Status Banner */}
          {saveResult && (
            <div
              className={`p-3 rounded-lg border text-xs flex items-center justify-between ${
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
                <span>{saveResult.message}</span>
              </div>
              {saveResult.warning && (
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">{saveResult.warning}</span>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="h-16 px-6 bg-zinc-50 dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
          <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
            * '저장 및 Vercel 배포'를 누르면 즉시 GitHub에 커밋되어 Vercel 프로덕션 빌드가 시작됩니다.
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-300 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              취소
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center space-x-2 px-5 py-2 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-300 dark:disabled:bg-zinc-700 text-black font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              {isSaving ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Vercel 배포 트리거 중...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>저장 및 Vercel 자동 배포</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
