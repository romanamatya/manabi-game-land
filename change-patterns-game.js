import { GAME, labels, steps, createDeck, changeChoices, gradeStage, stageHint } from './change-patterns-model.js?v=change-overhaul-v1';

globalThis.ManabiChangePatternsQuestions = {gradeStage};

const $ = id => document.getElementById(id);
const config = window.MANABI_BACKEND_CONFIG;
const settings = window.ManabiChangePatternsPreview;
const recordLocalAnalysis=(kind,stage,correct)=>{
  try{
    const key='changePatterns:analysis',data=JSON.parse(window.manabiStorage.getItem(key)||'{}')||{};
    const row=data[kind+':'+stage]??={attempts:0,correct:0};
    row.attempts++;row.correct+=Number(correct);
    window.manabiStorage.setItem(key,JSON.stringify(data));
  }catch{}
};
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
  record.titles = Array.isArray(record.titles) ? record.titles : [];
  record.streak = Number(record.streak) || 0;
  record.best = Number(record.best) || 0;
  record.titles = [...new Set([...record.titles,...catalog.titles.filter(title=>title.at<=record.best).map(title=>title.id)])];
  if (economy.core.genkiEligible(record) && !record.genkiUnlocked) {
    record.genkiUnlocked = true;
    storage.setItem(recordKey, JSON.stringify(record));
  }
  let state = read(challengeKey, null);
  if (state?.game !== GAME || state.protocol !== challenge.PROTOCOL) state = challenge.fresh(GAME);
  state = challenge.unlock(state, record.best >= threshold || record.titles.includes(GAME+':25'));
  let playingChallenge = state.phase === 'running';
  let anchorWall = Date.now();
  let anchorMono = performance.now();
  const deck = createDeck();
  let problem, score, stage, input, equation, number = 0, selected = 0;
  let visible = false, accepted = false, locked = false, lastGraded = '', misses = 0;
  let hint = null, generation = 0;

  function stats() {
    $('streak').textContent = playingChallenge ? state.streak : record.streak;
    $('best').textContent = record.best;
    $('points').textContent = economy.balance(GAME);
    $('challenge-menu').hidden = !state.unlocked || playingChallenge;
    $('titles').replaceChildren(...[...catalog.titles].reverse().map(title => {
      const li = document.createElement('li');
      if (title.image) {
        const image = document.createElement('img');
        image.src = new URL(title.image, new URL('../', location.href)).href;
        image.alt = '';
        li.append(image);
      }
      li.append(title.name + '（' + title.at + '問）');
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
    generation++;
    $('verdict').hidden = true;
    $('playing').hidden = true;
    $('gate').hidden = false;
    const ended = state.phase === 'ended';
    $('gate-title').textContent = ended ? '120秒チャレンジ終了' : '120秒チャレンジ解放';
    $('gate-message').textContent = ended ? '今回の最高は ' + state.attemptBest + ' 問連続正解です。'
      : '最高称号を獲得しました。120秒で何問正解できるかな？';
  }
  function renderTable() {
    if (stage > 2) { $('table').replaceChildren(); return; }
    const top = problem.table.map(([x]) => '<td>' + x + '</td>').join('');
    const bottom = problem.table.map(([, y], i) => {
      if (i === 0 || stage > 0) return '<td>' + y + '</td>';
      return '<td><button type="button" data-cell="' + (i - 1) +
        '" aria-pressed="' + (selected === i - 1) + '" aria-label="' + (i + 1) + 'つ目の○：' +
        (input.cells[i - 1] || '空欄') + '"' +
        (hint?.bad.includes(i-1) && Number(input.cells[i-1])!==y ? ' data-wrong="true"' : '') +
        (accepted || locked ? ' disabled' : '') + '>' +
        (input.cells[i - 1] || '　') + '</button></td>';
    }).join('');
    const arrows = hint?.arrow;
    const vertical = arrows?.direction === 'vertical' ? '<tr class="hint-arrows"><td></td>'+
      problem.table.map(()=>'<td>↓ '+arrows.label+'</td>').join('')+'</tr>' : '';
    const horizontal = arrows?.direction === 'horizontal' ? '<tr class="hint-arrows"><td></td>'+
      problem.table.map((_,i)=>'<td>'+(i<4?'→ '+arrows.label:'')+'</td>').join('')+'</tr>' : '';
    $('table').innerHTML = '<table aria-label="□と○の表"><tbody><tr><th scope="row">□</th>' + top +
      '</tr>'+vertical+'<tr><th scope="row">○</th>' + bottom + '</tr>'+horizontal+'</tbody></table>';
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
    generation++;
    accepted = locked = false;
    lastGraded = '';
    misses = 0;
    hint = null;
    $('hint').hidden = true;
    $('hint').replaceChildren();
    $('verdict').hidden = true;
    score = economy.begin(GAME,{...problem.scorePrompt,first:problem.table[0][0],stage});
    score.__mglCelebrationHandled = true;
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
    $('submit').disabled = false;
    $('challenge-menu').disabled=false;
    message();
  }
  function nextProblem() {
    problem = deck.next();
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
    if (locked || accepted || !visible || $('playing').hidden) return;
    const field = stage === 0 ? input.cells : input;
    const name = stage === 0 ? selected : stage === 2 ? 'equation' : 'value';
    const current = field[name];
    if (mode === 'clear') field[name] = '';
    else if (mode === 'delete') field[name] = current.slice(0, -1);
    else if (current.length < (stage === 2 ? 24 : 3)) field[name] += key;
    paintInput();
    message();
  }
  function disableControls(disabled) {
    locked = disabled;
    for(const control of document.querySelectorAll('#table button,#response button,#keys button,#edits button,#submit,#challenge-menu')) control.disabled=disabled;
  }
  function showVerdict(correct) {
    $('verdict').textContent = correct ? '○' : '×';
    $('verdict').classList.toggle('wrong', !correct);
    $('verdict').hidden = false;
  }
  function afterDelay(ms, callback) {
    const token = generation;
    setTimeout(() => {
      if (token !== generation || !visible || $('playing').hidden) return;
      clock();
      if (token === generation && !$('playing').hidden) callback();
    }, ms);
  }
  function advance() {
    if (stage < 3) { stage++; renderStage(); }
    else nextProblem();
  }
  function showHint() {
    hint = stageHint(problem,stage,misses,input);
    const paragraphs = [hint.text,hint.detail].filter(Boolean).map(text=>{
      const p=document.createElement('p');p.textContent=text;return p;
    });
    $('hint').replaceChildren(...paragraphs);
    $('hint').hidden = false;
    renderTable();
  }
  function submit() {
    if (locked || accepted || !visible || $('playing').hidden) return;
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
    if(production)recordLocalAnalysis(problem.kind, stage, result === 'correct');
    else settings?.record(problem.kind, stage, result === 'correct');
    if (result !== 'correct') {
      misses++;
      if (playingChallenge) {
        state.streak = 0;
        saveChallenge();
      } else {
        record.streak = 0;
        saveRecord();
      }
      stats();
      disableControls(true);
      showVerdict(false);
      message('答えを見直そう。');
      afterDelay(450, () => {
        $('verdict').hidden = true;
        disableControls(false);
        showHint();
        lastGraded = '';
      });
      return;
    }
    if (playingChallenge) {
      const award = challenge.answer(state, challenge.issue(state, score.id), true, state.lastWall);
      if (!award.accepted) { gate(); return; }
      state = award.state;
    } else record.streak++;
    accepted = true;
    if (stage === 2) equation = input.equation;
    const previousBest = record.best, streak = playingChallenge ? state.streak : record.streak;
    const previousTitles = new Set(record.titles);
    record.best = Math.max(record.best, streak);
    record.titles = [...new Set([...record.titles,...catalog.titles.filter(title=>title.at<=record.best).map(title=>title.id)])];
    const unlock = !economy.core.genkiEligible({...record,best:previousBest,titles:[...previousTitles]}) && streak >= threshold;
    if (unlock) record.genkiUnlocked = true;
    state = challenge.unlock(state, record.best >= threshold || record.titles.includes(GAME+':25'));
    saveChallenge();
    record.scoringUnit='stage';
    saveRecord();
    const policy=settings?.campaignPolicy?.(Date.now());
    if(policy)score.policy=policy;
    void economy.answer(score, input).catch(()=>{});
    const earned=catalog.titles.find(title=>!previousTitles.has(title.id)&&title.at===streak);
    message('正解！',true);
    disableControls(true);
    showVerdict(true);
    $('hint').hidden=true;
    if(earned||unlock){
      afterDelay(500,()=>{
        $('verdict').hidden=true;
        if(earned)window.ManabiCelebrations?.showTitle(earned);
        afterDelay(earned?1000:0,()=>{
          if(unlock){
            $('unlock-dialog').showModal();
          }else advance();
        });
      });
    }else afterDelay(500,advance);
  }

  $('table').addEventListener('click', event => {
    const cell = event.target.closest('[data-cell]');
    if (cell && !accepted && !locked) { selected = Number(cell.dataset.cell); paintInput(); }
  });
  $('response').addEventListener('click', event => {
    const choice = event.target.closest('[data-choice]');
    if (choice && !accepted && !locked) { input.choice = Number(choice.dataset.choice); paintInput(); message(); }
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
  $('unlock-dialog').addEventListener('cancel',event=>event.preventDefault());
  $('unlock-continue').addEventListener('click',()=>{
    $('unlock-dialog').close();
    clock();
    if(visible&&!$('playing').hidden&&accepted)advance();
  });
  $('challenge-menu').addEventListener('click', () => { if (visible && !locked && !playingChallenge && state.unlocked) gate(); });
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
      generation++;
      $('unlock-dialog').close();
      $('verdict').hidden=true;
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
