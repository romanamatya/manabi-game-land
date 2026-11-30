import { GAME, createDeck } from './fraction-transform-model.js?v=6f5493a94d3c';
import { startFractionGame } from './fraction-round.js?v=6f5493a94d3c';

startFractionGame(GAME, createDeck, { celebrate: true });
