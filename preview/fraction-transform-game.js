import { GAME, createDeck } from './fraction-transform-model.js?v=85c859a4c3ef';
import { startFractionGame } from './fraction-round.js?v=85c859a4c3ef';

startFractionGame(GAME, createDeck, { celebrate: true });
