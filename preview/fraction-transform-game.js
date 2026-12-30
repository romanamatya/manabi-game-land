import { GAME, createDeck } from './fraction-transform-model.js?v=7515a329944c';
import { startFractionGame } from './fraction-round.js?v=7515a329944c';

startFractionGame(GAME, createDeck, { celebrate: true });
