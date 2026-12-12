import { GAME, createDeck } from './fraction-transform-model.js?v=cd736cb69081';
import { startFractionGame } from './fraction-round.js?v=cd736cb69081';

startFractionGame(GAME, createDeck, { celebrate: true });
