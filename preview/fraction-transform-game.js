import { GAME, createDeck } from './fraction-transform-model.js?v=464c61f79b7a';
import { startFractionGame } from './fraction-round.js?v=464c61f79b7a';

startFractionGame(GAME, createDeck, { celebrate: true });
