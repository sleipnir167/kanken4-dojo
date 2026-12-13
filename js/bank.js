// 問題バンクを読み込み、アプリで使う共通フォーマットに変換する
import * as Q from '../data/questions.js';
import * as P2 from '../data/questions-p2.js';

export const CATS = {
  yomi:       { name: '読み',           icon: '読', points: 1, exam: 30, color: '#3f7fbf',
                guide: '――線の漢字の読みをひらがなで答えよう' },
  douon:      { name: '同音・同訓異字', icon: '同', points: 2, exam: 15, color: '#8a5cc2',
                guide: 'カタカナにあてはまる漢字を選ぼう' },
  shikibetsu: { name: '漢字識別',       icon: '識', points: 2, exam: 5,  color: '#c2548a',
                guide: '三つの□に共通して入る漢字を選ぼう' },
  kousei:     { name: '熟語の構成',     icon: '構', points: 2, exam: 10, color: '#2f9c8f',
                guide: '熟語の組み立てをア〜オから選ぼう' },
  bushu:      { name: '部首',           icon: '部', points: 1, exam: 10, color: '#b8862b',
                guide: '漢字の部首を選ぼう' },
  taigi:      { name: '対義語・類義語', icon: '対', points: 2, exam: 10, color: '#d06a2c',
                guide: 'ひらがなを漢字に直して□に書こう' },
  okuri:      { name: '送りがな',       icon: '送', points: 2, exam: 5,  color: '#4f9a3c',
                guide: 'カタカナを漢字一字と送りがなに直そう' },
  yoji:       { name: '四字熟語',       icon: '四', points: 2, exam: 10, color: '#5467c9',
                guide: 'カタカナを漢字一字に直そう' },
  goji:       { name: '誤字訂正',       icon: '誤', points: 2, exam: 5,  color: '#c7433a',
                guide: 'まちがっている漢字を見つけて、正しく書き直そう' },
  kaki:       { name: '書き取り',       icon: '書', points: 2, exam: 20, color: '#1f2d4d',
                guide: 'カタカナを漢字に直そう' },
  // ↓ 準2級だけの形式
  onkun:      { name: '音読み・訓読み', icon: '音', points: 1, exam: 10, color: '#b8862b',
                guide: '――線の読みをひらがなで答えよう（上は音読みの熟語、下は訓読みの語）' },
  douon2:     { name: '同音・同訓異字', icon: '同', points: 2, exam: 10, color: '#8a5cc2',
                guide: 'カタカナを漢字に直そう（同じ読みの別の漢字に注意）' },
  yoji2:      { name: '四字熟語',       icon: '四', points: 2, exam: 10, color: '#5467c9',
                guide: '下のひらがなから選び、□に入る漢字一字を書こう' },
  yojiimi:    { name: '四字熟語（意味）', icon: '意', points: 2, exam: 5, color: '#3d8fb8',
                guide: '意味にあてはまる四字熟語を選ぼう' },
  taigi2:     { name: '対義語・類義語', icon: '対', points: 2, exam: 10, color: '#d06a2c',
                guide: '下のひらがなから選び、漢字二字の対義語・類義語を書こう' },
};
// 答案用紙モードで使う、本番ふうの指示文
export const SHEET_GUIDE = {
  yomi: '次の――線の漢字の読みをひらがなで記せ。',
  douon: '次の――線のカタカナにあてはまる漢字をア〜オから一つ選び、記号で記せ。',
  shikibetsu: '三つの□に共通して入る漢字をア〜オから一つ選び、熟語を作れ。',
  kousei: '次の熟語の構成はア〜オのどれにあたるか、一つ選び、記号で記せ。',
  bushu: '次の漢字の部首をア〜エから一つ選び、記号で記せ。',
  taigi: '（　）のひらがなを漢字に直して□に入れ、対義語・類義語を作れ。',
  okuri: '次の――線のカタカナを漢字一字と送りがな（ひらがな）に直せ。',
  yoji: '次の四字熟語のカタカナを漢字一字に直せ。',
  goji: '次の文にまちがって使われている漢字が一字ある。その字を選び、正しい漢字を記せ。',
  kaki: '次の――線のカタカナを漢字に直せ。',
  onkun: '次の各組は、○の漢字を使った音読みの熟語と訓読みの語である。――線の読みをひらがなで記せ。',
  douon2: '次の――線のカタカナを漢字に直せ。',
  yoji2: '語群のひらがなを漢字一字に直して□に入れ、四字熟語を完成せよ。語群のひらがなは一度だけ使うこと。',
  yojiimi: '次の意味にあてはまる四字熟語をア〜オから一つ選び、記号で記せ。',
  taigi2: '後の□の中の語を一度だけ使って漢字に直し、対義語・類義語を記せ。',
};
export const CAT_ORDER = ['yomi', 'douon', 'shikibetsu', 'kousei', 'bushu', 'taigi', 'okuri', 'yoji', 'goji', 'kaki'];

export const KOUSEI_TYPES = [
  ['ア', '同じような意味の漢字を重ねたもの', '岩石'],
  ['イ', '反対または対応の意味を表す字を重ねたもの', '高低'],
  ['ウ', '前の字が後の字を修飾しているもの', '洋画'],
  ['エ', '後の字が前の字の目的語・補語になっているもの', '着席'],
  ['オ', '前の字が後の字の意味を打ち消しているもの', '非常'],
];

function hash(s) {
  let h = 5381;
  for (const ch of s) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0;
  return h.toString(36);
}
const lines = (s) => s.split('\n').map((l) => l.trim()).filter(Boolean);
const KANJI_RE = /[㐀-鿿々]/g;
const kanjiIn = (s) => [...new Set(s.match(KANJI_RE) || [])];

// "文[対象]文" を {before, target, after} に分割
export function splitTarget(text) {
  const m = text.match(/^(.*?)\[(.+?)\](.*)$/);
  return m ? { before: m[1], target: m[2], after: m[3] } : { before: text, target: '', after: '' };
}

function build() {
  const out = [];
  const add = (cat, key, q) => out.push({ id: `${cat}:${hash(key)}`, cat, level: '4', ...q });

  for (const l of lines(Q.YOMI)) {
    const [text, ans] = l.split('|');
    const { target } = splitTarget(text);
    add('yomi', text, { type: 'read', text, answers: ans.split('/'), kanji: kanjiIn(target), word: target });
  }
  for (const l of lines(Q.KAKI)) {
    const [text, ans] = l.split('|');
    add('kaki', text, { type: 'write', text, write: ans, kanji: kanjiIn(ans), word: ans });
  }
  Q.DOUON.forEach((g, gi) => {
    for (const [text, ans] of g.items) {
      add('douon', text, { type: 'choice', text, options: g.options, answer: ans, kanji: [ans], word: ans, group: `douon${gi}` });
    }
  });
  const shiki = lines(Q.SHIKIBETSU).map((l) => l.split('|'));
  const shikiAnswers = shiki.map((s) => s[1]);
  for (const [words, ans] of shiki) {
    add('shikibetsu', words, {
      type: 'choice', words: words.split('・'), answer: ans, pool: shikiAnswers, kanji: [ans], word: ans,
    });
  }
  for (const tok of Q.KOUSEI.split(/\s+/).filter(Boolean)) {
    const word = tok.slice(0, 2), t = tok.slice(2);
    add('kousei', word, {
      type: 'choice', word, options: KOUSEI_TYPES.map((k) => k[0]), answer: t, kanji: kanjiIn(word),
    });
  }
  for (const l of lines(Q.BUSHU)) {
    const [k, ans, opts] = l.split('|');
    add('bushu', k, { type: 'choice', word: k, answer: ans, options: opts.split(','), kanji: [k] });
  }
  for (const l of lines(Q.TAIGI)) {
    const [left, right, kana, ans, kind] = l.split('|');
    add('taigi', left + right, {
      type: 'write', left, right, kana, write: ans, kind, kanji: kanjiIn(left + right.replace('□', ans)),
      word: right.replace('□', ans),
    });
  }
  for (const l of lines(Q.OKURI)) {
    const [text, k, okuri] = l.split('|');
    add('okuri', text, { type: 'okuri', text, write: k, okuri, kanji: [k], word: k + okuri });
  }
  for (const l of lines(Q.YOJI)) {
    const [word, pos, kana, meaning] = l.split('|');
    const i = Number(pos);
    add('yoji', word + i, { type: 'write', word, pos: i, kana, meaning, write: word[i], kanji: kanjiIn(word) });
  }
  for (const l of lines(Q.GOJI)) {
    const [text, wrong, right] = l.split('|');
    add('goji', text, { type: 'goji', text, wrong, write: right, kanji: [right], word: right });
  }
  return out;
}

// ---------- 準2級（模擬試験用） ----------
function buildP2() {
  const out = [];
  const add = (cat, key, q) => out.push({ id: `p2:${cat}:${hash(key)}`, cat, level: 'p2', ...q });
  for (const l of lines(P2.YOMI)) {
    const [text, ans] = l.split('|');
    const { target } = splitTarget(text);
    add('yomi', text, { type: 'read', text, answers: ans.split('/'), kanji: kanjiIn(target), word: target });
  }
  for (const l of lines(P2.KAKI)) {
    const [text, ans] = l.split('|');
    add('kaki', text, { type: 'write', text, write: ans, kanji: kanjiIn(ans), word: ans });
  }
  // 音読み・訓読み（1字につき2問で1組）
  for (const l of lines(P2.ONKUN)) {
    const [k, jukugo, jr, kunWord, kr] = l.split('|');
    const group = `onkun:${k}`;
    add('onkun', `${k}on`, { type: 'read', text: `[${jukugo}]`, answers: [jr], kanji: [k], word: jukugo, group, maru: k, on: true });
    const stem = kunWord.match(/^[^ぁ-ゖ]+/)[0];
    add('onkun', `${k}kun`, { type: 'read', text: `[${stem}]${kunWord.slice(stem.length)}`, answers: [kr], kanji: [k], word: kunWord, group, maru: k });
  }
  for (const tok of P2.KOUSEI.split(/\s+/).filter(Boolean)) {
    const word = tok.slice(0, 2), t = tok.slice(2);
    add('kousei', word, { type: 'choice', word, options: KOUSEI_TYPES.map((k) => k[0]), answer: t, kanji: kanjiIn(word) });
  }
  const yoji = lines(P2.YOJI).map((l) => l.split('|'));
  const yojiReadings = yoji.map((y) => y[2]);
  const yojiWords = yoji.map((y) => y[0]);
  for (const [word, pos, kana, meaning] of yoji) {
    const i = Number(pos);
    add('yoji2', word, {
      type: 'write', word, pos: i, kana, meaning, write: word[i], kanji: kanjiIn(word),
      hintPool: yojiReadings,
    });
    add('yojiimi', meaning, { type: 'choice', meaning, word, answer: word, pool: yojiWords, kanji: kanjiIn(word) });
  }
  const taigi = lines(P2.TAIGI).map((l) => l.split('|'));
  for (const [left, ans, kana, kind] of taigi) {
    add('taigi2', left + ans, {
      type: 'write', left, kana, kind, write: ans, word: ans, kanji: kanjiIn(left + ans),
      hintPool: taigi.filter((t) => t[3] === kind).map((t) => t[2]),
    });
  }
  P2.DOUON.forEach((g, gi) => {
    for (const [text, ans] of g.items) add('douon2', text, { type: 'write', text, write: ans, kanji: [ans], word: ans, group: `douon2_${gi}` });
  });
  for (const l of lines(P2.GOJI)) {
    const [text, wrong, right] = l.split('|');
    add('goji', text, { type: 'goji', text, wrong, write: right, kanji: [right], word: right });
  }
  for (const l of lines(P2.OKURI)) {
    const [text, k, okuri] = l.split('|');
    add('okuri', text, { type: 'okuri', text, write: k, okuri, kanji: [k], word: k + okuri });
  }
  return out;
}

export const QUESTIONS = build();          // 4級（通常の学習）
export const P2_QUESTIONS = buildP2();     // 準2級（模擬試験）
export const BY_ID = Object.fromEntries([...QUESTIONS, ...P2_QUESTIONS].map((q) => [q.id, q]));
export const byCat = (cat) => QUESTIONS.filter((q) => q.cat === cat);

/**
 * 級ごとの模擬試験の構成
 * sections: [分野, 問題数, 配点, 大問番号]
 */
export const LEVELS = {
  p2: {
    name: '準2級', questions: P2_QUESTIONS,
    sections: [
      ['yomi', 30, 1, '一'], ['onkun', 10, 1, '二'], ['kousei', 10, 2, '三'],
      ['yoji2', 10, 2, '四'], ['yojiimi', 5, 2, '四'], ['taigi2', 10, 2, '五'],
      ['douon2', 10, 2, '六'], ['goji', 5, 2, '七'], ['okuri', 5, 2, '八'], ['kaki', 25, 2, '九'],
    ],
  },
  4: {
    name: '4級', questions: QUESTIONS,
    sections: CAT_ORDER.map((c, i) => [c, CATS[c].exam, CATS[c].points, '一二三四五六七八九十'[i]]),
  },
};
export const LEVEL_ORDER = ['p2', '4'];
export const levelOf = (rec) => LEVELS[rec?.level] || LEVELS[4];

// 決まった問題では毎回同じ並びになるよう、IDから乱数を作る
export function seededShuffle(arr, seedStr) {
  let h = 2166136261;
  for (const ch of seedStr) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 手書きで書く文字（ストロークデータが必要な文字）
export const WRITE_CHARS = [...new Set([...QUESTIONS, ...P2_QUESTIONS].flatMap((q) => (q.write ? [...q.write] : [])))];
