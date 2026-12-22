import { GAME, createDeck } from './fraction-transform-model.js?v=2342a8e501c7';
import { startFractionGame } from './fraction-round.js?v=2342a8e501c7';

startFractionGame(GAME, createDeck, { celebrate: true });
