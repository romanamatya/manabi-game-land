import { GAME, createDeck } from './fraction-transform-model.js?v=0cc657c76cb2';
import { startFractionGame } from './fraction-round.js?v=0cc657c76cb2';

startFractionGame(GAME, createDeck, { celebrate: true });
