/*
 * The screen a DEOC duty officer actually spends a shift on.
 *
 * THE DESIGN CLAIM
 *   A control room operator's job is a QUEUE, not a map. The map is context;
 *   the work is triage - what needs my decision, right now, and what is the
 *   one action?
 *
 *   Every other screen in this app answers "what is happening". This one
 *   answers "what do I do next", and that is the difference between a viewer
 *   and an operations tool.
 *
 * THE THREE BUCKETS
 *   Deliberately not one list. An operator's attention is the scarce
 *   resource, and mixing "nobody has looked at this" with "a truck is on its
 *   way" wastes it.
 *
 *     NEEDS A DECISION   nobody has acted. This is the work.
 *     IN PROGRESS        dispatched, waiting to hear it arrived.
 *     WAITING ON CITIZEN we asked a question, no answer yet. Not a failure -
 *                        a person who is one reply away from being helped.
 */
import { useEffect, useState } from "react";
import { AlertTriangle, Clock, MessageSquare, Truck, PhoneOff } from "lucide-react";
import { fetchFollowUps } from "./api";

const BUCKETS = [
  {
    /* FIRST, ABOVE EVERYTHING.
     * A truck was sent and the person there says nothing arrived. That is a
     * worse state than "nobody has looked at this yet", because the control
     * room already believes this one is handled. */
    key: "unreached",
    label: "Help hasn't arrived",
    icon: PhoneOff,
    tone: "text-red-600",
    blurb: "Dispatched — but the person there says nobody has come",
  },
  {
    key: "decide",
    label: "Needs a decision",
    icon: AlertTriangle,
    tone: "text-red-500",
    blurb: "Nobody has acted on these yet",
  },
  {
    key: "progress",
    label: "In progress",
    icon: Truck,
    tone: "text-amber-500",
    blurb: "Dispatched — waiting to hear it arrived",
  },
  {
    key: "waiting",
    label: "Waiting on citizen",
    icon: MessageSquare,
    tone: "text-sky-500",
    blurb: "We asked a question and haven't heard back",
  },
];

function bucketOf(incident) {
  /* THE GROUND OUTRANKS THE DISPATCH RECORD.
   * Checked before `response`, deliberately: an incident marked "assigned"
   * whose reporter says nobody came is not in progress, it is failing. */
  if (incident.assistance === "unreachable") return "unreached";
  if (incident.assistance === "arrived") return null;   // confirmed, closed
  if (["assigned", "in_progress"].includes(incident.response)) return "progress";
  if (incident.response === "resolved") return null;
  return "decide";
}

function Confidence({ value, label, reporters, theme }) {
  const pct = Math.round((value ?? 0) * 100);
  const tone =
    pct >= 75 ? "bg-emerald-500" : pct >= 45 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className="w-28">
      <div className="flex items-center justify-between">
        <span className={`text-[10px] uppercase tracking-wide ${theme.muted}`}>
          {label || "low"}
        </span>
        <span className={`text-[10px] ${theme.muted}`}>{reporters ?? 1}×</span>
      </div>
      <div className={`mt-1 h-1.5 w-full overflow-hidden rounded-full ${theme.progressBg}`}>
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Row({ incident, theme, onOpen }) {
  const band = incident.severityBand;
  const dot =
    band === "critical"
      ? "bg-red-500"
      : band === "high"
      ? "bg-orange-500"
      : band === "medium"
      ? "bg-amber-400"
      : "bg-sky-500";

  return (
    <button
      onClick={() => onOpen(incident)}
      className={`flex w-full items-center gap-4 rounded-2xl border px-4 py-3 text-left transition ${theme.card} ${theme.navHover}`}
    >
      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className={`truncate font-semibold ${theme.heading}`}>
            {incident.location}
          </p>
          <span className={`shrink-0 text-xs ${theme.muted}`}>
            {incident.type}
          </span>
        </div>
        <p className={`mt-0.5 truncate text-xs ${theme.muted}`}>
          {incident.description}
        </p>

        {/* The two things an operator must not have to hunt for. */}
        {incident.vulnerable?.length > 0 && (
          <p className="mt-1 text-[11px] font-medium text-amber-500">
            ⚠ cannot self-evacuate: {incident.vulnerable.join(", ")}
          </p>
        )}
        {incident.exceedsLocalCapacity?.length > 0 && (
          <p className="mt-1 text-[11px] font-semibold text-red-500">
            ⚠ beyond district capacity — escalate to state
          </p>
        )}

        {/* Said in the reporter's voice, not the system's. "unreachable" is a
          * status code; "nobody has come" is what the person actually told us,
          * and it should read that way on the screen an officer acts from. */}
        {incident.assistance === "unreachable" && (
          <p className="mt-1 text-[11px] font-semibold text-red-600">
            ✖ reporter says nobody has come
            {incident.stillWaiting > 1 && ` (${incident.stillWaiting} people)`}
          </p>
        )}
        {incident.assistance === "arrived" && (
          <p className="mt-1 text-[11px] font-medium text-emerald-500">
            ✔ arrival confirmed by the people there
          </p>
        )}
        {incident.assistance === "assisted" && incident.arrivalAsked > 0 && (
          <p className={`mt-1 text-[11px] ${theme.muted}`}>
            asked {incident.arrivalAsked} reporter
            {incident.arrivalAsked === 1 ? "" : "s"} if help arrived — no reply yet
          </p>
        )}
      </div>

      <Confidence
        value={incident.confidence}
        label={incident.confidenceLabel}
        reporters={incident.independentReporters}
        theme={theme}
      />

      <div className="w-24 shrink-0 text-right">
        <p className={`text-lg font-bold ${theme.heading}`}>
          {incident.severity}
        </p>
        <p className={`text-[10px] uppercase tracking-wide ${theme.muted}`}>
          severity
        </p>
      </div>
    </button>
  );
}

export default function TriageQueue({ incidents = [], theme, onOpen, source }) {
  const [followUps, setFollowUps] = useState([]);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetchFollowUps()
        .then((f) => alive && setFollowUps(f))
        .catch(() => {});
    load();
    const t = setInterval(load, 15000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  const grouped = { unreached: [], decide: [], progress: [] };
  incidents.forEach((i) => {
    const b = bucketOf(i);
    if (b) grouped[b].push(i);
  });

  /* Worst first, and where severity ties, the one we're surest about -
   * because that's the one an officer can act on without hesitating. */
  const order = (a, b) =>
    b.severity - a.severity || (b.confidence ?? 0) - (a.confidence ?? 0);
  grouped.decide.sort(order);
  grouped.progress.sort(order);
  grouped.unreached.sort(order);

  const counts = {
    unreached: grouped.unreached.length,
    decide: grouped.decide.length,
    progress: grouped.progress.length,
    waiting: followUps.length,
  };

  /* THE HEADLINE NUMBER.
   * Everything anyone has told us about and nobody has confirmed reaching -
   * whether that's because nothing was sent, or because something was sent and
   * didn't arrive. It is the number a control room cannot produce today, and
   * the only honest answer to "how are we doing". */
  const notYetReached = counts.unreached + counts.decide;
  const confirmed = incidents.filter((i) => i.assistance === "arrived").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className={`text-sm ${theme.muted}`}>District Emergency Operations</p>
          <h1 className={`mt-1 text-2xl font-bold ${theme.heading}`}>
            Triage queue
          </h1>
          <p className={`mt-1 text-sm ${theme.muted}`}>
            Worst first. Act on the top of the list.
          </p>
        </div>

        {/* Never let seeded data be mistaken for live data on a stage. */}
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            source === "live"
              ? "bg-emerald-500/15 text-emerald-500"
              : "bg-amber-500/15 text-amber-500"
          }`}
        >
          {source === "live" ? "● live" : "● demo data"}
        </span>
      </div>

      {/* THE TWO NUMBERS THE ROOM SHOULD BE JUDGED ON.
        * Not "reports received" and not "units dispatched" - every control room
        * already has those, and neither one tells you whether a single person
        * was actually helped. */}
      <div className="grid grid-cols-2 gap-3">
        <div className={`rounded-2xl border px-4 py-3 ${theme.card}`}>
          <p className={`text-3xl font-bold ${notYetReached > 0 ? "text-red-500" : theme.heading}`}>
            {notYetReached}
          </p>
          <p className={`mt-0.5 text-xs font-semibold ${theme.heading}`}>
            Not yet reached
          </p>
          <p className={`text-[11px] ${theme.muted}`}>
            Nobody has confirmed help arriving
          </p>
        </div>
        <div className={`rounded-2xl border px-4 py-3 ${theme.card}`}>
          <p className="text-3xl font-bold text-emerald-500">{confirmed}</p>
          <p className={`mt-0.5 text-xs font-semibold ${theme.heading}`}>
            Arrival confirmed
          </p>
          <p className={`text-[11px] ${theme.muted}`}>
            Someone there told us help came
          </p>
        </div>
      </div>

      {BUCKETS.map((b) => {
        const Icon = b.icon;
        const rows = b.key === "waiting" ? followUps : grouped[b.key];

        return (
          <section key={b.key}>
            <div className="mb-2 flex items-center gap-2">
              <Icon size={16} className={b.tone} />
              <h2 className={`text-sm font-semibold ${theme.heading}`}>
                {b.label}
              </h2>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold ${theme.subtle} ${theme.text}`}
              >
                {counts[b.key]}
              </span>
              <span className={`text-xs ${theme.muted}`}>· {b.blurb}</span>
            </div>

            <div className="space-y-2">
              {rows.length === 0 && (
                <p className={`rounded-2xl border px-4 py-6 text-center text-sm ${theme.card} ${theme.muted}`}>
                  {b.key === "unreached"
                    ? "Nobody is reporting that help failed to arrive."
                    : b.key === "decide"
                    ? "Nothing waiting on a decision."
                    : b.key === "progress"
                    ? "Nothing dispatched yet."
                    : "No unanswered questions."}
                </p>
              )}

              {b.key === "waiting"
                ? rows.map((f) => (
                    <div
                      key={f.reporter}
                      className={`rounded-2xl border px-4 py-3 ${theme.card}`}
                    >
                      <div className="flex items-center gap-2">
                        <Clock size={13} className={theme.muted} />
                        <p className={`text-sm font-semibold ${theme.heading}`}>
                          Report incomplete
                        </p>
                        <span className={`text-xs ${theme.muted}`}>
                          missing {f.missing.join(", ")}
                        </span>
                      </div>
                      <p className={`mt-1 text-xs italic ${theme.muted}`}>
                        “{f.said}”
                      </p>
                      <p className={`mt-1 text-xs ${theme.text}`}>
                        Asked: {f.ask}
                      </p>
                    </div>
                  ))
                : rows.map((i) => (
                    <Row key={i.id} incident={i} theme={theme} onOpen={onOpen} />
                  ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
