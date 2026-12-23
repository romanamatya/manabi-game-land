import { GAME, createDeck } from './fraction-transform-model.js?v=ea046dcd41ab';
import { startFractionGame } from './fraction-round.js?v=ea046dcd41ab';

startFractionGame(GAME, createDeck, { celebrate: true });
