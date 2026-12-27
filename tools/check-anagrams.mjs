/**
 * Звіряє словники анаграм із повними словниками й дописує до кожного слова інші слова з тих самих літер.
 * Запускається вручну після зміни слів, збірка застосунку його не викликає:
 *   docker run --rm -v "$PWD:/app" -w /app node:24-alpine node tools/check-anagrams.mjs
 * У файлах src/tasks/anagram-words-*.txt задуманим є перше слово запису, решта після «/» лише зараховуються.
 * Повні словники в застосунок не потрапляють.
 */
import { readFile, writeFile } from 'node:fs/promises';

const HUNSPELL_UK = 'https://raw.githubusercontent.com/LibreOffice/dictionaries/master/uk_UA/uk_UA';
const ENABLE = 'https://raw.githubusercontent.com/dolph/dictionary/master/enable1.txt';

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return (await response.text()).split(/\r?\n/);
}

/** Усі форми слів зі словника Hunspell. Префіксів він для української не має. */
async function ukrainianWords() {
  const suffixes = new Map();
  for (const line of await download(`${HUNSPELL_UK}.aff`)) {
    const [type, flag, strip, add, condition] = line.trim().split(/\s+/);
    if (type === 'PFX') throw new Error('Словник має префікси, скрипт їх не розкриває');
    if (type !== 'SFX' || condition === undefined) continue;
    if (!suffixes.has(flag)) suffixes.set(flag, []);
    suffixes.get(flag).push({
      strip: strip === '0' ? '' : strip,
      add: add === '0' ? '' : add.split('/')[0],
      fits: new RegExp(`${condition}$`, 'u'),
    });
  }
  const words = new Set();
  for (const line of (await download(`${HUNSPELL_UK}.dic`)).slice(1)) {
    const [base, flags = ''] = line.trim().split(/\s+/)[0].split('/');
    if (!/^[а-щьюяґєії]+$/u.test(base)) continue;
    words.add(base);
    for (const flag of flags)
      for (const { strip, add, fits } of suffixes.get(flag) ?? [])
        if (base.endsWith(strip) && fits.test(base)) words.add(base.slice(0, base.length - strip.length) + add);
  }
  return words;
}

const key = (word) => [...word].sort().join('');

async function update(file, dictionary) {
  const target = new URL(`../src/tasks/${file}`, import.meta.url);
  const words = [...new Set((await readFile(target, 'utf8')).trim().split(/\s+/).map((entry) => entry.split('/')[0]))];
  const bad = words.filter((word) => !dictionary.has(word) || word.length < 4 || word.length > 7);
  if (bad.length > 0) throw new Error(`${file}, немає в словнику або не 4–7 літер: ${bad.join(' ')}`);

  const groups = new Map(words.map((word) => [key(word), []]));
  for (const word of dictionary) groups.get(key(word))?.push(word);
  const entries = words
    .sort((a, b) => a.localeCompare(b, 'uk'))
    .map((word) => [word, ...groups.get(key(word)).filter((other) => other !== word).sort()].join('/'));
  await writeFile(target, entries.join('\n') + '\n');
  console.log(`${file}: слів ${words.length}, з іншими відповідями ${entries.filter((e) => e.includes('/')).length}`);
}

const results = await Promise.allSettled([
  ukrainianWords().then((words) => update('anagram-words-uk.txt', words)),
  download(ENABLE).then((words) => update('anagram-words-en.txt', new Set(words))),
]);
const failed = results.filter((result) => result.status === 'rejected');
for (const { reason } of failed) console.error(reason.message);
if (failed.length > 0) process.exitCode = 1;
