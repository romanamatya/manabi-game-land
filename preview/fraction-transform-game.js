import { GAME, createDeck } from './fraction-transform-model.js?v=03cb62105dcb';
import { startFractionGame } from './fraction-round.js?v=03cb62105dcb';

startFractionGame(GAME, createDeck, { celebrate: true });
