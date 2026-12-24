import { GAME, createDeck } from './fraction-transform-model.js?v=8c475e86fc9c';
import { startFractionGame } from './fraction-round.js?v=8c475e86fc9c';

startFractionGame(GAME, createDeck, { celebrate: true });
