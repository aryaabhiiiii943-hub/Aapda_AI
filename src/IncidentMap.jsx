/*
 * The map a judge should understand in three seconds.
 *
 * WHAT WAS WRONG WITH THE FIRST VERSION
 *   Translucent circles sized by headcount. Technically it encoded four
 *   variables; visually it was overlapping red blobs. Nobody looks at that and
 *   thinks "flood in Patia, two hundred people, nobody has reached them" -
 *   they think "some circles".
 *
 * WHAT THIS DOES INSTEAD
 *   Every incident is a PIN you can read on its own:
 *
 *       ( 200 )   <- headcount, in the severity colour
 *         Patia   <- where
 *       no water  <- what they need
 *
 *   Critical pins pulse. Pins where someone said help never came get a red
 *   dashed halo. The number is inside the marker because "how many people" is
 *   the first question anyone asks and it shouldn't need a click.
 *
 * WHY PINS AND NOT HEATMAPS
 *   A heatmap looks impressive and is useless for dispatch - you cannot send an
 *   ambulance to a gradient. This is an operations tool, so every mark is one
 *   incident an officer can act on.
 */
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const BHUBANESWAR = [20.2961, 85.8245];

/* Wide enough to hold both cities with room to breathe. A boundary tight
 * enough to feel locked is worse than none - the map stops feeling like a map
 * and starts feeling broken. */
const DISTRICT_BOUNDS = [
  [20.05, 85.55],
  [20.70, 86.15],
];

const SEVERITY = {
  critical: { colour: "#ef4444", ring: "#7f1d1d", label: "Critical" },
  high:     { colour: "#f97316", ring: "#7c2d12", label: "High" },
  medium:   { colour: "#eab308", ring: "#713f12", label: "Medium" },
  low:      { colour: "#3b82f6", ring: "#1e3a8a", label: "Low" },
};

/* What they need, in one word, under the pin. The map should say what kind of
 * emergency this is without anyone clicking. */
const NEED_WORD = {
  rescue: "trapped",
  medical: "injured",
  water: "no water",
  food: "no food",
  shelter: "no shelter",
};

function needWord(incident) {
  const order = ["rescue", "medical", "water", "food", "shelter"];
  const found = order.find((n) => (incident.needs || []).includes(n));
  return found ? NEED_WORD[found] : "";
}

/* Pin diameter grows with headcount but stays in a range that keeps every pin
 * legible and clickable. Square-rooted so 200 people don't produce a marker
 * that swallows the city. */
function sizeFor(people) {
  return Math.round(Math.max(38, Math.min(66, 30 + Math.sqrt(people || 1) * 2.4)));
}

function pinHtml(incident) {
  const sev = SEVERITY[incident.severityBand] || SEVERITY.low;
  const size = sizeFor(incident.people);
  const people = incident.people ? incident.people : "?";

  /* Confidence rides on the pin's opacity. An unverified single report should
   * look provisional, because it is - and the old design gave a rumour and a
   * confirmed collapse identical weight. Floored at 0.55 so a low-confidence
   * pin is still readable rather than a ghost. */
  const opacity = Math.max(0.55, Math.min(1, 0.45 + (incident.confidence ?? 0.3) * 0.7));

  const pulsing = incident.severityBand === "critical";
  const unreached = incident.assistance === "unreachable";
  const arrived = incident.assistance === "arrived";

  return `
    <div class="apin" style="opacity:${opacity}">
      ${pulsing ? `<span class="apin-pulse" style="background:${sev.colour}"></span>` : ""}
      ${unreached ? `<span class="apin-halo apin-halo--bad"></span>` : ""}
      ${arrived ? `<span class="apin-halo apin-halo--good"></span>` : ""}
      <span class="apin-dot"
            style="width:${size}px;height:${size}px;background:${sev.colour};border-color:${sev.ring}">
        ${people}
      </span>
      <span class="apin-tag">
        <b>${incident.location || "unnamed"}</b>${
          needWord(incident) ? `<i>${needWord(incident)}</i>` : ""
        }
      </span>
    </div>`;
}

function iconFor(incident) {
  const size = sizeFor(incident.people);
  return L.divIcon({
    html: pinHtml(incident),
    className: "apin-wrap",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

/* Fit once per set of incidents, never on every poll.
 *
 * This used to key on the points array, which the ten-second poll rebuilds
 * from scratch - so the map snapped back to default six times a minute,
 * including mid-drag. It felt like the map was fighting you because it was. */
function FitBounds({ points, fitKey }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    map.fitBounds(L.latLngBounds(points).pad(0.35), { maxZoom: 13 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, fitKey]);
  return null;
}

const CSS = `
.apin-wrap { background: none !important; border: none !important; }
.apin { position: relative; display: flex; flex-direction: column;
        align-items: center; justify-content: center; width: 100%; height: 100%; }
.apin-dot {
  display: flex; align-items: center; justify-content: center;
  border-radius: 9999px; border: 3px solid; color: #fff;
  font-weight: 700; font-size: 13px; line-height: 1;
  font-family: ui-sans-serif, system-ui, sans-serif;
  box-shadow: 0 2px 10px rgba(0,0,0,.55); cursor: pointer;
  transition: transform .15s ease;
}
.apin:hover .apin-dot { transform: scale(1.12); }
.apin-tag {
  position: absolute; top: 100%; margin-top: 5px; white-space: nowrap;
  display: flex; flex-direction: column; align-items: center;
  pointer-events: none;
}
.apin-tag b {
  font-size: 11px; font-weight: 600; color: #fff;
  background: rgba(15,23,42,.85); padding: 1px 7px; border-radius: 5px;
  font-family: ui-sans-serif, system-ui, sans-serif;
}
.apin-tag i {
  font-style: normal; font-size: 10px; color: #fca5a5; margin-top: 2px;
  background: rgba(15,23,42,.8); padding: 0 5px; border-radius: 4px;
}
/* Critical pulses. Not decoration - it is the only channel on a static map
 * that reliably pulls an eye to the worst thing on screen. */
.apin-pulse {
  position: absolute; width: 100%; height: 100%; border-radius: 9999px;
  opacity: .55; animation: apinPulse 2s ease-out infinite;
}
@keyframes apinPulse {
  0%   { transform: scale(.9);  opacity: .55; }
  70%  { transform: scale(2.1); opacity: 0; }
  100% { transform: scale(2.1); opacity: 0; }
}
.apin-halo {
  position: absolute; width: 150%; height: 150%; border-radius: 9999px;
  border-width: 3px; border-style: dashed;
}
.apin-halo--bad  { border-color: #dc2626; animation: apinPulse 2.4s ease-out infinite; }
.apin-halo--good { border-color: #10b981; border-style: solid; }
.apin-dark-tiles { filter: invert(1) hue-rotate(180deg) brightness(.9) contrast(.88); }
.leaflet-container { background: #0f172a; }
`;

export default function IncidentMap({
  incidents = [],
  isLight = false,
  height = 620,
  onSelect,
}) {
  const located = useMemo(
    () =>
      incidents.filter(
        (i) => typeof i.lat === "number" && typeof i.lng === "number"
      ),
    [incidents]
  );

  const points = useMemo(() => located.map((i) => [i.lat, i.lng]), [located]);
  const fitKey = useMemo(
    () => located.map((i) => `${i.id}:${i.assistance}`).sort().join(","),
    [located]
  );

  const counts = located.reduce((acc, i) => {
    const b = i.severityBand || "low";
    acc[b] = (acc[b] || 0) + 1;
    return acc;
  }, {});
  const unreached = located.filter((i) => i.assistance === "unreachable").length;

  return (
    <div
      className="relative overflow-hidden rounded-3xl border border-slate-800"
      style={{ height }}
    >
      <style>{CSS}</style>

      <MapContainer
        center={BHUBANESWAR}
        zoom={12}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom
        maxBounds={DISTRICT_BOUNDS}
        /* Soft edge. Viscosity 1.0 made the map feel jammed rather than
         * bounded - you pushed and nothing moved. */
        maxBoundsViscosity={0.4}
        minZoom={10}
        maxZoom={18}
      >
        <TileLayer
          /* OpenStreetMap direct. CARTO now stamps "API KEY REQUIRED" across
           * every tile; this one needs no key and nothing that can expire. */
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          className={isLight ? "" : "apin-dark-tiles"}
        />

        <FitBounds points={points} fitKey={fitKey} />

        {located.map((i) => (
          <Marker
            key={i.id}
            position={[i.lat, i.lng]}
            icon={iconFor(i)}
            eventHandlers={{ click: () => onSelect?.(i) }}
            zIndexOffset={i.severityBand === "critical" ? 1000 : 0}
          >
            <Popup>
              <strong style={{ fontSize: 14 }}>{i.location}</strong>
              <br />
              {i.type} · severity {i.severity}
              <br />
              {i.people ? `${i.people} people` : "headcount unknown"}
              {i.injured ? `, ${i.injured} injured` : ""}
              {i.trapped ? `, ${i.trapped} trapped` : ""}
              <br />
              <em>
                confidence {i.confidenceLabel} — {i.independentReporters}{" "}
                independent {i.independentReporters === 1 ? "report" : "reports"}
              </em>
              {i.assistance === "unreachable" && (
                <div style={{ color: "#dc2626", fontWeight: 700, marginTop: 6 }}>
                  Reporter says nobody has come.
                </div>
              )}
              {i.assistance === "arrived" && (
                <div style={{ color: "#059669", fontWeight: 700, marginTop: 6 }}>
                  Arrival confirmed from the ground.
                </div>
              )}
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* A COUNT STRIP, NOT A COLOUR KEY.
        * The old legend explained the encoding. This one states the situation -
        * which is what someone glancing at a screen actually wants. */}
      <div className="pointer-events-none absolute left-4 top-4 z-[1000] flex flex-wrap gap-2">
        {["critical", "high", "medium", "low"].map((band) =>
          counts[band] ? (
            <span
              key={band}
              className="rounded-full px-3 py-1 text-xs font-bold text-white shadow-lg"
              style={{ background: SEVERITY[band].colour }}
            >
              {counts[band]} {SEVERITY[band].label.toLowerCase()}
            </span>
          ) : null
        )}
        {unreached > 0 && (
          <span className="rounded-full border-2 border-dashed border-red-500 bg-slate-900/90 px-3 py-1 text-xs font-bold text-red-400 shadow-lg">
            {unreached} not reached
          </span>
        )}
      </div>

      <div className="pointer-events-none absolute bottom-4 left-4 z-[1000] rounded-xl border border-slate-700 bg-slate-900/85 px-3 py-2 text-[11px] text-slate-300 backdrop-blur-sm">
        <p>
          Number in the pin = <b className="text-white">people affected</b>
        </p>
        <p className="mt-0.5">Pulsing = critical · Fainter = less confident</p>
        <p className="mt-0.5">
          <span className="text-red-400">Dashed red ring</span> = help
          hasn&apos;t arrived
        </p>
      </div>
    </div>
  );
}
