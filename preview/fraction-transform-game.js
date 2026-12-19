import { GAME, createDeck } from './fraction-transform-model.js?v=a0b3e8de1fd6';
import { startFractionGame } from './fraction-round.js?v=a0b3e8de1fd6';

startFractionGame(GAME, createDeck, { celebrate: true });
