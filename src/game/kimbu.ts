import { CAPS, decade, NATIONS, POS_LABEL } from "./rules";
import type { StatsSpec } from "./stats";
import type { Player } from "./types";

/**
 * "Kim bu?" modu: günün gizli futbolcusu ipuçlarıyla bulunur. Başta bir ipucu açıktır; oyuncu yeni ipucunu
 * istediğinde açar, yanlış tahmin ipucu açmaz. Ne kadar az ipucu o kadar iyi sonuç.
 */

/** Yanlış tahmin hakkı: rastgele isim deneyerek bulmayı önler */
export const MAX_WRONG = 5;

/** İpuçları en az bilgi verenden en çoğa; sosyal medya videolarıyla aynı sıra. */
export function clueList(p: Player): [label: string, value: string][] {
  return [
    ["Durum", p.active ? "Aktif" : "Emekli"],
    ["Uyruk", `${NATIONS[p.nat]?.[0] ?? ""} ${p.nat}`.trim()],
    ["Pozisyon", POS_LABEL[p.pos]],
    ["Dönem", decade(p.era)],
    ["Doğum yılı", String(p.born)],
    ["Milli maç", CAPS[p.caps]],
    ["Süper Lig şampiyonluğu", String(p.titles)],
    ["Kulüpler", p.clubs.join(", ")],
  ];
}

export const CLUE_COUNT = 8;

/** Bir günün kaydı: açılan ipucu sayısı ve yanlış tahminler (PLAYERS sırası) */
export interface ClueGame { opened: number; wrong: number[]; won: boolean }

export const newGame = (): ClueGame => ({ opened: 1, wrong: [], won: false });
export const isLost = (g: ClueGame) => !g.won && g.wrong.length >= MAX_WRONG;
export const isDone = (g: ClueGame) => g.won || isLost(g);

export function openClue(g: ClueGame): ClueGame {
  return isDone(g) || g.opened >= CLUE_COUNT ? g : { ...g, opened: g.opened + 1 };
}

export function guessClue(g: ClueGame, guess: number, answer: number): ClueGame {
  if (isDone(g) || g.wrong.includes(guess)) return g;
  return guess === answer ? { ...g, won: true } : { ...g, wrong: [...g.wrong, guess] };
}

/** İstatistik: kazanılan günler, açılan ipucu sayısına göre */
export const CLUE_STATS: StatsSpec = {
  key: "ligdle:kimbu:stats",
  buckets: Array.from({ length: CLUE_COUNT }, (_, i) => String(i + 1)),
  bucketOf: n => Math.min(CLUE_COUNT, Math.max(1, n)) - 1,
};

export const clueKey = (dateKey: string) => `ligdle:kimbu:${dateKey}`;

export function clueShareText(g: ClueGame, dayNumber: number, url: string) {
  const head = `Ligdle · Kim bu? #${dayNumber + 1}`;
  const result = g.won ? `${g.opened} ipucunda buldum` : "Bu sefer bulamadım";
  const locks = "🔓".repeat(g.opened) + "🔒".repeat(CLUE_COUNT - g.opened);
  const misses = g.wrong.length ? ` ${"❌".repeat(g.wrong.length)}` : "";
  return `${head} · ${result}\n${locks}${misses}\n${url}`;
}
