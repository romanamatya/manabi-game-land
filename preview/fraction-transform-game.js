import { GAME, createDeck } from './fraction-transform-model.js?v=c55170447219';
import { startFractionGame } from './fraction-round.js?v=c55170447219';

startFractionGame(GAME, createDeck, { celebrate: true });
