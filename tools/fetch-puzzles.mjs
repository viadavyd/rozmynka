/**
 * Збирає добірку шахових пазлів із відкритої бази Lichess (CC0) у src/tasks/chess-puzzles.txt.
 * Запускається вручну, збірка застосунку його не викликає:
 *   docker run --rm -v "$PWD:/app" -w /app node:24-alpine node tools/fetch-puzzles.mjs
 * База (понад 300 МБ) обробляється потоком і на диск не записується.
 */
import { writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createZstdDecompress } from 'node:zlib';

const SOURCE = 'https://database.lichess.org/lichess_db_puzzle.csv.zst';
const TARGET = new URL('../src/tasks/chess-puzzles.txt', import.meta.url);
const MIN_RATING = 800;
const BAND = 200;
const BANDS = 4;
const PER_BAND = 500;
/** Якщо рядків менше, файл прочитано не до кінця. */
const MIN_ROWS = 6_000_000;

let seed = 20261227;
/** Mulberry32: з тією самою базою добірка виходить та сама. */
function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
}

const response = await fetch(SOURCE);
if (!response.ok || !response.body) throw new Error(`Lichess відповів ${response.status}`);

const bands = Array.from({ length: BANDS }, () => ({ seen: 0, chosen: [] }));
let rows = 0;

await pipeline(Readable.fromWeb(response.body), createZstdDecompress(), async (csv) => {
  for await (const line of createInterface({ input: csv, crlfDelay: Infinity })) {
    if (rows++ === 0) {
      if (!line.startsWith('PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,'))
        throw new Error(`Невідомі стовпчики: ${line}`);
      continue;
    }
    const [id, fen, moves, rating, deviation, popularity, plays] = line.split(',', 7);
    const band = bands[Math.floor((rating - MIN_RATING) / BAND)];
    // Разом із першим ходом суперника 2, 4 або 6 ходів: від одного до трьох ходів гравця.
    if (!band || deviation > 90 || popularity < 90 || plays < 1000 || moves.split(' ').length > 6) continue;

    // Рівномірна вибірка з потоку невідомої довжини.
    band.seen++;
    const slot = band.seen <= PER_BAND ? band.seen - 1 : Math.floor(random() * band.seen);
    if (slot < PER_BAND) band.chosen[slot] = `${id},${fen},${moves}`;
  }
});

if (rows < MIN_ROWS) throw new Error(`Прочитано лише ${rows} рядків`);
const chosen = bands.flatMap((band) => band.chosen).sort();
if (chosen.length !== BANDS * PER_BAND) throw new Error(`Вибрано лише ${chosen.length} пазлів`);
await writeFile(TARGET, chosen.join('\n') + '\n');
console.log(`Рядків: ${rows}, підійшло: ${bands.map((band) => band.seen).join(' + ')}, вибрано: ${chosen.length}`);
