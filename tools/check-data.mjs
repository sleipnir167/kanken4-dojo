// 問題データの品質チェック
//   node tools/check-data.mjs <joyo.txt>
//
// - joyo.txt : https://ja.wikipedia.org/w/index.php?title=常用漢字一覧&action=raw
//
// チェックする内容
//   1. 級の範囲：その級より上の漢字を「問うて」いないか（漢検の級別漢字表と照合）
//   2. 準2級の配当漢字328字が、すべてどこかの問題で出題されるか
//   3. 1字の読み：常用漢字表にない読み（表外読み）を出題していないか
//   4. 熟語の読み：各漢字の常用漢字表の読み（連濁・促音化・活用を含む）で組み立てられるか
import fs from 'node:fs';
import { QUESTIONS, P2_QUESTIONS, splitTarget } from '../js/bank.js';

const joyoPath = process.argv[2];
if (!joyoPath) { console.error('usage: node tools/check-data.mjs <joyo.txt>'); process.exit(1); }

// ---------- 常用漢字表 ----------
const joyo = {};
for (const row of fs.readFileSync(joyoPath, 'utf8').split('\n')) {
  if (!/^\| (\{\{0[|}]|\d)/.test(row)) continue;
  const cols = row.split('||').map((c) => c.trim());
  const k = cols[1].match(/\[\[wikt:(.)\|/)?.[1];
  if (!k) continue;
  joyo[k] = cols[8].replace(/<ref[^>]*\/>|<ref[^>]*>.*?<\/ref>/g, '').replace(/<br\s*\/?>/g, '、').replace(/<[^>]+>/g, '')
    .split(/[、,]/).map((x) => x.trim().replace(/[（）()]/g, '')).filter(Boolean);
}
const hira = (x) => x.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

// ---------- 級別漢字表 ----------
const lv = JSON.parse(fs.readFileSync(new URL('./kanji-levels.json', import.meta.url), 'utf8'));
const LEVEL = {};
for (const [name, key] of [['4級', '4'], ['3級', '3'], ['準2級', 'p2'], ['2級', '2']]) for (const c of lv[key]) LEVEL[c] = name;

// 問題が「問うている」字（読み＝傍線部、書き＝答え、選択＝答えや問題の語）
const asked = (q) => {
  if (q.type === 'read') return [...splitTarget(q.text).target];
  if (q.write) return [...q.write];
  if (q.cat === 'kousei' || q.cat === 'bushu' || q.cat === 'yojiimi') return [...q.word];
  return [...(q.answer || '')];
};
const problems = [];
const over = (list, name, bad) => {
  for (const q of list) for (const c of asked(q)) {
    if (bad.includes(LEVEL[c])) problems.push(`[級] ${name}の問題に${LEVEL[c]}の字「${c}」: ${q.cat} ${q.word || q.text}`);
  }
};
over(QUESTIONS, '4級', ['3級', '準2級', '2級']);
over(P2_QUESTIONS, '準2級', ['2級']);

const used = new Set(P2_QUESTIONS.flatMap(asked));
const missing = [...lv.p2].filter((c) => !used.has(c));
if (missing.length) problems.push(`[範囲] 準2級の配当漢字で未出題: ${missing.join('')}`);

// ---------- 読み ----------
const DAKU = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' };
const HAN = { は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', へ: 'ぺ', ほ: 'ぽ' };
const U2I = { う: 'い', く: 'き', ぐ: 'ぎ', す: 'し', つ: 'ち', ぬ: 'に', ぶ: 'び', む: 'み', る: 'り' };
function readings(k, first) {
  const out = new Set();
  for (const r of joyo[k] || []) {
    const [stem, okuri = ''] = hira(r).split('-');
    const forms = [stem, stem + okuri];
    if (okuri) {
      forms.push(stem + okuri.slice(0, -1));                                    // 一段活用の連用形（つめる→つめ）
      forms.push(stem + okuri.slice(0, -1) + (U2I[okuri.slice(-1)] || ''));    // 五段活用の連用形（しく→しき）
    }
    for (const f of forms) {
      if (!f) continue;
      out.add(f);
      out.add(f.replace(/[つくちき]$/, 'っ'));                                 // 促音化（いち→いっ）
      if (!first) { out.add((DAKU[f[0]] || f[0]) + f.slice(1)); out.add((HAN[f[0]] || f[0]) + f.slice(1)); } // 連濁
    }
  }
  return [...out];
}
function canRead(word, reading) {
  const chars = [...word];
  const go = (i, pos) => {
    if (i === chars.length) return pos === reading.length;
    const c = chars[i];
    if (/[ぁ-ゖ]/.test(c)) return reading.startsWith(c, pos) && go(i + 1, pos + 1);
    const src = c === '々' ? chars[i - 1] : c;
    return readings(src, i === 0 && c !== '々').some((v) => reading.startsWith(v, pos) && go(i + 1, pos + v.length));
  };
  return go(0, 0);
}
// 常用漢字表の付表（熟字訓）や、規則では組み立てられないが正しい読み
const OK = new Set(['叔父=おじ', '芝生=しばふ', '融通=ゆうずう', '津々浦々=つつうらうら', '硫黄=いおう']);

for (const [name, list] of [['4級', QUESTIONS], ['準2級', P2_QUESTIONS]]) {
  for (const q of list) {
    let word, reading;
    if (q.type === 'read') { word = splitTarget(q.text).target; reading = q.answers[0]; }
    else if (q.cat === 'kaki' || q.cat === 'douon2') { word = q.write; reading = hira(splitTarget(q.text).target); }
    else if (q.cat === 'okuri') { word = q.write; reading = hira(splitTarget(q.text).target).slice(0, -q.okuri.length); }
    else continue;
    if (OK.has(`${word}=${reading}`)) continue;
    for (const c of word) if (/[㐀-鿿]/.test(c) && !joyo[c]) problems.push(`[常用外] ${name} 「${c}」は常用漢字ではない: ${q.text}`);
    if (!canRead(word, reading)) problems.push(`[読み] ${name} ${q.cat} ${word}=${reading} は常用漢字表の音訓で読めない: ${q.text}`);
  }
}

console.log(`4級 ${QUESTIONS.length}問 / 準2級 ${P2_QUESTIONS.length}問（準2級配当漢字 ${lv.p2.length - missing.length}/${lv.p2.length}字を出題）`);
if (problems.length) {
  console.log(`\n問題が ${problems.length} 件あります:\n${problems.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log('すべてのチェックに合格しました');
}
