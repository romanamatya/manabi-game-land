import { GAME, createDeck } from './fraction-transform-model.js?v=398527928689';
import { startFractionGame } from './fraction-round.js?v=398527928689';

startFractionGame(GAME, createDeck, { celebrate: true });
