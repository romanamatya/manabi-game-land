import { GAME, createDeck } from './fraction-transform-model.js?v=9f952973a31f';
import { startFractionGame } from './fraction-round.js?v=9f952973a31f';

startFractionGame(GAME, createDeck, { celebrate: true });
