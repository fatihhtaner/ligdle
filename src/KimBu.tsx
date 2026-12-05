import { type ReactNode, useEffect, useRef, useState } from "react";
import { SearchBox } from "./components/SearchBox";
import { StatsView } from "./components/WinBox";
import { clueAnswer, dateKey, dayNumber, untilMidnight } from "./game/daily";
import {
  CLUE_COUNT, CLUE_STATS, clueKey, clueList, clueShareText, guessClue, isDone, MAX_WRONG, newGame, openClue,
  type ClueGame,
} from "./game/kimbu";
import { PLAYERS } from "./game/players";
import { dailyPool } from "./game/rules";
import { copyText } from "./game/share";
import { readStats, recordWin } from "./game/stats";
import { store } from "./game/storage";

const BASE = import.meta.env.BASE_URL;
const PAGE_URL = `${import.meta.env.VITE_SITE_URL ?? "https://ligdle.com/"}kim-bu/`;
const POOL = dailyPool(PLAYERS);

const answerOf = (now: Date) => POOL[clueAnswer(POOL.length, now)];
const load = (now: Date): ClueGame => ({ ...newGame(), ...store.get<ClueGame>(clueKey(dateKey(now))) });

/** "Kim bu?" modu: günün gizli futbolcusu, oyuncunun istediğinde açtığı ipuçlarıyla bulunur. */
export default function KimBu({ tabs }: { tabs?: ReactNode }) {
  const [now, setNow] = useState(() => new Date());
  const [game, setGame] = useState(() => load(new Date()));
  /** Az önce açılan ipucu: yalnızca o animasyonla çevrilir */
  const [fresh, setFresh] = useState(-1);
  /** Oyun bu oturumda bitti: sonuç kutusu yumuşakça gelir ve ona kaydırılır */
  const [late, setLate] = useState(false);
  const [copyLabel, setCopyLabel] = useState("Sonucu kopyala");
  const shownDay = useRef(dateKey());

  // Saniyelik saat: geri sayım ve gece yarısı yeni oyuncu
  useEffect(() => {
    const id = setInterval(() => {
      const d = new Date();
      setNow(d);
      if (dateKey(d) !== shownDay.current) {
        shownDay.current = dateKey(d);
        setGame(load(d));
        setFresh(-1);
        setLate(false);
      }
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const answer = answerOf(now);
  const player = PLAYERS[answer];
  const clues = clueList(player);
  const done = isDone(game);
  const day = dayNumber(now);
  const today = dateKey(now);

  const update = (next: ClueGame) => {
    store.set(clueKey(today), next);
    setGame(next);
  };

  const open = () => {
    const next = openClue(game);
    if (next === game) return;
    setFresh(next.opened - 1);
    update(next);
  };

  const guess = (i: number) => {
    const next = guessClue(game, i, answer);
    if (next === game) return;
    if (next.won) recordWin(today, next.opened, CLUE_STATS);
    if (isDone(next)) setLate(true);
    update(next);
  };

  // Oyun bitince sonuç kutusuna kaydır
  useEffect(() => {
    if (!late) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    document.querySelector(".win")?.scrollIntoView({ behavior: motion, block: "start" });
  }, [late]);

  const copy = async () => setCopyLabel(await copyText(clueShareText(game, day, PAGE_URL)) ? "Kopyalandı" : "Kopyalanamadı");
  const stats = readStats(today, CLUE_STATS);
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yesterdayName = dayNumber(yesterday) >= 0 ? PLAYERS[answerOf(yesterday)].name : undefined;
  const left = MAX_WRONG - game.wrong.length;

  return (
    <div className="wrap">
      <div className="pitch" aria-hidden="true" />
      <nav className="topnav" aria-label="Bölümler">
        {!tabs && <a href={`${BASE}#klasik`}>Klasik Ligdle</a>}
        <a href={`${BASE}rehber/`}>Rehber</a>
        <a href={`${BASE}arsiv/`}>Arşiv</a>
      </nav>
      <header>
        <div>
          <h1>
            <a href={BASE} aria-label="Ligdle ana sayfa">
              <img className="logo-light" src={`${BASE}img/logo-light.png`} alt="Ligdle" width={960} height={317} />
              <img className="logo-dark" src={`${BASE}img/logo-dark.png`} alt="Ligdle" width={960} height={317} />
            </a>
          </h1>
          <p className="tagline">Kim bu? Gizli futbolcuyu ipuçlarından bul. Ne kadar az ipucu açarsan o kadar iyi.</p>
        </div>
        <div className="meta">
          Kim bu?
          <strong>#{day + 1}</strong>
          <span>{game.opened}/{CLUE_COUNT} ipucu</span>
          {stats.streak > 0 && (
            <span className="streak" title={stats.last >= 0 ? "Bugünü de buldun" : "Seriyi sürdürmek için bugünün oyuncusunu bul"}>
              🔥 {stats.streak} günlük seri
            </span>
          )}
        </div>
      </header>

      {tabs}

      {done && (
        <div className={`win${late ? " late" : ""}`}>
          <div className="win-top">
            <div className="win-text">
              <h2>{game.won ? "Buldun!" : "Bu sefer olmadı"}</h2>
              <p>
                {game.won ? "Cevap " : "Cevap buydu: "}<strong>{player.name}</strong>
                {game.won && `. ${game.opened} ipucu, ${game.wrong.length ? `${game.wrong.length} yanlış tahmin` : "hiç yanlış tahmin yok"}.`}
              </p>
            </div>
            <div className="actions">
              <button onClick={copy}>{copyLabel}</button>
              <span className="clock">Yeni oyuncu {untilMidnight(now)} sonra</span>
            </div>
          </div>
          <StatsView stats={stats} buckets={CLUE_STATS.buckets} average="Ortalama ipucu" />
          {yesterdayName && <p className="yesterday">Dünün oyuncusu: <strong>{yesterdayName}</strong></p>}
          <p className="kb-next">Klasik Ligdle'nin günlük bulmacasını da çözdün mü? <a href={`${BASE}#klasik`}>Klasik oyuna geç</a></p>
        </div>
      )}

      {!done && <SearchBox players={PLAYERS} exclude={game.wrong} disabled={false} onGuess={guess} />}

      {!done && (
        <div className="kb-bar">
          <span className="kb-lives" aria-label={`${left} yanlış tahmin hakkın kaldı`}>
            {Array.from({ length: MAX_WRONG }, (_, i) => <i key={i} className={i < left ? "on" : ""} />)}
            <span>{left} hak kaldı</span>
          </span>
          <button className="kb-open" onClick={open} disabled={game.opened >= CLUE_COUNT}>
            {game.opened >= CLUE_COUNT ? "Bütün ipuçları açık" : `İpucu aç (${game.opened + 1}/${CLUE_COUNT})`}
          </button>
        </div>
      )}

      {game.wrong.length > 0 && (
        <ul className="kb-wrong" aria-label="Yanlış tahminler">
          {game.wrong.map(i => <li key={i}>{PLAYERS[i].name}</li>)}
        </ul>
      )}

      <ol className="kb-clues" aria-label="İpuçları">
        {clues.map(([label, value], i) => {
          const shown = i < game.opened || done;
          return (
            <li key={label} className={`kb-clue${shown ? " on" : ""}${i === fresh ? " fresh" : ""}${label === "Kulüpler" ? " wide" : ""}${i >= game.opened && done ? " unused" : ""}`}>
              <span className="kb-label">{label}</span>
              <strong className="kb-value">{shown ? value : "?"}</strong>
              {i >= game.opened && done && <span className="kb-extra">açılmadı</span>}
            </li>
          );
        })}
      </ol>
      {!done && game.opened === 1 && game.wrong.length === 0 && (
        <p className="kb-hint">İlk ipucu açık. Bildiğini düşünüyorsan yukarıya adını yaz, emin değilsen yeni ipucu aç.</p>
      )}
    </div>
  );
}
