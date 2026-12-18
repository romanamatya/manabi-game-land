import { GAME, createDeck } from './fraction-transform-model.js?v=c0a08c1e24c6';
import { startFractionGame } from './fraction-round.js?v=c0a08c1e24c6';

startFractionGame(GAME, createDeck, { celebrate: true });
