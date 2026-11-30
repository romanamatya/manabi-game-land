import { GAME, createDeck } from './fraction-transform-model.js?v=0cb7ced0942f';
import { startFractionGame } from './fraction-round.js?v=0cb7ced0942f';

startFractionGame(GAME, createDeck, { celebrate: true });
