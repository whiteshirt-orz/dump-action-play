import { Gantetsu, Nox } from './story.js';
import { Yukidaru, Kamado, Hayate, Tsurubami } from './north.js';
import { Mogudon, Chrono, Loudon, Mizuchi } from './south.js';

const BOSSES = {
  intro: Gantetsu, ice: Yukidaru, heat: Kamado, wind: Hayate, seed: Tsurubami, drill: Mogudon, clock: Chrono, bolt: Loudon, aqua: Mizuchi, final: Nox,
};
export const createBoss = (stage, spawn, world) => new BOSSES[stage](spawn, world);
