export const GAME = 'changePatterns';
export const labels = ['和が一定', '差が一定', '倍の関係'];
export const steps = ['表を完成させる', '変わり方を調べる', '関係式を作る', '式を使う'];

const topics = [
  [['青いテープ', '赤いテープ', 'cm'], ['白いビーズ', '青いビーズ', 'こ'], ['使ったリボン', '残ったリボン', 'cm']],
  [['弟', '姉', '才'], ['短いテープ', '長いテープ', 'cm'], ['青いおはじき', '赤いおはじき', 'こ']],
  [['ひも', '全部の長さ', 'cm'], ['三角形', '辺の本数', '本'], ['箱', '中のえんぴつ', '本']],
];

export function createDeck(random = Math.random) {
  let index = 0;
  const last = [-1, -1, -1];
  const roll = (min, max) => min + Math.floor(random() * (max - min + 1));
  return {
    next() {
      const kind = index++ % labels.length;
      const choices = topics[kind];
      const pick = last[kind] < 0 ? roll(0, choices.length - 1)
        : (last[kind] + roll(1, choices.length - 1)) % choices.length;
      last[kind] = pick;
      const [left, right, unit] = choices[pick];
      const first = kind === 2 ? 1 : roll(1, 5);
      const target = first + roll(5, 9);
      const amount = kind === 0 ? target + roll(2, 9) : kind === 1 ? roll(2, 8)
        : pick === 1 ? 3 : roll(2, 6);
      const slope = kind === 0 ? -1 : kind === 1 ? 1 : amount;
      const intercept = kind === 2 ? 0 : amount;
      const value = x => slope * x + intercept;
      const story = kind === 0 ? left + 'と' + right + 'を合わせると' + amount + unit + 'です。'
        : kind === 1 ? right + 'は' + left + 'より' + amount + unit + (unit === '才' ? '上です。' : unit === 'cm' ? '長いです。' : '多いです。')
        : pick === 0 ? '同じ長さのひもを' + amount + '本つなぎます。'
        : pick === 1 ? '三角形を重ねずに並べます。'
        : '1箱にえんぴつが' + amount + '本入っています。';
      const variables = kind === 2
        ? pick === 0 ? ['ひも1本の長さ（cm）', '全部の長さ（cm）']
          : pick === 1 ? ['三角形の数（こ）', '辺の本数（本）'] : ['箱の数（箱）', 'えんぴつの本数（本）']
        : [left + '（' + unit + '）', right + '（' + unit + '）'];
      return {
        kind, slope, intercept, story, variables, target, answer: value(target),
        table: Array.from({length: 5}, (_, i) => [first + i, value(first + i)]),
        scorePrompt: {kind, amount, target},
      };
    },
  };
}

// With at most 24 characters, base 32 keeps the powers of □ and ○ distinct.
const constant = value => new Map([[0, value]]);
const add = (a, b, sign = 1n) => {
  const sum = new Map(a);
  for (const [key, value] of b) sum.set(key, (sum.get(key) ?? 0n) + sign * value);
  return new Map([...sum].filter(([, value]) => value !== 0n));
};
const multiply = (a, b) => {
  const product = new Map();
  for (const [x, u] of a) for (const [y, v] of b) {
    const key = x + y;
    product.set(key, (product.get(key) ?? 0n) + u * v);
  }
  return product;
};
const term = numerator => [numerator, constant(1n)];
const evaluate = (polynomial, x, y) => [...polynomial].reduce((sum, [key, value]) =>
  sum + value * BigInt(x) ** BigInt(key % 32) * BigInt(y) ** BigInt(Math.floor(key / 32)), 0n);

export function equationStatus(input, problem) {
  const parts = input.split('＝');
  if (parts.length < 2) return 'incomplete';
  if (parts.length > 2 || input.length > 24) return 'invalid';
  if (parts.some(side => !side || /[＋−×÷]$/.test(side))) return 'incomplete';
  if (parts.some(side => !/^(?:[0-9]+|[□○])(?:[＋−×÷](?:[0-9]+|[□○]))*$/.test(side))) return 'invalid';

  const divisors = [];
  function parse(side) {
    const tokens = side.match(/[0-9]+|[□○＋−×÷]/g);
    const operand = token => term(token === '□' ? new Map([[1, 1n]])
      : token === '○' ? new Map([[32, 1n]]) : constant(BigInt(token)));
    function product() {
      let [n, d] = operand(tokens.shift());
      while (tokens[0] === '×' || tokens[0] === '÷') {
        const operator = tokens.shift();
        const [right] = operand(tokens.shift());
        if (operator === '×') n = multiply(n, right);
        else {
          divisors.push(right);
          d = multiply(d, right);
        }
      }
      return [n, d];
    }
    let [n, d] = product();
    while (tokens.length) {
      const sign = tokens.shift() === '＋' ? 1n : -1n;
      const [right, denominator] = product();
      n = add(multiply(n, denominator), multiply(right, d), sign);
      d = multiply(d, denominator);
    }
    return [n, d];
  }
  const [[left, leftDenominator], [right, rightDenominator]] = parts.map(parse);
  const difference = add(multiply(left, rightDenominator), multiply(right, leftDenominator), -1n);
  const scale = difference.get(32) ?? 0n;
  const expected = new Map([[32, scale], [1, -scale * BigInt(problem.slope)], [0, -scale * BigInt(problem.intercept)]]);
  if (!scale || add(difference, expected, -1n).size) return 'wrong';
  for (const [x, y] of [...problem.table, [problem.target, problem.answer]]) {
    if (divisors.some(divisor => evaluate(divisor, x, y) === 0n) || evaluate(difference, x, y) !== 0n) return 'wrong';
  }
  return 'correct';
}

const changeAnswer = problem => problem.kind === 1 ? problem.intercept : problem.slope;

export function changeChoices(problem, random = Math.random) {
  const answer = changeAnswer(problem);
  const choices = problem.kind === 1
    ? [answer - 1, answer, answer + 1, answer + 2]
    : [answer, -answer, answer + Math.sign(answer), -answer - Math.sign(answer)];
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return choices.map(value => ({
    value,
    label: problem.kind === 1 ? value + 'ちがう'
      : Math.abs(value) + 'ずつ' + (value > 0 ? '増える' : '減る'),
  }));
}

export function gradeStage(problem, stage, input) {
  switch (stage) {
    case 0: return input.cells.length !== 4 || input.cells.some(value => !/^[0-9]+$/.test(value)) ? 'incomplete'
      : input.cells.every((value, i) => Number(value) === problem.table[i + 1][1]) ? 'correct' : 'wrong';
    case 1: return input.choice === null ? 'incomplete'
      : input.choice === changeAnswer(problem) ? 'correct' : 'wrong';
    case 2: return equationStatus(input.equation, problem);
    case 3: return !input.value ? 'incomplete' : Number(input.value) === problem.answer ? 'correct' : 'wrong';
    default: throw Error('invalid-stage');
  }
}

// Hints derive from the same parameters as the table and grader.
export function stageHint(problem, stage, misses, input) {
  const {kind, slope, intercept, target, answer, table} = problem;
  const amount = kind === 2 ? slope : intercept;
  const formula = ['□＋○＝'+amount, '□＋'+amount+'＝○', '□×'+amount+'＝○'][kind];
  const operation = kind === 0 ? x => amount+'−'+x : kind === 1 ? x => x+'＋'+amount : x => x+'×'+amount;
  const basics = [
    ['□と○を合わせると'+amount+'になるよ。'+amount+'から□の数を引いてみよう。','○の数を横に見よう。いくつずつ減っているかな？','□と○をたすと、いつでも'+amount+'になるよ。','□が'+target+'だから、'+operation(target)+'を計算してみよう。'],
    ['□の数に'+amount+'をたすと、○になるよ。','表の上と下の数を比べよう。下はいくつ大きいかな？','□に'+amount+'をたすと○になるよ。','□が'+target+'だから、'+operation(target)+'を計算してみよう。'],
    ['□の数を'+amount+'倍すると、○になるよ。','○の数を横に見よう。いくつずつ増えているかな？','□を'+amount+'倍すると○になるよ。','□が'+target+'だから、'+operation(target)+'を計算してみよう。'],
  ];
  const bad = stage===0 ? table.slice(1).flatMap(([x,y],i)=>Number(input.cells[i])!==y?[i]:[]) : [];
  let detail = '';
  if(stage===0&&bad.length){
    const [x,y]=table[bad[0]+1];
    detail= '□が'+x+'の列は、'+operation(x)+(misses>=3?'＝'+y:'を計算しよう。');
  }else if(misses>=2&&stage===1){
    detail=kind===1?table[0][1]+'−'+table[0][0]+'＝'+amount:table[0][1]+'から'+table[1][1]+'へ、'+Math.abs(slope)+'ずつ'+(slope<0?'減る':'増える')+'。';
  }else if(misses>=2&&stage===2){
    detail=misses>=3?formula:kind===0?'□＋○＝…':kind===1?'□＋…＝○':'□×…＝○';
  }else if(misses>=2&&stage===3){
    detail=operation(target)+(misses>=3?'＝'+answer:'＝…');
  }
  const horizontal=kind===0||kind===2&&stage===1;
  return {text:basics[kind][stage], detail, bad,
    arrow:misses>=2&&stage!==3?{direction:horizontal?'horizontal':'vertical',label:kind===0?'−1':kind===1?'＋'+amount:horizontal?'＋'+amount:'×'+amount}:null};
}
