(function () {
  const { sound, problems, storage } = window.SansuApp;

  const PRAISE_WORDS = ['せいかい！', 'すごいね！', 'やったね！', 'ばっちり！', 'てんさい！'];
  const BUDDY_HOME_LINES = [
    'きょうも いっしょに あそぼう！',
    'どれから やってみる？',
    'さんすう だいすき！',
    'シール たくさん あつめようね！'
  ];

  let appData = storage.loadData();
  let selectedLevel = 'easy';
  let currentOpMode = 'add';
  let currentRound = [];
  let currentIndex = 0;
  let currentProblem = null;
  let showVisual = appData.settings.eisMode !== 'symbolic';
  let tapCount = 0;
  let isTransitioning = false;
  let numpadValue = '';
  let confettiAnimId = null;
  let resetArmed = false;

  // EIS interaction state per question
  let eisState = {
    addCombined: false,
    subEaten: 0,
    mulPlaced: 0,
    divDealt: 0
  };

  let activeStickerTab = 'normal';
  let normalFilterCat = 'all';
  let selectedPlaySticker = null;

  // Cached DOM references
  const screens = {
    home: document.getElementById('screen-home'),
    game: document.getElementById('screen-game'),
    result: document.getElementById('screen-result')
  };

  const els = {
    homeBuddyEmoji: document.getElementById('home-buddy-emoji'),
    homeBuddyName: document.getElementById('home-buddy-name'),
    heroBuddyEmoji: document.getElementById('hero-buddy-emoji'),
    heroBuddyTap: document.getElementById('hero-buddy-tap'),
    heroSpeech: document.getElementById('hero-speech'),
    statStars: document.getElementById('stat-stars'),
    statStreak: document.getElementById('stat-streak'),
    stickerBadge: document.getElementById('sticker-badge'),
    btnSoundToggle: document.getElementById('btn-sound-toggle'),
    soundIcon: document.getElementById('sound-icon'),
    btnVoiceToggle: document.getElementById('btn-voice-toggle'),
    voiceIcon: document.getElementById('voice-icon'),

    gameBuddy: document.getElementById('game-buddy'),
    gameSpeech: document.getElementById('game-speech'),
    progressStars: document.getElementById('progress-stars'),
    progressText: document.getElementById('progress-text'),
    equationDisplay: document.getElementById('equation-display'),
    visualBoard: document.getElementById('visual-board'),
    btnToggleVisual: document.getElementById('btn-toggle-visual'),
    visualToggleText: document.getElementById('visual-toggle-text'),
    choicesGrid: document.getElementById('choices-grid'),
    numpadWrap: document.getElementById('numpad-wrap'),
    numpadInput: document.getElementById('numpad-input'),
    correctToast: document.getElementById('correct-toast'),
    correctWord: document.getElementById('correct-word'),

    confettiCanvas: document.getElementById('confetti-canvas'),
    rewardStickerIcon: document.getElementById('reward-sticker-icon'),
    rewardStickerName: document.getElementById('reward-sticker-name'),
    rewardStickerBadge: document.getElementById('reward-sticker-badge'),
    resultStarsEarned: document.getElementById('result-stars-earned'),
    resultCompleteBanner: document.getElementById('result-complete-banner'),

    modalStickers: document.getElementById('modal-stickers'),
    stickerGrid: document.getElementById('sticker-grid'),
    stickerCollectionCount: document.getElementById('sticker-collection-count'),
    shopWalletStars: document.getElementById('shop-wallet-stars'),
    completeStatusBar: document.getElementById('complete-status-bar'),
    boughtSummaryText: document.getElementById('bought-summary-text'),
    boughtShowcaseGrid: document.getElementById('bought-showcase-grid'),
    shopDailyBanner: document.getElementById('shop-daily-banner'),
    shopGrid: document.getElementById('shop-grid'),
    shopExtrasGrid: document.getElementById('shop-extras-grid'),
    shopOwnedCount: document.getElementById('shop-owned-count'),
    tabPanelNormal: document.getElementById('tab-panel-normal'),
    tabPanelBought: document.getElementById('tab-panel-bought'),
    tabPanelShop: document.getElementById('tab-panel-shop'),
    tabPanelPlay: document.getElementById('tab-panel-play'),
    canvasBgPills: document.getElementById('canvas-bg-pills'),
    stickerPlayStage: document.getElementById('sticker-play-stage'),
    canvasTray: document.getElementById('canvas-tray'),
    shopBuyToast: document.getElementById('shop-buy-toast'),
    shopBuyEmoji: document.getElementById('shop-buy-emoji'),
    shopBuyTitle: document.getElementById('shop-buy-title'),
    shopBuyName: document.getElementById('shop-buy-name'),

    modalSettings: document.getElementById('modal-settings'),
    btnResetProgress: document.getElementById('btn-reset-progress')
  };

  /**
   * Instantaneous tap handler using pointerdown so iPad Safari never drops
   * quick taps or introduces click delay.
   */
  function bindFastTap(el, handler) {
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      el.classList.add('is-pressed');
      setTimeout(() => el.classList.remove('is-pressed'), 130);
      handler(e);
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handler(e);
      }
    });
  }

  function getSizeTier(totalCount) {
    if (totalCount <= 6) return 'xl';
    if (totalCount <= 10) return 'lg';
    if (totalCount <= 16) return 'md';
    return 'compact';
  }

  function showScreen(name) {
    stopConfetti();
    Object.keys(screens).forEach((key) => {
      screens[key].classList.toggle('screen--active', key === name);
    });
  }

  function syncAudioButtons() {
    sound.setSoundEnabled(appData.settings.soundEnabled);
    sound.setVoiceEnabled(appData.settings.voiceEnabled);

    els.soundIcon.textContent = appData.settings.soundEnabled ? '🔊' : '🔇';
    els.btnSoundToggle.classList.toggle('icon-circle-btn--muted', !appData.settings.soundEnabled);

    els.voiceIcon.textContent = appData.settings.voiceEnabled ? '🗣️' : '🤫';
    els.btnVoiceToggle.classList.toggle('icon-circle-btn--muted', !appData.settings.voiceEnabled);
  }

  function syncHomeUI() {
    const buddies = storage.getAvailableBuddies(appData);
    const buddy = buddies[appData.buddyIndex % buddies.length];
    els.homeBuddyEmoji.textContent = buddy.emoji;
    els.homeBuddyName.textContent = buddy.name;
    els.heroBuddyEmoji.textContent = buddy.emoji;
    els.gameBuddy.textContent = buddy.emoji;

    els.statStars.textContent = appData.stars;
    els.statStreak.textContent = `${appData.streakDays || 0}にち`;
    const uniqueCount = Object.keys(appData.stickers).length + Object.keys(appData.shopStickers).length;
    els.stickerBadge.textContent = uniqueCount;
  }

  function syncSettingsUI() {
    const s = appData.settings;
    document.querySelectorAll('.seg-btn[data-setting]').forEach((btn) => {
      const key = btn.dataset.setting;
      const val = btn.dataset.value;
      const active = String(s[key]) === val;
      btn.classList.toggle('seg-btn--active', active);
    });

    document.querySelectorAll('input[data-mix-op]').forEach((cb) => {
      cb.checked = s.mixOps.includes(cb.dataset.mixOp);
    });

    resetArmed = false;
    els.btnResetProgress.textContent = 'リセットする';
  }

  function startRound(opMode) {
    sound.unlock();
    sound.playTap();
    currentOpMode = opMode;
    const count = Number(appData.settings.questionsPerRound) || 5;
    currentRound = problems.generateSet(opMode, selectedLevel, count, appData.settings.mixOps);
    currentIndex = 0;
    showVisual = appData.settings.eisMode !== 'symbolic';
    showScreen('game');
    renderCurrentProblem();
  }

  function renderProgress() {
    const total = currentRound.length;
    els.progressText.textContent = `${currentIndex + 1} / ${total}`;
    els.progressStars.innerHTML = '';

    for (let i = 0; i < total; i++) {
      const dot = document.createElement('span');
      dot.className = 'prog-dot';
      if (i < currentIndex) {
        dot.classList.add('prog-dot--done');
        dot.textContent = '⭐';
      } else if (i === currentIndex) {
        dot.classList.add('prog-dot--current');
      }
      els.progressStars.appendChild(dot);
    }
  }

  function renderEquation(filledAnswer = null) {
    const p = currentProblem;
    const blankClass = filledAnswer !== null ? 'eq-blank eq-blank--filled' : 'eq-blank';
    const blankContent = filledAnswer !== null ? filledAnswer : '？';
    const useColors = showVisual && (p.op === 'add' || p.op === 'sub');
    const aClass = useColors ? 'eq-num eq-num--a' : 'eq-num';
    const bClass = useColors ? 'eq-num eq-num--b' : 'eq-num';

    els.equationDisplay.innerHTML = `
      <span class="${aClass}">${p.a}</span>
      <span class="eq-op ${p.opClass}">${p.symbol}</span>
      <span class="${bClass}">${p.b}</span>
      <span class="eq-num">＝</span>
      <span class="${blankClass}">${blankContent}</span>
    `;
  }

  function createCounterButton(emoji, sizeTier, options = {}) {
    const { isEaten = false, groupTint = '', onTap = null } = options;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `counter-item counter-item--${sizeTier}`;
    if (groupTint) btn.classList.add(groupTint);
    if (isEaten) {
      btn.classList.add('counter-item--eaten');
      btn.disabled = true;
      btn.setAttribute('aria-label', 'たべちゃった');
    } else {
      btn.setAttribute('aria-label', 'かぞえる');
      bindFastTap(btn, () => {
        if (onTap) onTap(btn);
        else handleCounterTap(btn);
      });
    }
    btn.textContent = emoji;
    return btn;
  }

  function handleCounterTap(btn) {
    sound.unlock();
    if (btn.dataset.counted === '1') {
      const num = Number(btn.dataset.countNum) || 1;
      sound.playCount(num);
      btn.classList.remove('counter-item--counted');
      void btn.offsetWidth;
      btn.classList.add('counter-item--counted');
      return;
    }

    tapCount++;
    btn.dataset.counted = '1';
    btn.dataset.countNum = String(tapCount);
    btn.classList.add('counter-item--counted');

    const badge = document.createElement('span');
    badge.className = 'count-badge';
    badge.textContent = tapCount;
    btn.appendChild(badge);

    sound.playCount(tapCount);

    if (tapCount === currentProblem.answer) {
      els.gameSpeech.textContent = `${tapCount}！ こたえが わかったかな？`;
    } else {
      els.gameSpeech.textContent = `${tapCount}… つぎは？`;
    }
  }

  function buildFiveFrame(totalSlots, items, sizeTier) {
    const grid = document.createElement('div');
    grid.className = 'five-frame-grid';

    for (let i = 0; i < totalSlots; i++) {
      const slot = document.createElement('div');
      slot.className = `frame-slot frame-slot--${sizeTier}`;
      if (items[i]) {
        slot.appendChild(items[i]);
      }
      grid.appendChild(slot);
    }
    return grid;
  }

  function renderVisualBoard() {
    const p = currentProblem;
    els.visualToggleText.textContent = showVisual ? 'えを かくす' : 'えを みる';
    renderEquation(null);

    if (!showVisual) {
      els.visualBoard.classList.add('visual-board--empty');
      els.visualBoard.innerHTML = '';
      return;
    }

    els.visualBoard.classList.remove('visual-board--empty');
    els.visualBoard.innerHTML = '';
    tapCount = 0;

    const stage = document.createElement('div');
    stage.className = 'eis-stage';

    if (p.op === 'add') {
      const total = p.a + p.b;
      const sizeTier = getSizeTier(total);

      if (!eisState.addCombined) {
        // E (Enactive): Two separate color-matched trays ready to combine
        const splitRow = document.createElement('div');
        splitRow.className = 'eis-split-row';

        const leftGroup = document.createElement('div');
        leftGroup.className = 'visual-group visual-group--a';
        for (let i = 0; i < p.a; i++) {
          leftGroup.appendChild(createCounterButton(p.theme.emoji, sizeTier, {
            onTap: () => {
              sound.unlock();
              sound.playTap();
              eisState.addCombined = true;
              renderVisualBoard();
              els.gameSpeech.textContent = 'ひとつに まとめたよ！ タップして かぞえよう！';
            }
          }));
        }

        const plusBadge = document.createElement('div');
        plusBadge.className = 'visual-op-badge';
        plusBadge.textContent = '＋';

        const rightGroup = document.createElement('div');
        rightGroup.className = 'visual-group visual-group--b';
        for (let i = 0; i < p.b; i++) {
          rightGroup.appendChild(createCounterButton(p.theme.emoji, sizeTier, {
            onTap: () => {
              sound.unlock();
              sound.playTap();
              eisState.addCombined = true;
              renderVisualBoard();
              els.gameSpeech.textContent = 'ひとつに まとめたよ！ タップして かぞえよう！';
            }
          }));
        }

        splitRow.appendChild(leftGroup);
        splitRow.appendChild(plusBadge);
        splitRow.appendChild(rightGroup);
        stage.appendChild(splitRow);

        const actionRow = document.createElement('div');
        actionRow.className = 'eis-action-row';
        const combineBtn = document.createElement('button');
        combineBtn.type = 'button';
        combineBtn.className = 'eis-action-btn';
        combineBtn.innerHTML = '<span>👉</span><span>ひとつに あつめる！</span>';
        bindFastTap(combineBtn, () => {
          sound.unlock();
          sound.playCount(2);
          eisState.addCombined = true;
          renderVisualBoard();
          els.gameSpeech.textContent = '5の まとまりに ならんだよ！ かぞえてね！';
        });
        actionRow.appendChild(combineBtn);
        stage.appendChild(actionRow);
      } else {
        // I (Iconic): Structured 5-Frame / 10-Frame grid showing base-5/10 grouping
        const slotCount = Math.ceil(total / 5) * 5;
        const items = [];
        for (let i = 0; i < p.a; i++) {
          items.push(createCounterButton(p.theme.emoji, sizeTier, { groupTint: 'visual-group--a' }));
        }
        for (let i = 0; i < p.b; i++) {
          items.push(createCounterButton(p.theme.emoji, sizeTier, { groupTint: 'visual-group--b' }));
        }
        stage.appendChild(buildFiveFrame(slotCount, items, sizeTier));
      }

      els.visualBoard.appendChild(stage);
      return;
    }

    if (p.op === 'sub') {
      const sizeTier = getSizeTier(p.a);
      const slotCount = Math.ceil(p.a / 5) * 5;
      const remainingToEat = Math.max(0, p.b - eisState.subEaten);

      const items = [];
      for (let i = 0; i < p.a; i++) {
        const isEaten = i >= (p.a - eisState.subEaten);
        items.push(createCounterButton(p.theme.emoji, sizeTier, {
          isEaten,
          onTap: (btn) => {
            sound.unlock();
            if (eisState.subEaten < p.b) {
              // E (Enactive): Tap to feed the buddy!
              eisState.subEaten++;
              sound.playTap();
              renderVisualBoard();
              const leftToEat = p.b - eisState.subEaten;
              if (leftToEat > 0) {
                els.gameSpeech.textContent = `パクッ！ あと ${leftToEat}こ たべさせて！`;
              } else {
                els.gameSpeech.textContent = 'ごちそうさま！ のこりを かぞえてみよう！';
              }
            } else {
              handleCounterTap(btn);
            }
          }
        }));
      }

      stage.appendChild(buildFiveFrame(slotCount, items, sizeTier));

      if (remainingToEat > 0) {
        const actionRow = document.createElement('div');
        actionRow.className = 'eis-action-row';

        const buddy = storage.BUDDIES[appData.buddyIndex % storage.BUDDIES.length];
        const hungry = document.createElement('div');
        hungry.className = 'eis-hungry-pill';
        hungry.textContent = `${buddy.emoji} あと ${remainingToEat}こ たべさせて！`;
        actionRow.appendChild(hungry);

        const eatAllBtn = document.createElement('button');
        eatAllBtn.type = 'button';
        eatAllBtn.className = 'eis-action-btn';
        eatAllBtn.innerHTML = '<span>😋</span><span>まとめて たべる！</span>';
        bindFastTap(eatAllBtn, () => {
          sound.unlock();
          sound.playTap();
          eisState.subEaten = p.b;
          renderVisualBoard();
          els.gameSpeech.textContent = 'ごちそうさま！ のこりは いくつかな？';
        });
        actionRow.appendChild(eatAllBtn);
        stage.appendChild(actionRow);
      }

      els.visualBoard.appendChild(stage);
      return;
    }

    if (p.op === 'mul') {
      const total = p.a * p.b;
      if (total > 32) {
        const note = document.createElement('div');
        note.className = 'visual-sub-note';
        note.textContent = `${p.theme.emoji} が ${p.a}こずつ、おさら ${p.b}まい ぶん！`;
        stage.appendChild(note);
        els.visualBoard.appendChild(stage);
        return;
      }

      const sizeTier = getSizeTier(total);
      const wrap = document.createElement('div');
      wrap.className = 'groups-wrap';

      for (let plate = 0; plate < p.b; plate++) {
        const card = document.createElement('div');
        card.className = 'plate-card';

        const header = document.createElement('div');
        header.className = 'plate-header';
        header.textContent = `🍽️ ${plate + 1}さらめ`;
        card.appendChild(header);

        const items = document.createElement('div');
        items.className = 'plate-items';

        if (plate < eisState.mulPlaced) {
          for (let k = 0; k < p.a; k++) {
            items.appendChild(createCounterButton(p.theme.emoji, sizeTier));
          }
        } else {
          const hint = document.createElement('div');
          hint.className = 'plate-empty-hint';
          hint.textContent = `タップで ${p.a}こ のるよ`;
          items.appendChild(hint);
          bindFastTap(card, () => {
            sound.unlock();
            sound.playCount(eisState.mulPlaced + 1);
            eisState.mulPlaced++;
            renderVisualBoard();
            if (eisState.mulPlaced >= p.b) {
              els.gameSpeech.textContent = 'ぜんぶ のったよ！ いくつあるか かぞえてね！';
            }
          });
        }

        card.appendChild(items);
        wrap.appendChild(card);
      }

      stage.appendChild(wrap);

      if (eisState.mulPlaced < p.b) {
        const actionRow = document.createElement('div');
        actionRow.className = 'eis-action-row';
        const placeBtn = document.createElement('button');
        placeBtn.type = 'button';
        placeBtn.className = 'eis-action-btn';
        placeBtn.innerHTML = `<span>🍽️</span><span>おさらに ${p.a}こずつ のせる！</span>`;
        bindFastTap(placeBtn, () => {
          sound.unlock();
          sound.playCount(eisState.mulPlaced + 1);
          eisState.mulPlaced++;
          renderVisualBoard();
          if (eisState.mulPlaced >= p.b) {
            els.gameSpeech.textContent = 'ぜんぶ のったよ！ いくつあるか かぞえてね！';
          }
        });
        actionRow.appendChild(placeBtn);
        stage.appendChild(actionRow);
      }

      els.visualBoard.appendChild(stage);
      return;
    }

    // Division: Enactive round-robin sharing among animal friends
    const sizeTier = getSizeTier(p.a);
    const remainingPile = p.a - eisState.divDealt * p.b;

    if (remainingPile > 0) {
      const pileRow = document.createElement('div');
      pileRow.className = 'visual-group visual-group--single';
      for (let i = 0; i < remainingPile; i++) {
        pileRow.appendChild(createCounterButton(p.theme.emoji, getSizeTier(Math.max(p.a, 8)), {
          onTap: () => {
            sound.unlock();
            sound.playCount(eisState.divDealt + 1);
            eisState.divDealt++;
            renderVisualBoard();
            if (eisState.divDealt >= p.answer) {
              els.gameSpeech.textContent = 'みんなに くばれたよ！ 1ぴきぶんは いくつ？';
            }
          }
        }));
      }
      stage.appendChild(pileRow);
    }

    const wrap = document.createElement('div');
    wrap.className = 'groups-wrap';

    for (let f = 0; f < p.b; f++) {
      const card = document.createElement('div');
      card.className = 'plate-card plate-card--share';
      if (eisState.divDealt >= p.answer && f === 0) {
        card.classList.add('plate-card--highlight');
      }

      const header = document.createElement('div');
      header.className = 'plate-header';
      header.textContent = f === 0 ? `${p.animals[f] || '🐰'} 1ぴきめ` : `${p.animals[f] || '🐻'}`;
      card.appendChild(header);

      const items = document.createElement('div');
      items.className = 'plate-items';
      if (eisState.divDealt === 0) {
        const emptyHint = document.createElement('div');
        emptyHint.className = 'plate-empty-hint';
        emptyHint.textContent = 'まってまーす';
        items.appendChild(emptyHint);
      } else {
        for (let k = 0; k < eisState.divDealt; k++) {
          items.appendChild(createCounterButton(p.theme.emoji, sizeTier));
        }
      }
      card.appendChild(items);
      wrap.appendChild(card);
    }

    stage.appendChild(wrap);

    if (remainingPile > 0) {
      const actionRow = document.createElement('div');
      actionRow.className = 'eis-action-row';
      const dealBtn = document.createElement('button');
      dealBtn.type = 'button';
      dealBtn.className = 'eis-action-btn';
      dealBtn.innerHTML = '<span>🎁</span><span>1こずつ なかよく わける！</span>';
      bindFastTap(dealBtn, () => {
        sound.unlock();
        sound.playCount(eisState.divDealt + 1);
        eisState.divDealt++;
        renderVisualBoard();
        if (eisState.divDealt >= p.answer) {
          els.gameSpeech.textContent = 'みんな おなじかず！ 1ぴきぶんは いくつ？';
        }
      });
      actionRow.appendChild(dealBtn);
      stage.appendChild(actionRow);
    } else {
      const note = document.createElement('div');
      note.className = 'visual-sub-note';
      note.textContent = 'みんな おなじかず！ 1ぴきぶんは いくつ？';
      stage.appendChild(note);
    }

    els.visualBoard.appendChild(stage);
  }

  function renderAnswerControls() {
    const mode = appData.settings.inputMode;
    if (mode === 'numpad') {
      els.choicesGrid.classList.add('hidden');
      els.numpadWrap.classList.remove('hidden');
      numpadValue = '';
      els.numpadInput.textContent = '？';
    } else {
      els.numpadWrap.classList.add('hidden');
      els.choicesGrid.classList.remove('hidden');
      els.choicesGrid.innerHTML = '';

      currentProblem.choices.forEach((choiceVal, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `choice-btn choice-btn--${idx}`;
        btn.textContent = choiceVal;
        bindFastTap(btn, () => handleChoiceAnswer(btn, choiceVal));
        els.choicesGrid.appendChild(btn);
      });
    }
  }

  function getDefaultPromptText(p) {
    const isEis = appData.settings.eisMode === 'eis';
    if (p.op === 'add') {
      return isEis ? '「ひとつに あつめる！」を おしてみよう！' : 'えを タップして かぞえてね！';
    }
    if (p.op === 'sub') {
      return isEis ? `${p.b}こ タップして たべさせてね！` : 'のこりを タップして かぞえてみよう！';
    }
    if (p.op === 'mul') {
      return isEis ? 'おさらに のせて ぜんぶ かぞえよう！' : 'おさらの なかを ぜんぶ かぞえてね！';
    }
    return isEis ? '「1こずつ わける！」を おしてみよう！' : '1ぴきぶんを かぞえてみよう！';
  }

  function initEisStateForProblem(p) {
    const isIconicOnly = appData.settings.eisMode === 'iconic';
    eisState = {
      addCombined: isIconicOnly,
      subEaten: isIconicOnly ? p.b : 0,
      mulPlaced: isIconicOnly ? p.b : 0,
      divDealt: isIconicOnly ? p.answer : 0
    };
  }

  function renderCurrentProblem() {
    isTransitioning = false;
    currentProblem = currentRound[currentIndex];
    initEisStateForProblem(currentProblem);
    renderProgress();
    renderVisualBoard();
    renderAnswerControls();

    els.gameSpeech.textContent = showVisual
      ? getDefaultPromptText(currentProblem)
      : 'いくつに なるかな？';

    sound.speak(currentProblem.speechText);
  }

  function handleChoiceAnswer(btn, value) {
    if (isTransitioning || btn.disabled) return;
    sound.unlock();

    if (value === currentProblem.answer) {
      btn.classList.add('choice-btn--correct');
      onCorrectAnswer();
    } else {
      sound.playGentleOops();
      btn.classList.add('choice-btn--wrong');
      btn.disabled = true;
      onGentleMiss();
    }
  }

  function handleNumpadSubmit() {
    if (isTransitioning || !numpadValue) return;
    sound.unlock();
    const num = Number(numpadValue);
    if (num === currentProblem.answer) {
      onCorrectAnswer();
    } else {
      sound.playGentleOops();
      els.numpadInput.style.animation = 'gentleWobble 0.35s ease';
      setTimeout(() => {
        els.numpadInput.style.animation = '';
        numpadValue = '';
        els.numpadInput.textContent = '？';
      }, 360);
      onGentleMiss();
    }
  }

  function onGentleMiss() {
    if (!showVisual) {
      showVisual = true;
      renderVisualBoard();
    }
    els.gameSpeech.textContent = 'おしい！ えを 1・2・3… と かぞえてみよう！';
  }

  function onCorrectAnswer() {
    isTransitioning = true;
    sound.playCorrect();
    renderEquation(currentProblem.answer);

    const praise = PRAISE_WORDS[Math.floor(Math.random() * PRAISE_WORDS.length)];
    els.correctWord.textContent = praise;
    els.correctToast.classList.remove('hidden');
    els.gameBuddy.classList.add('game-buddy--happy');
    els.gameSpeech.textContent = praise;
    sound.speak(praise);

    setTimeout(() => {
      els.correctToast.classList.add('hidden');
      els.gameBuddy.classList.remove('game-buddy--happy');

      currentIndex++;
      if (currentIndex >= currentRound.length) {
        finishRound();
      } else {
        renderCurrentProblem();
      }
    }, 1050);
  }

  function finishRound() {
    const earned = currentRound.length;
    appData.stars += earned;
    appData.totalStars = (appData.totalStars || 0) + earned;
    const daily = storage.recordDailyPlay(appData);
    const reward = storage.awardSticker(appData);
    syncHomeUI();

    els.rewardStickerIcon.textContent = reward.sticker.emoji;
    els.rewardStickerName.textContent = reward.sticker.name;

    if (reward.isNew) {
      els.rewardStickerBadge.textContent = 'あたらしい シール！';
    } else if (reward.newCount === 2) {
      els.rewardStickerBadge.textContent = '✨ きらきら に しんか！';
    } else if (reward.newCount === 3) {
      els.rewardStickerBadge.textContent = '🌈 レインボー に しんか！';
    } else {
      els.rewardStickerBadge.textContent = `これで ${reward.newCount}まいめ！`;
    }

    const bonusParts = [`+${earned} こ`];
    if (daily.isFirstToday) bonusParts.push(`はなまる +${daily.dailyBonus}`);
    if (reward.milestoneHit) bonusParts.push(`ごほうび +${reward.milestoneHit.bonus}`);
    els.resultStarsEarned.textContent = `${bonusParts.join('・')}（いま ⭐${appData.stars}こ）`;

    els.resultCompleteBanner.classList.toggle('hidden', !reward.justCompleted);

    showScreen('result');
    sound.playFanfare();
    sound.speak(`すごい！ ぜんぶ できたね！ ${reward.sticker.name} の シールを どうぞ！`);
    startConfetti();
  }

  // ==================== CONFETTI ====================
  function startConfetti() {
    const canvas = els.confettiCanvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#FF6B8B', '#FFD15C', '#3ED1B7', '#52A5FF', '#9E7BFF'];
    const pieces = Array.from({ length: 65 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height,
      w: 8 + Math.random() * 8,
      h: 6 + Math.random() * 6,
      vx: (Math.random() - 0.5) * 3,
      vy: 2.5 + Math.random() * 3.5,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.14,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        if (p.y > canvas.height + 20) {
          p.y = -20;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      confettiAnimId = requestAnimationFrame(tick);
    }
    tick();
  }

  function stopConfetti() {
    if (confettiAnimId) {
      cancelAnimationFrame(confettiAnimId);
      confettiAnimId = null;
    }
  }

  // ==================== STICKER BOOK, STAR SHOP & CANVAS ====================
  function openStickerBook(initialTab = 'normal') {
    sound.unlock();
    sound.playTap();
    activeStickerTab = initialTab;
    renderStickerModal();
    els.modalStickers.classList.remove('hidden');
  }

  function switchStickerTab(tabName) {
    activeStickerTab = tabName;
    renderStickerModal();
  }

  function renderStickerModal() {
    const collectedNormal = Object.keys(appData.stickers).length;
    const totalNormal = storage.STICKER_CATALOG.length;

    els.shopWalletStars.textContent = appData.stars;
    els.stickerCollectionCount.textContent = `${collectedNormal} / ${totalNormal}`;

    document.querySelectorAll('.modal-tab[data-sticker-tab]').forEach((tab) => {
      tab.classList.toggle('modal-tab--active', tab.dataset.stickerTab === activeStickerTab);
    });

    els.tabPanelNormal.classList.toggle('hidden', activeStickerTab !== 'normal');
    els.tabPanelBought.classList.toggle('hidden', activeStickerTab !== 'bought');
    els.tabPanelShop.classList.toggle('hidden', activeStickerTab !== 'shop');
    els.tabPanelPlay.classList.toggle('hidden', activeStickerTab !== 'play');

    if (activeStickerTab === 'normal') renderStickerBook();
    else if (activeStickerTab === 'bought') renderBoughtShowcase();
    else if (activeStickerTab === 'shop') renderStarShop();
    else renderPlayCanvas();
  }

  function renderStickerBook() {
    const catalog = storage.STICKER_CATALOG;
    const isComplete = storage.isNormalComplete(appData);
    const collectedCount = Object.keys(appData.stickers).length;
    const nextMilestone = storage.MILESTONES.find((m) => collectedCount < m.count);

    els.completeStatusBar.innerHTML = isComplete
      ? '<span>🏆 48まい コンプリート！ おなじシールで ✨きらきら・🌈レインボー に なるよ！</span>'
      : `<span>あと ${nextMilestone.count - collectedCount}まいで 🏅ボーナス ⭐+${nextMilestone.bonus}！（48まい コンプで ひみつ解放！）</span>`;

    document.querySelectorAll('.filter-pill[data-cat]').forEach((pill) => {
      pill.classList.toggle('filter-pill--active', pill.dataset.cat === normalFilterCat);
    });

    els.stickerGrid.innerHTML = '';

    const visibleList = normalFilterCat === 'all'
      ? catalog
      : catalog.filter((s) => s.category === normalFilterCat);

    visibleList.forEach((st) => {
      const count = appData.stickers[st.id] || 0;
      const rank = storage.getStickerRank(count);
      const unlocked = count > 0;
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = `sticker-cell ${unlocked ? 'sticker-cell--unlocked' : 'sticker-cell--locked'}`;
      if (rank === 'silver') cell.classList.add('sticker-cell--silver');
      if (rank === 'rainbow') cell.classList.add('sticker-cell--rainbow');

      let rankTag = '';
      if (rank === 'silver') rankTag = `<span class="sticker-cell-count">✨ きらきら ×${count}</span>`;
      else if (rank === 'rainbow') rankTag = `<span class="sticker-cell-count">🌈 レインボー ×${count}</span>`;

      cell.innerHTML = `
        <span class="sticker-cell-emoji">${st.emoji}</span>
        <span class="sticker-cell-name">${unlocked ? st.name : '？？？'}</span>
        ${rankTag}
      `;

      if (unlocked) {
        cell.addEventListener('click', () => {
          sound.playCount(Math.floor(Math.random() * 6) + 1);
          sound.speak(st.name);
        });
      }

      els.stickerGrid.appendChild(cell);
    });
  }

  function renderBoughtShowcase() {
    const boughtStickers = storage.SHOP_STICKERS.filter((s) => appData.shopStickers[s.id]);
    const boughtExtras = storage.SHOP_EXTRAS.filter((ex) => appData.shopExtras[ex.id]);
    const totalOwned = boughtStickers.length + boughtExtras.length;
    const totalItems = storage.SHOP_STICKERS.length + storage.SHOP_EXTRAS.length;

    els.boughtSummaryText.textContent = `おみせで かった たからもの：${totalOwned} / ${totalItems} こ`;
    els.boughtShowcaseGrid.innerHTML = '';

    if (totalOwned === 0) {
      const empty = document.createElement('div');
      empty.className = 'complete-status-bar';
      empty.style.gridColumn = '1 / -1';
      empty.textContent = 'まだ かった シールは ないよ！「🛍️ ほしのおみせ」で ⭐をつかって 買ってみよう！';
      els.boughtShowcaseGrid.appendChild(empty);
      return;
    }

    boughtStickers.forEach((item) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'sticker-cell sticker-cell--rainbow sticker-cell--unlocked';
      cell.innerHTML = `
        <span class="sticker-cell-emoji">${item.emoji}</span>
        <span class="sticker-cell-name">${item.name}</span>
        <span class="shop-owned-badge">⭐${item.cost} たからもの</span>
      `;
      cell.addEventListener('click', () => {
        sound.playCount(Math.floor(Math.random() * 6) + 1);
        sound.speak(item.name);
      });
      els.boughtShowcaseGrid.appendChild(cell);
    });

    boughtExtras.forEach((ex) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'sticker-cell sticker-cell--silver sticker-cell--unlocked';
      cell.innerHTML = `
        <span class="sticker-cell-emoji">${ex.emoji}</span>
        <span class="sticker-cell-name">${ex.name}</span>
        <span class="shop-owned-badge">解放ずみ！</span>
      `;
      cell.addEventListener('click', () => {
        sound.playCount(Math.floor(Math.random() * 6) + 1);
        sound.speak(ex.name);
      });
      els.boughtShowcaseGrid.appendChild(cell);
    });
  }

  function showBuyCelebration(emoji, name) {
    els.shopBuyEmoji.textContent = emoji;
    els.shopBuyName.textContent = name;
    els.shopBuyToast.classList.remove('hidden');
  }

  function renderStarShop() {
    const shopList = storage.SHOP_STICKERS;
    const extrasList = storage.SHOP_EXTRAS;
    const ownedCount = Object.keys(appData.shopStickers).length + Object.keys(appData.shopExtras).length;
    const totalShopCount = shopList.length + extrasList.length;
    els.shopOwnedCount.textContent = `${ownedCount} / ${totalShopCount}`;

    // Daily Sale Banner
    const saleId = storage.getDailySaleStickerId(appData);
    const saleItem = shopList.find((s) => s.id === saleId);
    if (saleItem) {
      const pricing = storage.getEffectiveShopCost(appData, saleItem);
      const canBuySale = appData.stars >= pricing.cost;
      const missingSale = Math.max(0, pricing.cost - appData.stars);
      els.shopDailyBanner.classList.remove('hidden');
      els.shopDailyBanner.innerHTML = `
        <div class="shop-daily-info">
          <span class="shop-daily-emoji">${saleItem.emoji}</span>
          <div>
            <span class="shop-daily-tag">🌟 きょうの おトク（⭐2わりびき！）</span>
            <div class="shop-daily-name">${saleItem.name}：⭐${pricing.originalCost} → ⭐${pricing.cost}</div>
          </div>
        </div>
        <button id="btn-buy-daily-sale" class="shop-buy-btn ${canBuySale ? '' : 'shop-buy-btn--short'}" type="button">
          ${canBuySale ? `⭐${pricing.cost}で かう！` : `あと ⭐${missingSale}`}
        </button>
      `;
      document.getElementById('btn-buy-daily-sale').addEventListener('click', () => {
        const res = storage.buyShopSticker(appData, saleItem.id);
        if (res.ok) {
          sound.playFanfare();
          sound.speak(`${saleItem.name} を かったよ！`);
          syncHomeUI();
          renderStickerModal();
          showBuyCelebration(saleItem.emoji, saleItem.name);
        } else {
          sound.playGentleOops();
          sound.speak(`あと ${res.missing}こ ほしを あつめよう！`);
        }
      });
    } else {
      els.shopDailyBanner.classList.add('hidden');
      els.shopDailyBanner.innerHTML = '';
    }

    const tierLabels = { petit: 'プチ', rare: 'レア', super: 'スーパー', legend: 'でんせつ' };
    els.shopGrid.innerHTML = '';

    shopList.forEach((item) => {
      const owned = Boolean(appData.shopStickers[item.id]);
      const pricing = storage.getEffectiveShopCost(appData, item);
      const canBuy = !owned && appData.stars >= pricing.cost;
      const missing = Math.max(0, pricing.cost - appData.stars);

      const cell = document.createElement('div');
      cell.className = `sticker-cell ${owned ? 'sticker-cell--rainbow sticker-cell--unlocked' : 'sticker-cell--shop-locked'}`;

      const actionHtml = owned
        ? '<span class="shop-owned-badge">もってるよ！</span>'
        : canBuy
          ? `<button class="shop-buy-btn" type="button">⭐${pricing.cost}で かう！</button>`
          : `<button class="shop-buy-btn shop-buy-btn--short" type="button">⭐${pricing.cost}（あと${missing}）</button>`;

      cell.innerHTML = `
        <span class="shop-tier-tag shop-tier-tag--${item.tier}">${tierLabels[item.tier]}${pricing.isSale && !owned ? ' 🏷️おトク' : ''}</span>
        <span class="sticker-cell-emoji">${item.emoji}</span>
        <span class="sticker-cell-name">${item.name}</span>
        ${actionHtml}
      `;

      const buyBtn = cell.querySelector('.shop-buy-btn');
      if (buyBtn) {
        buyBtn.addEventListener('click', () => {
          const res = storage.buyShopSticker(appData, item.id);
          if (res.ok) {
            sound.playFanfare();
            sound.speak(`${item.name} を かったよ！`);
            syncHomeUI();
            renderStickerModal();
            showBuyCelebration(item.emoji, item.name);
          } else {
            sound.playGentleOops();
            sound.speak(`あと ${res.missing}こ ほしを あつめよう！`);
          }
        });
      }

      els.shopGrid.appendChild(cell);
    });

    // Shop Extras (Buddies & Backgrounds)
    els.shopExtrasGrid.innerHTML = '';
    extrasList.forEach((ex) => {
      const owned = Boolean(appData.shopExtras[ex.id]);
      const canBuy = !owned && appData.stars >= ex.cost;
      const missing = Math.max(0, ex.cost - appData.stars);

      const cell = document.createElement('div');
      cell.className = `sticker-cell ${owned ? 'sticker-cell--silver sticker-cell--unlocked' : 'sticker-cell--shop-locked'}`;
      const actionHtml = owned
        ? '<span class="shop-owned-badge">解放ずみ！</span>'
        : canBuy
          ? `<button class="shop-buy-btn" type="button">⭐${ex.cost}で かう！</button>`
          : `<button class="shop-buy-btn shop-buy-btn--short" type="button">⭐${ex.cost}（あと${missing}）</button>`;

      cell.innerHTML = `
        <span class="shop-tier-tag shop-tier-tag--super">${ex.kind === 'buddy' ? 'おともだち' : 'はいけい'}</span>
        <span class="sticker-cell-emoji">${ex.emoji}</span>
        <span class="sticker-cell-name">${ex.name}</span>
        ${actionHtml}
      `;

      const buyBtn = cell.querySelector('.shop-buy-btn');
      if (buyBtn) {
        buyBtn.addEventListener('click', () => {
          const res = storage.buyShopExtra(appData, ex.id);
          if (res.ok) {
            sound.playFanfare();
            sound.speak(`${ex.name} を かったよ！`);
            syncHomeUI();
            renderStickerModal();
            showBuyCelebration(ex.emoji, ex.name);
          } else {
            sound.playGentleOops();
            sound.speak(`あと ${res.missing}こ ほしを あつめよう！`);
          }
        });
      }
      els.shopExtrasGrid.appendChild(cell);
    });
  }

  function renderPlayCanvas() {
    const complete = storage.isNormalComplete(appData);
    els.canvasBgPills.innerHTML = '';

    storage.CANVAS_BACKGROUNDS.forEach((bg) => {
      const lockedByComplete = bg.requiresComplete && !complete;
      const lockedByShop = bg.shopExtraId && !appData.shopExtras[bg.shopExtraId];
      const locked = lockedByComplete || lockedByShop;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'canvas-bg-pill';
      if (appData.canvasBg === bg.id) btn.classList.add('canvas-bg-pill--active');
      if (locked) btn.classList.add('canvas-bg-pill--locked');
      btn.textContent = locked ? `🔒 ${bg.label}` : bg.label;

      btn.addEventListener('click', () => {
        if (locked) {
          sound.playGentleOops();
          return;
        }
        sound.playTap();
        appData.canvasBg = bg.id;
        storage.saveData(appData);
        renderPlayCanvas();
      });
      els.canvasBgPills.appendChild(btn);
    });

    els.stickerPlayStage.className = `sticker-play-stage sticker-play-stage--${appData.canvasBg}`;
    els.stickerPlayStage.innerHTML = '';

    if (appData.canvasPlacements.length === 0) {
      const hint = document.createElement('div');
      hint.className = 'stage-hint-label';
      hint.textContent = 'したの シールを えらんで、ここを タップして はってね！';
      els.stickerPlayStage.appendChild(hint);
    }

    appData.canvasPlacements.forEach((p, idx) => {
      const node = document.createElement('div');
      node.className = 'placed-sticker';
      node.textContent = p.emoji;
      node.style.left = `${p.x}%`;
      node.style.top = `${p.y}%`;

      let dragging = false;
      node.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        dragging = true;
        node.setPointerCapture(e.pointerId);
        sound.playTap();
      });
      node.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const rect = els.stickerPlayStage.getBoundingClientRect();
        const nx = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
        const ny = Math.max(10, Math.min(90, ((e.clientY - rect.top) / rect.height) * 100));
        node.style.left = `${nx}%`;
        node.style.top = `${ny}%`;
        appData.canvasPlacements[idx].x = nx;
        appData.canvasPlacements[idx].y = ny;
      });
      node.addEventListener('pointerup', () => {
        if (dragging) {
          dragging = false;
          storage.saveData(appData);
        }
      });

      els.stickerPlayStage.appendChild(node);
    });

    // Owned tray
    const owned = storage.getOwnedStickersForCanvas(appData);
    els.canvasTray.innerHTML = '';
    if (owned.length === 0) {
      els.canvasTray.textContent = 'まだ シールが ないよ！ 1ゲーム あそんで シールを もらおう！';
      return;
    }

    if (!selectedPlaySticker || !owned.some((s) => s.id === selectedPlaySticker.id)) {
      selectedPlaySticker = owned[0];
    }

    owned.forEach((st) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tray-sticker-btn';
      if (selectedPlaySticker && selectedPlaySticker.id === st.id) {
        btn.classList.add('tray-sticker-btn--selected');
      }
      btn.textContent = st.emoji;
      btn.addEventListener('click', () => {
        sound.playTap();
        selectedPlaySticker = st;
        renderPlayCanvas();
      });
      els.canvasTray.appendChild(btn);
    });
  }

  // ==================== EVENT LISTENERS ====================
  function bindEvents() {
    bindFastTap(document.getElementById('btn-buddy-switch'), () => {
      sound.unlock();
      sound.playTap();
      const buddies = storage.getAvailableBuddies(appData);
      appData.buddyIndex = (appData.buddyIndex + 1) % buddies.length;
      storage.saveData(appData);
      syncHomeUI();
      const buddy = buddies[appData.buddyIndex];
      els.heroSpeech.textContent = `${buddy.name} に かえたよ！`;
    });

    bindFastTap(els.heroBuddyTap, () => {
      sound.unlock();
      sound.playCount(Math.floor(Math.random() * 5) + 1);
      const line = BUDDY_HOME_LINES[Math.floor(Math.random() * BUDDY_HOME_LINES.length)];
      els.heroSpeech.textContent = line;
      sound.speak(line);
    });

    bindFastTap(els.btnSoundToggle, () => {
      sound.unlock();
      appData.settings.soundEnabled = !appData.settings.soundEnabled;
      storage.saveData(appData);
      syncAudioButtons();
      if (appData.settings.soundEnabled) sound.playTap();
    });

    bindFastTap(els.btnVoiceToggle, () => {
      sound.unlock();
      appData.settings.voiceEnabled = !appData.settings.voiceEnabled;
      storage.saveData(appData);
      syncAudioButtons();
      sound.playTap();
      if (appData.settings.voiceEnabled) {
        sound.speak('こえで よみあげるよ！');
      }
    });

    document.querySelectorAll('.level-chip').forEach((chip) => {
      bindFastTap(chip, () => {
        sound.unlock();
        sound.playTap();
        selectedLevel = chip.dataset.level;
        document.querySelectorAll('.level-chip').forEach((c) => {
          c.classList.toggle('level-chip--active', c === chip);
        });
      });
    });

    document.querySelectorAll('.mode-card[data-op]').forEach((card) => {
      bindFastTap(card, () => startRound(card.dataset.op));
    });
    bindFastTap(document.getElementById('btn-start-mix'), () => startRound('mix'));

    bindFastTap(document.getElementById('btn-back-home'), () => {
      sound.playTap();
      showScreen('home');
    });

    bindFastTap(document.getElementById('btn-read-problem'), () => {
      sound.unlock();
      sound.playTap();
      if (currentProblem) {
        const prev = appData.settings.voiceEnabled;
        sound.setVoiceEnabled(true);
        sound.speak(currentProblem.speechText);
        if (!prev) {
          setTimeout(() => sound.setVoiceEnabled(false), 1200);
        }
      }
    });

    bindFastTap(els.btnToggleVisual, () => {
      sound.unlock();
      sound.playTap();
      showVisual = !showVisual;
      renderVisualBoard();
    });

    document.querySelectorAll('.numpad-key').forEach((key) => {
      bindFastTap(key, () => {
        if (isTransitioning) return;
        sound.unlock();
        sound.playTap();
        const digit = key.dataset.num;
        if (numpadValue.length >= 2) return;
        if (numpadValue === '0') numpadValue = digit;
        else numpadValue += digit;
        els.numpadInput.textContent = numpadValue;
      });
    });

    bindFastTap(document.getElementById('btn-numpad-clear'), () => {
      sound.playTap();
      numpadValue = '';
      els.numpadInput.textContent = '？';
    });

    bindFastTap(document.getElementById('btn-numpad-submit'), handleNumpadSubmit);

    bindFastTap(document.getElementById('btn-play-again'), () => startRound(currentOpMode));
    bindFastTap(document.getElementById('btn-result-stickers'), () => openStickerBook('normal'));
    bindFastTap(document.getElementById('btn-result-home'), () => {
      sound.playTap();
      showScreen('home');
    });

    bindFastTap(document.getElementById('btn-open-shop'), () => openStickerBook('shop'));
    bindFastTap(document.getElementById('btn-open-stickers'), () => openStickerBook('normal'));

    document.querySelectorAll('.modal-tab[data-sticker-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        sound.playTap();
        switchStickerTab(tab.dataset.stickerTab);
      });
    });

    document.querySelectorAll('.filter-pill[data-cat]').forEach((pill) => {
      pill.addEventListener('click', () => {
        sound.playTap();
        normalFilterCat = pill.dataset.cat;
        renderStickerBook();
      });
    });

    document.getElementById('btn-go-shop-from-bought').addEventListener('click', () => {
      sound.playTap();
      switchStickerTab('shop');
    });

    document.getElementById('btn-toast-view-bought').addEventListener('click', () => {
      sound.playTap();
      els.shopBuyToast.classList.add('hidden');
      switchStickerTab('bought');
    });

    document.getElementById('btn-toast-close').addEventListener('click', () => {
      sound.playTap();
      els.shopBuyToast.classList.add('hidden');
    });

    els.stickerPlayStage.addEventListener('pointerdown', (e) => {
      if (e.target !== els.stickerPlayStage) return;
      if (!selectedPlaySticker) return;
      const rect = els.stickerPlayStage.getBoundingClientRect();
      const x = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(10, Math.min(90, ((e.clientY - rect.top) / rect.height) * 100));
      appData.canvasPlacements.push({
        id: selectedPlaySticker.id,
        emoji: selectedPlaySticker.emoji,
        x,
        y
      });
      storage.saveData(appData);
      sound.playCount(Math.min(10, appData.canvasPlacements.length));
      renderPlayCanvas();
    });

    document.getElementById('btn-canvas-undo').addEventListener('click', () => {
      sound.playTap();
      if (appData.canvasPlacements.length > 0) {
        appData.canvasPlacements.pop();
        storage.saveData(appData);
        renderPlayCanvas();
      }
    });

    document.getElementById('btn-canvas-clear').addEventListener('click', () => {
      sound.playTap();
      appData.canvasPlacements = [];
      storage.saveData(appData);
      renderPlayCanvas();
    });
    bindFastTap(document.getElementById('btn-open-settings'), () => {
      sound.playTap();
      syncSettingsUI();
      els.modalSettings.classList.remove('hidden');
    });

    document.querySelectorAll('[data-close-modal]').forEach((el) => {
      el.addEventListener('click', () => {
        sound.playTap();
        document.getElementById(el.dataset.closeModal).classList.add('hidden');
      });
    });

    // Parent Settings controls (inside scrollable modal, keep click)
    document.querySelectorAll('.seg-btn[data-setting]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playTap();
        const key = btn.dataset.setting;
        let val = btn.dataset.value;
        if (val === '5' || val === '10') val = Number(val);

        appData.settings[key] = val;
        if (key === 'eisMode') {
          showVisual = val !== 'symbolic';
        }
        storage.saveData(appData);
        syncSettingsUI();
      });
    });

    document.querySelectorAll('input[data-mix-op]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const checked = Array.from(document.querySelectorAll('input[data-mix-op]:checked'))
          .map((input) => input.dataset.mixOp);
        if (checked.length === 0) {
          cb.checked = true;
          return;
        }
        appData.settings.mixOps = checked;
        storage.saveData(appData);
      });
    });

    els.btnResetProgress.addEventListener('click', () => {
      if (!resetArmed) {
        resetArmed = true;
        els.btnResetProgress.textContent = 'ほんとうに けす？（もう1かいおす）';
        return;
      }
      appData = storage.resetData();
      syncAudioButtons();
      syncHomeUI();
      syncSettingsUI();
      els.modalSettings.classList.add('hidden');
    });
  }

  // Initialize
  syncAudioButtons();
  syncHomeUI();
  syncSettingsUI();
  bindEvents();
})();
