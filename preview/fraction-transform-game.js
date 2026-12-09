import { GAME, createDeck } from './fraction-transform-model.js?v=8462c31684ee';
import { startFractionGame } from './fraction-round.js?v=8462c31684ee';

startFractionGame(GAME, createDeck, { celebrate: true });
