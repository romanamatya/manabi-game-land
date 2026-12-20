import { GAME, createDeck } from './fraction-transform-model.js?v=c2326a74e8c8';
import { startFractionGame } from './fraction-round.js?v=c2326a74e8c8';

startFractionGame(GAME, createDeck, { celebrate: true });
