import { GAME, createDeck } from './fraction-transform-model.js?v=fraction-single-digit-v1';
import { startFractionGame } from './fraction-round.js?v=challenge-save-perf-20261201';

startFractionGame(GAME, createDeck, { celebrate: true });
