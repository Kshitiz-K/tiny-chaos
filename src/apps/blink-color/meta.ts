import type { ProgramMeta } from '../../types/program';

const meta: ProgramMeta = {
  id: 'blink-color',
  name: 'Blink Color Changer',
  description: 'Changes the screen background color every time you blink using local face detection.',
  category: 'camera',
  thumbnail: '/thumbnails/blink-color.svg',
  accentColor: '#ec4899',
  order: 1,
  requiresCamera: true,
  supportsRestart: true,
  supportsFullscreen: true,
  tags: ['camera', 'mediapipe', 'blink', 'eyes', 'face', 'color'],
};

export default meta;
