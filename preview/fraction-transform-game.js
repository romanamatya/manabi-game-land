import { GAME, createDeck } from './fraction-transform-model.js?v=b7f8cb572914';
import { startFractionGame } from './fraction-round.js?v=b7f8cb572914';

startFractionGame(GAME, createDeck, { celebrate: true });
