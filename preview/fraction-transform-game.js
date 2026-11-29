import { GAME, createDeck } from './fraction-transform-model.js?v=f3342abae8c1';
import { startFractionGame } from './fraction-round.js?v=f3342abae8c1';

startFractionGame(GAME, createDeck, { celebrate: true });
