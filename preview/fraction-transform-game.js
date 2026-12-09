import { GAME, createDeck } from './fraction-transform-model.js?v=113829f0a849';
import { startFractionGame } from './fraction-round.js?v=113829f0a849';

startFractionGame(GAME, createDeck, { celebrate: true });
