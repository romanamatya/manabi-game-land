import { GAME, createDeck } from './fraction-transform-model.js?v=a940b489323d';
import { startFractionGame } from './fraction-round.js?v=a940b489323d';

startFractionGame(GAME, createDeck, { celebrate: true });
