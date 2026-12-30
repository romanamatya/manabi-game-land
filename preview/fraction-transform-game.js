import { GAME, createDeck } from './fraction-transform-model.js?v=c3ccd9b433f6';
import { startFractionGame } from './fraction-round.js?v=c3ccd9b433f6';

startFractionGame(GAME, createDeck, { celebrate: true });
