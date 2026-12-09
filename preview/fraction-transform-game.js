import { GAME, createDeck } from './fraction-transform-model.js?v=98b3162bacf6';
import { startFractionGame } from './fraction-round.js?v=98b3162bacf6';

startFractionGame(GAME, createDeck, { celebrate: true });
