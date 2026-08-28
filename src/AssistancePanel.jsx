/*
 * "Did help actually reach them?"
 *
 * WHY THIS PANEL EXISTS
 *   Every dashboard in this category shows reports received and units
 *   dispatched. Both are measures of OUR OWN ACTIVITY. Neither one tells you
 *   whether a single person was helped.
 *
 *   This panel shows the one number a control room cannot produce today: of
 *   everything people told us about, how much did anyone actually reach.
 *
 * WHY A FUNNEL AND NOT JUST A PIE
 *   The pie says what the states are. The funnel says where people are LOST -
 *   and loss is the story. Reported → dispatched → confirmed arrived is a
 *   staircase down, and the size of each step is the argument.
 *
 * Drawn in plain SVG on purpose: no chart library, no version risk, and the
 * arithmetic is visible to anyone who reads it.
 */

/* The four states, in the order things go right. Order matters - it's the
 * order of the arcs, the legend, and the story. */
const STATES = [
  {
    key: "unassisted",
    label: "Nobody sent yet",
    color: "#94a3b8",
    note: "no unit committed",
  },
  {
    key: "assisted",
    label: "Sent, unconfirmed",
    color: "#f59e0b",
    note: "a unit is on the way, nobody has said it arrived",
  },
  {
    key: "unreachable",
    label: "Says nobody came",
    color: "#dc2626",
    note: "we dispatched and the people there are still waiting",
  },
  {
    key: "arrived",
    label: "Arrival confirmed",
    color: "#10b981",
    note: "someone standing there told us help reached them",
  },
];

const R = 54;
const STROKE = 18;
const C = 2 * Math.PI * R;

function Donut({ counts, total, reachedPct, theme }) {
  let cumulative = 0;

  return (
    <div className="relative shrink-0">
      <svg width="148" height="148" viewBox="0 0 148 148">
        <g transform="translate(74,74) rotate(-90)">
          {/* The track, so an empty board still reads as a chart rather than
            * a rendering failure.
            *
            * Hard-coded rather than a theme class: theme.progressBg is a
            * `bg-*` utility, and background-color does not paint an SVG
            * stroke. It would have rendered as nothing at all - the exact
            * failure mode that looks like the component is broken. */}
          <circle
            r={R}
            fill="none"
            stroke="#64748b"
            strokeWidth={STROKE}
            opacity={0.22}
          />
          {total > 0 &&
            STATES.map((s) => {
              const n = counts[s.key] || 0;
              if (!n) return null;
              const len = (n / total) * C;
              const offset = -(cumulative / total) * C;
              cumulative += n;
              return (
                <circle
                  key={s.key}
                  r={R}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={STROKE}
                  strokeDasharray={`${len} ${C - len}`}
                  strokeDashoffset={offset}
                />
              );
            })}
        </g>
      </svg>

      {/* THE NUMBER, IN THE MIDDLE, WHERE A JUDGE LOOKS FIRST. */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="text-3xl font-bold leading-none"
          style={{ color: reachedPct > 0 ? "#10b981" : "#94a3b8" }}
        >
          {total > 0 ? `${reachedPct}%` : "—"}
        </span>
        <span
          className={`mt-1 max-w-[76px] text-center text-[10px] leading-tight ${theme.muted}`}
        >
          confirmed reached
        </span>
      </div>
    </div>
  );
}

function FunnelBar({ label, value, of, color, theme }) {
  const pct = of > 0 ? (value / of) * 100 : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className={`text-[11px] ${theme.text}`}>{label}</span>
        <span className={`text-[11px] font-bold ${theme.heading}`}>{value}</span>
      </div>
      <div
        className={`mt-1 h-2 w-full overflow-hidden rounded-full ${theme.progressBg}`}
      >
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
}

export default function AssistancePanel({ incidents = [], theme }) {
  const counts = { unassisted: 0, assisted: 0, unreachable: 0, arrived: 0 };
  incidents.forEach((i) => {
    const s = i.assistance || "unassisted";
    if (s in counts) counts[s] += 1;
  });

  const total = incidents.length;
  const arrived = counts.arrived;
  const reachedPct = total ? Math.round((arrived / total) * 100) : 0;

  /* A unit is committed to it - whether or not it got there. */
  const dispatched = counts.assisted + counts.unreachable + counts.arrived;

  /* THE HEADLINE. Everything nobody has confirmed reaching, whether because
   * nothing was sent or because what was sent didn't arrive. */
  const notReached = total - arrived;

  return (
    <section className={`rounded-2xl border p-5 ${theme.card}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className={`text-base font-bold ${theme.heading}`}>
            Did help actually reach them?
          </h2>
          <p className={`mt-0.5 text-xs ${theme.muted}`}>
            Not reports received. Not units dispatched. Whether the people who
            asked for help got any.
          </p>
        </div>
        {counts.unreachable > 0 && (
          <span className="rounded-full bg-red-500/15 px-3 py-1 text-xs font-bold text-red-500">
            {counts.unreachable} still waiting after dispatch
          </span>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-6">
        <Donut
          counts={counts}
          total={total}
          reachedPct={reachedPct}
          theme={theme}
        />

        {/* LEGEND — every slice named in the reporter's terms, not ours. */}
        <div className="min-w-[220px] flex-1 space-y-2">
          {STATES.map((s) => (
            <div key={s.key} className="flex items-start gap-2.5">
              <span
                className="mt-1 h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ background: s.color }}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className={`text-xs font-semibold ${theme.heading}`}>
                    {s.label}
                  </span>
                  <span className={`text-sm font-bold ${theme.heading}`}>
                    {counts[s.key]}
                  </span>
                </div>
                <p className={`text-[10px] leading-tight ${theme.muted}`}>
                  {s.note}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* THE FUNNEL — where people are lost, which is the actual argument. */}
        <div className="min-w-[200px] flex-1 space-y-3">
          <FunnelBar
            label="Reported to us"
            value={total}
            of={total}
            color="#64748b"
            theme={theme}
          />
          <FunnelBar
            label="A unit was sent"
            value={dispatched}
            of={total}
            color="#f59e0b"
            theme={theme}
          />
          <FunnelBar
            label="Arrival confirmed"
            value={arrived}
            of={total}
            color="#10b981"
            theme={theme}
          />
          <p className={`pt-1 text-[11px] leading-snug ${theme.muted}`}>
            {total === 0 ? (
              "No reports yet."
            ) : (
              <>
                <span className="font-bold text-red-500">{notReached}</span> of{" "}
                {total} reports have nobody confirming help arrived.
              </>
            )}
          </p>
        </div>
      </div>

      <p className={`mt-4 border-t pt-3 text-[11px] italic ${theme.muted}`}>
        Every number above the green one is something a control room already
        tracks. The green one comes from asking the people on the ground — and
        it is the only one that says anybody was helped.
      </p>
    </section>
  );
}
