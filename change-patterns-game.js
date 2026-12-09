import { GAME, labels, steps, createDeck, changeChoices, gradeStage } from './change-patterns-model.js?v=change-patterns-release-v1';

const $ = id => document.getElementById(id);
const config = window.MANABI_BACKEND_CONFIG;
const settings = window.ManabiChangePatternsPreview;
const production = config?.mode === 'production';
const storage = window.manabiStorage;
const economy = window.ManabiEconomy;
const challenge = window.ManabiChallenge120Core;
const catalog = window.ManabiProfileCatalog?.find(entry => entry.id === GAME);
const recordKey = 'mgl_' + GAME;
const challengeKey = 'mgl_challenge120_v1:' + GAME;
const digits = [...'1234567890'];
const symbols = [...'□○＋−×÷＝'];
const prompts = ['空いている4つの○に数を入れましょう。', '□が1増えると、○はどのように変わりますか？',
  '□と○の関係を式に表しましょう。', ''];
const button = (value, name, extra = '') =>
  '<button type="button" data-' + name + '="' + value + '"' + extra + '>' + value + '</button>';
const read = (key, fallback) => {
  try { return JSON.parse(storage.getItem(key)) ?? fallback; }
  catch { return fallback; }
};

if (config?.staticLocalGameIds?.includes(GAME) && (production || settings) && economy && challenge && catalog) {
  const record = read(recordKey, {best: 0, streak: 0, titles: []});
  const threshold = challenge.highest[GAME];
  let state = read(challengeKey, null);
  if (state?.game !== GAME || state.protocol !== challenge.PROTOCOL) state = challenge.fresh(GAME);
  state = challenge.unlock(state, record.best >= threshold);
  let playingChallenge = state.phase === 'running';
  let anchorWall = Date.now();
  let anchorMono = performance.now();
  const deck = createDeck();
  let problem, score, stage, input, equation, number = 0, selected = 0;
  let visible = false, accepted = false, hadWrongAnswer = false, lastGraded = '';

  function stats() {
    $('streak').textContent = playingChallenge ? state.streak : record.streak;
    $('best').textContent = record.best;
    $('points').textContent = economy.balance(GAME);
    $('challenge-menu').hidden = !state.unlocked || playingChallenge;
    $('titles').replaceChildren(...catalog.titles.map(title => {
      const li = document.createElement('li');
      if (title.image) {
        const image = document.createElement('img');
        image.src = new URL(title.image, new URL('../', location.href)).href;
        image.alt = '';
        li.append(image);
      }
      li.append(title.name + '（' + title.at + '題）');
      li.classList.toggle('earned', record.titles.includes(title.id));
      return li;
    }));
  }
  function saveRecord() {
    storage.setItem(recordKey, JSON.stringify(record));
    window.dispatchEvent(new Event('manabi-local-record-change'));
    stats();
  }
  function saveChallenge() {
    storage.setItem(challengeKey, JSON.stringify(state));
  }
  function message(text = '', correct = false) {
    $('message').dataset.correct = String(correct);
    $('message').textContent = text;
  }
  function clock() {
    if (!visible || !playingChallenge || state.phase !== 'running') return;
    const time = challenge.clock(state, Date.now(), performance.now() - anchorMono, anchorWall);
    state = challenge.settle(state, time.now, time.rollback);
    if (state.phase === 'ended') {
      saveChallenge();
      gate();
    } else {
      $('clock').textContent = '残り ' + challenge.format(state.deadline - state.lastWall);
    }
  }
  function gate() {
    $('playing').hidden = true;
    $('gate').hidden = false;
    const ended = state.phase === 'ended';
    $('gate-title').textContent = ended ? '120秒チャレンジ終了' : '120秒チャレンジ解放';
    $('gate-message').textContent = ended ? '今回の最高は ' + state.attemptBest + ' 題連続正解です。'
      : '最高称号を獲得しました。120秒で何題クリアできるかな？';
  }
  function renderTable() {
    if (stage > 2) { $('table').replaceChildren(); return; }
    const top = problem.table.map(([x]) => '<td>' + x + '</td>').join('');
    const bottom = problem.table.map(([, y], i) => {
      if (i === 0 || stage > 0) return '<td>' + y + '</td>';
      return '<td><button type="button" data-cell="' + (i - 1) +
        '" aria-pressed="' + (selected === i - 1) + '" aria-label="' + (i + 1) + 'つ目の○：' +
        (input.cells[i - 1] || '空欄') + '"' + (accepted ? ' disabled' : '') + '>' +
        (input.cells[i - 1] || '　') + '</button></td>';
    }).join('');
    $('table').innerHTML = '<table aria-label="□と○の表"><tbody><tr><th scope="row">□</th>' + top +
      '</tr><tr><th scope="row">○</th>' + bottom + '</tr></tbody></table>';
  }
  function paintInput() {
    if (stage === 0) { renderTable(); return; }
    if (stage === 1) {
      for (const control of $('response').querySelectorAll('[data-choice]')) {
        control.setAttribute('aria-pressed', String(Number(control.dataset.choice) === input.choice));
      }
      return;
    }
    $('value').textContent = (stage === 2 ? input.equation : input.value) || '　';
  }
  function renderStage() {
    input = {cells: ['', '', '', ''], choice: null, value: '', equation: ''};
    accepted = false;
    lastGraded = '';
    selected = 0;
    $('step').textContent = (stage + 1) + ' / 4　' + steps[stage];
    $('kind').textContent = labels[problem.kind];
    $('question-number').textContent = '第' + number + '問';
    $('story').textContent = problem.story;
    $('variables').textContent = '□ ' + problem.variables[0] + '　○ ' + problem.variables[1];
    $('prompt').textContent = stage === 3 ? '□が' + problem.target + 'のとき、○はいくつですか？'
      : stage === 1 && problem.kind === 1 ? '同じ列の□と○は、いつもいくつちがいますか？' : prompts[stage];
    renderTable();
    const field = '<output class="response-value" id="value" aria-label="' +
      (stage === 2 ? '入力した式' : '入力した数') + '">　</output>';
    let body = '';
    if (stage === 1) body = '<div class="response-choices" role="group" aria-label="答えの選択肢">' +
      changeChoices(problem).map(({value, label}) =>
        '<button type="button" data-choice="' + value + '" aria-pressed="false">' + label + '</button>'
      ).join('') + '</div>';
    if (stage === 2) body = '<div class="response-row"><span class="response-label">式</span>' + field + '</div>';
    if (stage === 3) body = '<p class="answer-equation"><small>第3段階　○ 正解</small> ' + equation + '</p>' + field;
    $('response').innerHTML = body;
    $('keys').innerHTML = stage === 1 ? ''
      : [...(stage === 2 ? symbols : []), ...digits].map(value => button(value, 'key')).join('');
    $('keys').hidden = $('edits').hidden = stage === 1;
    for (const edit of $('edits').querySelectorAll('button')) edit.disabled = false;
    $('submit').hidden = false;
    $('next').hidden = true;
    message();
  }
  function nextProblem() {
    problem = deck.next();
    score = economy.begin(GAME, problem.scorePrompt);
    score.__mglCelebrationHandled = true;
    hadWrongAnswer = false;
    number++;
    stage = 0;
    equation = '';
    $('gate').hidden = true;
    $('playing').hidden = false;
    $('clock').textContent = playingChallenge ? '残り ' + challenge.format(state.deadline - state.lastWall) : '練習・時間制限なし';
    renderStage();
    stats();
  }
  function edit(key, mode) {
    if (accepted || !visible || $('playing').hidden) return;
    const field = stage === 0 ? input.cells : input;
    const name = stage === 0 ? selected : stage === 2 ? 'equation' : 'value';
    const current = field[name];
    if (mode === 'clear') field[name] = '';
    else if (mode === 'delete') field[name] = current.slice(0, -1);
    else if (current.length < (stage === 2 ? 24 : 3)) field[name] += key;
    paintInput();
    message();
  }
  function submit() {
    if (accepted || !visible || $('playing').hidden) return;
    clock();
    if ($('playing').hidden) return;
    const result = gradeStage(problem, stage, input);
    if (result === 'incomplete') {
      message(stage === 1 ? '答えを1つ選びましょう。' : '答えを最後まで入れましょう。');
      return;
    }
    const attempt = JSON.stringify(input);
    if (attempt === lastGraded) return;
    lastGraded = attempt;
    settings?.record(problem.kind, stage, result === 'correct');
    if (result !== 'correct') {
      hadWrongAnswer = true;
      if (playingChallenge) {
        state.streak = 0;
        saveChallenge();
      } else {
        record.streak = 0;
        saveRecord();
      }
      stats();
      message(result === 'invalid' ? '数字・記号・＝の並びを見直しましょう。' : 'もう一度、考えてみましょう。');
      return;
    }
    accepted = true;
    if (stage === 2) equation = input.equation;
    if (stage === 3) {
      if (playingChallenge && !hadWrongAnswer) {
        const award = challenge.answer(state, challenge.issue(state, score.id), true, state.lastWall);
        if (!award.accepted) { gate(); return; }
        state = award.state;
        saveChallenge();
      } else if (!playingChallenge && !hadWrongAnswer) record.streak++;
      const previousBest = record.best;
      record.best = Math.max(record.best, playingChallenge ? state.streak : record.streak);
      record.titles = catalog.titles.filter(title => title.at <= record.best).map(title => title.id);
      state = challenge.unlock(state, record.best >= threshold);
      if (!playingChallenge && previousBest < threshold && record.best >= threshold) saveChallenge();
      saveRecord();
      void economy.answer(score, Number(input.value)).catch(() => {});
      const earned = catalog.titles.find(title => previousBest < title.at && title.at === record.best);
      if (earned) window.ManabiCelebrations?.showTitle(earned);
      message(earned ? '1題クリア。' + earned.name + 'を獲得！' : '1題クリア！', true);
    } else message('正解！', true);
    for (const control of document.querySelectorAll('#table button, #response button, #keys button, #edits button')) control.disabled = true;
    $('submit').hidden = true;
    $('next').textContent = stage === 3 ? '次の問題へ' : '次の段階へ';
    $('next').hidden = false;
  }

  $('table').addEventListener('click', event => {
    const cell = event.target.closest('[data-cell]');
    if (cell && !accepted) { selected = Number(cell.dataset.cell); paintInput(); }
  });
  $('response').addEventListener('click', event => {
    const choice = event.target.closest('[data-choice]');
    if (choice && !accepted) { input.choice = Number(choice.dataset.choice); paintInput(); message(); }
  });
  $('keys').addEventListener('click', event => {
    const key = event.target.closest('[data-key]');
    if (key) edit(key.dataset.key);
  });
  $('edits').addEventListener('click', event => {
    const control = event.target.closest('[data-edit]');
    if (control) edit('', control.dataset.edit);
  });
  $('submit').addEventListener('click', submit);
  $('next').addEventListener('click', () => {
    if (!accepted || !visible || $('playing').hidden) return;
    if (stage < 3) { stage++; renderStage(); }
    else if (!playingChallenge && state.unlocked && record.streak === threshold) gate();
    else nextProblem();
  });
  $('challenge-menu').addEventListener('click', () => { if (visible && !playingChallenge && state.unlocked) gate(); });
  $('challenge-start').addEventListener('click', () => {
    if (!visible || $('gate').hidden || !['waiting', 'ended'].includes(state.phase)) return;
    const attempt = economy.begin(GAME, {});
    anchorWall = Date.now();
    anchorMono = performance.now();
    state = challenge.start(state, anchorWall, attempt.id, 'local');
    state.streak = record.streak;
    state.attemptBest = state.streak;
    saveChallenge();
    playingChallenge = true;
    nextProblem();
  });
  $('practice').addEventListener('click', () => {
    if (!visible || $('gate').hidden) return;
    playingChallenge = false;
    record.streak = 0;
    saveRecord();
    nextProblem();
  });
  window.addEventListener('manabi-economy-change', stats);
  function setVisibility(status) {
    visible = status === 'published';
    $('access').hidden = visible;
    if (!visible) {
      $('playing').hidden = true;
      $('gate').hidden = true;
    } else if ($('playing').hidden && $('gate').hidden) {
      if (state.unlocked && !playingChallenge) gate();
      else { nextProblem(); clock(); }
    }
  }
  if (production) setVisibility('published');
  else settings.subscribe(setVisibility);
  setInterval(clock, 250);
}
