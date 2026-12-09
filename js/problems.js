(function () {
  window.SansuApp = window.SansuApp || {};

  const ITEM_THEMES = [
    { emoji: '🍎', name: 'りんご' },
    { emoji: '🍓', name: 'いちご' },
    { emoji: '🍪', name: 'クッキー' },
    { emoji: '🍬', name: 'キャンディ' },
    { emoji: '🍩', name: 'ドーナツ' },
    { emoji: '⭐', name: 'おほしさま' },
    { emoji: '🌷', name: 'おはな' },
    { emoji: '🍊', name: 'みかん' }
  ];

  const SHARE_ANIMALS = ['🐰', '🐻', '🐱', '🐶', '🐼', '🦊'];

  const OP_META = {
    add: { symbol: '＋', speechOp: 'たす', className: '' },
    sub: { symbol: '−', speechOp: 'ひく', className: 'eq-op--sub' },
    mul: { symbol: '×', speechOp: 'かける', className: 'eq-op--mul' },
    div: { symbol: '÷', speechOp: 'わる', className: 'eq-op--div' }
  };

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function generateChoices(answer, minVal = 1, maxVal = 99) {
    const set = new Set([answer]);
    const offsets = [-3, -2, -1, 1, 2, 3, -4, 4, -5, 5];

    let attempts = 0;
    while (set.size < 4 && attempts < 40) {
      attempts++;
      const offset = pickRandom(offsets);
      const candidate = answer + offset;
      if (candidate >= minVal && candidate <= maxVal && candidate !== answer) {
        set.add(candidate);
      }
    }

    let fallback = minVal;
    while (set.size < 4) {
      if (!set.has(fallback)) set.add(fallback);
      fallback++;
    }

    return shuffle(Array.from(set));
  }

  function buildProblem(op, level) {
    let a, b, answer;

    if (op === 'add') {
      if (level === 'easy') {
        a = randInt(1, 4);
        b = randInt(1, 5 - a);
      } else if (level === 'normal') {
        a = randInt(1, 8);
        b = randInt(1, 10 - a);
      } else {
        a = randInt(2, 9);
        b = randInt(2, 9);
      }
      answer = a + b;
    } else if (op === 'sub') {
      if (level === 'easy') {
        a = randInt(2, 5);
        b = randInt(1, a - 1);
      } else if (level === 'normal') {
        a = randInt(3, 10);
        b = randInt(1, a - 1);
      } else {
        a = randInt(8, 18);
        b = randInt(2, Math.min(9, a - 1));
      }
      answer = a - b;
    } else if (op === 'mul') {
      if (level === 'easy') {
        a = randInt(1, 3);
        b = randInt(1, 3);
      } else if (level === 'normal') {
        a = randInt(1, 5);
        b = randInt(1, 4);
      } else {
        a = randInt(2, 9);
        b = randInt(2, 9);
      }
      answer = a * b;
    } else {
      // Division
      let friends, each;
      if (level === 'easy') {
        friends = randInt(2, 3);
        each = randInt(1, 3);
      } else if (level === 'normal') {
        friends = randInt(2, 4);
        each = randInt(1, 5);
      } else {
        friends = randInt(2, 6);
        each = randInt(2, 9);
      }
      a = friends * each;
      b = friends;
      answer = each;
    }

    const theme = pickRandom(ITEM_THEMES);
    const meta = OP_META[op];
    const maxChoice = level === 'easy' ? 10 : Math.max(12, answer + 5);
    const choices = generateChoices(answer, 1, maxChoice);

    return {
      id: `${op}:${a}:${b}`,
      op,
      symbol: meta.symbol,
      opClass: meta.className,
      a,
      b,
      answer,
      choices,
      theme,
      animals: SHARE_ANIMALS.slice(0, op === 'div' ? b : 0),
      speechText: `${a} ${meta.speechOp} ${b} は いくつかな？`
    };
  }

  function generateSet(opMode, level, count, mixOps) {
    const allowedMix = (mixOps && mixOps.length > 0) ? mixOps : ['add', 'sub'];
    const list = [];
    let lastId = null;

    for (let i = 0; i < count; i++) {
      const op = opMode === 'mix' ? pickRandom(allowedMix) : opMode;
      let prob = buildProblem(op, level);
      let guard = 0;
      while (prob.id === lastId && guard < 10) {
        prob = buildProblem(op, level);
        guard++;
      }
      lastId = prob.id;
      list.push(prob);
    }

    return list;
  }

  window.SansuApp.problems = {
    generateSet
  };
})();
