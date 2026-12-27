import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PRESCRIBED_SURAH_ENTRIES} from '../src/data/platformData';
import {colorizeWarshVerse} from '../src/utils/warshTajweedColorizer';

function loadSurah(n: number): {name: string; ayahs: Array<{a: number; t: string; p: number}>} {
  return JSON.parse(fs.readFileSync(`public/data/warsh-surahs/${n}.json`, 'utf8'));
}

function getWordClusters(text: string, plainTarget: string) {
  const words = text.split(/\s+/);
  for (const w of words) {
    const plain = w.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '');
    if (plain === plainTarget) {
      return colorizeWarshVerse(w);
    }
  }
  return null;
}

// 1. Verify all 23 prescribed surahs exist & colorize cleanly without throwing
assert.equal(PRESCRIBED_SURAH_ENTRIES.length, 23, 'Must have strictly 23 prescribed surahs');
let totalAyahs = 0;
for (const entry of PRESCRIBED_SURAH_ENTRIES) {
  const surah = loadSurah(entry.n);
  assert.ok(surah.ayahs.length > 0, `Surah ${entry.n} must contain ayahs`);
  totalAyahs += surah.ayahs.length;
  for (const ayah of surah.ayahs) {
    const clusters = colorizeWarshVerse(ayah.t);
    assert.ok(clusters.length > 0, `Colorizer returned empty output on ${entry.n}:${ayah.a}`);
    const reconstructed = clusters.map((c) => c.raw).join('');
    assert.equal(
      reconstructed,
      ayah.t,
      `Colorizer altered original Warsh Unicode text in ${entry.n}:${ayah.a}`,
    );
  }
}

// 2. Verify Izhar Mutlaq (no ghunnah on نْ before ي inside the same word: الدنيا)
const s67a5 = loadSurah(67).ayahs.find((x) => x.a === 5)!;
const dunya = getWordClusters(s67a5.t, 'الدنيا');
assert.ok(dunya, 'Expected الدنيا in 67:5');
const dunyaNoon = dunya.find((c) => c.base === 'ن');
assert.notEqual(dunyaNoon?.kind, 'ghunnah', 'الدنيا noon sakinah must NOT be ghunnah (Izhar Mutlaq)');

// 3. Verify Warsh tarqeeq on Ra' after kasra + silent non-istila consonant (سِحْرٌ in 74:24)
const s74a24 = loadSurah(74).ayahs.find((x) => x.a === 24)!;
const sihr = getWordClusters(s74a24.t, 'سحر');
assert.ok(sihr, 'Expected سحر in 74:24');
const sihrRaa = sihr.find((c) => c.base === 'ر');
assert.notEqual(sihrRaa?.kind, 'tafkheem', 'سِحْرٌ ra\' must be tarqeeq in Warsh min tariq al-Azraq');

// 4. Verify Tafkheem on Ra' preceded by fatha (ذَكَرَهُۥ in 74:54)
const s74a54 = loadSurah(74).ayahs.find((x) => x.a === 54)!;
const dhakarahu = getWordClusters(s74a54.t, 'ذكره');
assert.ok(dhakarahu, 'Expected ذكره in 74:54');
const dhakRaa = dhakarahu.find((c) => c.base === 'ر');
assert.equal(dhakRaa?.kind, 'tafkheem', 'ذَكَرَهُ ra\' must be tafkheem');

// 5. Verify Qalqalah on دْ in وَلَقَدْ (67:5)
const laqad = getWordClusters(s67a5.t, 'ولقد');
assert.ok(laqad, 'Expected ولقد in 67:5');
const dal = laqad.find((c) => c.base === 'د');
assert.equal(dal?.kind, 'qalqalah', 'وَلَقَدْ dal sakinah must be qalqalah');

// 6. Verify Madd Wajib (6 counts in Warsh) on يَّشَآءَ in 74:55
const s74a55 = loadSurah(74).ayahs.find((x) => x.a === 55)!;
const yasha = getWordClusters(s74a55.t, 'يشاء');
assert.ok(yasha, 'Expected يشاء in 74:55');
const yashaAlef = yasha.find((c) => c.base === 'ا');
assert.equal(yashaAlef?.kind, 'madd-wajib', 'يَشَآءَ alef must be madd-wajib (6 counts in Warsh)');

// 7. Verify Taqleel low dot is honored on الدُّنْي۪ا (67:5)
const dunyaYeh = dunya.find((c) => c.base === 'ي');
assert.equal(dunyaYeh?.kind, 'taqleel', 'الدنيا yeh with taqleel dot must be taqleel');

// 8. Verify maskRaaColor hides ra' color for interactive quiz mode
const masked = colorizeWarshVerse(s74a54.t, {maskRaaColor: true});
const maskedRaas = masked.filter((c) => c.isRaa);
assert.ok(
  maskedRaas.every((c) => c.kind !== 'tafkheem' && c.kind !== 'taqleel'),
  'maskRaaColor must hide ra\' tafkheem/taqleel',
);

console.log(
  `PASS: All Warsh Tajweed unit checks succeeded across ${PRESCRIBED_SURAH_ENTRIES.length} prescribed surahs (${totalAyahs} ayahs verified verbatim).`,
);
