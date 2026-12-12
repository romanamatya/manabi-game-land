import { GAME, createDeck } from './fraction-transform-model.js?v=6c728be60490';
import { startFractionGame } from './fraction-round.js?v=6c728be60490';

startFractionGame(GAME, createDeck, { celebrate: true });
