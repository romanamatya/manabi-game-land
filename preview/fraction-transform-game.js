import { GAME, createDeck } from './fraction-transform-model.js?v=7c9eaf8bdd11';
import { startFractionGame } from './fraction-round.js?v=7c9eaf8bdd11';

startFractionGame(GAME, createDeck, { celebrate: true });
