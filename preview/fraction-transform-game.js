import { GAME, createDeck } from './fraction-transform-model.js?v=58e68626b04e';
import { startFractionGame } from './fraction-round.js?v=58e68626b04e';

startFractionGame(GAME, createDeck, { celebrate: true });
