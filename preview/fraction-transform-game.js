import { GAME, createDeck } from './fraction-transform-model.js?v=15fcd7acc870';
import { startFractionGame } from './fraction-round.js?v=15fcd7acc870';

startFractionGame(GAME, createDeck, { celebrate: true });
