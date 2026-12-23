import { GAME, createDeck } from './fraction-transform-model.js?v=755f37012b88';
import { startFractionGame } from './fraction-round.js?v=755f37012b88';

startFractionGame(GAME, createDeck, { celebrate: true });
