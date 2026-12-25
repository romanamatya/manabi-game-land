import { GAME, createDeck } from './fraction-transform-model.js?v=51ba4bbd45c2';
import { startFractionGame } from './fraction-round.js?v=51ba4bbd45c2';

startFractionGame(GAME, createDeck, { celebrate: true });
