export const GAME = 'fractionCompare';
export const SIGNS = Object.freeze(['＜', '＝', '＞']);
export const DENOMINATORS = Object.freeze(Array.from({ length: 9 }, (_, index) => index + 2));
export const position = (numerator, denominator) => 100 * numerator / denominator;

const fractions = DENOMINATORS.flatMap(denominator =>
  Array.from({ length: denominator - 1 }, (_, index) => Object.freeze([index + 1, denominator])));
const pools = Object.fromEntries(SIGNS.map(sign => [sign, []]));
const explanations = {
  '＜': '左の分数の点が、右の分数の点より左にあります。左にある分数の方が小さいです。',
  '＝': '2つの点は同じ位置にあります。同じ位置の分数は、大きさも同じです。',
  '＞': '左の分数の点が、右の分数の点より右にあります。右にある分数の方が大きいです。',
};
for (const left of fractions) {
  for (const right of fractions) {
    if (left === right) continue;
    const [a, b] = left, [c, d] = right;
    const difference = a * d - c * b;
    const answer = difference < 0 ? '＜' : difference > 0 ? '＞' : '＝';
    pools[answer].push({ left, right, answer, key: [left.join('/'), right.join('/')].sort().join(':') });
  }
}

export function createDeck(random = Math.random) {
  const recent = [];
  let signs = [], previous;
  return {
    next() {
      if (!signs.length) {
        const first = SIGNS.filter(sign => sign !== previous);
        const start = first[Math.floor(random() * first.length)];
        const rest = SIGNS.filter(sign => sign !== start);
        if (random() < 0.5) rest.reverse();
        signs = [start, ...rest];
      }
      const answer = signs.shift();
      previous = answer;
      const available = pools[answer].filter(pair => !recent.includes(pair.key));
      const { left, right, key } = available[Math.floor(random() * available.length)];
      recent.push(key);
      if (recent.length > 12) recent.shift();
      return {
        answer, left, right,
        label: '数直線でくらべよう',
        prompt: left.join('/') + ' □ ' + right.join('/'),
        explanation: explanations[answer],
        options: SIGNS,
        scorePrompt: { left, right },
      };
    },
  };
}
