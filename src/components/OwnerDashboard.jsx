import { useEffect, useState } from "react";
import QrBox from "./QrBox";
import { RESTAURANT_THEMES } from "../data/demoStore";
import { unlockOrderChime } from "../lib/sound";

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
  const [queueFilter, setQueueFilter] = useState("active");
  const [menuSearch, setMenuSearch] = useState("");
  const [qrRoom, setQrRoom] = useState("104");
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [toast, setToast] = useState("");

  const [dishName, setDishName] = useState("");
  const [dishCat, setDishCat] = useState("Grill & Mains");
  const [dishPrice, setDishPrice] = useState("");

  const [brandForm, setBrandForm] = useState(config);
  useEffect(() => setBrandForm(config), [config]);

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

  function applyTheme(themeObj) {
    const next = { ...brandForm, theme: themeObj.id };
    setBrandForm(next);
    onUpdateConfig(next);
    notify(`Switched palette to #${themeObj.num} ${themeObj.name}`);
  }

  function handleSaveBrand(e) {
    e.preventDefault();
    onUpdateConfig(brandForm);
    notify(`Rebranded live to "${brandForm.name}"`);
  }

  if (!unlocked) {
    return (
      <section className="mx-auto my-8 max-w-md space-y-5 rounded-3xl border border-line bg-surface p-6 shadow-md sm:p-8">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand text-brand-ink">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>
        <div className="text-center">
          <h2 className="text-xl font-bold text-ink">Owner & Reception Portal</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Manage live kitchen orders, M-Pesa checks, rooms & all 10 pitch themes for{" "}
            <strong>{config.name}</strong>.
          </p>
        </div>

        <form onSubmit={handleUnlock} className="space-y-3">
          <label className="block text-xs font-semibold text-ink-muted">
            Staff PIN (Demo: {config.staffPin})
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Enter 4-digit PIN"
              maxLength={6}
              className="mt-1 min-h-[46px] w-full rounded-xl border border-line bg-surface-soft px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>
          <button
            type="submit"
            className="min-h-[48px] w-full cursor-pointer rounded-xl bg-accent font-bold text-accent-ink shadow-sm transition hover:opacity-90"
          >
            Unlock Owner Dashboard
          </button>
        </form>

        <button
          type="button"
          onClick={() => setUnlocked(true)}
          className="min-h-[46px] w-full cursor-pointer rounded-xl border border-line bg-surface-soft text-sm font-semibold text-ink transition hover:opacity-85"
        >
          Quick Demo Unlock (Skip PIN for Pitch)
        </button>
        {pinErr && <p className="text-center text-xs font-semibold text-red-600">{pinErr}</p>}
      </section>
    );
  }

  const pendingOrders = orders.filter((o) => o.orderStatus !== "Delivered");
  const pendingHk = requests.filter((r) => r.status !== "Done");
  const actionCount = pendingOrders.length + pendingHk.length;
  const unpaidBookings = bookings.filter(
    (b) => b.paymentStatus !== "Paid" && b.paymentStatus !== "Cancelled"
  );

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

  return (
    <div className="space-y-6">
      {toast && (
        <div className="no-print sticky top-3 z-30 flex items-center gap-2 rounded-2xl bg-mpesa px-4 py-3 text-sm font-bold text-white shadow-lg">
          <span>✓</span> <span>{toast}</span>
        </div>
      )}

      {/* TOP OPERATIONS HERO + 4-KPI BAR */}
      <section className="no-print space-y-5 rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-mpesa">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-mpesa" />
              Live Reception Sync
            </div>
            <h2 className="mt-1 text-xl font-bold text-ink sm:text-2xl">
              {config.name} Operations
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                onEnableChime(unlockOrderChime());
                notify("Order chime enabled");
              }}
              className={`min-h-[40px] cursor-pointer rounded-xl px-4 text-xs font-bold transition ${
                chimeReady
                  ? "bg-mpesa text-white"
                  : "border border-line bg-surface-soft text-ink hover:opacity-85"
              }`}
            >
              {chimeReady ? "🔔 Chime On" : "🔇 Enable Chime"}
            </button>
            <button
              type="button"
              onClick={() => {
                onSimulateOrder();
                setSection("queue");
                setQueueFilter("active");
                notify("Incoming test order simulated!");
              }}
              className="min-h-[40px] cursor-pointer rounded-xl bg-accent px-4 text-xs font-bold text-accent-ink shadow-xs transition hover:opacity-90"
            >
              + Simulate Order
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div
            className={`rounded-2xl border p-4 ${
              actionCount > 0
                ? "border-accent bg-accent/10"
                : "border-line bg-surface-soft"
            }`}
          >
            <div className="text-xs font-semibold text-ink-muted">Action Needed</div>
            <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-ink">
              {actionCount}
            </div>
            <div className="text-[11px] text-ink-muted">
              {pendingOrders.length} kitchen • {pendingHk.length} service
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-surface-soft p-4">
            <div className="text-xs font-semibold text-ink-muted">Confirmed Paid</div>
            <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-mpesa">
              KES {paidSales.toLocaleString()}
            </div>
            <div className="text-[11px] text-ink-muted">Verified M-Pesa / Cash</div>
          </div>

          <div className="rounded-2xl border border-line bg-surface-soft p-4">
            <div className="text-xs font-semibold text-ink-muted">Pending Payment</div>
            <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-ink">
              KES {unpaidAmount.toLocaleString()}
            </div>
            <div className="text-[11px] text-ink-muted">Awaiting confirmation</div>
          </div>

          <div className="rounded-2xl border border-line bg-surface-soft p-4">
            <div className="text-xs font-semibold text-ink-muted">Rooms Ready</div>
            <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-ink">
              {availableRooms} / {rooms.length}
            </div>
            <div className="text-[11px] text-ink-muted">Available tonight</div>
          </div>
        </div>

        {activeDnd.length > 0 && (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-600">
            <strong>Do Not Disturb Active:</strong> Do not knock on Room(s) {activeDnd.join(", ")}
          </div>
        )}
      </section>

      {/* 5-TAB OWNER NAVIGATION */}
      <nav className="no-print no-scrollbar flex gap-2 overflow-x-auto rounded-2xl border border-line bg-surface p-1.5 shadow-xs">
        {[
          { id: "queue", label: "Live Queue", badge: actionCount },
          { id: "rooms", label: "Rooms & Bookings", badge: unpaidBookings.length },
          { id: "menu", label: `Menu (${menu.filter((m) => m.available).length}/${menu.length})`, badge: 0 },
          { id: "qr", label: "QR Tent Cards", badge: 0 },
          { id: "brand", label: "10 Themes & Pitch", badge: 0 },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSection(t.id)}
            className={`flex min-h-[44px] flex-1 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition ${
              section === t.id
                ? "bg-brand text-brand-ink shadow-xs"
                : "text-ink-muted hover:bg-surface-soft hover:text-ink"
            }`}
          >
            <span>{t.label}</span>
            {t.badge > 0 && (
              <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-extrabold text-accent-ink">
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* ==================== TAB 1: LIVE QUEUE ==================== */}
      {section === "queue" && (
        <div className="no-print space-y-5">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "active", label: `Needs Action (${actionCount})` },
              { id: "all", label: `All (${orders.length + requests.length})` },
              { id: "done", label: "Completed" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setQueueFilter(f.id)}
                className={`min-h-[38px] cursor-pointer rounded-full px-4 text-xs font-bold transition ${
                  queueFilter === f.id
                    ? "bg-brand text-brand-ink"
                    : "border border-line bg-surface text-ink-muted"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <h3 className="text-lg font-bold text-ink">Kitchen & Room-Service Orders</h3>
            {filteredOrders.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-line bg-surface-soft/50 py-10 text-center">
                <p className="text-sm text-ink-muted">No orders in this filter.</p>
                <button
                  type="button"
                  onClick={() => {
                    onSimulateOrder();
                    notify("Sample order created");
                  }}
                  className="mt-3 min-h-[40px] cursor-pointer rounded-xl bg-accent px-4 text-xs font-bold text-accent-ink"
                >
                  + Simulate Guest Order
                </button>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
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
                    <article
                      key={o.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-surface-soft/60 p-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="rounded-lg bg-brand px-2.5 py-1 text-xs font-bold text-brand-ink">
                              Room {o.room}
                            </span>
                            <strong className="text-sm text-ink">{o.id}</strong>
                            <span className="text-xs text-ink-muted">• {o.createdAt}</span>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              o.orderStatus === "Delivered"
                                ? "bg-mpesa/15 text-mpesa"
                                : "bg-accent/15 text-accent"
                            }`}
                          >
                            {o.orderStatus}
                          </span>
                        </div>

                        <div className="space-y-1 rounded-xl border border-line bg-surface p-3 text-sm">
                          {o.items.map((i, idx) => (
                            <div key={idx} className="flex justify-between gap-2">
                              <span className="text-ink">
                                <strong>{i.qty}×</strong> {i.name}
                              </span>
                              <span className="tabular-nums text-xs text-ink-muted">
                                KES {(i.qty * i.price).toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>

                        {o.note && (
                          <div className="rounded-xl bg-accent/10 px-3 py-2 text-xs font-medium text-accent">
                            Note: “{o.note}”
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-ink-muted">
                            {o.customerName} {o.phone ? `• ${o.phone}` : ""}
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="text-sm tabular-nums text-ink">
                              KES {o.totalKes.toLocaleString()}
                            </strong>
                            <span className="rounded-full bg-surface px-2.5 py-0.5 font-semibold text-ink-muted">
                              {o.paymentMethod}: {o.paymentStatus}
                            </span>
                            {o.mpesaCode && (
                              <span className="rounded-md border border-dashed border-mpesa px-2 py-0.5 font-mono font-bold text-mpesa">
                                {o.mpesaCode}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                        {nextStatus ? (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateOrder(o.id, { orderStatus: nextStatus });
                              notify(`${o.id} marked ${nextStatus}`);
                            }}
                            className="min-h-[40px] flex-1 cursor-pointer rounded-xl bg-accent px-3 text-xs font-bold text-accent-ink transition hover:opacity-90"
                          >
                            {nextStatus === "Preparing" ? "Accept & Prepare →" : "Mark Delivered ✓"}
                          </button>
                        ) : (
                          <span className="px-2 text-xs font-bold text-mpesa">✓ Delivered</span>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            const nextPay = o.paymentStatus === "Paid" ? "Unpaid" : "Paid";
                            onUpdateOrder(o.id, { paymentStatus: nextPay });
                            notify(`${o.id} marked ${nextPay}`);
                          }}
                          className={`min-h-[40px] cursor-pointer rounded-xl px-3 text-xs font-bold transition ${
                            o.paymentStatus === "Paid"
                              ? "bg-mpesa text-white"
                              : "border border-line bg-surface text-ink"
                          }`}
                        >
                          {o.paymentStatus === "Paid" ? "✓ Paid" : "Verify Paid"}
                        </button>

                        {waPhone && (
                          <a
                            href={`https://wa.me/${waPhone}?text=${encodeURIComponent(waMsg)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-[40px] items-center rounded-xl bg-mpesa px-3 text-xs font-bold text-white no-underline hover:opacity-90"
                          >
                            WhatsApp
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <h3 className="text-lg font-bold text-ink">Housekeeping & Guest Requests</h3>
            {filteredHk.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">No housekeeping requests in this view.</p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                {filteredHk.map((r) => {
                  const nextHk =
                    r.status === "Pending"
                      ? "In Progress"
                      : r.status === "In Progress"
                      ? "Done"
                      : null;
                  return (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-soft/60 p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-brand px-2 py-0.5 text-xs font-bold text-brand-ink">
                            Room {r.room}
                          </span>
                          <strong className="text-sm text-ink">{r.service}</strong>
                        </div>
                        {r.details && <div className="mt-1 text-xs text-ink-muted">{r.details}</div>}
                      </div>
                      {nextHk ? (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateRequestStatus(r.id, nextHk);
                            notify(`Room ${r.room}: ${nextHk}`);
                          }}
                          className="min-h-[38px] cursor-pointer rounded-xl bg-accent px-3.5 text-xs font-bold text-accent-ink"
                        >
                          {nextHk === "In Progress" ? "Dispatch →" : "Mark Done ✓"}
                        </button>
                      ) : (
                        <span className="text-xs font-bold text-mpesa">✓ Done</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== TAB 2: ROOMS & BOOKINGS ==================== */}
      {section === "rooms" && (
        <div className="no-print space-y-6">
          <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <h3 className="text-lg font-bold text-ink">Live Room Status Board</h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rooms.map((r) => (
                <div
                  key={r.id}
                  className="space-y-3 rounded-2xl border border-line bg-surface-soft/60 p-4"
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-base text-ink">Room {r.roomNumber}</strong>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        r.status === "Available"
                          ? "bg-mpesa/15 text-mpesa"
                          : "bg-accent/15 text-accent"
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <div className="text-xs text-ink-muted">
                    {r.type} • <strong className="tabular-nums text-ink">KES {r.pricePerNight.toLocaleString()}</strong>/night
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {["Available", "Occupied", "Cleaning"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          onUpdateRoomStatus(r.id, st);
                          notify(`Room ${r.roomNumber} → ${st}`);
                        }}
                        className={`min-h-[34px] cursor-pointer rounded-lg text-[11px] font-bold transition ${
                          r.status === st
                            ? "bg-brand text-brand-ink"
                            : "border border-line bg-surface text-ink-muted"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <h3 className="text-lg font-bold text-ink">Room Reservations ({bookings.length})</h3>
            {bookings.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">
                No reservations yet. Test booking dates inside Guest View → Rooms.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {bookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-soft/60 p-4"
                  >
                    <div>
                      <div className="text-sm font-bold text-ink">
                        {b.id} • Room {b.roomNumber} ({b.customerName} • {b.phone})
                      </div>
                      <div className="text-xs text-ink-muted tabular-nums">
                        {b.checkIn} → {b.checkOut} ({b.nights} night(s)) • KES {b.totalKes.toLocaleString()}
                        {b.mpesaCode ? ` • Code: ${b.mpesaCode}` : ""}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const next = b.paymentStatus === "Paid" ? "Unpaid" : "Paid";
                          onUpdateBookingPayment(b.id, next);
                          notify(`Booking ${b.id} marked ${next}`);
                        }}
                        className={`min-h-[38px] cursor-pointer rounded-xl px-3.5 text-xs font-bold ${
                          b.paymentStatus === "Paid"
                            ? "bg-mpesa text-white"
                            : "bg-accent text-accent-ink"
                        }`}
                      >
                        {b.paymentStatus === "Paid" ? "✓ Paid" : "Mark Paid"}
                      </button>
                      {b.paymentStatus !== "Cancelled" && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateBookingPayment(b.id, "Cancelled");
                            notify(`Booking ${b.id} cancelled`);
                          }}
                          className="min-h-[38px] cursor-pointer rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== TAB 3: MENU & STOCK ==================== */}
      {section === "menu" && (
        <div className="no-print space-y-6">
          <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <h3 className="text-lg font-bold text-ink">Add Daily Special / Menu Item</h3>
            <form
              onSubmit={handleAddDish}
              className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12"
            >
              <input
                value={dishName}
                onChange={(e) => setDishName(e.target.value)}
                placeholder="Dish name (e.g., Whole Tilapia Wet Fry)"
                required
                className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-5"
              />
              <select
                value={dishCat}
                onChange={(e) => setDishCat(e.target.value)}
                className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-3"
              >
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
                className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-2"
              />
              <button
                type="submit"
                className="min-h-[44px] cursor-pointer rounded-xl bg-accent px-4 text-sm font-bold text-accent-ink sm:col-span-2"
              >
                + Add Dish
              </button>
            </form>
          </section>

          <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-ink">Menu Stock & Live Prices</h3>
              <input
                type="search"
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Search dishes..."
                className="min-h-[40px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:w-64"
              />
            </div>

            <div className="mt-4 space-y-2.5">
              {filteredMenu.map((item) => (
                <div
                  key={item.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-soft/60 p-3.5 ${
                    !item.available ? "opacity-60" : ""
                  }`}
                >
                  <div>
                    <div className="text-sm font-bold text-ink">{item.name}</div>
                    <div className="text-xs text-ink-muted">{item.category}</div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface p-1">
                      <button
                        type="button"
                        onClick={() => onUpdateMenuPrice(item.id, Math.max(50, item.price - 50))}
                        className="h-8 w-8 cursor-pointer rounded-lg bg-surface-soft font-bold text-ink"
                      >
                        −
                      </button>
                      <span className="min-w-[82px] text-center text-xs font-bold tabular-nums text-ink">
                        KES {item.price.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateMenuPrice(item.id, item.price + 50)}
                        className="h-8 w-8 cursor-pointer rounded-lg bg-surface-soft font-bold text-ink"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onToggleMenuStock(item.id);
                        notify(`${item.name}: ${item.available ? "Sold Out" : "In Stock"}`);
                      }}
                      className={`min-h-[38px] cursor-pointer rounded-full px-3.5 text-xs font-bold ${
                        item.available
                          ? "bg-mpesa/15 text-mpesa"
                          : "bg-red-500/15 text-red-600"
                      }`}
                    >
                      {item.available ? "● In Stock" : "○ Sold Out"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onDeleteMenuItem(item.id);
                        notify(`Removed "${item.name}"`);
                      }}
                      className="min-h-[38px] cursor-pointer rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-red-600"
                    >
                      Remove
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
        <section className="printable-qr-section space-y-6 rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-8">
          <div className="no-print space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-ink">Bedside Room QR Tent Cards</h3>
                <p className="text-sm text-ink-muted">
                  Select a room or enter any table number to print a laminated tent card.
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[42px] cursor-pointer rounded-xl bg-accent px-5 text-sm font-bold text-accent-ink shadow-xs"
              >
                Print QR Card
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {rooms.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setQrRoom(r.roomNumber)}
                  className={`min-h-[36px] cursor-pointer rounded-full px-3.5 text-xs font-bold ${
                    qrRoom === r.roomNumber
                      ? "bg-brand text-brand-ink"
                      : "border border-line bg-surface-soft text-ink"
                  }`}
                >
                  Room {r.roomNumber}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2.5">
              <input
                value={qrRoom}
                onChange={(e) => setQrRoom(e.target.value)}
                placeholder="Custom Room / Table #"
                className="min-h-[42px] w-44 rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(roomQrUrl);
                  setCopiedUrl(true);
                  notify(`Copied Room ${qrRoom} link`);
                  setTimeout(() => setCopiedUrl(false), 2000);
                }}
                className="min-h-[42px] cursor-pointer rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink"
              >
                {copiedUrl ? "✓ Link Copied!" : "Copy Room Link"}
              </button>
            </div>
          </div>

          <div className="mx-auto max-w-sm rounded-3xl border-4 border-brand bg-white p-7 text-center text-stone-900 shadow-lg">
            <div className="font-display text-sm font-extrabold tracking-widest text-accent">
              {config.name.toUpperCase()}
            </div>
            <div className="mt-1 font-display text-3xl font-extrabold text-stone-900">
              ROOM {qrRoom || "101"}
            </div>
            <p className="mt-1 mb-4 text-xs text-stone-600">
              Scan with your phone camera for Free Wi-Fi, Menu & Room Service
            </p>
            <QrBox value={roomQrUrl} size={195} />
            <div className="mt-4 text-xs text-stone-700">
              Wi-Fi: <strong>{config.wifiSsid}</strong> • Pass: <strong>{config.wifiPass}</strong>
            </div>
            <div className="mt-2 inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
              M-Pesa Buy Goods Till: {config.mpesaTill}
            </div>
          </div>
        </section>
      )}

      {/* ==================== TAB 5: 10 RESTAURANT THEMES & LIVE PITCH ==================== */}
      {section === "brand" && (
        <div className="no-print space-y-6">
          <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <div>
              <h3 className="text-lg font-bold text-ink">
                Top 10 Restaurant 60-30-10 Color Palettes
              </h3>
              <p className="mt-1 text-sm text-ink-muted">
                Tap any style below to transform the entire Guest + Owner portal live. Emerald{" "}
                <span className="font-mono font-bold text-mpesa">#10B981</span> stays reserved for
                M-Pesa & Paid actions.
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {RESTAURANT_THEMES.map((t) => {
                const active = (config.theme || "bistro") === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => applyTheme(t)}
                    className={`flex cursor-pointer flex-col gap-2 rounded-2xl border-2 p-4 text-left transition ${
                      active
                        ? "border-accent bg-accent/10 shadow-sm"
                        : "border-line bg-surface-soft/50 hover:bg-surface-soft"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {t.colors.map((hex, i) => (
                          <span
                            key={i}
                            title={hex}
                            style={{ backgroundColor: hex }}
                            className="h-6 w-6 rounded-full border border-black/15 shadow-xs"
                          />
                        ))}
                      </div>
                      <span className="rounded-full bg-surface px-2.5 py-0.5 text-[10px] font-bold text-ink-muted">
                        #{t.num} • {t.badge}
                      </span>
                    </div>
                    <strong className="text-sm text-ink">{t.name}</strong>
                    <span className="font-mono text-[11px] text-ink-muted">
                      {t.colors.join(" • ")}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <h3 className="text-lg font-bold text-ink">10-Second Live Client Rebrand</h3>
            <p className="mt-1 text-sm text-ink-muted">
              Enter a prospect's restaurant name, Till number, and Wi-Fi right in front of them.
            </p>
            <form onSubmit={handleSaveBrand} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-ink-muted">
                  Business Name
                  <input
                    value={brandForm.name}
                    onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })}
                    required
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
                  />
                </label>
                <label className="block text-xs font-semibold text-ink-muted">
                  Tagline
                  <input
                    value={brandForm.tagline}
                    onChange={(e) => setBrandForm({ ...brandForm, tagline: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
                  />
                </label>
                <label className="block text-xs font-semibold text-ink-muted">
                  M-Pesa Till Number
                  <input
                    value={brandForm.mpesaTill}
                    onChange={(e) => setBrandForm({ ...brandForm, mpesaTill: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
                  />
                </label>
                <label className="block text-xs font-semibold text-ink-muted">
                  WhatsApp Reception (2547...)
                  <input
                    value={brandForm.whatsappPhone}
                    onChange={(e) => setBrandForm({ ...brandForm, whatsappPhone: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
                  />
                </label>
                <label className="block text-xs font-semibold text-ink-muted">
                  Guest Wi-Fi Name (SSID)
                  <input
                    value={brandForm.wifiSsid}
                    onChange={(e) => setBrandForm({ ...brandForm, wifiSsid: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
                  />
                </label>
                <label className="block text-xs font-semibold text-ink-muted">
                  Guest Wi-Fi Password
                  <input
                    value={brandForm.wifiPass}
                    onChange={(e) => setBrandForm({ ...brandForm, wifiPass: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
                  />
                </label>
              </div>
              <button
                type="submit"
                className="min-h-[46px] cursor-pointer rounded-xl bg-accent px-6 text-sm font-bold text-accent-ink shadow-sm transition hover:opacity-90"
              >
                Apply Live Rebrand
              </button>
            </form>
          </section>

          <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-red-500/30 bg-surface p-5">
            <div>
              <h3 className="text-base font-bold text-ink">Reset Demo Workspace</h3>
              <p className="text-xs text-ink-muted">
                Restores 123 Restaurant defaults and clears test orders between client demos.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onResetDemo();
                notify("Workspace reset to 123 Restaurant defaults");
              }}
              className="min-h-[42px] cursor-pointer rounded-xl bg-red-600 px-5 text-sm font-bold text-white"
            >
              Reset Demo Data
            </button>
          </section>
        </div>
      )}
    </div>
  );
}