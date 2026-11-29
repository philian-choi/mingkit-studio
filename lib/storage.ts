import { Episode } from '@/types';
import initialEpisodesData from '@/data/episodes.json';

const STORAGE_KEY = 'mingkit_episodes_custom_v1';

export function getInitialEpisodes(): Episode[] {
  return initialEpisodesData as Episode[];
}

export function loadEpisodes(): Episode[] {
  if (typeof window === 'undefined') {
    return initialEpisodesData as Episode[];
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to load local episodes override:', err);
  }

  return initialEpisodesData as Episode[];
}

export function saveEpisodesLocally(episodes: Episode[]) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(episodes));
  }
}

export async function syncAndDeployEpisode(
  updatedEpisode: Episode,
  allEpisodes: Episode[]
): Promise<{ success: boolean; message: string; githubUpdated?: boolean; deployHookTriggered?: boolean; warning?: string }> {
  // Update locally first
  const newEpisodes = allEpisodes.map((ep) =>
    ep.id === updatedEpisode.id ? { ...updatedEpisode, updatedAt: new Date().toISOString() } : ep
  );

  // If new episode, prepend
  if (!allEpisodes.some((ep) => ep.id === updatedEpisode.id)) {
    newEpisodes.unshift({ ...updatedEpisode, updatedAt: new Date().toISOString() });
  }

  saveEpisodesLocally(newEpisodes);

  // Send to API
  try {
    const res = await fetch('/api/save-script', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        episode: updatedEpisode,
        allEpisodes: newEpisodes,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || '저장 서버 요청 실패');
    }

    return {
      success: true,
      message: data.message || '저장 완료',
      githubUpdated: data.githubUpdated,
      deployHookTriggered: data.deployHookTriggered,
      warning: data.warning,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error.message || '네트워크 오류 발생',
      warning: '브라우저 로컬 저장소에는 임시 저장되었습니다.',
    };
  }
}
