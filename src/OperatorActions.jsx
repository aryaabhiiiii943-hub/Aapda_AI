/*
 * What an officer can actually DO about an incident.
 *
 * Before this, the detail panel had an "Assign Response Team" button that set
 * a local boolean. It looked like a decision and changed nothing - no unit was
 * committed, no reporter was told, and a refresh forgot it happened.
 *
 * Three real actions here:
 *
 *   1. VERIFY   a named human says whether this is real. Four outcomes, not
 *               two - "send someone to look" is not the same as "I believe it".
 *
 *   2. ASSIGN   commit a specific unit. It leaves the available pool, so the
 *               next incident is offered a different one, and EVERY reporter
 *               gets a WhatsApp naming what was dispatched.
 *
 *   3. RESOLVE  mark it done - but only after asking the people there whether
 *               help actually arrived.
 *
 * Nothing here decides anything. It gives one person the fastest possible
 * route from "someone reported it" to "the unit is moving".
 */
import { useState } from "react";
import { assignResource, checkArrival, verifyIncident } from "./api";

const DECISIONS = [
  { key: "confirmed", label: "Confirm", hint: "This is real" },
  { key: "ground_check", label: "Send to check", hint: "One unit, to look" },
  { key: "duplicate", label: "Duplicate", hint: "Already reported" },
  { key: "rejected", label: "Reject", hint: "Not a real incident" },
];

export default function OperatorActions({ incident, officer, theme, onDone }) {
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  if (!incident) return null;

  const run = async (label, fn) => {
    setBusy(label);
    setError(null);
    setMessage(null);
    try {
      const result = await fn();
      setMessage(result);
      /* Ask the parent to re-fetch rather than guessing the new state here -
       * the backend recomputes severity and confidence from the reports, and
       * a local guess would drift from it. */
      onDone?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };

  const confidencePct = Math.round((incident.confidence ?? 0) * 100);

  return (
    <div className="space-y-5">
      {/* ---------------------------------------------------------------
          CONFIDENCE. The number this UI had no way to show, and the one
          that decides whether you commit an ambulance or send one person
          to look first.
      --------------------------------------------------------------- */}
      <div className={`rounded-2xl border p-4 ${theme.card}`}>
        <div className="flex items-center justify-between">
          <span className={`text-xs uppercase tracking-wide ${theme.muted}`}>
            How sure are we
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              confidencePct >= 75
                ? "bg-emerald-500/15 text-emerald-500"
                : confidencePct >= 45
                ? "bg-amber-500/15 text-amber-500"
                : "bg-red-500/15 text-red-500"
            }`}
          >
            {incident.confidenceLabel || "low"}
          </span>
        </div>

        <div className={`mt-2 h-2 w-full overflow-hidden rounded-full ${theme.progressBg}`}>
          <div
            className={`h-full rounded-full ${
              confidencePct >= 75
                ? "bg-emerald-500"
                : confidencePct >= 45
                ? "bg-amber-500"
                : "bg-red-500"
            }`}
            style={{ width: `${confidencePct}%` }}
          />
        </div>

        <p className={`mt-2 text-xs ${theme.muted}`}>
          {incident.independentReporters || 1} independent{" "}
          {incident.independentReporters === 1 ? "report" : "reports"} ·
          severity {incident.severity} ({incident.severityBand})
        </p>

        {confidencePct < 45 && (
          <p className="mt-2 text-xs text-amber-500">
            Unconfirmed — recommend a ground check before committing resources.
          </p>
        )}
      </div>

      {/* ---------------------------------------------------------------
          VERIFY
      --------------------------------------------------------------- */}
      <div>
        <p className={`mb-2 text-xs uppercase tracking-wide ${theme.muted}`}>
          Verification — currently {incident.confirmation || "unconfirmed"}
        </p>

        <div className="grid grid-cols-2 gap-2">
          {DECISIONS.map((d) => (
            <button
              key={d.key}
              disabled={!!busy}
              onClick={() =>
                run(d.key, () =>
                  verifyIncident(incident.id, officer, d.key)
                )
              }
              className={`rounded-xl border px-3 py-2.5 text-left text-sm transition disabled:opacity-40 ${theme.button}`}
            >
              <span className="block font-semibold">
                {busy === d.key ? "…" : d.label}
              </span>
              <span className={`block text-xs ${theme.muted}`}>{d.hint}</span>
            </button>
          ))}
        </div>

        <p className={`mt-2 text-xs ${theme.muted}`}>
          Recorded against <strong>{officer}</strong> — decisions are
          attributable or they are not decisions.
        </p>
      </div>

      {/* ---------------------------------------------------------------
          DISPATCH
      --------------------------------------------------------------- */}
      <div>
        <p className={`mb-2 text-xs uppercase tracking-wide ${theme.muted}`}>
          Recommended units — nearest available
        </p>

        {(incident.dispatch || []).length === 0 && (
          <p className={`text-sm ${theme.muted}`}>
            Nothing to dispatch yet — the report doesn’t say what’s needed.
          </p>
        )}

        <div className="space-y-2">
          {(incident.dispatch || []).map((d) => (
            <div
              key={d.kind}
              className={`flex items-center justify-between rounded-xl border px-3 py-2.5 ${theme.card}`}
            >
              <div>
                <p className={`text-sm font-semibold ${theme.heading}`}>
                  {d.unit || `No ${d.kind.replace("_", " ")} available`}
                </p>
                <p className={`text-xs ${theme.muted}`}>
                  {d.kind.replace("_", " ")}
                  {d.available && ` · ${d.org} · ${d.distance_km} km`}
                </p>
              </div>

              {d.available && (
                <button
                  disabled={!!busy}
                  onClick={() =>
                    run(`assign${d.resource_id}`, () =>
                      assignResource(incident.id, d.resource_id)
                    )
                  }
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-500 disabled:opacity-40"
                >
                  {busy === `assign${d.resource_id}` ? "Sending…" : "Dispatch"}
                </button>
              )}
            </div>
          ))}
        </div>

        {/* The requirement, versus what exists. */}
        {(incident.shortage || []).map((s) => (
          <p key={s.kind} className="mt-2 text-xs text-red-500">
            Short {s.shortage} {s.kind.replace("_", " ")} — need {s.required},{" "}
            {s.available} available in district
          </p>
        ))}

        {(incident.exceedsLocalCapacity || []).length > 0 && (
          <p className="mt-2 text-xs font-semibold text-red-500">
            ⚠ Beyond district capacity — escalate to state
          </p>
        )}
      </div>

      {/* ---------------------------------------------------------------
          ALREADY COMMITTED
      --------------------------------------------------------------- */}
      {(incident.assigned || []).length > 0 && (
        <div>
          <p className={`mb-2 text-xs uppercase tracking-wide ${theme.muted}`}>
            Dispatched
          </p>
          {incident.assigned.map((a) => (
            <div
              key={a.id}
              className={`rounded-xl border px-3 py-2 text-sm ${theme.card}`}
            >
              <span className={theme.heading}>{a.name}</span>
              <span className={`ml-2 text-xs ${theme.muted}`}>
                {a.org} · {a.status}
              </span>
            </div>
          ))}
          <p className="mt-2 text-xs text-emerald-500">
            Everyone who reported this has been messaged with the unit name.
          </p>

          {/* THE QUESTION NOBODY ASKS.
            * A dispatch record is a claim about our own behaviour. Whether
            * anything reached the people standing there is a different fact,
            * and only they can supply it - so we ask them, and their answer
            * overrides ours. */}
          <div className="mt-3 rounded-xl border px-3 py-2.5">
            {incident.assistance === "arrived" ? (
              <p className="text-xs font-semibold text-emerald-500">
                ✔ Arrival confirmed by {incident.confirmedArrived} of{" "}
                {incident.arrivalAnswered} who answered.
              </p>
            ) : incident.assistance === "unreachable" ? (
              <p className="text-xs font-semibold text-red-500">
                ✖ Reporter says nobody has come. This is back on the queue.
              </p>
            ) : (
              <>
                <p className={`text-xs ${theme.text}`}>
                  {incident.arrivalAsked > 0
                    ? `Asked ${incident.arrivalAsked} reporter${
                        incident.arrivalAsked === 1 ? "" : "s"
                      } whether help arrived — no reply yet.`
                    : "Nobody has confirmed help actually arrived."}
                </p>
                <button
                  disabled={busy === "arrival"}
                  onClick={() =>
                    run("arrival", () => checkArrival(incident.id))
                  }
                  className="mt-2 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {busy === "arrival"
                    ? "Asking…"
                    : "Ask reporters: did help reach you?"}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------
          RESULT
      --------------------------------------------------------------- */}
      {message && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500">
          {message.unit
            ? `${message.unit} dispatched. Reporters notified.`
            : `Recorded: ${message.decision || message.confirmation}.`}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-500">
          {error}
        </div>
      )}
    </div>
  );
}
