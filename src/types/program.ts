import type { ComponentType, LazyExoticComponent } from 'react';

export type CategoryId =
  | 'camera'
  | 'funny'
  | 'visual'
  | 'games'
  | 'sound'
  | 'relaxing'
  | 'tools';

export interface CategoryInfo {
  id: CategoryId;
  label: string;
  fullName: string;
  accent: string;
  description: string;
}

export interface ProgramProps {
  onRequestRestart?: () => void;
}

export interface ProgramMeta {
  /** Unique folder/app identifier */
  id: string;
  /** Display title */
  name: string;
  /** Short card description */
  description: string;
  /** Category bucket */
  category: CategoryId;
  /** Public path to thumbnail illustration */
  thumbnail: string;
  /** Highlight accent hex color */
  accentColor: string;
  /** Optional sort order for initial showcase */
  order?: number;
  /** Show camera access indicator on card */
  requiresCamera?: boolean;
  /** Show microphone access indicator if needed */
  requiresMic?: boolean;
  /** Enable Restart button in viewer modal (default: true) */
  supportsRestart?: boolean;
  /** Enable Fullscreen toggle in viewer modal (default: true) */
  supportsFullscreen?: boolean;
  /** Searchable tags */
  tags?: string[];
}

export interface ProgramEntry extends ProgramMeta {
  slug: string;
  LazyComponent: LazyExoticComponent<ComponentType<ProgramProps>>;
}
