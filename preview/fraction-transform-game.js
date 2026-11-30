import { GAME, createDeck } from './fraction-transform-model.js?v=8af817ec9acf';
import { startFractionGame } from './fraction-round.js?v=8af817ec9acf';

startFractionGame(GAME, createDeck, { celebrate: true });
