import { useEffect, useState } from "react";
import QrBox from "./QrBox";
import { unlockOrderChime } from "../lib/sound";

// Lightweight inline Lucide-style SVG icons (0 KB extra dependency)
const Icon = {
  Bell: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  ),
  Check: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Plus: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  Qr: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3h-3zM20 14v3M14 20h6" />
    </svg>
  ),
  Printer: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  ),
  Lock: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ),
  Message: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  ),
  Trash: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  ),
};

function formatKeWhatsApp(rawPhone) {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(digits)) return "254" + digits.slice(1);
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  return "";
}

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
  onUpdateMenuPrice,
  onDeleteMenuItem,
  onUpdateRoomStatus,
  onSimulateOrder,
  onResetDemo,
}) {
  const [pin, setPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [pinErr, setPinErr] = useState("");
  const [section, setSection] = useState("queue"); // queue | rooms | menu | qr | brand
  const [queueFilter, setQueueFilter] = useState("active"); // active | all | done
  const [menuSearch, setMenuSearch] = useState("");
  const [qrRoom, setQrRoom] = useState("104");
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [toast, setToast] = useState("");

  // Quick Add Dish form state
  const [dishName, setDishName] = useState("");
  const [dishCat, setDishCat] = useState("Grill & Mains");
  const [dishPrice, setDishPrice] = useState("");

  // Live Pitch Rebrand form state
  const [brandForm, setBrandForm] = useState(config);
  useEffect(() => {
    setBrandForm(config);
  }, [config]);

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  }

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
      desc: "Chef's special added from Owner Dashboard",
      price: priceNum,
      prepMins: 15,
      available: true,
      popular: false,
    });
    notify(`Added "${dishName.trim()}" (KES ${priceNum.toLocaleString()})`);
    setDishName("");
    setDishPrice("");
  }

  function handleSaveBrand(e) {
    e.preventDefault();
    onUpdateConfig(brandForm);
    notify(`Rebranded live to "${brandForm.name}"`);
  }

  function applyThemePreset(themeId) {
    const next = { ...brandForm, theme: themeId };
    setBrandForm(next);
    onUpdateConfig(next);
    notify(
      themeId === "hotel"
        ? "Switched to Hospitality Navy & Gold (60-30-10)"
        : "Switched to Nyama Choma Charcoal & Gold (60-30-10)"
    );
  }

  if (!unlocked) {
    return (
      <section className="card lock-card stack">
        <div className="lock-icon-wrap">
          <Icon.Lock />
        </div>
        <div style={{ textAlign: "center" }}>
          <h2>Owner & Reception Portal</h2>
          <p className="muted small">
            Manage live kitchen orders, M-Pesa verifications, rooms & bedside QR cards for{" "}
            <strong>{config.name}</strong>.
          </p>
        </div>

        <form onSubmit={handleUnlock} className="stack">
          <label>
            Staff PIN (Demo: {config.staffPin})
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Enter 4-digit PIN"
              maxLength={6}
            />
          </label>
          <button type="submit" className="btn btn-primary btn-lg">
            Unlock Owner Dashboard
          </button>
        </form>

        <button
          type="button"
          className="btn btn-outline btn-lg"
          onClick={() => setUnlocked(true)}
        >
          Quick Demo Unlock (Skip PIN for Pitch)
        </button>
        {pinErr && <p className="err-text" style={{ textAlign: "center" }}>{pinErr}</p>}
      </section>
    );
  }

  // Computed metrics (3-second hierarchy)
  const pendingOrders = orders.filter((o) => o.orderStatus !== "Delivered");
  const pendingHk = requests.filter((r) => r.status !== "Done");
  const actionCount = pendingOrders.length + pendingHk.length;

  const unpaidBookings = bookings.filter((b) => b.paymentStatus !== "Paid" && b.paymentStatus !== "Cancelled");
  const paidSales =
    orders.filter((o) => o.paymentStatus === "Paid").reduce((s, o) => s + o.totalKes, 0) +
    bookings.filter((b) => b.paymentStatus === "Paid").reduce((s, b) => s + b.totalKes, 0);

  const unpaidAmount =
    orders.filter((o) => o.paymentStatus !== "Paid").reduce((s, o) => s + o.totalKes, 0) +
    unpaidBookings.reduce((s, b) => s + b.totalKes, 0);

  const availableRooms = rooms.filter((r) => r.status === "Available").length;
  const activeDnd = Object.entries(dndRooms)
    .filter(([, v]) => v)
    .map(([r]) => r);

  const filteredOrders = orders.filter((o) => {
    if (queueFilter === "active") return o.orderStatus !== "Delivered" || o.paymentStatus !== "Paid";
    if (queueFilter === "done") return o.orderStatus === "Delivered" && o.paymentStatus === "Paid";
    return true;
  });

  const filteredHk = requests.filter((r) => {
    if (queueFilter === "active") return r.status !== "Done";
    if (queueFilter === "done") return r.status === "Done";
    return true;
  });

  const filteredMenu = menu.filter(
    (m) =>
      m.name.toLowerCase().includes(menuSearch.trim().toLowerCase()) ||
      m.category.toLowerCase().includes(menuSearch.trim().toLowerCase())
  );

  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const roomQrUrl = `${baseUrl}?room=${encodeURIComponent(qrRoom.trim() || "101")}`;

  function copyQrLink() {
    navigator.clipboard?.writeText(roomQrUrl);
    setCopiedUrl(true);
    notify(`Copied Room ${qrRoom} link`);
    setTimeout(() => setCopiedUrl(false), 2000);
  }

  return (
    <div className="stack owner-wrap">
      {toast && (
        <div className="toast-banner no-print">
          <Icon.Check /> <span>{toast}</span>
        </div>
      )}

      {/* TOP STATUS & QUICK ACTIONS BAR */}
      <section className="card owner-hero no-print">
        <div className="owner-hero-top">
          <div>
            <div className="live-indicator">
              <span className="pulse-dot" />
              <span>Live Reception Sync</span>
            </div>
            <h2>{config.name} Operations</h2>
          </div>
          <div className="btn-group">
            <button
              type="button"
              className={`btn btn-sm ${chimeReady ? "btn-success" : "btn-outline"}`}
              onClick={() => {
                const ok = unlockOrderChime();
                onEnableChime(ok);
                notify("Order chime enabled");
              }}
            >
              <Icon.Bell /> {chimeReady ? "Chime On" : "Enable Chime"}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => {
                onSimulateOrder();
                setSection("queue");
                setQueueFilter("active");
                notify("Incoming test order simulated!");
              }}
            >
              <Icon.Plus /> Test Order
            </button>
          </div>
        </div>

        {/* 3-SECOND KPI HIERARCHY */}
        <div className="kpi-grid-4">
          <div className={`kpi-tile ${actionCount > 0 ? "kpi-urgent" : ""}`}>
            <span className="kpi-label">Action Needed</span>
            <strong className="kpi-value tabular">{actionCount}</strong>
            <span className="kpi-sub">
              {pendingOrders.length} kitchen • {pendingHk.length} service
            </span>
          </div>
          <div className="kpi-tile kpi-paid">
            <span className="kpi-label">Confirmed Paid</span>
            <strong className="kpi-value tabular">KES {paidSales.toLocaleString()}</strong>
            <span className="kpi-sub">Verified receipts</span>
          </div>
          <div className="kpi-tile">
            <span className="kpi-label">Pending Payment</span>
            <strong className="kpi-value tabular">KES {unpaidAmount.toLocaleString()}</strong>
            <span className="kpi-sub">M-Pesa / Room Bill</span>
          </div>
          <div className="kpi-tile">
            <span className="kpi-label">Rooms Ready</span>
            <strong className="kpi-value tabular">
              {availableRooms} / {rooms.length}
            </strong>
            <span className="kpi-sub">Available today</span>
          </div>
        </div>

        {activeDnd.length > 0 && (
          <div className="dnd-alert">
            <strong>Do Not Disturb Active:</strong> Do not knock on Room(s) {activeDnd.join(", ")}
          </div>
        )}
      </section>

      {/* THUMB-FRIENDLY 5-SECTION SUB-NAV */}
      <nav className="subnav no-print" aria-label="Owner Dashboard sections">
        <button
          type="button"
          className={`subnav-btn ${section === "queue" ? "active" : ""}`}
          onClick={() => setSection("queue")}
        >
          Live Queue
          {actionCount > 0 && <span className="nav-badge">{actionCount}</span>}
        </button>
        <button
          type="button"
          className={`subnav-btn ${section === "rooms" ? "active" : ""}`}
          onClick={() => setSection("rooms")}
        >
          Rooms
          {unpaidBookings.length > 0 && <span className="nav-badge">{unpaidBookings.length}</span>}
        </button>
        <button
          type="button"
          className={`subnav-btn ${section === "menu" ? "active" : ""}`}
          onClick={() => setSection("menu")}
        >
          Menu ({menu.filter((m) => m.available).length}/{menu.length})
        </button>
        <button
          type="button"
          className={`subnav-btn ${section === "qr" ? "active" : ""}`}
          onClick={() => setSection("qr")}
        >
          QR Cards
        </button>
        <button
          type="button"
          className={`subnav-btn ${section === "brand" ? "active" : ""}`}
          onClick={() => setSection("brand")}
        >
          Brand & Pitch
        </button>
      </nav>

      {/* ==================== TAB 1: LIVE QUEUE ==================== */}
      {section === "queue" && (
        <div className="stack no-print">
          <div className="filter-bar">
            {[
              { id: "active", label: `Needs Action (${actionCount})` },
              { id: "all", label: `All (${orders.length + requests.length})` },
              { id: "done", label: "Completed" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                className={`chip ${queueFilter === f.id ? "chip-active" : ""}`}
                onClick={() => setQueueFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <section className="card stack">
            <div className="section-head">
              <h3>Kitchen & Room Service Orders</h3>
              <span className="muted small">Tap the primary button to advance status</span>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="empty-state">
                <p>No orders in this view.</p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    onSimulateOrder();
                    notify("Sample order created");
                  }}
                >
                  <Icon.Plus /> Simulate Guest Order
                </button>
              </div>
            ) : (
              <div className="queue-list">
                {filteredOrders.map((o) => {
                  const nextStatus =
                    o.orderStatus === "Pending"
                      ? "Preparing"
                      : o.orderStatus === "Preparing"
                      ? "Delivered"
                      : null;
                  const waPhone = formatKeWhatsApp(o.phone);
                  const waMsg = `Hello ${o.customerName}, your ${config.name} order ${o.id} (Room ${o.room}) is now ${o.orderStatus}.`;

                  return (
                    <article key={o.id} className="ticket-card">
                      <div className="ticket-top">
                        <div className="ticket-id-group">
                          <span className="room-tag">Room {o.room}</span>
                          <strong>{o.id}</strong>
                          <span className="muted small">• {o.createdAt}</span>
                        </div>
                        <span className={`pill status-${o.orderStatus.toLowerCase()}`}>
                          {o.orderStatus}
                        </span>
                      </div>

                      <div className="ticket-body">
                        <div className="ticket-items">
                          {o.items.map((i, idx) => (
                            <div key={idx} className="ticket-item-line">
                              <span>
                                <strong>{i.qty}×</strong> {i.name}
                              </span>
                              <span className="tabular muted small">
                                KES {(i.qty * i.price).toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>
                        {o.note && <div className="ticket-note">Note: “{o.note}”</div>}
                      </div>

                      <div className="ticket-meta">
                        <div>
                          <span className="muted small">{o.customerName}</span>
                          {o.phone && <span className="muted small"> • {o.phone}</span>}
                        </div>
                        <div className="ticket-pay-row">
                          <strong className="tabular">KES {o.totalKes.toLocaleString()}</strong>
                          <span
                            className={`pill status-${o.paymentStatus
                              .toLowerCase()
                              .replace(/\s+/g, "-")}`}
                          >
                            {o.paymentMethod}: {o.paymentStatus}
                          </span>
                          {o.mpesaCode && <span className="mpesa-chip">{o.mpesaCode}</span>}
                        </div>
                      </div>

                      <div className="ticket-actions">
                        {nextStatus ? (
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => {
                              onUpdateOrder(o.id, { orderStatus: nextStatus });
                              notify(`${o.id} marked ${nextStatus}`);
                            }}
                          >
                            {nextStatus === "Preparing" ? "Accept & Prepare →" : "Mark Delivered ✓"}
                          </button>
                        ) : (
                          <span className="done-label">
                            <Icon.Check /> Delivered
                          </span>
                        )}

                        <button
                          type="button"
                          className={`btn ${o.paymentStatus === "Paid" ? "btn-success" : "btn-outline"}`}
                          onClick={() => {
                            const nextPay = o.paymentStatus === "Paid" ? "Unpaid" : "Paid";
                            onUpdateOrder(o.id, { paymentStatus: nextPay });
                            notify(`${o.id} marked ${nextPay}`);
                          }}
                        >
                          {o.paymentStatus === "Paid" ? (
                            <>
                              <Icon.Check /> Paid
                            </>
                          ) : (
                            "Verify Paid"
                          )}
                        </button>

                        {waPhone && (
                          <a
                            className="btn btn-wa"
                            href={`https://wa.me/${waPhone}?text=${encodeURIComponent(waMsg)}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <Icon.Message /> WhatsApp
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="card stack">
            <div className="section-head">
              <h3>Housekeeping & Guest Requests</h3>
              <span className="muted small">{pendingHk.length} open</span>
            </div>

            {filteredHk.length === 0 ? (
              <p className="muted small">No housekeeping requests in this view.</p>
            ) : (
              <div className="queue-list">
                {filteredHk.map((r) => {
                  const nextHk =
                    r.status === "Pending"
                      ? "In Progress"
                      : r.status === "In Progress"
                      ? "Done"
                      : null;
                  return (
                    <article key={r.id} className="ticket-card">
                      <div className="ticket-top">
                        <div className="ticket-id-group">
                          <span className="room-tag">Room {r.room}</span>
                          <strong>{r.service}</strong>
                          <span className="muted small">• {r.createdAt}</span>
                        </div>
                        <span className={`pill status-${r.status.toLowerCase().replace(/\s+/g, "-")}`}>
                          {r.status}
                        </span>
                      </div>
                      {r.details && <div className="ticket-note">{r.details}</div>}
                      <div className="ticket-actions">
                        {nextHk ? (
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => {
                              onUpdateRequestStatus(r.id, nextHk);
                              notify(`Room ${r.room}: ${nextHk}`);
                            }}
                          >
                            {nextHk === "In Progress" ? "Dispatch Staff →" : "Mark Done ✓"}
                          </button>
                        ) : (
                          <span className="done-label">
                            <Icon.Check /> Completed
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== TAB 2: ROOMS & BOOKINGS ==================== */}
      {section === "rooms" && (
        <div className="stack no-print">
          <section className="card stack">
            <div className="section-head">
              <h3>Live Room Status Board</h3>
              <span className="muted small">Tap a status to update guest availability instantly</span>
            </div>

            <div className="room-board">
              {rooms.map((r) => (
                <div key={r.id} className={`room-tile room-tile-${r.status.toLowerCase()}`}>
                  <div className="room-tile-head">
                    <strong>Room {r.roomNumber}</strong>
                    <span className={`pill status-${r.status === "Available" ? "paid" : r.status === "Occupied" ? "preparing" : "pending"}`}>
                      {r.status}
                    </span>
                  </div>
                  <div className="muted small">
                    {r.type} • <strong className="tabular">KES {r.pricePerNight.toLocaleString()}</strong>/night
                  </div>
                  <div className="room-tile-btns">
                    {["Available", "Occupied", "Cleaning"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        className={`mini-pill-btn ${r.status === st ? "active" : ""}`}
                        onClick={() => {
                          onUpdateRoomStatus(r.id, st);
                          notify(`Room ${r.roomNumber} set to ${st}`);
                        }}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="card stack">
            <div className="section-head">
              <h3>Room Reservations ({bookings.length})</h3>
            </div>
            {bookings.length === 0 ? (
              <p className="muted small">
                No reservations yet. Switch to Guest View → Rooms to test a booking with date-overlap checks.
              </p>
            ) : (
              <div className="queue-list">
                {bookings.map((b) => {
                  const waPhone = formatKeWhatsApp(b.phone);
                  const waMsg = `Hello ${b.customerName}, your booking ${b.id} for Room ${b.roomNumber} (${b.checkIn} to ${b.checkOut}) at ${config.name} is confirmed!`;
                  return (
                    <article key={b.id} className="ticket-card">
                      <div className="ticket-top">
                        <div className="ticket-id-group">
                          <span className="room-tag">Room {b.roomNumber}</span>
                          <strong>{b.id}</strong>
                        </div>
                        <span className={`pill status-${b.paymentStatus.toLowerCase().replace(/\s+/g, "-")}`}>
                          {b.paymentStatus}
                        </span>
                      </div>
                      <div className="ticket-meta">
                        <div>
                          <strong>{b.customerName}</strong> ({b.phone})
                          <div className="muted small">
                            {b.checkIn} → {b.checkOut} ({b.nights} night{b.nights > 1 ? "s" : ""})
                          </div>
                        </div>
                        <div className="ticket-pay-row">
                          <strong className="tabular">KES {b.totalKes.toLocaleString()}</strong>
                          {b.mpesaCode && <span className="mpesa-chip">{b.mpesaCode}</span>}
                        </div>
                      </div>
                      <div className="ticket-actions">
                        <button
                          type="button"
                          className={`btn ${b.paymentStatus === "Paid" ? "btn-success" : "btn-primary"}`}
                          onClick={() => {
                            const next = b.paymentStatus === "Paid" ? "Unpaid" : "Paid";
                            onUpdateBookingPayment(b.id, next);
                            notify(`Booking ${b.id} marked ${next}`);
                          }}
                        >
                          {b.paymentStatus === "Paid" ? "✓ Deposit Paid" : "Mark Paid"}
                        </button>
                        {b.paymentStatus !== "Cancelled" && (
                          <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => {
                              onUpdateBookingPayment(b.id, "Cancelled");
                              notify(`Booking ${b.id} cancelled (dates freed)`);
                            }}
                          >
                            Cancel
                          </button>
                        )}
                        {waPhone && (
                          <a
                            className="btn btn-wa"
                            href={`https://wa.me/${waPhone}?text=${encodeURIComponent(waMsg)}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <Icon.Message /> Confirm
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== TAB 3: MENU & STOCK ==================== */}
      {section === "menu" && (
        <div className="stack no-print">
          <section className="card stack">
            <h3>Add Daily Special / Menu Item</h3>
            <form onSubmit={handleAddDish} className="add-dish-form">
              <input
                value={dishName}
                onChange={(e) => setDishName(e.target.value)}
                placeholder="Dish name (e.g., Whole Tilapia Wet Fry)"
                required
              />
              <select value={dishCat} onChange={(e) => setDishCat(e.target.value)}>
                <option value="Breakfast">Breakfast</option>
                <option value="Grill & Mains">Grill & Mains</option>
                <option value="Drinks">Drinks</option>
              </select>
              <input
                type="number"
                inputMode="numeric"
                min="50"
                value={dishPrice}
                onChange={(e) => setDishPrice(e.target.value)}
                placeholder="Price (KES)"
                required
              />
              <button type="submit" className="btn btn-primary">
                <Icon.Plus /> Add Dish
              </button>
            </form>
          </section>

          <section className="card stack">
            <div className="section-head">
              <h3>Menu Stock & Live Prices</h3>
              <input
                type="search"
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Search dishes..."
                style={{ maxWidth: 220 }}
              />
            </div>

            <div className="queue-list">
              {filteredMenu.map((item) => (
                <div key={item.id} className={`stock-row ${!item.available ? "stock-out" : ""}`}>
                  <div className="stock-info">
                    <strong>{item.name}</strong>
                    <span className="muted small">{item.category}</span>
                  </div>

                  <div className="stock-controls">
                    <div className="price-stepper">
                      <button
                        type="button"
                        className="step-btn"
                        aria-label="Decrease price by 50"
                        onClick={() => onUpdateMenuPrice(item.id, Math.max(50, item.price - 50))}
                      >
                        −
                      </button>
                      <span className="tabular price-val">KES {item.price.toLocaleString()}</span>
                      <button
                        type="button"
                        className="step-btn"
                        aria-label="Increase price by 50"
                        onClick={() => onUpdateMenuPrice(item.id, item.price + 50)}
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.available}
                      className={`toggle-pill ${item.available ? "on" : "off"}`}
                      onClick={() => {
                        onToggleMenuStock(item.id);
                        notify(`${item.name}: ${item.available ? "Sold Out" : "Back in Stock"}`);
                      }}
                    >
                      <span className="toggle-knob" />
                      <span>{item.available ? "In Stock" : "Sold Out"}</span>
                    </button>

                    <button
                      type="button"
                      className="icon-danger-btn"
                      title="Delete item"
                      onClick={() => {
                        onDeleteMenuItem(item.id);
                        notify(`Removed "${item.name}"`);
                      }}
                    >
                      <Icon.Trash />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 4: PRINTABLE QR CARDS ==================== */}
      {section === "qr" && (
        <section className="card printable-qr-section stack">
          <div className="no-print stack">
            <div className="section-head">
              <div>
                <h3>Bedside Room QR Tent Cards</h3>
                <p className="muted small">
                  Pick any room or table number to generate a ready-to-print laminated card.
                </p>
              </div>
              <button type="button" className="btn btn-primary" onClick={() => window.print()}>
                <Icon.Printer /> Print Card
              </button>
            </div>

            <div className="chip-row" style={{ marginBottom: 0 }}>
              {rooms.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={`chip ${qrRoom === r.roomNumber ? "chip-active" : ""}`}
                  onClick={() => setQrRoom(r.roomNumber)}
                >
                  Room {r.roomNumber}
                </button>
              ))}
            </div>

            <div className="qr-url-row">
              <input
                value={qrRoom}
                onChange={(e) => setQrRoom(e.target.value)}
                placeholder="Custom Room / Table #"
                style={{ maxWidth: 160 }}
              />
              <button type="button" className="btn btn-outline" onClick={copyQrLink}>
                <Icon.Qr /> {copiedUrl ? "Link Copied!" : "Copy Room Link"}
              </button>
            </div>
          </div>

          <div className="tent-card">
            <div className="tent-brand">{config.name.toUpperCase()}</div>
            <div className="tent-room">ROOM {qrRoom || "101"}</div>
            <p className="tent-sub">Scan with your phone camera for Free Wi-Fi, Menu & Housekeeping</p>
            <QrBox value={roomQrUrl} size={195} />
            <div className="tent-footer">
              Wi-Fi: <strong>{config.wifiSsid}</strong> • Pass: <strong>{config.wifiPass}</strong>
            </div>
            <div className="tent-till">M-Pesa Buy Goods Till: {config.mpesaTill}</div>
          </div>
        </section>
      )}

      {/* ==================== TAB 5: BRAND & LIVE PITCH ==================== */}
      {section === "brand" && (
        <div className="stack no-print">
          <section className="card stack">
            <div>
              <h3>60-30-10 Niche Color Palette</h3>
              <p className="muted small">
                Switch the entire Guest + Owner portal live during a client meeting to match their business niche.
              </p>
            </div>

            <div className="theme-grid">
              <button
                type="button"
                className={`theme-card ${(config.theme || "hotel") === "hotel" ? "selected" : ""}`}
                onClick={() => applyThemePreset("hotel")}
              >
                <div className="swatches">
                  <span style={{ background: "#F8FAFC", border: "1px solid #cbd5e1" }} />
                  <span style={{ background: "#1E3A8A" }} />
                  <span style={{ background: "#D97706" }} />
                </div>
                <strong>Hotels & Guest Houses</strong>
                <span className="muted small">Crisp White • Deep Navy • Warm Gold</span>
              </button>

              <button
                type="button"
                className={`theme-card ${config.theme === "lounge" ? "selected" : ""}`}
                onClick={() => applyThemePreset("lounge")}
              >
                <div className="swatches">
                  <span style={{ background: "#141413" }} />
                  <span style={{ background: "#D9381E" }} />
                  <span style={{ background: "#F59E0B" }} />
                </div>
                <strong>Restaurants & Choma Lounges</strong>
                <span className="muted small">Warm Charcoal • Terracotta • Gold</span>
              </button>
            </div>
          </section>

          <section className="card stack">
            <div>
              <h3>10-Second Live Client Rebrand</h3>
              <p className="muted small">
                Type a prospect's business name and Till number to let them experience their own portal instantly.
              </p>
            </div>

            <form onSubmit={handleSaveBrand} className="stack">
              <div className="form-grid">
                <label>
                  Business Name
                  <input
                    value={brandForm.name}
                    onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Tagline
                  <input
                    value={brandForm.tagline}
                    onChange={(e) => setBrandForm({ ...brandForm, tagline: e.target.value })}
                  />
                </label>
                <label>
                  M-Pesa Till Number
                  <input
                    value={brandForm.mpesaTill}
                    onChange={(e) => setBrandForm({ ...brandForm, mpesaTill: e.target.value })}
                  />
                </label>
                <label>
                  WhatsApp Reception (2547...)
                  <input
                    value={brandForm.whatsappPhone}
                    onChange={(e) => setBrandForm({ ...brandForm, whatsappPhone: e.target.value })}
                  />
                </label>
                <label>
                  Guest Wi-Fi Name (SSID)
                  <input
                    value={brandForm.wifiSsid}
                    onChange={(e) => setBrandForm({ ...brandForm, wifiSsid: e.target.value })}
                  />
                </label>
                <label>
                  Guest Wi-Fi Password
                  <input
                    value={brandForm.wifiPass}
                    onChange={(e) => setBrandForm({ ...brandForm, wifiPass: e.target.value })}
                  />
                </label>
              </div>
              <button type="submit" className="btn btn-primary btn-lg">
                Apply Live Rebrand
              </button>
            </form>
          </section>

          <section className="card danger-zone">
            <div>
              <h3>Reset Demo Workspace</h3>
              <p className="muted small">
                Clears test orders, bookings, and custom edits back to the clean 123 Restaurant defaults before your next pitch.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-red"
              onClick={() => {
                onResetDemo();
                notify("Demo data reset to defaults");
              }}
            >
              Reset Demo Data
            </button>
          </section>
        </div>
      )}
    </div>
  );
}