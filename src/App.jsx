import { useState } from "react";
import "./App.css";
const STATS_URL = "https://pogoapi.net/api/v1/pokemon_stats.json";
const REGIONAL_FORMS = [
  "Alola",
  "Galar",
  "Hisui",
  "Paldea",
  "Altered",
  "Origin",
  "Crowned_sword",
  "Hero",
  "Attack",
  "Defense",
  "Speed",
];

function toKatakana(str) {
  return str.replace(/[\u3041-\u3096]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) + 0x60),
  );
}

function isNormalOrRegionalForm(form) {
  if (!form) return false;
  if (form === "Normal") return true;
  return REGIONAL_FORMS.some((region) =>
    form.toLowerCase().includes(region.toLowerCase()),
  );
}

async function buildNameDictionaries() {
  const listRes = await fetch(
    "https://pokeapi.co/api/v2/pokemon-species?limit=2000",
  );
  if (!listRes.ok) {
    throw new Error(`種一覧の取得に失敗しました (${listRes.status})`);
  }
  const listData = await listRes.json();

  const jaToId = new Map();
  const idToEn = new Map();

  const entries = listData.results.map((item, idx) => ({
    id: idx + 1,
    url: item.url,
  }));

  const concurrency = 20;
  for (let i = 0; i < entries.length; i += concurrency) {
    const chunk = entries.slice(i, i + concurrency);
    await Promise.all(
      chunk.map(async ({ id, url }) => {
        const res = await fetch(url);
        if (!res.ok) return;
        const species = await res.json();

        const enEntry = species.names.find((n) => n.language.name === "en");
        if (enEntry) {
          idToEn.set(id, enEntry.name);
        }

        for (const n of species.names) {
          if (n.language.name === "ja" || n.language.name === "ja-Hrkt") {
            jaToId.set(n.name, id);
          }
        }
      }),
    );
  }

  return { idToEn, jaToId };
}

function jaToEn(jaName, dicts) {
  if (!dicts || !dicts.jaToId || !dicts.idToEn) {
    return null;
  }
  const normalized = toKatakana(jaName.trim());
  const speciesId = dicts.jaToId.get(normalized);
  if (!speciesId) return null;
  return dicts.idToEn.get(speciesId) ?? null;
}

function App() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cache, setCache] = useState({ stats: null, dicts: null });
  const [kougeki, setKougeki] = useState("");
  const [bougyo, setBougyo] = useState("");
  const [hp, setHp] = useState("");
  const [pl, setPl] = useState("");
  const [kougekizi, setKougekizi] = useState("");
  const [bougyozi, setBougyozi] = useState("");
  const [hpzi, setHpzi] = useState("");
  let cpm = null;
  const [cp, setCp] = useState("");

  const kotaitis = Array.from({ length: 15 }, (_, i) => i + 1);

  const level = Array.from({ length: 100.5 }, (_, i) => 1.5 + i * 0.5);

  const handleInput = async (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    setError("");
    setResults([]);

    try {
      let stats = cache.stats;
      let dicts = cache.dicts;

      if (!stats) {
        const statsRes = await fetch(STATS_URL);
        if (!statsRes.ok) {
          throw new Error(`ステータスAPIエラー: ${statsRes.status}`);
        }
        stats = await statsRes.json();
      }

      const isJapanese = /[^\x00-\x7F]/.test(trimmed);
      if (isJapanese && !dicts) {
        dicts = await buildNameDictionaries();
      }

      setCache({ stats, dicts });

      const convertedEn = isJapanese ? jaToEn(trimmed, dicts) : null;

      if (isJapanese && !convertedEn) {
        setError(
          `日本語名「${trimmed}」に対応するポケモンが見つかりませんでした（または辞書を取得できませんでした）。`,
        );
        return;
      }

      const searchKeyword = (convertedEn ?? trimmed).toLowerCase();

      const matched = stats.filter(
        (p) =>
          (p.pokemon_name.toLowerCase() === searchKeyword ||
            String(p.pokemon_id) === trimmed) &&
          isNormalOrRegionalForm(p.form),
      );

      if (matched.length === 0) {
        setError(
          `「${trimmed}」に一致する Normal / リージョンフォームが見つかりませんでした。`,
        );
      } else {
        const combined = matched.map((stat) => {
          return { ...stat, jaQuery: isJapanese ? trimmed : null };
        });
        setResults(combined);
        console.log(combined);
      }
    } catch (err) {
      console.error("検索エラー詳細:", err);
      setError(err?.message || "データの取得中にエラーが発生しました。");
    }
  };

  const handleS = () => {
    const target = results[0];
    if (!target) return;
    if (pl <= 10 && pl > 1) {
      const base = parseFloat((0.4225 ** 2 - 0.094 ** 2) / 18);
      const kaisu = (pl - 1) * 2;
      const deruta = parseFloat(base * kaisu);
      cpm = parseFloat(Math.sqrt(0.094 ** 2 + deruta));
    } else if (pl <= 20 && pl >= 10.5) {
      const base = parseFloat((0.5974 ** 2 - 0.4225 ** 2) / 20);
      const kaisu = (pl - 10) * 2;
      const deruta = parseFloat(base * kaisu);
      cpm = parseFloat(Math.sqrt(0.4225 ** 2 + deruta));
    } else if (pl <= 30 && pl >= 20.5) {
      const base = parseFloat((0.7317 ** 2 - 0.5974 ** 2) / 20);
      const kaisu = (pl - 20) * 2;
      const deruta = parseFloat(base * kaisu);
      cpm = parseFloat(Math.sqrt(0.5974 ** 2 + deruta));
    } else if (pl <= 40 && pl >= 30.5) {
      const base = parseFloat((0.7903 ** 2 - 0.7317 ** 2) / 20);
      const kaisu = (pl - 30) * 2;
      const deruta = parseFloat(base * kaisu);
      cpm = parseFloat(Math.sqrt(0.7317 ** 2 + deruta));
    } else if (pl >= 40.5 && pl <= 51) {
      cpm = parseFloat(Math.sqrt(0.7903 + 0.0025 * ((pl - 40) * 2)));
    } else {
      cpm = 0.094;
    }
    console.log(pl);
    console.log(cpm);
    const baseAtk = Number(target.base_attack);
    const ivAtk = Number(kougeki);
    const kariko = parseFloat((baseAtk + ivAtk) * cpm);
    const nextKougeki = Math.floor(kariko * 10000) / 10000;
    setKougekizi(nextKougeki);

    const baseDef = Number(target.base_defense);
    const ivDef = Number(bougyo);
    const karibo = parseFloat((baseDef + ivDef) * cpm);
    const nextBougyo = Math.floor(karibo * 10000) / 10000;
    setBougyozi(nextBougyo);

    const baseHp = Number(target.base_stamina);
    const ivHp = Number(hp);
    const nextHp = Math.floor((baseHp + ivHp) * cpm);
    setHpzi(nextHp);

    let nextcp = Math.floor(
      ((baseAtk + ivAtk) *
        Math.sqrt(baseDef + ivDef) *
        Math.sqrt(baseHp + ivHp) *
        cpm ** 2) /
        10,
    );
    if (nextcp < 10) {
      nextcp = 10;
    }
    setCp(nextcp);
  };

  return (
    <>
      <div className="title">
        <h1>ポケモンGO</h1>
      </div>
      <div className="input">
        <input
          onChange={(e) => setQuery(e.target.value)}
          value={query}
          placeholder="入力"
        />
        <button onClick={handleInput}>検索</button>
      </div>
      <div>
        {error && <p>{error}</p>}
        {results.map((item) => (
          <div key={`${item.pokemon_id}-${item.form}`}>
            <h3>
              No.{item.pokemon_id}
              {` ${item.jaQuery} `} ({item.form})
            </h3>
            <p>
              攻撃: <strong>{item.base_attack}</strong> / 防御:{" "}
              <strong>{item.base_defense}</strong> / HP:{" "}
              <strong>{item.base_stamina}</strong>
            </p>
          </div>
        ))}
      </div>
      <div>
        {results[0] && (
          <div>
            <label>攻撃</label>
            <select
              value={kougeki}
              onChange={(e) => setKougeki(e.target.value)}
            >
              <option value="">0</option>
              {kotaitis.map((kotaiti) => (
                <option key={kotaiti} value={kotaiti}>
                  {kotaiti}
                </option>
              ))}
            </select>
            <label>防御</label>
            <select value={bougyo} onChange={(e) => setBougyo(e.target.value)}>
              <option value="">0</option>
              {kotaitis.map((kotaiti) => (
                <option key={kotaiti} value={kotaiti}>
                  {kotaiti}
                </option>
              ))}
            </select>
            <label>HP</label>
            <select value={hp} onChange={(e) => setHp(e.target.value)}>
              <option value="">0</option>
              {kotaitis.map((kotaiti) => (
                <option key={kotaiti} value={kotaiti}>
                  {kotaiti}
                </option>
              ))}
            </select>
            <label>Pl</label>
            <select value={pl} onChange={(e) => setPl(e.target.value)}>
              <option value="">1</option>
              {level.map((love) => (
                <option key={love} value={love}>
                  {love}
                </option>
              ))}
            </select>
            <button onClick={handleS}>出力</button>
          </div>
        )}
      </div>{" "}
      {hpzi !== "" && (
        <div>
          <h3>実数値</h3>
          <p>
            攻撃: <strong>{kougekizi}</strong> / 防御:{" "}
            <strong>{bougyozi}</strong> / HP: <strong>{hpzi}</strong> / CP:
            <strong>{cp}</strong>
          </p>
        </div>
      )}
    </>
  );
}

export default App;
