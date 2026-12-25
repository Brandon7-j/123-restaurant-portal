import { useState } from "react";
import QrBox from "./QrBox";
import { HOTEL_CONFIG } from "../data/hotelData";

export default function StaffDashboard({
  orders,
  requests,
  dndRooms,
  onUpdateOrderStatus,
  onUpdateRequestStatus,
  onClearCompleted,
}) {
  const [pinInput, setPinInput] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [pinErr, setPinErr] = useState("");
  const [qrRoom, setQrRoom] = useState("104");

  function handleUnlock(e) {
    e.preventDefault();
    if (pinInput === HOTEL_CONFIG.staffPin) {
      setUnlocked(true);
      setPinErr("");
    } else {
      setPinErr("Incorrect PIN. Demo staff PIN is 1234.");
    }
  }

  if (!unlocked) {
    return (
      <section className="card pin-card">
        <h2>Reception & Kitchen Staff Portal</h2>
        <p className="muted small">
          Enter staff PIN to manage room orders, housekeeping & printable room QR codes. (Demo PIN: <strong>1234</strong>)
        </p>
        <form onSubmit={handleUnlock} className="inline-copy">
          <input
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Enter Staff PIN"
            maxLength={6}
          />
          <button type="submit" className="btn btn-amber">Unlock</button>
        </form>
        {pinErr && <p className="err-text">{pinErr}</p>}
      </section>
    );
  }

  const totalRevenue = orders.reduce((s, o) => s + o.totalKes, 0);
  const activeDnd = Object.entries(dndRooms).filter(([, v]) => v).map(([r]) => r);
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const roomUrl = `${baseUrl}?room=${encodeURIComponent(qrRoom.trim() || "101")}`;

  return (
    <div className="stack">
      <section className="card">
        <div className="card-head">
          <div>
            <h2>{HOTEL_CONFIG.name} Reception Dashboard</h2>
            <p className="muted small">Live orders, housekeeping requests & Do Not Disturb alerts</p>
          </div>
          <button type="button" className="btn btn-outline" onClick={onClearCompleted}>
            Clear Completed
          </button>
        </div>

        <div className="kpi-grid">
          <div className="kpi-box">
            <span className="muted small">Room Orders</span>
            <strong>{orders.length}</strong>
          </div>
          <div className="kpi-box">
            <span className="muted small">Housekeeping</span>
            <strong>{requests.length}</strong>
          </div>
          <div className="kpi-box">
            <span className="muted small">Room Service Sales</span>
            <strong>KES {totalRevenue.toLocaleString()}</strong>
          </div>
        </div>

        {activeDnd.length > 0 && (
          <div className="tip-box">
            <strong>Do Not Disturb Active:</strong> Rooms {activeDnd.join(", ")}
          </div>
        )}
      </section>

      <section className="card">
        <h3>Kitchen Room-Service Queue</h3>
        {orders.length === 0 ? (
          <p className="muted small">No room service orders yet. Place a test order in the Menu tab.</p>
        ) : (
          <div className="tracker-list">
            {orders.map((o) => (
              <div key={o.id} className="tracker-row staff-row">
                <div>
                  <strong>Room {o.room}</strong> • {o.id} ({o.createdAt})
                  <div>{o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</div>
                  <div className="muted small">
                    KES {o.totalKes.toLocaleString()} • {o.payment}
                    {o.note ? ` • Note: "${o.note}"` : ""}
                  </div>
                </div>
                <div className="btn-group">
                  {["Pending", "Preparing", "Delivered"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`chip ${o.status === st ? "chip-active" : ""}`}
                      onClick={() => onUpdateOrderStatus(o.id, st)}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <h3>Housekeeping Queue</h3>
        {requests.length === 0 ? (
          <p className="muted small">No housekeeping requests yet.</p>
        ) : (
          <div className="tracker-list">
            {requests.map((r) => (
              <div key={r.id} className="tracker-row staff-row">
                <div>
                  <strong>Room {r.room}</strong> • {r.service} ({r.createdAt})
                  {r.details && <div className="muted small">Note: {r.details}</div>}
                </div>
                <div className="btn-group">
                  {["Pending", "In Progress", "Done"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`chip ${r.status === st ? "chip-active" : ""}`}
                      onClick={() => onUpdateRequestStatus(r.id, st)}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card printable-qr-section">
        <div className="card-head no-print">
          <div>
            <h3>Printable Bedside Room QR Tent Card</h3>
            <p className="muted small">Generate & print a room-specific QR code for any guest room</p>
          </div>
          <div className="inline-copy">
            <input
              value={qrRoom}
              onChange={(e) => setQrRoom(e.target.value)}
              placeholder="Room #"
              style={{ width: 90 }}
            />
            <button type="button" className="btn btn-amber" onClick={() => window.print()}>
              Print QR Card
            </button>
          </div>
        </div>

        <div className="tent-card">
          <div className="tent-brand">🍽️ {HOTEL_CONFIG.name.toUpperCase()}</div>
          <div className="tent-room">ROOM {qrRoom || "101"}</div>
          <p className="tent-sub">Scan for Free Wi-Fi, Breakfast, Dining & Housekeeping</p>
          <QrBox value={roomUrl} size={190} />
          <div className="tent-footer">
            Wi-Fi: <strong>{HOTEL_CONFIG.wifiSsid}</strong> • Pass: <strong>{HOTEL_CONFIG.wifiPass}</strong>
          </div>
        </div>
      </section>
    </div>
  );
}
