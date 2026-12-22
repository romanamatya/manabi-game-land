import { GAME, createDeck } from './fraction-transform-model.js?v=a22bb8104917';
import { startFractionGame } from './fraction-round.js?v=a22bb8104917';

startFractionGame(GAME, createDeck, { celebrate: true });
