import { GAME, createDeck } from './fraction-transform-model.js?v=961751dd9727';
import { startFractionGame } from './fraction-round.js?v=961751dd9727';

startFractionGame(GAME, createDeck, { celebrate: true });
