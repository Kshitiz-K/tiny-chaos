import type { ProgramMeta } from '../../types/program';

const meta: ProgramMeta = {
  id: 'reaction-tester',
  name: 'Reaction Tester',
  description: 'Wait for green, click as fast as humanly possible, and beat your millisecond record.',
  category: 'games',
  thumbnail: '/thumbnails/reaction-tester.svg',
  accentColor: '#10b981',
  order: 8,
  supportsRestart: true,
  supportsFullscreen: true,
  tags: ['reflex', 'speed', 'game', 'timer', 'ms'],
};

export default meta;
