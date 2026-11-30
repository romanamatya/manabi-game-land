import { createDeck, DENOMINATORS, GAME, position } from './fraction-compare-model.js';
import { startFractionGame } from './fraction-round.js';

function renderFigure({ left, right }) {
  return '<div class="line-legend"><span class="left-fraction">● 左の分数</span>'
    + '<span class="right-fraction">◆ 右の分数</span></div>'
    + '<div class="number-lines" role="group" aria-label="0から1までの数直線。2等分から10等分まで。">'
    + DENOMINATORS.map(denominator => {
      const ticks = Array.from({ length: denominator + 1 }, (_, numerator) => {
        const mark = left[0] === numerator && left[1] === denominator ? 'left-fraction'
          : right[0] === numerator && right[1] === denominator ? 'right-fraction' : '';
        const label = numerator === 0 ? '0' : numerator === denominator ? '1' : numerator + '/' + denominator;
        return '<span class="tick ' + mark + '" style="left:' + position(numerator, denominator) + '%">'
          + '<span class="tick-label">' + label + '</span></span>';
      });
      return '<div class="number-line" data-denominator="' + denominator + '"><strong>'
        + denominator + '等分</strong><div class="axis">' + ticks.join('') + '</div></div>';
    }).join('') + '</div>';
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

startFractionGame(GAME, createDeck, {
  celebrate: true,
  requirePublished: true,
  renderFigure,
  onAnswer: record,
  renderChoice: sign => '<span aria-hidden="true">' + sign + '</span><span class="sr-only">' + labels[sign] + '</span>',
});
if (storage) paintAnalysis(readAnalysis());
