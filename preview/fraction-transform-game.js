import { GAME, createDeck } from './fraction-transform-model.js?v=356cc1362cdd';
import { startFractionGame } from './fraction-round.js?v=356cc1362cdd';

startFractionGame(GAME, createDeck, { celebrate: true });
