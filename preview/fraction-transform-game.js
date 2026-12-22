import { GAME, createDeck } from './fraction-transform-model.js?v=8d212ba475dd';
import { startFractionGame } from './fraction-round.js?v=8d212ba475dd';

startFractionGame(GAME, createDeck, { celebrate: true });
