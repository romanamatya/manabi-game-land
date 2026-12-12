import { GAME, createDeck } from './fraction-transform-model.js?v=d294d4f5502b';
import { startFractionGame } from './fraction-round.js?v=d294d4f5502b';

startFractionGame(GAME, createDeck, { celebrate: true });
