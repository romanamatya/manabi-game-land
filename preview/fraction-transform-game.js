import { GAME, createDeck } from './fraction-transform-model.js?v=9535484ec2a3';
import { startFractionGame } from './fraction-round.js?v=9535484ec2a3';

startFractionGame(GAME, createDeck, { celebrate: true });
