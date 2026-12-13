// データ生成スクリプト
//   node tools/build-data.mjs <kanjivg.xml> <joyo.txt>
//
// - kanjivg.xml : https://github.com/KanjiVG/kanjivg/releases の kanjivg-YYYYMMDD.xml(.gz を展開)
// - joyo.txt    : https://ja.wikipedia.org/w/index.php?title=常用漢字一覧&action=raw
//
// 出力:
//   data/kanji.js     … 4級配当漢字の辞典データ（読み・部首・画数）
//   data/strokes.json … 書き順（KanjiVG のストロークパス）
import fs from 'node:fs';
import { QUESTIONS, P2_QUESTIONS, WRITE_CHARS } from '../js/bank.js';
import { BUSHU } from '../data/questions.js';

const [kvgPath, joyoPath] = process.argv.slice(2);
if (!kvgPath || !joyoPath) {
  console.error('usage: node tools/build-data.mjs <kanjivg.xml> <joyo.txt>');
  process.exit(1);
}

// 漢検4級 配当漢字（日本漢字能力検定協会「級別漢字表」2020年度～ と照合済み・313字）
const LIST4 = [...'侵獣紫項兼況輝較援握振瞬雌稿剣狭儀獲煙扱浸旬執豪軒恐戯刈鉛依寝巡芝込圏響詰甘縁威慎盾斜婚堅驚却汗汚為震召煮鎖遣仰脚乾押偉薪床釈彩玄駆及勧奥違尽沼寂歳枯屈丘歓憶維陣称朱載誇掘朽監菓緯尋紹狩剤鼓繰巨環暇壱吹詳趣咲互恵拠鑑箇芋是丈需惨抗傾距含雅陰姓畳舟旨攻継御奇介隠征殖秀伺更迎凶祈戒影跡飾襲刺恒撃叫鬼皆鋭占触柔脂荒肩狂幾壊越麗腰漫柄微薄稲滴淡扇暦踊妙壁匹爆踏添嘆鮮劣謡眠捕描髪闘殿端訴烈翼矛舗浜抜胴吐弾僧恋雷霧抱敏罰峠途恥燥露頼娘峰怖般突渡致騒郎絡茂砲浮販鈍奴遅贈惑欄猛忙普搬曇怒蓄即腕離網坊腐範弐到跳俗粒黙肪敷繁悩逃徴耐慮紋冒膚盤濃倒澄替療躍傍賦彼杯唐沈沢隣雄帽舞疲輩桃珍拓涙与凡幅被拍透抵濁隷誉盆払避泊盗堤脱齢溶慢噴尾迫塔摘丹'];

// ---------- 常用漢字表（読み・部首・画数） ----------
const joyo = {};
for (const row of fs.readFileSync(joyoPath, 'utf8').split('\n')) {
  if (!/^\| (\{\{0[|}]|\d)/.test(row)) continue;
  const cols = row.split('||').map((c) => c.trim());
  const k = cols[1].match(/\[\[wikt:[^|]+\|(.)\]\]/)?.[1];
  if (!k) continue;
  const rad = cols[3].match(/\|([^|\]]+)\]\]\s*$/)?.[1];
  const strokes = Number(cols[4].replace(/<[^>]+>[^<]*<\/span>/g, '').trim());
  const readings = cols[8]
    .replace(/<ref[^>]*\/>|<ref[^>]*>.*?<\/ref>/g, '')
    .replace(/<br\s*\/?>/g, '、')
    .replace(/<[^>]+>/g, '')
    .split(/[、,]/).map((s) => s.trim()).filter(Boolean);
  const on = [], kun = [];
  for (const r of readings) {
    const special = /^[（(]/.test(r);
    const clean = r.replace(/[（）()]/g, '');
    if (!clean) continue;
    (/[ァ-ヶ]/.test(clean) ? on : kun).push(special ? `(${clean})` : clean);
  }
  joyo[k] = { rad, strokes, on, kun, order: Object.keys(joyo).length };
}

// KanjiVG の画の種類（CJK Strokes）→ t:とめ h:はね r:はらい d:点
const HANE = '㇀㇁㇂㇃㇆㇈㇉㇊㇌㇖㇙㇚㇟㇠㇡㇢';
const HARAI = '㇇㇋㇏㇒㇓㇝';
function strokeKind(type) {
  const c = [...type][0] || '';
  if (HANE.includes(c)) return 'h';
  if (HARAI.includes(c)) return 'r';
  if (c === '㇔') return 'd';
  return 't';
}
// ---------- KanjiVG ----------
const kvgText = fs.readFileSync(kvgPath, 'utf8');
const kvg = {};
const kanjiRe = /<kanji id="kvg:kanji_([0-9a-f]{5})">([\s\S]*?)<\/kanji>/g;
for (let m; (m = kanjiRe.exec(kvgText)); ) {
  const ch = String.fromCodePoint(parseInt(m[1], 16));
  const body = m[2];
  const pathTags = [...body.matchAll(/<path [^>]*d="[^"]+"[^>]*\/?>/g)].map((p) => p[0]);
  const paths = pathTags.map((t) => compactPath(t.match(/ d="([^"]+)"/)[1]));
  // 画の種類（とめ・はね・はらい）
  const types = pathTags.map((t) => strokeKind(t.match(/kvg:type="([^"]*)"/)?.[1] || '')).join('');
  // 部首の字形（例: 水 → 氵）
  const forms = {};
  for (const g of body.matchAll(/<g [^>]*kvg:radical="[^"]+"[^>]*>/g)) {
    const el = g[0].match(/kvg:element="([^"]+)"/)?.[1];
    const orig = g[0].match(/kvg:original="([^"]+)"/)?.[1];
    if (el && orig) forms[orig] = el;
  }
  kvg[ch] = { paths, forms, types };
}
function compactPath(d) {
  // 小数点以下1桁に丸めてサイズを削減
  // （-0.01 → 0 のように符号が消える場合は区切りの空白を補う）
  return d.replace(/-?\d+\.\d+/g, (n) => {
    const v = String(Math.round(Number(n) * 10) / 10);
    return n[0] === '-' && v[0] !== '-' ? ' ' + v : v;
  })
    .replace(/\s+/g, ' ').replace(/,\s*/g, ',').replace(/\s*([A-Za-z])\s*/g, '$1').replace(/,-/g, '-');
}

// ---------- 検証 ----------
const errors = [];
const bushuOverride = Object.fromEntries(BUSHU.trim().split('\n').map((l) => l.split('|')).map((a) => [a[0], a[1]]));
for (const k of LIST4) if (!joyo[k]) errors.push(`常用漢字表に無い: ${k}`);
const ALL = [...QUESTIONS, ...P2_QUESTIONS];
for (const q of ALL) {
  if (q.cat === 'taigi2' && [...q.write].length !== 2) errors.push(`二字でない: ${q.id} ${q.write}`);
  if (q.cat === 'yoji2' && [...q.write].length !== 1) errors.push(`一字でない: ${q.id} ${q.write}`);
  if (q.cat === 'douon2' && !/\[[ァ-ヶー]+\]/.test(q.text)) errors.push(`カタカナ指定が無い: ${q.text}`);
  if (q.cat === 'goji') {
    const n = q.text.split(q.wrong).length - 1;
    if (n !== 1) errors.push(`誤字が文中に${n}回: ${q.text}`);
  }
  if (q.options && !q.options.includes(q.answer)) errors.push(`選択肢に答えが無い: ${q.id} ${q.answer}`);
  if (q.type === 'read' && !/^[ぁ-ゖー]+$/.test(q.answers.join(''))) errors.push(`読みがひらがなでない: ${q.text}`);
  if ((q.cat === 'kaki' || q.cat === 'okuri') && !/\[[ァ-ヶー]+\]/.test(q.text)) errors.push(`カタカナ指定が無い: ${q.text}`);
}
// 音読み・訓読み：常用漢字表の音訓にある読みか
const hira = (x) => x.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[()]/g, '');
for (const q of P2_QUESTIONS.filter((x) => x.cat === 'onkun')) {
  const j = joyo[q.maru];
  if (!j) { errors.push(`常用漢字表に無い: ${q.maru}`); continue; }
  if (q.on) {
    // 熟語の読みの中に、その字の音読み（促音化も考える）が含まれるか
    const ons = j.on.map(hira).flatMap((r) => [r, r.replace(/[つくち]$/, 'っ')]);
    if (!ons.some((r) => q.answers[0].includes(r))) errors.push(`音読みが表にない: ${q.word}=${q.answers[0]}（${j.on.join('・')}）`);
  } else if (!j.kun.map((r) => hira(r).split('-')[0]).includes(q.answers[0])) {
    errors.push(`訓読みが表にない: ${q.word}=${q.answers[0]}（${j.kun.join('・')}）`);
  }
}
// 四字熟語：空欄の字のよみが、その字の音訓にあるか
for (const q of P2_QUESTIONS.filter((x) => x.cat === 'yoji2')) {
  const j = joyo[q.write];
  const rs = j ? [...j.on.map(hira), ...j.kun.map((r) => hira(r).split('-')[0])] : [];
  if (!rs.includes(q.kana)) errors.push(`四字熟語の空欄のよみが表にない: ${q.word} ${q.write}=${q.kana}（${rs.join('・')}）`);
}
const ids = new Set();
for (const q of ALL) { if (ids.has(q.id)) errors.push(`ID重複: ${q.id}`); ids.add(q.id); }
for (const ch of WRITE_CHARS) if (!kvg[ch]) errors.push(`書き順データが無い: ${ch}`);

// ---------- 出力 ----------
// 辞典は常用漢字表の並び（音読みの50音順）で表示する
LIST4.sort((a, b) => (joyo[a]?.order ?? 9999) - (joyo[b]?.order ?? 9999));
const dict = LIST4.map((k) => {
  const j = joyo[k] || {};
  const base = bushuOverride[k] || j.rad || '';
  const form = kvg[k]?.forms[base];
  return {
    k, s: j.strokes, on: j.on || [], kun: j.kun || [],
    r: base, rf: form && form !== base ? form : undefined,
  };
});
fs.writeFileSync('data/kanji.js',
  '// 自動生成: tools/build-data.mjs（出典: 常用漢字表 / KanjiVG）\nexport const KANJI4 = ' +
  JSON.stringify(dict).replace(/\},\{/g, '},\n{') + ';\n');

// ひらがな（読み・送りがなの手書き判定用）
const HIRAGANA = [...'ぁあぃいぅうぇえぉおかがきぎくぐけげこごさざしじすずせぜそぞただちぢっつづてでとどなにぬねのはばぱひびぴふぶぷへべぺほぼぽまみむめもゃやゅゆょよらりるれろゎわをん'];
for (const ch of HIRAGANA) if (!kvg[ch]) errors.push(`ひらがなの書き順データが無い: ${ch}`);
const strokeChars = [...new Set([...LIST4, ...WRITE_CHARS, ...HIRAGANA])].filter((c) => kvg[c]);
const strokes = Object.fromEntries(strokeChars.map((c) => [c, kvg[c].paths]));
fs.writeFileSync('data/strokes.json', JSON.stringify(strokes));
// 漢字の画の種類（答案用紙モードのチェックポイント用）
const info = Object.fromEntries(strokeChars.filter((c) => /[\u3400-\u9fff]/.test(c)).map((c) => [c, kvg[c].types]));
fs.writeFileSync('data/strokeinfo.json', JSON.stringify(info));

const counts = {};
for (const q of QUESTIONS) counts[q.cat] = (counts[q.cat] || 0) + 1;
console.log('4級:', QUESTIONS.length, counts);
const c2 = {};
for (const q of P2_QUESTIONS) c2[q.cat] = (c2[q.cat] || 0) + 1;
console.log('準2級:', P2_QUESTIONS.length, c2);
console.log('kanji4:', LIST4.length, ' stroke chars:', strokeChars.length,
  ' strokes.json:', (fs.statSync('data/strokes.json').size / 1024).toFixed(0) + 'KB');
if (errors.length) { console.log('\n警告:\n' + errors.join('\n')); process.exitCode = 1; }
