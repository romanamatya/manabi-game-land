import { GAME, createDeck } from './fraction-transform-model.js?v=2d940213863b';
import { startFractionGame } from './fraction-round.js?v=2d940213863b';

startFractionGame(GAME, createDeck, { celebrate: true });
