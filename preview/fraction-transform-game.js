import { GAME, createDeck } from './fraction-transform-model.js?v=185d27c1c243';
import { startFractionGame } from './fraction-round.js?v=185d27c1c243';

startFractionGame(GAME, createDeck, { celebrate: true });
