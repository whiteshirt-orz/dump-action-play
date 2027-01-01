import { intro, final } from './story.js';
import { ice, heat, wind, seed } from './north.js';
import { drill, clock, bolt, aqua } from './south.js';

/** ステージごとの横幅(タイル)と、地形を作る関数 */
export const LEVELS = {
  intro: [244, intro], ice: [233, ice], heat: [204, heat], wind: [215, wind], seed: [217, seed],
  drill: [210, drill], clock: [182, clock], bolt: [206, bolt], aqua: [178, aqua], final: [171, final],
};
