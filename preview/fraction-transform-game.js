import { GAME, createDeck } from './fraction-transform-model.js?v=84f3db5ea087';
import { startFractionGame } from './fraction-round.js?v=84f3db5ea087';

startFractionGame(GAME, createDeck, { celebrate: true });
