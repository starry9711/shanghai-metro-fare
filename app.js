const lineNames = {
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
const dataVersion = "20260820-2";
const fromLine = document.querySelector("#from-line");
const toLine = document.querySelector("#to-line");
const from = document.querySelector("#from");
const to = document.querySelector("#to");

let stations = [];
let stationsByLine = {};
let distances = {};
let fares = {};
let fareDataReady = false;

function fillStations(line, select, preferredCode) {
  const choices = stationsByLine[line] || [];
  select.replaceChildren(...choices.map(({ code, name }) => new Option(name, code)));
  if (choices.some(({ code }) => code === preferredCode)) select.value = preferredCode;
}

function stationName(code) {
  return stations.find((station) => station.code === code)?.name || "—";
}

function tripDistance(a, b) {
  if (!a || !b) return null;
  if (stationName(a) === stationName(b)) return 0;
  return distances[[a, b].sort().join(":")] ?? null;
}

function officialFare(a, b) {
  if (stationName(a) === stationName(b)) return 0;
  const fare = fares[[a, b].sort().join(":")];
  if (fare == null) return null;
  const value = typeof fare === "object" ? (fare.normal ?? fare.price) : fare;
  return value == null ? null : Number(value);
}

function planOneFare(km) {
  if (km === 0) return 0;
  const thresholds = [4, 8, 12, 16, 23, 30, 37, 47, 57, 67];
  const index = thresholds.findIndex((limit) => km <= limit);
  return index >= 0 ? 3 + index : 13 + Math.floor((km - 67 - Number.EPSILON) / 15);
}

function planTwoFare(km) {
  if (km === 0) return 0;
  const thresholds = [6, 12, 20, 28, 38, 48, 60, 72];
  const index = thresholds.findIndex((limit) => km <= limit);
  return index >= 0 ? 4 + index : 12 + Math.floor((km - 72 - Number.EPSILON) / 14);
}

function setChange(selector, value, base) {
  const element = document.querySelector(selector);
  if (value === base) {
    element.textContent = "与现行票价相同";
    element.className = "";
    return;
  }
  element.textContent = value > base ? `比现行高 ¥${value - base}` : `比现行低 ¥${base - value}`;
  element.className = value > base ? "up" : "down";
}

function render() {
  const fromName = stationName(from.value);
  const toName = stationName(to.value);
  document.querySelector("#route-summary").textContent = `${fromName} → ${toName}`;

  if (!fareDataReady) {
    for (const id of ["#current", "#plan1", "#plan2"]) document.querySelector(id).textContent = "…";
    document.querySelector("#change1").textContent = "正在加载票价";
    document.querySelector("#change2").textContent = "正在加载票价";
    return;
  }

  const km = tripDistance(from.value, to.value);

  if (km == null) {
    for (const id of ["#current", "#plan1", "#plan2"]) document.querySelector(id).textContent = "—";
    document.querySelector("#change1").textContent = "暂无数据";
    document.querySelector("#change2").textContent = "暂无数据";
    return;
  }

  const current = officialFare(from.value, to.value);
  if (current == null) {
    for (const id of ["#current", "#plan1", "#plan2"]) document.querySelector(id).textContent = "—";
    document.querySelector("#change1").textContent = "暂无数据";
    document.querySelector("#change2").textContent = "暂无数据";
    return;
  }

  if (from.value.startsWith("51") || to.value.startsWith("51")) {
    document.querySelector("#current").textContent = current;
    document.querySelector("#plan1").textContent = "—";
    document.querySelector("#plan2").textContent = "—";
    document.querySelector("#change1").textContent = "市域线独立票制";
    document.querySelector("#change2").textContent = "市域线独立票制";
    document.querySelector("#change1").className = "";
    document.querySelector("#change2").className = "";
    return;
  }

  const planOne = planOneFare(km);
  const planTwo = planTwoFare(km);
  document.querySelector("#current").textContent = current;
  document.querySelector("#plan1").textContent = planOne;
  document.querySelector("#plan2").textContent = planTwo;
  setChange("#change1", planOne, current);
  setChange("#change2", planTwo, current);
}

function selectLine(line, lineSelect, stationSelect, preferredCode) {
  lineSelect.value = line;
  fillStations(line, stationSelect, preferredCode);
}

async function initialise() {
  try {
    const stationRequest = fetch(`data/stations.json?v=${dataVersion}`);
    const distanceRequest = fetch(`data/distances.json?v=${dataVersion}`);
    const fareRequest = fetch(`data/fares.json?v=${dataVersion}`);
    const stationResponse = await stationRequest;
    if (!stationResponse.ok) throw new Error("station data request failed");

    stations = await stationResponse.json();
    stationsByLine = Object.fromEntries(
      lineOrder.map((line) => [line, stations.filter(({ code }) => code.startsWith(line))]),
    );

    const lineOptions = lineOrder.map((line) => new Option(lineNames[line], line));
    fromLine.replaceChildren(...lineOptions.map((option) => option.cloneNode(true)));
    toLine.replaceChildren(...lineOptions.map((option) => option.cloneNode(true)));

    selectLine("02", fromLine, from, "0235");
    selectLine("02", toLine, to, "0246");
    for (const control of [fromLine, toLine, from, to]) control.disabled = false;
    render();

    const [distanceResponse, fareResponse] = await Promise.all([distanceRequest, fareRequest]);
    if (!distanceResponse.ok || !fareResponse.ok) throw new Error("fare data request failed");
    ({ distances } = await distanceResponse.json());
    fares = await fareResponse.json();
    fareDataReady = true;
    render();
  } catch (error) {
    document.querySelector("#route-summary").textContent = "数据加载失败，请刷新重试";
    for (const select of [fromLine, toLine, from, to]) {
      if (select.options.length === 1 && select.options[0].textContent === "加载中") {
        select.options[0].textContent = "加载失败";
      }
    }
    console.error(error);
  }
}

fromLine.addEventListener("change", () => { fillStations(fromLine.value, from); render(); });
toLine.addEventListener("change", () => { fillStations(toLine.value, to); render(); });
from.addEventListener("change", render);
to.addEventListener("change", render);

initialise();
