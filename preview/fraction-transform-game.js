import { GAME, createDeck } from './fraction-transform-model.js?v=e37f5e75c0df';
import { startFractionGame } from './fraction-round.js?v=e37f5e75c0df';

startFractionGame(GAME, createDeck, { celebrate: true });
