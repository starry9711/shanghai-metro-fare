"use client";

import { useEffect, useMemo, useState } from "react";

type Station = { code: string; name: string };
type DistanceData = { distances: Record<string, number> };

const lineNames: Record<string, string> = {
  "01": "1号线", "02": "2号线", "03": "3号线", "04": "4号线",
  "05": "5号线", "06": "6号线", "07": "7号线", "08": "8号线",
  "09": "9号线", "10": "10号线", "11": "11号线", "12": "12号线",
  "13": "13号线", "14": "14号线", "15": "15号线", "16": "16号线",
  "17": "17号线", "18": "18号线", "41": "浦江线", "51": "市域机场线",
};

const lineOrder = [
  "01", "02", "03", "04", "05", "06", "07", "08", "09", "10",
  "11", "12", "13", "14", "15", "16", "17", "18", "41", "51",
];

const pairKey = (a: string, b: string) => [a, b].sort().join(":");

function planOneFare(km: number) {
  if (km === 0) return 0;
  const thresholds = [4, 8, 12, 16, 23, 30, 37, 47, 57, 67];
  const index = thresholds.findIndex((limit) => km <= limit);
  return index >= 0 ? 3 + index : 13 + Math.floor((km - 67 - Number.EPSILON) / 15);
}

function planTwoFare(km: number) {
  if (km === 0) return 0;
  const thresholds = [6, 12, 20, 28, 38, 48, 60, 72];
  const index = thresholds.findIndex((limit) => km <= limit);
  return index >= 0 ? 4 + index : 12 + Math.floor((km - 72 - Number.EPSILON) / 14);
}

function Change({ value, current }: { value: number; current: number }) {
  if (value === current) return <small>与现行票价相同</small>;
  const higher = value > current;
  return <small className={higher ? "up" : "down"}>{higher ? `比现行高 ¥${value - current}` : `比现行低 ¥${current - value}`}</small>;
}

export default function Home() {
  const [stations, setStations] = useState<Station[]>([]);
  const [distances, setDistances] = useState<Record<string, number>>({});
  const [fares, setFares] = useState<Record<string, number>>({});
  const [fromLine, setFromLine] = useState("02");
  const [toLine, setToLine] = useState("02");
  const [from, setFrom] = useState("0235");
  const [to, setTo] = useState("0246");
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const stationRequest = fetch("/data/stations.json?v=20260820-2");
        const distanceRequest = fetch("/data/distances.json?v=20260820-2");
        const fareRequest = fetch("/data/fares.json?v=20260820-2");
        const stationResponse = await stationRequest;
        if (!stationResponse.ok) throw new Error("station data request failed");
        const stationData = await stationResponse.json() as Station[];
        if (active) setStations(stationData);

        const [distanceResponse, fareResponse] = await Promise.all([distanceRequest, fareRequest]);
        if (!distanceResponse.ok || !fareResponse.ok) throw new Error("fare data request failed");
        const [distanceData, fareData] = await Promise.all([
          distanceResponse.json() as Promise<DistanceData>,
          fareResponse.json() as Promise<Record<string, number>>,
        ]);
        if (active) {
          setDistances(distanceData.distances);
          setFares(fareData);
        }
      } catch (error) {
        console.error(error);
        if (active) setLoadError(true);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  const stationsByLine = useMemo(() => Object.fromEntries(
    lineOrder.map((line) => [line, stations.filter((station) => station.code.startsWith(line))]),
  ) as Record<string, Station[]>, [stations]);
  const names = useMemo(() => Object.fromEntries(stations.map((station) => [station.code, station.name])), [stations]);
  const ready = Object.keys(distances).length > 0 && Object.keys(fares).length > 0;
  const sameStation = names[from] && names[from] === names[to];
  const km = sameStation ? 0 : distances[pairKey(from, to)];
  const current = sameStation ? 0 : fares[pairKey(from, to)];
  const cityLine = from.startsWith("51") || to.startsWith("51");
  const planOne = km == null ? null : planOneFare(km);
  const planTwo = km == null ? null : planTwoFare(km);

  function changeLine(line: string, endpoint: "from" | "to") {
    const firstStation = stationsByLine[line]?.[0]?.code ?? "";
    if (endpoint === "from") { setFromLine(line); setFrom(firstStation); }
    else { setToLine(line); setTo(firstStation); }
  }

  const loadingText = loadError ? "加载失败" : "加载中";

  return (
    <>
      <header className="nav"><a className="wordmark" href="#">上海地铁票价</a><span>听证方案试算</span></header>
      <main className="shell">
        <section className="query-card" aria-label="地铁票价查询">
          <div className="card-title"><h1>票价查询</h1><p>选择线路和车站</p></div>
          <div className="journey">
            <div className="endpoint">
              <div className="endpoint-label"><i className="dot start" /><span>起点</span></div>
              <div className="fields">
                <label className="select-field line-field"><span>线路</span><select aria-label="起点线路" value={fromLine} disabled={!stations.length} onChange={(event) => changeLine(event.target.value, "from")}>{stations.length ? lineOrder.map((line) => <option key={line} value={line}>{lineNames[line]}</option>) : <option>{loadingText}</option>}</select></label>
                <label className="select-field station-field"><span>车站</span><select aria-label="起点车站" value={from} disabled={!stations.length} onChange={(event) => setFrom(event.target.value)}>{stations.length ? stationsByLine[fromLine]?.map((station) => <option key={station.code} value={station.code}>{station.name}</option>) : <option>{loadingText}</option>}</select></label>
              </div>
            </div>
            <div className="endpoint">
              <div className="endpoint-label"><i className="dot end" /><span>终点</span></div>
              <div className="fields">
                <label className="select-field line-field"><span>线路</span><select aria-label="终点线路" value={toLine} disabled={!stations.length} onChange={(event) => changeLine(event.target.value, "to")}>{stations.length ? lineOrder.map((line) => <option key={line} value={line}>{lineNames[line]}</option>) : <option>{loadingText}</option>}</select></label>
                <label className="select-field station-field"><span>车站</span><select aria-label="终点车站" value={to} disabled={!stations.length} onChange={(event) => setTo(event.target.value)}>{stations.length ? stationsByLine[toLine]?.map((station) => <option key={station.code} value={station.code}>{station.name}</option>) : <option>{loadingText}</option>}</select></label>
              </div>
            </div>
          </div>
          <div className="trip-meta"><span>{stations.length ? `${names[from]} → ${names[to]}` : loadError ? "数据加载失败，请刷新重试" : "正在加载全网站点…"}</span></div>
          <div className="prices" aria-live="polite">
            <article><div><p>现行票价</p><small>当前计价规则</small></div><strong><span>¥</span><b>{ready && current != null ? current : "…"}</b></strong></article>
            <article className="proposal"><div><p>方案一</p>{cityLine ? <small>市域线独立票制</small> : ready && planOne != null && current != null ? <Change value={planOne} current={current} /> : <small>正在加载票价</small>}</div><strong><span>¥</span><b>{cityLine ? "—" : ready && planOne != null ? planOne : "…"}</b></strong></article>
            <article className="proposal"><div><p>方案二</p>{cityLine ? <small>市域线独立票制</small> : ready && planTwo != null && current != null ? <Change value={planTwo} current={current} /> : <small>正在加载票价</small>}</div><strong><span>¥</span><b>{cityLine ? "—" : ready && planTwo != null ? planTwo : "…"}</b></strong></article>
          </div>
        </section>
        <p className="disclaimer">站点与现行票价依据上海地铁官方服务更新（2026-08-20）。市域机场线执行独立票制；调价方案仍处听证阶段，试算结果以最终公布规则为准。</p>
      </main>
    </>
  );
}
