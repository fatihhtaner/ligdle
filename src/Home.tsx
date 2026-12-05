import { useEffect, useState } from "react";
import App from "./App";
import KimBu from "./KimBu";
import { store } from "./game/storage";

type Tab = "kimbu" | "klasik";
const KEY = "ligdle:tab";

/** Adresteki #klasik ya da #kim-bu, sekmeyi doğrudan açar (videolardan ve sayfa içi bağlantılardan) */
const fromHash = (): Tab | null => location.hash === "#klasik" ? "klasik" : location.hash === "#kim-bu" ? "kimbu" : null;

/**
 * Ana sayfa: iki günlük oyun bir sekme düğmesiyle. İlk kez gelen (çoğu sosyal medya videosundan) Kim bu? ile
 * karşılaşır; klasik oyunu oynayan en son hangi sekmedeyse sayfa onunla açılır.
 */
export default function Home() {
  const [tab, setTab] = useState<Tab>(() => fromHash() ?? (store.get<Tab>(KEY) === "klasik" ? "klasik" : "kimbu"));

  useEffect(() => {
    // Sayfa altındaki bağlantıdan sekme değişince oyun başından görünsün
    const onHash = () => { const t = fromHash(); if (t) { setTab(t); scrollTo({ top: 0 }); } };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => { store.set(KEY, tab); }, [tab]);

  const pick = (t: Tab) => {
    if (t === tab) return;
    history.replaceState(null, "", t === "klasik" ? "#klasik" : "#kim-bu");
    setTab(t);
  };

  const tabs = (
    <div className="game-tabs">
      <div className="modes" data-mode={tab === "klasik" ? "free" : "daily"} role="group" aria-label="Oyun">
        <button aria-pressed={tab === "kimbu"} onClick={() => pick("kimbu")}>Kim bu?</button>
        <button aria-pressed={tab === "klasik"} onClick={() => pick("klasik")}>Klasik Ligdle</button>
      </div>
      <p>{tab === "kimbu" ? "İpuçlarını aç, futbolcuyu en az ipucuyla bul." : "Tahmin et, renkli kutularla cevaba yaklaş."}</p>
    </div>
  );

  return tab === "kimbu" ? <KimBu tabs={tabs} /> : <App tabs={tabs} />;
}
