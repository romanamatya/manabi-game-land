import { GAME, createDeck } from './fraction-transform-model.js?v=65b9095f8cf3';
import { startFractionGame } from './fraction-round.js?v=65b9095f8cf3';

startFractionGame(GAME, createDeck, { celebrate: true });
