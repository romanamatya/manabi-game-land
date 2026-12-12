import { GAME, createDeck } from './fraction-transform-model.js?v=ecc9f43692c5';
import { startFractionGame } from './fraction-round.js?v=ecc9f43692c5';

startFractionGame(GAME, createDeck, { celebrate: true });
