import { GAME, createDeck } from './fraction-transform-model.js?v=272b86ec7093';
import { startFractionGame } from './fraction-round.js?v=272b86ec7093';

startFractionGame(GAME, createDeck, { celebrate: true });
