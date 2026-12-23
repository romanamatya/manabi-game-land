import { GAME, createDeck } from './fraction-transform-model.js?v=8dd287a8bc76';
import { startFractionGame } from './fraction-round.js?v=8dd287a8bc76';

startFractionGame(GAME, createDeck, { celebrate: true });
