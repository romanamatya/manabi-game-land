import { GAME, createDeck } from './fraction-transform-model.js?v=b8325d22db68';
import { startFractionGame } from './fraction-round.js?v=b8325d22db68';

startFractionGame(GAME, createDeck, { celebrate: true });
