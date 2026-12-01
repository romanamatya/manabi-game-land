import { GAME, createDeck } from './fraction-transform-model.js?v=09577e755c1d';
import { startFractionGame } from './fraction-round.js?v=09577e755c1d';

startFractionGame(GAME, createDeck, { celebrate: true });
