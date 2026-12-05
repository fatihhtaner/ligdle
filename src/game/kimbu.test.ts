import { describe, expect, it } from "vitest";
import { clueAnswer, dailyAnswer } from "./daily";
import { CLUE_COUNT, clueList, clueShareText, guessClue, isDone, isLost, MAX_WRONG, newGame, openClue } from "./kimbu";
import { PLAYERS } from "./players";
import { dailyPool } from "./rules";

const pool = dailyPool(PLAYERS);

describe("Kim bu? günlük cevabı", () => {
  it("hiçbir gün ana oyunun cevabıyla aynı değil", () => {
    for (let d = 0; d < 1000; d++) {
      const day = new Date(2026, 9, 29 + d);
      expect(clueAnswer(pool.length, day)).not.toBe(dailyAnswer(pool.length, day));
    }
  });

  // Değişirse oyuncuların o günkü kayıtları başka oyuncuya ait olur
  it("ilk günlerin cevabı sabit", () => {
    const names = [1, 2, 3].map(d => PLAYERS[pool[clueAnswer(pool.length, new Date(2026, 11, d))]].name);
    expect(names).toMatchInlineSnapshot(`
      [
        "Abel Xavier",
        "Pierre Webó",
        "Kenan Karaman",
      ]
    `);
  });
});

describe("Kim bu? oyunu", () => {
  it("bir ipucuyla başlar, en fazla 8 ipucu açılır", () => {
    let g = newGame();
    expect(g.opened).toBe(1);
    for (let i = 0; i < 20; i++) g = openClue(g);
    expect(g.opened).toBe(CLUE_COUNT);
  });

  it("yanlış tahmin ipucu açmaz, 5 yanlışta oyun biter", () => {
    let g = newGame();
    for (let i = 1; i <= MAX_WRONG; i++) g = guessClue(g, 100 + i, 0);
    expect(g.opened).toBe(1);
    expect(isLost(g)).toBe(true);
    expect(guessClue(g, 0, 0)).toBe(g); // bitmiş oyunda tahmin olmaz
    expect(openClue(g)).toBe(g);
  });

  it("aynı yanlış tahmin iki kez sayılmaz, doğru tahmin kazandırır", () => {
    let g = guessClue(newGame(), 5, 9);
    expect(guessClue(g, 5, 9)).toBe(g);
    g = guessClue(openClue(g), 9, 9);
    expect(g.won && isDone(g) && !isLost(g)).toBe(true);
  });

  it("her oyuncunun 8 dolu ipucu var", () => {
    for (const i of pool) {
      const list = clueList(PLAYERS[i]);
      expect(list).toHaveLength(CLUE_COUNT);
      expect(list.every(([, v]) => v.length > 0)).toBe(true);
    }
  });

  it("paylaşım metni", () => {
    const g = { opened: 3, wrong: [1, 2], won: true };
    expect(clueShareText(g, 36, "https://ligdle.com/kim-bu/")).toBe(
      "Ligdle · Kim bu? #37 · 3 ipucunda buldum\n🔓🔓🔓🔒🔒🔒🔒🔒 ❌❌\nhttps://ligdle.com/kim-bu/",
    );
  });
});
