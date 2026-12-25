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
    <div className="stack">
      <section className="card dnd-card">
        <div>
          <h3>Do Not Disturb — Room {room}</h3>
          <p className="muted small">
            {isDnd
              ? "Active: Housekeeping will not knock until you switch this off."
              : "Off: Housekeeping is free to service your room."}
          </p>
        </div>
        <button
          type="button"
          className={`btn ${isDnd ? "btn-red" : "btn-outline"}`}
          onClick={() => onToggleDnd(room)}
        >
          {isDnd ? "DND: ON" : "Turn DND On"}
        </button>
      </section>

      <section className="card">
        <h2>Request Housekeeping</h2>
        <p className="muted small">Tap a service and reception dispatches staff immediately.</p>

        <form onSubmit={submitRequest} className="stack">
          <div className="hk-grid">
            {HOUSEKEEPING_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`hk-tile ${selected === opt.id ? "hk-active" : ""}`}
                onClick={() => setSelected(opt.id)}
              >
                <span className="hk-icon">{opt.icon}</span>
                <strong>{opt.label}</strong>
                <span className="muted small">ETA: {opt.eta}</span>
              </button>
            ))}
          </div>

          <label>
            Extra Note / Wake-Up Time (Optional)
            <input
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="e.g., 2 bath towels, or wake-up call at 6:15 AM"
            />
          </label>

          <button type="submit" className="btn btn-amber">Send Request to Reception</button>
        </form>

        {toast && <div className="alert-success" style={{ marginTop: 12 }}>{toast}</div>}
      </section>

      {roomRequests.length > 0 && (
        <section className="card">
          <h3>Housekeeping Status — Room {room}</h3>
          <div className="tracker-list">
            {roomRequests.map((r) => (
              <div key={r.id} className="tracker-row">
                <div>
                  <strong>{r.service}</strong>
                  {r.details && <span className="muted"> — {r.details}</span>}
                  <div className="muted small">{r.id} • {r.createdAt}</div>
                </div>
                <span className={`pill status-${r.status.toLowerCase().replace(/\s+/g, "-")}`}>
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
