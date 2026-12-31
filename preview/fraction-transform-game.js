import { GAME, createDeck } from './fraction-transform-model.js?v=952221b5c080';
import { startFractionGame } from './fraction-round.js?v=952221b5c080';

startFractionGame(GAME, createDeck, { celebrate: true });
