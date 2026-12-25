import { useState } from "react";
import { HOUSEKEEPING_OPTIONS } from "../data/demoStore";

export default function HousekeepingTab({
  room,
  isDnd,
  onToggleDnd,
  onCreateRequest,
  roomRequests,
}) {
  const [selected, setSelected] = useState(HOUSEKEEPING_OPTIONS[0].id);
  const [details, setDetails] = useState("");
  const [toast, setToast] = useState("");

  function submitRequest(e) {
    e.preventDefault();
    const opt = HOUSEKEEPING_OPTIONS.find((o) => o.id === selected);
    if (!opt) return;

    const req = {
      id: "HK-" + Math.floor(100 + Math.random() * 900),
      room,
      service: opt.label,
      details: details.trim(),
      status: "Pending",
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    onCreateRequest(req);
    setDetails("");
    setToast(`Request sent: ${opt.label} for Room ${room} (ETA: ${opt.eta})`);
    setTimeout(() => setToast(""), 4000);
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-surface p-5 shadow-sm">
        <div>
          <h3 className="text-lg font-bold text-ink">Do Not Disturb — Room {room}</h3>
          <p className="mt-0.5 text-sm text-ink-muted">
            {isDnd
              ? "Active: Staff will not knock until you switch this off."
              : "Off: Housekeeping is free to service your room."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onToggleDnd(room)}
          className={`min-h-[44px] cursor-pointer rounded-xl px-5 text-sm font-bold transition ${
            isDnd
              ? "bg-red-600 text-white shadow-sm"
              : "border border-line bg-surface-soft text-ink hover:opacity-85"
          }`}
        >
          {isDnd ? "DND: ON" : "Turn DND On"}
        </button>
      </section>

      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-bold text-ink">Request Housekeeping</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Tap a service below and reception dispatches staff immediately.
        </p>

        <form onSubmit={submitRequest} className="mt-5 space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {HOUSEKEEPING_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelected(opt.id)}
                className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border p-4 text-center transition ${
                  selected === opt.id
                    ? "border-accent bg-accent/12 shadow-xs"
                    : "border-line bg-surface-soft/60 hover:bg-surface-soft"
                }`}
              >
                <span className="text-2xl">{opt.icon}</span>
                <strong className="text-sm text-ink">{opt.label}</strong>
                <span className="text-xs text-ink-muted">ETA: {opt.eta}</span>
              </button>
            ))}
          </div>

          <label className="block text-xs font-semibold text-ink-muted">
            Extra Note / Wake-Up Time (Optional)
            <input
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="e.g., 2 bath towels, or wake-up call at 6:15 AM"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>

          <button
            type="submit"
            className="min-h-[46px] w-full cursor-pointer rounded-xl bg-accent px-5 text-sm font-bold text-accent-ink shadow-sm transition hover:opacity-90 sm:w-auto"
          >
            Send Request to Reception
          </button>
        </form>

        {toast && (
          <div className="mt-4 rounded-xl bg-mpesa/15 px-4 py-3 text-sm font-semibold text-mpesa">
            ✓ {toast}
          </div>
        )}
      </section>

      {roomRequests.length > 0 && (
        <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm">
          <h3 className="text-lg font-bold text-ink">Housekeeping Status — Room {room}</h3>
          <div className="mt-3 space-y-2.5">
            {roomRequests.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface-soft p-3.5"
              >
                <div>
                  <strong className="text-sm text-ink">{r.service}</strong>
                  {r.details && <span className="text-xs text-ink-muted"> — {r.details}</span>}
                  <div className="text-xs text-ink-muted">
                    {r.id} • {r.createdAt}
                  </div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    r.status === "Done"
                      ? "bg-mpesa/15 text-mpesa"
                      : "bg-accent/15 text-accent"
                  }`}
                >
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}