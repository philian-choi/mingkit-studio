import { Episode } from '@/types';
import initialEpisodesData from '@/data/episodes.json';

const STORAGE_KEY = 'mingkit_episodes_custom_v1';

export function getInitialEpisodes(): Episode[] {
  return initialEpisodesData as Episode[];
}

function parseTime(iso?: string): number {
  if (!iso) return 0;
  const ts = Date.parse(iso);
  return Number.isNaN(ts) ? 0 : ts;
}

export function loadEpisodes(): Episode[] {
  const bundled = initialEpisodesData as Episode[];
  if (typeof window === 'undefined') {
    return bundled;
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const merged = new Map<string, Episode>();
        for (const ep of bundled) {
          merged.set(ep.id, ep);
        }
        for (const localEp of parsed as Episode[]) {
          const bundledEp = merged.get(localEp.id);
          if (!bundledEp || parseTime(localEp.updatedAt) > parseTime(bundledEp.updatedAt)) {
            merged.set(localEp.id, localEp);
          }
        }
        return Array.from(merged.values()).sort((a, b) => (b.number ?? 0) - (a.number ?? 0));
      }
    }
  } catch (err) {
    console.error('Failed to load local episodes override:', err);
  }

  return bundled;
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
