export interface Episode {
  id: string;
  number: number;
  title: string;
  restaurant: string;
  location: string;
  category: string;
  hook: string;
  charCount: number;
  narrationCharCount: number;
  estimatedTime: string;
  featured: boolean;
  tags: string[];
  markdown: string;
  narration: string;
  updatedAt?: string;
  youtubeUrl?: string | null;
}

export type CategoryFilter = 
  | '전체'
  | '위스키 & 바'
  | '파인다이닝 & 와인'
  | '오마카세 & 스시'
  | '한우 & 고기구이'
  | '면 & 라멘'
  | '노포 & 한식';

export interface PrompterSettings {
  speed: number; // pixels per second
  fontSize: number; // in pixels (e.g. 36)
  lineHeight: number; // multiplier (e.g. 2.0)
  isMirrored: boolean; // flip horizontally for teleprompter glass
  readingGuide: boolean; // show eye-line guide
  theme: 'dark' | 'black' | 'sepia';
}
