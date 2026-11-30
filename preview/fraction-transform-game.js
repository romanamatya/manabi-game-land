import { GAME, createDeck } from './fraction-transform-model.js?v=d4b4dc25ff10';
import { startFractionGame } from './fraction-round.js?v=d4b4dc25ff10';

startFractionGame(GAME, createDeck, { celebrate: true });
