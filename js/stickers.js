(function () {
  window.SansuApp = window.SansuApp || {};

  const STORAGE_KEY = 'sansu_land_v1';

  // 48 Game-Reward Stickers across 3 themes
  const STICKER_CATALOG = [
    // Animals (16)
    { id: 'rabbit', emoji: '🐰', name: 'ふわふわ うさぎ', category: 'animal' },
    { id: 'cat', emoji: '🐱', name: 'おしゃれ ねこちゃん', category: 'animal' },
    { id: 'bear', emoji: '🐻', name: 'にこにこ くまさん', category: 'animal' },
    { id: 'panda', emoji: '🐼', name: 'ころころ パンダ', category: 'animal' },
    { id: 'chick', emoji: '🐣', name: 'ぴよぴよ ひよこ', category: 'animal' },
    { id: 'dog', emoji: '🐶', name: 'げんきな わんちゃん', category: 'animal' },
    { id: 'dino', emoji: '🦕', name: 'やさしい きょうりゅう', category: 'animal' },
    { id: 'penguin', emoji: '🐧', name: 'よちよち ペンギン', category: 'animal' },
    { id: 'hamster', emoji: '🐹', name: 'ぷくぷく ハムスター', category: 'animal' },
    { id: 'butterfly', emoji: '🦋', name: 'きらきら ちょうちょ', category: 'animal' },
    { id: 'dolphin', emoji: '🐬', name: 'すいすい イルカ', category: 'animal' },
    { id: 'fox', emoji: '🦊', name: 'こんこん きつね', category: 'animal' },
    { id: 'koala', emoji: '🐨', name: 'のんびり コアラ', category: 'animal' },
    { id: 'lion', emoji: '🦁', name: 'やさしい ライオン', category: 'animal' },
    { id: 'frog', emoji: '🐸', name: 'けろけろ かえる', category: 'animal' },
    { id: 'owl', emoji: '🦉', name: 'ものしり ふくろう', category: 'animal' },

    // Sweets & Fruits (16)
    { id: 'strawberry', emoji: '🍓', name: 'あまい いちご', category: 'sweet' },
    { id: 'cake', emoji: '🍰', name: 'いちごの ケーキ', category: 'sweet' },
    { id: 'icecream', emoji: '🍨', name: 'ひんやり アイス', category: 'sweet' },
    { id: 'donut', emoji: '🍩', name: 'チョコ ドーナツ', category: 'sweet' },
    { id: 'pudding', emoji: '🍮', name: 'ぷるぷる プリン', category: 'sweet' },
    { id: 'cookie', emoji: '🍪', name: 'さくさく クッキー', category: 'sweet' },
    { id: 'apple', emoji: '🍎', name: 'まっかな りんご', category: 'sweet' },
    { id: 'peach', emoji: '🍑', name: 'ぷりぷり もも', category: 'sweet' },
    { id: 'cherry', emoji: '🍒', name: 'ふたご さくらんぼ', category: 'sweet' },
    { id: 'grape', emoji: '🍇', name: 'つぶつぶ ぶどう', category: 'sweet' },
    { id: 'melon', emoji: '🍉', name: 'おおきな すいか', category: 'sweet' },
    { id: 'cupcake', emoji: '🧁', name: 'おめかし カップケーキ', category: 'sweet' },
    { id: 'choco', emoji: '🍫', name: 'あまい チョコ', category: 'sweet' },
    { id: 'pancake', emoji: '🥞', name: 'ふわふわ パンケーキ', category: 'sweet' },
    { id: 'dango', emoji: '🍡', name: 'さんしょく だんご', category: 'sweet' },
    { id: 'popcorn', emoji: '🍿', name: 'ぽんぽん ポップコーン', category: 'sweet' },

    // Dream & Nature (16)
    { id: 'unicorn', emoji: '🦄', name: 'ゆめかわ ユニコーン', category: 'dream' },
    { id: 'ribbon', emoji: '🎀', name: 'ピンクの リボン', category: 'dream' },
    { id: 'tiara', emoji: '👑', name: 'おひめさま ティアラ', category: 'dream' },
    { id: 'rainbow', emoji: '🌈', name: 'なないろの にじ', category: 'dream' },
    { id: 'flower', emoji: '🌸', name: 'さくらの おはな', category: 'dream' },
    { id: 'star', emoji: '🌟', name: 'ぴかぴか ほし', category: 'dream' },
    { id: 'rocket', emoji: '🚀', name: 'うちゅう ロケット', category: 'dream' },
    { id: 'mermaid', emoji: '🧜‍♀️', name: 'にんぎょひめ', category: 'dream' },
    { id: 'sunflower', emoji: '🌻', name: 'げんきな ひまわり', category: 'dream' },
    { id: 'clover', emoji: '🍀', name: 'しあわせ クローバー', category: 'dream' },
    { id: 'balloon', emoji: '🎈', name: 'ふわふわ ふうせん', category: 'dream' },
    { id: 'carousel', emoji: '🎠', name: 'ゆめの メリーゴーランド', category: 'dream' },
    { id: 'teddy', emoji: '🧸', name: 'だいすき ぬいぐるみ', category: 'dream' },
    { id: 'moon', emoji: '🌙', name: 'みかづき さま', category: 'dream' },
    { id: 'snowman', emoji: '⛄', name: 'にこにこ ゆきだるま', category: 'dream' },
    { id: 'tulip', emoji: '🌷', name: 'かわいい チューリップ', category: 'dream' }
  ];

  // 24 Special Star-Shop Stickers (5⭐ -> 150⭐)
  const SHOP_STICKERS = [
    { id: 'shop_candy', emoji: '🍭', name: 'ぺろぺろ キャンディ', cost: 5, tier: 'petit' },
    { id: 'shop_parfait', emoji: '🍧', name: 'きらきら かきごおり', cost: 8, tier: 'petit' },
    { id: 'shop_bouquet', emoji: '💐', name: 'おはなの たば', cost: 10, tier: 'petit' },
    { id: 'shop_pretzel', emoji: '🥨', name: 'ハート プレッツェル', cost: 12, tier: 'petit' },
    { id: 'shop_flamingo', emoji: '🦩', name: 'ピンク フラミンゴ', cost: 15, tier: 'petit' },
    { id: 'shop_ballet', emoji: '🩰', name: 'バレエの くつ', cost: 15, tier: 'petit' },

    { id: 'shop_swan', emoji: '🦢', name: 'しろい はくちょう', cost: 20, tier: 'rare' },
    { id: 'shop_dress', emoji: '👗', name: 'プリンセス ドレス', cost: 25, tier: 'rare' },
    { id: 'shop_heel', emoji: '👠', name: 'ガラスの くつ', cost: 30, tier: 'rare' },
    { id: 'shop_violin', emoji: '🎻', name: 'おんがく バイオリン', cost: 35, tier: 'rare' },
    { id: 'shop_ferris', emoji: '🎡', name: 'おおきな かんらんしゃ', cost: 40, tier: 'rare' },
    { id: 'shop_whale', emoji: '🐳', name: 'うみの おうさまクジラ', cost: 40, tier: 'rare' },

    { id: 'shop_gem', emoji: '💎', name: 'にじいろ ほうせき', cost: 50, tier: 'super' },
    { id: 'shop_wand', emoji: '🪄', name: 'まほうの ステッキ', cost: 55, tier: 'super' },
    { id: 'shop_fairy', emoji: '🧚‍♀️', name: 'おはなの ようせい', cost: 60, tier: 'super' },
    { id: 'shop_castle', emoji: '🏰', name: 'ゆめの おしろ', cost: 70, tier: 'super' },
    { id: 'shop_dragon', emoji: '🐉', name: 'ほしの ドラゴン', cost: 75, tier: 'super' },
    { id: 'shop_ufo', emoji: '🛸', name: 'きらきら うちゅうせん', cost: 80, tier: 'super' },

    { id: 'shop_princess', emoji: '👸', name: 'おひめさま', cost: 90, tier: 'legend' },
    { id: 'shop_shooting', emoji: '🌠', name: 'ねがい ながれぼし', cost: 100, tier: 'legend' },
    { id: 'shop_crystal', emoji: '🔮', name: 'ふしぎな すいしょう', cost: 110, tier: 'legend' },
    { id: 'shop_firework', emoji: '🎆', name: 'おおきな はなび', cost: 120, tier: 'legend' },
    { id: 'shop_angel', emoji: '👼', name: 'しあわせ てんし', cost: 135, tier: 'legend' },
    { id: 'shop_trophy', emoji: '🏆', name: 'さんすう マスター', cost: 150, tier: 'legend' }
  ];

  // Extra unlockable buddies & canvas backgrounds purchasable in Star Shop
  const SHOP_EXTRAS = [
    { id: 'extra_buddy_fox', kind: 'buddy', emoji: '🦊', name: 'きつねちゃん（おともだち）', buddyName: 'きつねちゃん', cost: 25 },
    { id: 'extra_buddy_panda', kind: 'buddy', emoji: '🐼', name: 'パンダくん（おともだち）', buddyName: 'パンダくん', cost: 35 },
    { id: 'extra_buddy_penguin', kind: 'buddy', emoji: '🐧', name: 'ペンギンちゃん（おともだち）', buddyName: 'ペンギンちゃん', cost: 45 },
    { id: 'extra_bg_park', kind: 'bg', bgId: 'park', emoji: '🎪', name: 'ゆうえんち はいけい', cost: 30 },
    { id: 'extra_bg_sweets', kind: 'bg', bgId: 'sweets', emoji: '🍭', name: 'おかしのくに はいけい', cost: 60 }
  ];

  const BUDDIES = [
    { emoji: '🐰', name: 'うさちゃん' },
    { emoji: '🐱', name: 'ねこちゃん' },
    { emoji: '🐻', name: 'くまさん' },
    { emoji: '🦄', name: 'ユニコーン' },
    { emoji: '🦕', name: 'きょうりゅう' }
  ];

  const SECRET_BUDDIES = [
    { emoji: '🧚‍♀️', name: 'ようせいちゃん' },
    { emoji: '🧜‍♀️', name: 'にんぎょひめ' }
  ];

  const CANVAS_BACKGROUNDS = [
    { id: 'meadow', label: '🌸 おはなばたけ', requiresComplete: false },
    { id: 'sea', label: '🌊 うみの なか', requiresComplete: false },
    { id: 'space', label: '🌌 うちゅう', requiresComplete: false },
    { id: 'park', label: '🎪 ゆうえんち', shopExtraId: 'extra_bg_park' },
    { id: 'sweets', label: '🍭 おかしのくに', shopExtraId: 'extra_bg_sweets' },
    { id: 'castle', label: '🏰 ゆめの おしろ', requiresComplete: true }
  ];

  const MILESTONES = [
    { count: 10, bonus: 10 },
    { count: 20, bonus: 20 },
    { count: 30, bonus: 30 },
    { count: 48, bonus: 50 }
  ];

  const DEFAULT_DATA = {
    stars: 0,
    totalStars: 0,
    stickers: {},
    shopStickers: {},
    shopExtras: {},
    claimedMilestones: [],
    lastPlayDate: '',
    streakDays: 0,
    dailyStamps: 0,
    buddyIndex: 0,
    canvasBg: 'meadow',
    canvasPlacements: [],
    settings: {
      questionsPerRound: 5,
      inputMode: 'choices',
      eisMode: 'eis',
      mixOps: ['add', 'sub'],
      soundEnabled: true,
      voiceEnabled: false
    }
  };

  function getTodayKey(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getYesterdayKey(dateObj = new Date()) {
    const prev = new Date(dateObj);
    prev.setDate(prev.getDate() - 1);
    return getTodayKey(prev);
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_DATA);
      const parsed = JSON.parse(raw);
      const mergedSettings = {
        ...DEFAULT_DATA.settings,
        ...(parsed.settings || {})
      };
      if (!parsed.settings?.eisMode && parsed.settings?.showVisualByDefault === false) {
        mergedSettings.eisMode = 'symbolic';
      }
      const stars = Number(parsed.stars) || 0;
      return {
        stars,
        totalStars: Number(parsed.totalStars) || stars,
        stickers: parsed.stickers && typeof parsed.stickers === 'object' ? parsed.stickers : {},
        shopStickers: parsed.shopStickers && typeof parsed.shopStickers === 'object' ? parsed.shopStickers : {},
        shopExtras: parsed.shopExtras && typeof parsed.shopExtras === 'object' ? parsed.shopExtras : {},
        claimedMilestones: Array.isArray(parsed.claimedMilestones) ? parsed.claimedMilestones : [],
        lastPlayDate: typeof parsed.lastPlayDate === 'string' ? parsed.lastPlayDate : '',
        streakDays: Number(parsed.streakDays) || 0,
        dailyStamps: Number(parsed.dailyStamps) || 0,
        buddyIndex: Number(parsed.buddyIndex) || 0,
        canvasBg: typeof parsed.canvasBg === 'string' ? parsed.canvasBg : 'meadow',
        canvasPlacements: Array.isArray(parsed.canvasPlacements) ? parsed.canvasPlacements : [],
        settings: mergedSettings
      };
    } catch (_) {
      return structuredClone(DEFAULT_DATA);
    }
  }

  function saveData(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  function isNormalComplete(data) {
    return STICKER_CATALOG.every((s) => (data.stickers[s.id] || 0) > 0);
  }

  function getAvailableBuddies(data) {
    const list = BUDDIES.slice();
    SHOP_EXTRAS.forEach((ex) => {
      if (ex.kind === 'buddy' && data.shopExtras[ex.id]) {
        list.push({ emoji: ex.emoji, name: ex.buddyName });
      }
    });
    if (isNormalComplete(data)) {
      list.push(...SECRET_BUDDIES);
    }
    return list;
  }

  function getStickerRank(count) {
    if (!count || count <= 0) return 'locked';
    if (count === 1) return 'normal';
    if (count === 2) return 'silver';
    return 'rainbow';
  }

  function recordDailyPlay(data, dateObj = new Date()) {
    const today = getTodayKey(dateObj);
    if (data.lastPlayDate === today) {
      return { isFirstToday: false, dailyBonus: 0, streakDays: data.streakDays };
    }
    const yesterday = getYesterdayKey(dateObj);
    data.streakDays = data.lastPlayDate === yesterday ? (data.streakDays || 0) + 1 : 1;
    data.lastPlayDate = today;
    data.dailyStamps = (data.dailyStamps || 0) + 1;
    const dailyBonus = 3;
    data.stars += dailyBonus;
    data.totalStars = (data.totalStars || 0) + dailyBonus;
    return { isFirstToday: true, dailyBonus, streakDays: data.streakDays };
  }

  function awardSticker(data) {
    const wasComplete = isNormalComplete(data);
    const uncollected = STICKER_CATALOG.filter((s) => !data.stickers[s.id]);
    const needSilver = STICKER_CATALOG.filter((s) => (data.stickers[s.id] || 0) === 1);
    const needRainbow = STICKER_CATALOG.filter((s) => (data.stickers[s.id] || 0) === 2);
    const pool = uncollected.length > 0
      ? uncollected
      : (needSilver.length > 0 ? needSilver : (needRainbow.length > 0 ? needRainbow : STICKER_CATALOG));

    const chosen = pool[Math.floor(Math.random() * pool.length)];
    const prevCount = data.stickers[chosen.id] || 0;
    const isNew = prevCount === 0;
    data.stickers[chosen.id] = prevCount + 1;

    // Check milestones (10, 20, 30, 48)
    const uniqueCount = Object.keys(data.stickers).length;
    let milestoneHit = null;
    MILESTONES.forEach((m) => {
      if (uniqueCount >= m.count && !data.claimedMilestones.includes(m.count)) {
        data.claimedMilestones.push(m.count);
        data.stars += m.bonus;
        data.totalStars = (data.totalStars || 0) + m.bonus;
        milestoneHit = m;
      }
    });

    const justCompleted = !wasComplete && isNormalComplete(data);
    saveData(data);

    return {
      sticker: chosen,
      isNew,
      newCount: data.stickers[chosen.id],
      rank: getStickerRank(data.stickers[chosen.id]),
      justCompleted,
      milestoneHit
    };
  }

  function getDailySaleStickerId(data, dateObj = new Date()) {
    const candidates = SHOP_STICKERS.filter((s) => !data.shopStickers[s.id] && s.cost >= 8);
    if (candidates.length === 0) return null;
    const key = getTodayKey(dateObj);
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      hash = (hash * 31 + key.charCodeAt(i)) % 100000;
    }
    return candidates[hash % candidates.length].id;
  }

  function getEffectiveShopCost(data, item, dateObj = new Date()) {
    const saleId = getDailySaleStickerId(data, dateObj);
    const isSale = saleId === item.id;
    return {
      isSale,
      originalCost: item.cost,
      cost: isSale ? Math.max(1, item.cost - 2) : item.cost
    };
  }

  function buyShopSticker(data, stickerId, dateObj = new Date()) {
    const item = SHOP_STICKERS.find((s) => s.id === stickerId);
    if (!item) return { ok: false, reason: 'not_found' };
    if (data.shopStickers[stickerId]) return { ok: false, reason: 'already_owned' };

    const pricing = getEffectiveShopCost(data, item, dateObj);
    if (data.stars < pricing.cost) {
      return { ok: false, reason: 'not_enough_stars', missing: pricing.cost - data.stars };
    }

    data.stars -= pricing.cost;
    data.shopStickers[stickerId] = true;
    saveData(data);
    return { ok: true, item, paid: pricing.cost };
  }

  function buyShopExtra(data, extraId) {
    const item = SHOP_EXTRAS.find((s) => s.id === extraId);
    if (!item) return { ok: false, reason: 'not_found' };
    if (data.shopExtras[extraId]) return { ok: false, reason: 'already_owned' };
    if (data.stars < item.cost) {
      return { ok: false, reason: 'not_enough_stars', missing: item.cost - data.stars };
    }
    data.stars -= item.cost;
    data.shopExtras[extraId] = true;
    saveData(data);
    return { ok: true, item };
  }

  function getOwnedStickersForCanvas(data) {
    const owned = [];
    STICKER_CATALOG.forEach((s) => {
      if ((data.stickers[s.id] || 0) > 0) {
        owned.push({ id: s.id, emoji: s.emoji, name: s.name });
      }
    });
    SHOP_STICKERS.forEach((s) => {
      if (data.shopStickers[s.id]) {
        owned.push({ id: s.id, emoji: s.emoji, name: s.name });
      }
    });
    return owned;
  }

  function resetData() {
    const fresh = structuredClone(DEFAULT_DATA);
    saveData(fresh);
    return fresh;
  }

  window.SansuApp.storage = {
    STICKER_CATALOG,
    SHOP_STICKERS,
    SHOP_EXTRAS,
    BUDDIES,
    SECRET_BUDDIES,
    CANVAS_BACKGROUNDS,
    MILESTONES,
    loadData,
    saveData,
    isNormalComplete,
    getAvailableBuddies,
    getStickerRank,
    recordDailyPlay,
    awardSticker,
    getDailySaleStickerId,
    getEffectiveShopCost,
    buyShopSticker,
    buyShopExtra,
    getOwnedStickersForCanvas,
    resetData
  };
})();
