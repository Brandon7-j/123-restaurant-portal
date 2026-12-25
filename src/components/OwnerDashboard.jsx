import { useState } from "react";
import QrBox from "./QrBox";
import { unlockOrderChime } from "../lib/sound";

export default function OwnerDashboard({
  config,
  menu,
  rooms,
  orders,
  bookings,
  requests,
  dndRooms,
  chimeReady,
  onEnableChime,
  onUpdateConfig,
  onUpdateOrder,
  onUpdateBookingPayment,
  onUpdateRequestStatus,
  onToggleMenuStock,
  onAddMenuItem,
  onUpdateRoomStatus,
  onSimulateOrder,
  onResetDemo,
}) {
  const [pin, setPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [pinErr, setPinErr] = useState("");
  const [qrRoom, setQrRoom] = useState("104");

  // Quick Add Dish form state
  const [dishName, setDishName] = useState("");
  const [dishCat, setDishCat] = useState("Grill & Mains");
  const [dishPrice, setDishPrice] = useState("");

  // Live Pitch Rebrand form state
  const [brandForm, setBrandForm] = useState(config);
  const [brandSaved, setBrandSaved] = useState(false);

  function handleUnlock(e) {
    e.preventDefault();
    if (pin === config.staffPin) {
      setUnlocked(true);
      setPinErr("");
    } else {
      setPinErr(`Incorrect PIN. Demo PIN is ${config.staffPin}.`);
    }
  }

  function handleAddDish(e) {
    e.preventDefault();
    const priceNum = Number(dishPrice);
    if (!dishName.trim() || !priceNum || priceNum <= 0) return;
    onAddMenuItem({
      id: "custom-" + Date.now(),
      category: dishCat,
      name: dishName.trim(),
      desc: "Chef's fresh special added from Owner Dashboard",
      price: priceNum,
      prepMins: 15,
      available: true,
      popular: false,
    });
    setDishName("");
    setDishPrice("");
  }

  function handleSaveBrand(e) {
    e.preventDefault();
    onUpdateConfig(brandForm);
    setBrandSaved(true);
    setTimeout(() => setBrandSaved(false), 2500);
  }

  if (!unlocked) {
    return (
      <section className="card stack">
        <h2>{config.name} — Owner Dashboard (Demo)</h2>
        <p className="muted small">
          Enter Demo PIN <strong>{config.staffPin}</strong> or use Quick Demo Access during a client pitch.
        </p>
        <form onSubmit={handleUnlock} className="inline-copy">
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="Enter PIN (1234)"
            maxLength={6}
          />
          <button type="submit" className="btn btn-amber">Unlock</button>
        </form>
        <button type="button" className="btn btn-outline" onClick={() => setUnlocked(true)}>
          ⚡ Quick Demo Unlock (Skip PIN)
        </button>
        {pinErr && <p className="err-text">{pinErr}</p>}
      </section>
    );
  }

  const paidSales =
    orders.filter((o) => o.paymentStatus === "Paid").reduce((s, o) => s + o.totalKes, 0) +
    bookings.filter((b) => b.paymentStatus === "Paid").reduce((s, b) => s + b.totalKes, 0);

  const activeDnd = Object.entries(dndRooms).filter(([, v]) => v).map(([r]) => r);
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const roomQrUrl = `${baseUrl}?room=${encodeURIComponent(qrRoom.trim() || "101")}`;

  return (
    <div className="stack">
      <section className="card no-print">
        <div className="card-head">
          <div>
            <h2>{config.name} — Owner Dashboard</h2>
            <p className="muted small">Live local demo • Syncs across browser tabs automatically</p>
          </div>
          <div className="btn-group">
            <button
              type="button"
              className={`btn ${chimeReady ? "btn-green" : "btn-amber"}`}
              onClick={() => onEnableChime(unlockOrderChime())}
            >
              {chimeReady ? "🔔 Chime Active" : "🔇 Enable Chime"}
            </button>
            <button type="button" className="btn btn-outline" onClick={onSimulateOrder}>
              + Test Order
            </button>
            <button type="button" className="btn btn-outline" onClick={onResetDemo}>
              ↺ Reset Demo
            </button>
          </div>
        </div>

        <div className="kpi-grid">
          <div className="kpi-box">
            <span className="muted small">Food Orders</span>
            <strong>{orders.length}</strong>
          </div>
          <div className="kpi-box">
            <span className="muted small">Room Bookings</span>
            <strong>{bookings.length}</strong>
          </div>
          <div className="kpi-box">
            <span className="muted small">Confirmed Paid Sales</span>
            <strong>KES {paidSales.toLocaleString()}</strong>
          </div>
        </div>

        {activeDnd.length > 0 && (
          <div className="tip-box">
            <strong>Do Not Disturb Active:</strong> Rooms {activeDnd.join(", ")}
          </div>
        )}
      </section>

      <section className="card no-print">
        <h3>Live Kitchen Orders</h3>
        {orders.length === 0 ? (
          <p className="muted small">No orders yet. Click <strong>+ Test Order</strong> above or order from the Guest Menu tab.</p>
        ) : (
          <div className="tracker-list">
            {orders.map((o) => (
              <div key={o.id} className="tracker-row">
                <div>
                  <strong>{o.id}</strong> • Room {o.room} ({o.customerName} • {o.phone})
                  <div>{o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</div>
                  <div className="muted small">
                    KES {o.totalKes.toLocaleString()} • {o.paymentMethod} ({o.paymentStatus})
                    {o.mpesaCode ? ` • Code: ${o.mpesaCode}` : ""}
                    {o.note ? ` • Note: "${o.note}"` : ""}
                  </div>
                </div>
                <div className="stack" style={{ gap: 6, alignItems: "flex-end" }}>
                  <div className="btn-group">
                    {["Pending", "Preparing", "Delivered"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        className={`chip ${o.orderStatus === st ? "chip-active" : ""}`}
                        onClick={() => onUpdateOrder(o.id, { orderStatus: st })}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className={`btn ${o.paymentStatus === "Paid" ? "btn-green" : "btn-outline"}`}
                    onClick={() =>
                      onUpdateOrder(o.id, {
                        paymentStatus: o.paymentStatus === "Paid" ? "Unpaid" : "Paid",
                      })
                    }
                  >
                    {o.paymentStatus === "Paid" ? "✓ Paid" : "Mark as Paid"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card no-print">
        <h3>Room Bookings</h3>
        {bookings.length === 0 ? (
          <p className="muted small">No bookings yet.</p>
        ) : (
          <div className="tracker-list">
            {bookings.map((b) => (
              <div key={b.id} className="tracker-row">
                <div>
                  <strong>{b.id}</strong> • Room {b.roomNumber} ({b.customerName} • {b.phone})
                  <div className="muted small">
                    {b.checkIn} → {b.checkOut} ({b.nights} nights) • KES {b.totalKes.toLocaleString()}
                    {b.mpesaCode ? ` • Code: ${b.mpesaCode}` : ""}
                  </div>
                </div>
                <div className="btn-group">
                  {["Unpaid", "Paid", "Cancelled"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`chip ${b.paymentStatus === st ? "chip-active" : ""}`}
                      onClick={() => onUpdateBookingPayment(b.id, st)}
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

      <section className="card no-print">
        <h3>Housekeeping Requests</h3>
        {requests.length === 0 ? (
          <p className="muted small">No housekeeping requests yet.</p>
        ) : (
          <div className="tracker-list">
            {requests.map((r) => (
              <div key={r.id} className="tracker-row">
                <div>
                  <strong>Room {r.room}</strong> • {r.service} ({r.createdAt})
                  {r.details && <div className="muted small">{r.details}</div>}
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

      <section className="card no-print stack">
        <h3>Menu Stock & Quick Add Dish</h3>
        <form onSubmit={handleAddDish} className="form-grid" style={{ gridTemplateColumns: "2fr 1.2fr 1fr auto" }}>
          <input value={dishName} onChange={(e) => setDishName(e.target.value)} placeholder="New dish name (e.g., Tilapia Fry)" required />
          <select value={dishCat} onChange={(e) => setDishCat(e.target.value)}>
            <option value="Breakfast">Breakfast</option>
            <option value="Grill & Mains">Grill & Mains</option>
            <option value="Drinks">Drinks</option>
          </select>
          <input type="number" min="50" value={dishPrice} onChange={(e) => setDishPrice(e.target.value)} placeholder="KES" required />
          <button type="submit" className="btn btn-amber">+ Add</button>
        </form>

        <div className="tracker-list">
          {menu.map((item) => (
            <div key={item.id} className="tracker-row">
              <div><strong>{item.name}</strong> • KES {item.price.toLocaleString()}</div>
              <button
                type="button"
                className={`btn ${item.available ? "btn-green" : "btn-red"}`}
                onClick={() => onToggleMenuStock(item.id)}
              >
                {item.available ? "In Stock" : "Out of Stock"}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="card no-print">
        <h3>Room Status Controls</h3>
        <div className="tracker-list">
          {rooms.map((r) => (
            <div key={r.id} className="tracker-row">
              <strong>Room {r.roomNumber} ({r.type})</strong>
              <div className="btn-group">
                {["Available", "Occupied", "Cleaning"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`chip ${r.status === st ? "chip-active" : ""}`}
                    onClick={() => onUpdateRoomStatus(r.id, st)}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card no-print stack">
        <h3>Live Pitch Customizer (Rebrand in 10 Seconds)</h3>
        <p className="muted small">Pitching another local lodge or restaurant? Update their details here to rebrand the portal on the spot.</p>
        <form onSubmit={handleSaveBrand} className="stack">
          <div className="form-grid">
            <label>
              Business Name
              <input value={brandForm.name} onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })} />
            </label>
            <label>
              M-Pesa Till Number
              <input value={brandForm.mpesaTill} onChange={(e) => setBrandForm({ ...brandForm, mpesaTill: e.target.value })} />
            </label>
            <label>
              Guest Wi-Fi Name (SSID)
              <input value={brandForm.wifiSsid} onChange={(e) => setBrandForm({ ...brandForm, wifiSsid: e.target.value })} />
            </label>
            <label>
              Guest Wi-Fi Password
              <input value={brandForm.wifiPass} onChange={(e) => setBrandForm({ ...brandForm, wifiPass: e.target.value })} />
            </label>
          </div>
          <div className="btn-group">
            <button type="submit" className="btn btn-amber">Apply Branding</button>
            {brandSaved && <span className="pill pill-green">Updated!</span>}
          </div>
        </form>
      </section>

      <section className="card printable-qr-section">
        <div className="card-head no-print">
          <div>
            <h3>Printable Bedside Room QR Tent Card</h3>
            <p className="muted small">Generate & print a room-specific QR code for any guest room</p>
          </div>
          <div className="inline-copy">
            <input value={qrRoom} onChange={(e) => setQrRoom(e.target.value)} style={{ width: 90 }} />
            <button type="button" className="btn btn-amber" onClick={() => window.print()}>
              Print QR Card
            </button>
          </div>
        </div>

        <div className="tent-card">
          <div className="tent-brand">🍽️ {config.name.toUpperCase()}</div>
          <div className="tent-room">ROOM {qrRoom || "101"}</div>
          <p className="tent-sub">Scan for Free Wi-Fi, Room Service, Bookings & Housekeeping</p>
          <QrBox value={roomQrUrl} size={190} />
          <div className="tent-footer">
            Wi-Fi: <strong>{config.wifiSsid}</strong> • Pass: <strong>{config.wifiPass}</strong>
          </div>
        </div>
      </section>
    </div>
  );
}
