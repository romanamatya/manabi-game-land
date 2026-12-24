import { GAME, createDeck } from './fraction-transform-model.js?v=26c2f4159a41';
import { startFractionGame } from './fraction-round.js?v=26c2f4159a41';

startFractionGame(GAME, createDeck, { celebrate: true });
