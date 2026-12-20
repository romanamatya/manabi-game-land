import { GAME, createDeck } from './fraction-transform-model.js?v=cc3e54963666';
import { startFractionGame } from './fraction-round.js?v=cc3e54963666';

startFractionGame(GAME, createDeck, { celebrate: true });
