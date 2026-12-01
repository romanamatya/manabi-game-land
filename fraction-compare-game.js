import { createDeck, DENOMINATORS, GAME, position } from './fraction-compare-model.js?v=fraction-compare-release-v1';
import { startFractionGame } from './fraction-round.js?v=challenge-save-perf-20261201';

function renderNumberLines() {
  return DENOMINATORS.map(denominator => {
    const ticks = Array.from({ length: denominator + 1 }, (_, numerator) => {
      const label = numerator === 0 ? '0' : numerator === denominator ? '1' : numerator + '/' + denominator;
      return '<span class="tick" style="left:' + position(numerator, denominator) + '%">'
        + '<span class="tick-label">' + label + '</span></span>';
    });
    return '<div class="number-line" data-denominator="' + denominator + '"><strong>'
      + denominator + '等分</strong><div class="axis">' + ticks.join('') + '</div></div>';
  }).join('');
}

const labels = { '＜': '小なり', '＝': '等しい', '＞': '大なり' };
const analysisKey = 'mgl_learning_analysis:' + GAME;
const storage = window.manabiStorage;
const analysis = document.getElementById('compare-analysis');

function readAnalysis() {
  try { return JSON.parse(storage.getItem(analysisKey) || '{}') || {}; }
  catch { return {}; }
}

function paintAnalysis(results) {
  for (const row of analysis.querySelectorAll('[data-relation]')) {
    const count = results[row.dataset.relation];
    row.textContent = row.dataset.relation + '　'
      + (count?.total ? count.correct + ' / ' + count.total + '問正解' : '記録なし');
  }
}

function record(question, correct) {
  const results = readAnalysis();
  const count = results[question.answer] ||= { correct: 0, total: 0 };
  count.total++;
  if (correct) count.correct++;
  try { storage.setItem(analysisKey, JSON.stringify(results)); } catch {}
  paintAnalysis(results);
}

document.getElementById('number-lines').innerHTML = renderNumberLines();

startFractionGame(GAME, createDeck, {
  celebrate: true,
  requirePublished: true,
  onAnswer: record,
  renderChoice: sign => '<span aria-hidden="true">' + sign + '</span><span class="sr-only">' + labels[sign] + '</span>',
});
if (storage) paintAnalysis(readAnalysis());
