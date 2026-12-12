import { GAME, createDeck } from './fraction-transform-model.js?v=89472459ac3c';
import { startFractionGame } from './fraction-round.js?v=89472459ac3c';

startFractionGame(GAME, createDeck, { celebrate: true });
