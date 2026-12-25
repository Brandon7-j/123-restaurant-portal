import { useState } from "react";
import { getNairobiDate, getNairobiTime } from "../lib/dataService";

export default function HousekeepingTab({
  services = [],
  room,
  isDnd,
  onToggleDnd,
  onCreateRequest,
  roomRequests,
}) {
  const availableServices = services.filter((s) => s.available !== false);
  const [selectedId, setSelectedId] = useState(() => availableServices[0]?.id || "");
  const [details, setDetails] = useState("");
  const [toast, setToast] = useState("");

  const activeService =
    availableServices.find((s) => s.id === selectedId) || availableServices[0] || null;

  function submitRequest(e) {
    e.preventDefault();
    if (!activeService) return;

    const req = {
      id: "HK-" + Math.floor(100 + Math.random() * 900),
      room,
      service: activeService.label,
      price: Number(activeService.price || 0),
      paymentStatus: Number(activeService.price || 0) > 0 ? "Unpaid" : "Complimentary",
      details: details.trim(),
      status: "Pending",
      createdDate: getNairobiDate(),
      createdAt: getNairobiTime(),
    };

    onCreateRequest(req);
    setDetails("");
    setToast(`Request sent: ${activeService.label} for Room ${room} (ETA: ${activeService.eta})`);
    setTimeout(() => setToast(""), 4200);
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
        <h2 className="text-xl font-bold text-ink">Guest & Concierge Services</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Select a service below and our team will attend to Room <strong>{room}</strong> promptly.
        </p>

        {availableServices.length === 0 ? (
          <p className="mt-4 text-sm text-ink-muted">
            No services are currently active. Please contact reception via WhatsApp.
          </p>
        ) : (
          <form onSubmit={submitRequest} className="mt-5 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {availableServices.map((opt) => {
                const isSelected = activeService?.id === opt.id;
                const fee = Number(opt.price || 0);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedId(opt.id)}
                    className={`flex cursor-pointer flex-col overflow-hidden rounded-2xl border-2 text-left transition ${
                      isSelected
                        ? "border-accent bg-accent/10 shadow-sm"
                        : "border-line bg-surface-soft/50 hover:bg-surface-soft"
                    }`}
                  >
                    {opt.imageUrl && (
                      <div className="aspect-[16/10] w-full overflow-hidden bg-surface-soft">
                        <img
                          src={opt.imageUrl}
                          alt={opt.label}
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            e.currentTarget.parentElement.style.display = "none";
                          }}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xl">{opt.icon || "🛎️"}</span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              fee > 0
                                ? "bg-accent/15 text-accent"
                                : "bg-mpesa/15 text-mpesa"
                            }`}
                          >
                            {fee > 0 ? `KES ${fee.toLocaleString()}` : "Complimentary"}
                          </span>
                        </div>
                        <strong className="mt-2 block text-sm text-ink">{opt.label}</strong>
                        {opt.desc && (
                          <p className="mt-1 text-xs leading-relaxed text-ink-muted">{opt.desc}</p>
                        )}
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[11px] text-ink-muted">
                        <span>ETA: {opt.eta}</span>
                        <span className="font-bold text-accent">
                          {isSelected ? "✓ Selected" : "Tap to Request"}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <label className="block text-xs font-semibold text-ink-muted">
              Preferred Time / Special Note for {activeService?.label} (Optional)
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
              Request {activeService?.label}
              {Number(activeService?.price || 0) > 0
                ? ` (KES ${Number(activeService.price).toLocaleString()})`
                : ""}
            </button>
          </form>
        )}

        {toast && (
          <div className="mt-4 rounded-xl bg-mpesa/15 px-4 py-3 text-sm font-semibold text-mpesa">
            ✓ {toast}
          </div>
        )}
      </section>

      {roomRequests.length > 0 && (
        <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm">
          <h3 className="text-lg font-bold text-ink">Service Requests — Room {room}</h3>
          <div className="mt-3 space-y-2.5">
            {roomRequests.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface-soft p-3.5"
              >
                <div>
                  <strong className="text-sm text-ink">{r.service}</strong>
                  {Number(r.price || 0) > 0 && (
                    <span className="ml-2 rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-bold text-accent">
                      KES {Number(r.price).toLocaleString()}
                    </span>
                  )}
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