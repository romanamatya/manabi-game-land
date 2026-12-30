import { GAME, createDeck } from './fraction-transform-model.js?v=a28a397a26e5';
import { startFractionGame } from './fraction-round.js?v=a28a397a26e5';

startFractionGame(GAME, createDeck, { celebrate: true });
