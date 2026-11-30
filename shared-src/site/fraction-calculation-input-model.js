export const GAME = 'fractionCalculationInput';

const operationLabels = { add: 'たし算', subtract: 'ひき算' };
const groups = new Map();
const hasFractionOperand = ({ left, right }) => left.form !== 'integer' || right.form !== 'integer';

function operand(units, d, form) {
  if (form === 'integer') return String(units / d);
  if (form === 'mixed') return Math.floor(units / d) + 'と' + units % d + '/' + d;
  return units + '/' + d;
}

for (let d = 2; d <= 9; d++) {
  const operands = [];
  for (let units = 1; units <= 3 * d; units++) {
    if (units % d === 0) operands.push({ units, form: 'integer' });
    if (units < d) operands.push({ units, form: 'proper' });
    if (units >= d) operands.push({ units, form: 'improper' });
    if (units > d && units % d) operands.push({ units, form: 'mixed' });
  }
  for (const left of operands) for (const right of operands) {
    if (!hasFractionOperand({ left, right })) continue;
    for (const operation of Object.keys(operationLabels)) {
      const add = operation === 'add';
      const units = left.units + (add ? right.units : -right.units);
      if (units < 0) continue;
      const regroup = add ? left.units % d + right.units % d >= d : left.units % d < right.units % d;
      const oneInteger = left.form === 'integer' || right.form === 'integer';
      const kind = oneInteger ? 'oneInteger' : regroup ? 'regroup' : 'fractions';
      const key = operation + ':' + kind;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ operation, d, left, right });
    }
  }
}

export function createDeck(random = Math.random) {
  const recent = [];
  let schedule = [];
  return {
    next() {
      if (!schedule.length) {
        schedule = [...groups.keys()];
        for (let i = schedule.length - 1; i > 0; i--) {
          const j = Math.floor(random() * (i + 1));
          [schedule[i], schedule[j]] = [schedule[j], schedule[i]];
        }
      }
      const candidates = groups.get(schedule.pop()).filter(hasFractionOperand);
      const available = candidates.filter(entry => !recent.includes(entry));
      const entry = (available.length ? available : candidates)[Math.floor(random() * (available.length || candidates.length))];
      recent.push(entry);
      if (recent.length > 8) recent.shift();
      const { operation, d, left, right } = entry;
      const add = operation === 'add';
      const units = left.units + (add ? right.units : -right.units);
      return {
        operation, left, right,
        label: operationLabels[operation],
        prompt: operand(left.units, d, left.form) + (add ? ' ＋ ' : ' － ') + operand(right.units, d, right.form),
        answer: units % d === 0 ? String(units / d) : units + '/' + d,
        scorePrompt: { operation, d, left: left.units, right: right.units },
      };
    },
  };
}

export function checkInput({ whole = '', top = '', bottom = '' }) {
  if ((!whole && !top && !bottom) || Boolean(top) !== Boolean(bottom)) {
    return { message: '答えを最後まで入力してから決定しよう。' };
  }
  if (whole && !/^\d$/.test(whole) || top && !/^\d{1,2}$/.test(top) || bottom && !/^\d$/.test(bottom)) {
    return { message: '数字を入れ直そう。' };
  }
  if (!top) return { value: String(Number(whole)) };
  const numerator = Number(top), denominator = Number(bottom);
  if (!denominator) return { message: '分母に0は使えないよ。' };
  if (!numerator) return { message: '分子に0は使えないよ。整数で答えるときは、分子と分母を空けよう。' };
  if (whole && Number(whole) < 1) return { message: '帯分数の整数部分には1以上を入れよう。' };
  if (whole && numerator >= denominator) return { message: '帯分数の分子は、分母より小さい数になるよ。' };
  return { value: (whole ? Number(whole) + 'と' : '') + numerator + '/' + denominator };
}

export function gradeAnswer(question, value) {
  const { d } = question.scorePrompt;
  if (/\//.test(value) && Number(value.split('/')[1]) !== d) {
    return { correct: false, explanation: '分母は問題と同じ数のままにしよう。まだ約分はしなくていいよ。' };
  }
  if (/\//.test(value) && !question.answer.includes('/')) {
    return { correct: false, explanation: '分子が分母でちょうどわり切れるときは、整数で答えよう。' };
  }
  const correct = globalThis.ManabiEconomyCore.correct(GAME, question.scorePrompt, value);
  const hasInteger = [question.left, question.right].some(part => part.form === 'integer');
  const explanation = hasInteger
    ? '分数にそろえるときは、1が ' + d + '/' + d + ' になることを使って計算しよう。'
    : '分母はそのままにして、分子どうしを計算しよう。';
  return { correct, explanation };
}
