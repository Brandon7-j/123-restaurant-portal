import { useEffect, useState } from "react";
import QrBox from "./QrBox";
import { RESTAURANT_THEMES, getPaymentSummary } from "../data/demoStore";
import { unlockOrderChime } from "../lib/sound";

const SESSION_KEY = "r123_active_staff_session_v1";

function formatKeWhatsApp(rawPhone) {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(digits)) return "254" + digits.slice(1);
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  return "";
}

function csvCell(val) {
  const str = String(val ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? "'" + str : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export default function OwnerDashboard({
  config,
  menu,
  rooms,
  orders,
  bookings,
  requests,
  dndRooms,
  staffAccounts,
  auditLog,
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
  onAddRoom,
  onUpdateRoomPrice,
  onDeleteRoom,
  onUpdateRoomStatus,
  onUpdateStaffAccounts,
  onAddAudit,
  onSimulateOrder,
  onResetDemo,
}) {
  const activeStaff = staffAccounts.filter((s) => s.active);
  const [selectedStaffId, setSelectedStaffId] = useState(
    () => activeStaff[0]?.id || "st-owner"
  );
  const [currentUserId, setCurrentUserId] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY) || "";
    } catch {
      return "";
    }
  });
  const [pin, setPin] = useState("");
  const [pinErr, setPinErr] = useState("");

  const [section, setSection] = useState("queue");
  const [queueFilter, setQueueFilter] = useState("active");
  const [menuSearch, setMenuSearch] = useState("");
  const [qrRoom, setQrRoom] = useState("104");
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [toast, setToast] = useState("");

  // Owner: Add dish form
  const [dishName, setDishName] = useState("");
  const [dishCat, setDishCat] = useState("Grill & Mains");
  const [dishPrice, setDishPrice] = useState("");

  // Owner: Add room form
  const [newRoomNum, setNewRoomNum] = useState("");
  const [newRoomType, setNewRoomType] = useState("Single");
  const [newRoomRate, setNewRoomRate] = useState("");

  // Owner: Business & Payment Settings form
  const [bizForm, setBizForm] = useState(config);
  useEffect(() => setBizForm(config), [config]);

  // Owner: Add Reception Staff form
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffShift, setNewStaffShift] = useState("Front Desk (Night)");
  const [newStaffPin, setNewStaffPin] = useState("");

  const currentUser = staffAccounts.find((s) => s.id === currentUserId && s.active) || null;
  const isOwner = currentUser?.role === "owner";

  // Persist tab-scoped login so Tab 1 can be Owner & Tab 2 can be Reception
  useEffect(() => {
    try {
      if (currentUserId) sessionStorage.setItem(SESSION_KEY, currentUserId);
      else sessionStorage.removeItem(SESSION_KEY);
    } catch {}
  }, [currentUserId]);

  // Keep Reception Staff out of Owner-only tabs if switching users
  useEffect(() => {
    const ownerOnlyTabs = ["finance", "settings", "staff"];
    if (currentUser && !isOwner && ownerOnlyTabs.includes(section)) {
      setSection("queue");
    }
  }, [currentUser, isOwner, section]);

  // Keep selected dropdown valid if staff list changes
  useEffect(() => {
    if (!activeStaff.some((s) => s.id === selectedStaffId) && activeStaff[0]) {
      setSelectedStaffId(activeStaff[0].id);
    }
  }, [activeStaff, selectedStaffId]);

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }

  function logAction(action, detail) {
    if (!currentUser) return;
    onAddAudit({
      actorName: currentUser.name,
      actorRole: currentUser.role === "owner" ? "Owner" : "Reception Staff",
      action,
      detail,
    });
  }

  function handleUnlock(e) {
    e.preventDefault();
    const target = activeStaff.find((s) => s.id === selectedStaffId);
    if (!target) {
      setPinErr("Select a valid staff account.");
      return;
    }
    if (pin.trim() === target.pin) {
      setCurrentUserId(target.id);
      setPin("");
      setPinErr("");
      setSection("queue");
    } else {
      setPinErr(`Incorrect PIN for ${target.name}.`);
    }
  }

  function quickDemoLogin(role) {
    const match = activeStaff.find((s) => s.role === role);
    if (!match) return;
    setCurrentUserId(match.id);
    setPin("");
    setPinErr("");
    setSection("queue");
  }

  function handleSignOut() {
    setCurrentUserId("");
    setPin("");
    setSection("queue");
  }

  // ==================== OWNER ACTIONS ====================
  function handleAddDish(e) {
    e.preventDefault();
    if (!isOwner) return;
    const priceNum = Number(dishPrice);
    if (!dishName.trim() || !priceNum || priceNum <= 0) return;
    onAddMenuItem({
      id: "custom-" + Date.now(),
      category: dishCat,
      name: dishName.trim(),
      desc: "Chef's special added by Owner",
      price: priceNum,
      prepMins: 15,
      available: true,
      popular: false,
    });
    logAction("Menu Added", `${dishName.trim()} (KES ${priceNum.toLocaleString()})`);
    notify(`Added "${dishName.trim()}"`);
    setDishName("");
    setDishPrice("");
  }

  function handleAddRoom(e) {
    e.preventDefault();
    if (!isOwner) return;
    const num = newRoomNum.trim();
    const rate = Number(newRoomRate);
    if (!num || !rate || rate <= 0) return;
    if (rooms.some((r) => r.roomNumber.toLowerCase() === num.toLowerCase())) {
      notify(`Room ${num} already exists`);
      return;
    }
    onAddRoom({
      id: "rm-" + Date.now(),
      roomNumber: num,
      type: newRoomType,
      pricePerNight: rate,
      status: "Available",
    });
    logAction("Room Added", `Room ${num} (${newRoomType}, KES ${rate.toLocaleString()}/night)`);
    notify(`Added Room ${num}`);
    setNewRoomNum("");
    setNewRoomRate("");
  }

  function handleSaveBusinessAndPayment(e) {
    e.preventDefault();
    if (!isOwner) return;
    const p = bizForm.payment;
    if (!p.mpesaEnabled && !p.roomBillEnabled && !p.cashEnabled && !p.cardEnabled) {
      notify("Keep at least one payment method enabled.");
      return;
    }
    if (p.mpesaEnabled && !p.mpesaNumber.trim()) {
      notify("Enter your M-Pesa Till or Paybill number.");
      return;
    }
    onUpdateConfig(bizForm);
    logAction(
      "Business / Payment Updated",
      `${bizForm.name} • ${getPaymentSummary(bizForm.payment)}`
    );
    notify("Saved business & payment settings live!");
  }

  function applyTheme(themeObj) {
    if (!isOwner) return;
    const next = { ...bizForm, theme: themeObj.id };
    setBizForm(next);
    onUpdateConfig(next);
    logAction("Theme Changed", `#${themeObj.num} ${themeObj.name}`);
    notify(`Switched palette to #${themeObj.num} ${themeObj.name}`);
  }

  function handleAddStaff(e) {
    e.preventDefault();
    if (!isOwner) return;
    const name = newStaffName.trim();
    const pinVal = newStaffPin.trim();
    if (!name || pinVal.length < 4) {
      notify("Enter a staff name and a 4–6 digit PIN.");
      return;
    }
    if (activeStaff.some((s) => s.pin === pinVal)) {
      notify("Another active account already uses that PIN.");
      return;
    }
    const next = [
      ...staffAccounts,
      {
        id: "st-" + Date.now(),
        name,
        role: "reception",
        shift: newStaffShift.trim() || "Front Desk",
        pin: pinVal,
        active: true,
      },
    ];
    onUpdateStaffAccounts(next);
    logAction("Staff Added", `${name} (${newStaffShift.trim() || "Reception"})`);
    notify(`Added Reception Staff: ${name}`);
    setNewStaffName("");
    setNewStaffPin("");
  }

  function handleUpdateStaffPin(id, newPin) {
    if (!isOwner) return;
    const clean = newPin.trim();
    if (clean.length < 4 || clean.length > 6) {
      notify("PIN must be 4–6 characters.");
      return;
    }
    if (activeStaff.some((s) => s.id !== id && s.pin === clean)) {
      notify("That PIN is already assigned to another active account.");
      return;
    }
    const target = staffAccounts.find((s) => s.id === id);
    onUpdateStaffAccounts(
      staffAccounts.map((s) => (s.id === id ? { ...s, pin: clean } : s))
    );
    logAction("PIN Changed", `Updated PIN for ${target?.name || "staff account"}`);
    notify(`PIN updated for ${target?.name}`);
  }

  function handleToggleStaffActive(id) {
    if (!isOwner) return;
    const target = staffAccounts.find((s) => s.id === id);
    if (!target || target.role === "owner") return;
    onUpdateStaffAccounts(
      staffAccounts.map((s) => (s.id === id ? { ...s, active: !s.active } : s))
    );
    logAction(
      target.active ? "Staff Disabled" : "Staff Enabled",
      target.name
    );
    notify(`${target.name}: ${target.active ? "Disabled" : "Enabled"}`);
  }

  function handleRemoveStaff(id) {
    if (!isOwner) return;
    const target = staffAccounts.find((s) => s.id === id);
    if (!target || target.role === "owner") return;
    onUpdateStaffAccounts(staffAccounts.filter((s) => s.id !== id));
    logAction("Staff Removed", target.name);
    notify(`Removed ${target.name}`);
  }

  function handleExportCsv() {
    if (!isOwner) return;
    const header = ["Type", "ID", "Room", "Guest", "Phone", "Payment Method", "Payment Status", "Order/Stay Status", "M-Pesa Code", "Amount (KES)", "Time/Dates"];
    const rows = [
      ...orders.map((o) => [
        "Food Order",
        o.id,
        o.room,
        o.customerName,
        o.phone,
        o.paymentMethod,
        o.paymentStatus,
        o.orderStatus,
        o.mpesaCode || "",
        o.totalKes,
        o.createdAt,
      ]),
      ...bookings.map((b) => [
        "Room Booking",
        b.id,
        b.roomNumber,
        b.customerName,
        b.phone,
        b.paymentMethod || "M-Pesa / Reception",
        b.paymentStatus,
        `${b.nights} night(s)`,
        b.mpesaCode || "",
        b.totalKes,
        `${b.checkIn} to ${b.checkOut}`,
      ]),
    ];
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${config.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-sales.csv`;
    a.click();
    URL.revokeObjectURL(url);
    logAction("CSV Exported", `${rows.length} sales record(s)`);
    notify("Downloaded sales CSV");
  }

  // ==================== LOGIN SCREEN ====================
  if (!currentUser) {
    const selectedObj = activeStaff.find((s) => s.id === selectedStaffId);
    return (
      <section className="mx-auto my-8 max-w-lg space-y-5 rounded-3xl border border-line bg-surface p-6 shadow-md sm:p-8">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand text-brand-ink">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>

        <div className="text-center">
          <h2 className="text-xl font-bold text-ink">{config.name} — Staff Portal</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Choose your account to access role-based controls.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {activeStaff.map((s) => {
            const active = s.id === selectedStaffId;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSelectedStaffId(s.id);
                  setPinErr("");
                }}
                className={`cursor-pointer rounded-2xl border-2 p-3.5 text-left transition ${
                  active
                    ? "border-accent bg-accent/10"
                    : "border-line bg-surface-soft/50 hover:bg-surface-soft"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm text-ink">{s.name}</strong>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      s.role === "owner"
                        ? "bg-brand text-brand-ink"
                        : "bg-mpesa/15 text-mpesa"
                    }`}
                  >
                    {s.role}
                  </span>
                </div>
                <div className="mt-1 text-xs text-ink-muted">{s.shift}</div>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleUnlock} className="space-y-3">
          <label className="block text-xs font-semibold text-ink-muted">
            PIN for {selectedObj?.name || "Account"}{" "}
            <span className="font-normal">
              (Demo: {selectedObj?.role === "owner" ? "1234" : "2222"})
            </span>
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Enter PIN"
              maxLength={6}
              className="mt-1 min-h-[46px] w-full rounded-xl border border-line bg-surface-soft px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>
          <button
            type="submit"
            className="min-h-[48px] w-full cursor-pointer rounded-xl bg-accent font-bold text-accent-ink shadow-sm transition hover:opacity-90"
          >
            Sign In as {selectedObj?.role === "owner" ? "Owner" : "Reception Staff"}
          </button>
        </form>

        <div className="grid grid-cols-1 gap-2 border-t border-line pt-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => quickDemoLogin("reception")}
            className="min-h-[42px] cursor-pointer rounded-xl border border-line bg-surface-soft px-3 text-xs font-bold text-ink transition hover:opacity-85"
          >
            Quick Demo: Reception Staff
          </button>
          <button
            type="button"
            onClick={() => quickDemoLogin("owner")}
            className="min-h-[42px] cursor-pointer rounded-xl border border-line bg-brand px-3 text-xs font-bold text-brand-ink transition hover:opacity-90"
          >
            Quick Demo: Owner
          </button>
        </div>

        {pinErr && <p className="text-center text-xs font-semibold text-red-600">{pinErr}</p>}
      </section>
    );
  }

  // ==================== METRICS & FILTERING ====================
  const pendingOrders = orders.filter((o) => o.orderStatus !== "Delivered");
  const pendingHk = requests.filter((r) => r.status !== "Done");
  const actionCount = pendingOrders.length + pendingHk.length;
  const unpaidBookings = bookings.filter(
    (b) => b.paymentStatus !== "Paid" && b.paymentStatus !== "Cancelled"
  );

  const paidOrders = orders.filter((o) => o.paymentStatus === "Paid");
  const paidBookings = bookings.filter((b) => b.paymentStatus === "Paid");
  const paidSales =
    paidOrders.reduce((s, o) => s + o.totalKes, 0) +
    paidBookings.reduce((s, b) => s + b.totalKes, 0);

  const unpaidAmount =
    orders.filter((o) => o.paymentStatus !== "Paid").reduce((s, o) => s + o.totalKes, 0) +
    unpaidBookings.reduce((s, b) => s + b.totalKes, 0);

  // Payment method breakdown (Owner Finance view)
  const revenueByMethod = [...paidOrders, ...paidBookings].reduce((acc, row) => {
    const key = row.paymentMethod || "Reception";
    acc[key] = (acc[key] || 0) + row.totalKes;
    return acc;
  }, {});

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

  const navTabs = isOwner
    ? [
        { id: "queue", label: "Live Queue", badge: actionCount },
        { id: "rooms", label: "Rooms", badge: unpaidBookings.length },
        { id: "menu", label: `Menu (${menu.filter((m) => m.available).length}/${menu.length})`, badge: 0 },
        { id: "qr", label: "QR Cards", badge: 0 },
        { id: "finance", label: "Finance & Log", badge: 0 },
        { id: "settings", label: "Business & Pay", badge: 0 },
        { id: "staff", label: "Staff & Access", badge: 0 },
      ]
    : [
        { id: "queue", label: "Live Queue", badge: actionCount },
        { id: "rooms", label: "Rooms", badge: unpaidBookings.length },
        { id: "menu", label: `Stock (${menu.filter((m) => m.available).length}/${menu.length})`, badge: 0 },
        { id: "qr", label: "QR Cards", badge: 0 },
      ];

  return (
    <div className="space-y-6">
      {toast && (
        <div className="no-print sticky top-3 z-30 flex items-center gap-2 rounded-2xl bg-mpesa px-4 py-3 text-sm font-bold text-white shadow-lg">
          <span>✓</span> <span>{toast}</span>
        </div>
      )}

      {/* TOP OPERATIONS HERO */}
      <section className="no-print space-y-5 rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-mpesa">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-mpesa" />
                Live Sync
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  isOwner ? "bg-brand text-brand-ink" : "bg-accent/15 text-accent"
                }`}
              >
                {isOwner ? "Owner Mode" : "Reception Staff"} • {currentUser.name}
              </span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-ink sm:text-2xl">
              {config.name} Operations
            </h2>
            <p className="text-xs text-ink-muted">{getPaymentSummary(config.payment)}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                onEnableChime(unlockOrderChime());
                notify("Order chime enabled");
              }}
              className={`min-h-[40px] cursor-pointer rounded-xl px-3.5 text-xs font-bold transition ${
                chimeReady
                  ? "bg-mpesa text-white"
                  : "border border-line bg-surface-soft text-ink hover:opacity-85"
              }`}
            >
              {chimeReady ? "🔔 Chime On" : "🔇 Chime"}
            </button>
            <button
              type="button"
              onClick={() => {
                onSimulateOrder();
                logAction("Test Order Simulated", "Sample Room 104 order");
                setSection("queue");
                setQueueFilter("active");
                notify("Incoming test order simulated!");
              }}
              className="min-h-[40px] cursor-pointer rounded-xl bg-accent px-3.5 text-xs font-bold text-accent-ink shadow-xs transition hover:opacity-90"
            >
              + Simulate Order
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[40px] cursor-pointer rounded-xl border border-line bg-surface-soft px-3.5 text-xs font-bold text-ink hover:opacity-85"
            >
              Switch User
            </button>
          </div>
        </div>

        {/* KPI BAR (Financial totals hidden from Reception Staff) */}
        <div className={`grid grid-cols-2 gap-3 ${isOwner ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
          <div
            className={`rounded-2xl border p-4 ${
              actionCount > 0 ? "border-accent bg-accent/10" : "border-line bg-surface-soft"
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

          {isOwner && (
            <div className="rounded-2xl border border-line bg-surface-soft p-4">
              <div className="text-xs font-semibold text-ink-muted">Confirmed Paid</div>
              <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-mpesa">
                KES {paidSales.toLocaleString()}
              </div>
              <div className="text-[11px] text-ink-muted">Owner-only revenue view</div>
            </div>
          )}

          <div className="rounded-2xl border border-line bg-surface-soft p-4">
            <div className="text-xs font-semibold text-ink-muted">
              {isOwner ? "Pending Payment" : "Unpaid Orders / Bookings"}
            </div>
            <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-ink">
              {isOwner
                ? `KES ${unpaidAmount.toLocaleString()}`
                : orders.filter((o) => o.paymentStatus !== "Paid").length + unpaidBookings.length}
            </div>
            <div className="text-[11px] text-ink-muted">Awaiting verification</div>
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

      {/* ROLE-BASED SUB-NAV */}
      <nav className="no-print no-scrollbar flex gap-2 overflow-x-auto rounded-2xl border border-line bg-surface p-1.5 shadow-xs">
        {navTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSection(t.id)}
            className={`flex min-h-[44px] flex-1 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-sm font-semibold transition ${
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

      {/* ==================== TAB 1: LIVE QUEUE (OWNER + RECEPTION) ==================== */}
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
                    logAction("Test Order Simulated", "Sample Room 104 order");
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
                              logAction("Order Status", `${o.id} → ${nextStatus}`);
                              notify(`${o.id} marked ${nextStatus}`);
                            }}
                            className="min-h-[40px] flex-1 cursor-pointer rounded-xl bg-accent px-3 text-xs font-bold text-accent-ink transition hover:opacity-90"
                          >
                            {nextStatus === "Preparing" ? "Accept & Prepare →" : "Mark Delivered ✓"}
                          </button>
                        ) : (
                          <span className="px-2 text-xs font-bold text-mpesa">✓ Delivered</span>
                        )}

                        {o.paymentStatus === "Paid" && !isOwner ? (
                          <span className="rounded-xl bg-mpesa/15 px-3 py-2 text-xs font-bold text-mpesa">
                            ✓ Paid (Verified)
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              const nextPay = o.paymentStatus === "Paid" ? "Unpaid" : "Paid";
                              onUpdateOrder(o.id, { paymentStatus: nextPay });
                              logAction("Order Payment", `${o.id} → ${nextPay}`);
                              notify(`${o.id} marked ${nextPay}`);
                            }}
                            className={`min-h-[40px] cursor-pointer rounded-xl px-3 text-xs font-bold transition ${
                              o.paymentStatus === "Paid"
                                ? "bg-mpesa text-white"
                                : "border border-line bg-surface text-ink"
                            }`}
                          >
                            {o.paymentStatus === "Paid" ? "Undo Paid" : "Verify Paid"}
                          </button>
                        )}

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
                            logAction("Housekeeping", `Room ${r.room} ${r.service} → ${nextHk}`);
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

      {/* ==================== TAB 2: ROOMS (BOTH STATUS; OWNER CRUD) ==================== */}
      {section === "rooms" && (
        <div className="no-print space-y-6">
          {isOwner && (
            <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
              <h3 className="text-lg font-bold text-ink">Add Room / Suite (Owner Only)</h3>
              <form
                onSubmit={handleAddRoom}
                className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12"
              >
                <input
                  value={newRoomNum}
                  onChange={(e) => setNewRoomNum(e.target.value)}
                  placeholder="Room # (e.g., 202 or VIP-2)"
                  required
                  className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-4"
                />
                <select
                  value={newRoomType}
                  onChange={(e) => setNewRoomType(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-3"
                >
                  <option value="Single">Single</option>
                  <option value="Double">Double</option>
                  <option value="VIP Suite">VIP Suite</option>
                  <option value="Executive">Executive</option>
                </select>
                <input
                  type="number"
                  inputMode="numeric"
                  min="500"
                  value={newRoomRate}
                  onChange={(e) => setNewRoomRate(e.target.value)}
                  placeholder="Rate / Night (KES)"
                  required
                  className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-3"
                />
                <button
                  type="submit"
                  className="min-h-[44px] cursor-pointer rounded-xl bg-accent px-4 text-sm font-bold text-accent-ink sm:col-span-2"
                >
                  + Add Room
                </button>
              </form>
            </section>
          )}

          <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <h3 className="text-lg font-bold text-ink">Live Room Status Board</h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rooms.map((r) => (
                <div
                  key={r.id}
                  className="space-y-3 rounded-2xl border border-line bg-surface-soft/60 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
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

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                    <span>{r.type}</span>
                    {isOwner ? (
                      <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface p-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            const next = Math.max(500, r.pricePerNight - 200);
                            onUpdateRoomPrice(r.id, next);
                            logAction("Room Rate", `Room ${r.roomNumber} → KES ${next.toLocaleString()}`);
                          }}
                          className="h-6 w-6 cursor-pointer rounded bg-surface-soft font-bold text-ink"
                        >
                          −
                        </button>
                        <strong className="px-1 tabular-nums text-ink">
                          KES {r.pricePerNight.toLocaleString()}
                        </strong>
                        <button
                          type="button"
                          onClick={() => {
                            const next = r.pricePerNight + 200;
                            onUpdateRoomPrice(r.id, next);
                            logAction("Room Rate", `Room ${r.roomNumber} → KES ${next.toLocaleString()}`);
                          }}
                          className="h-6 w-6 cursor-pointer rounded bg-surface-soft font-bold text-ink"
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <strong className="tabular-nums text-ink">
                        KES {r.pricePerNight.toLocaleString()}/night
                      </strong>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {["Available", "Occupied", "Cleaning"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          onUpdateRoomStatus(r.id, st);
                          logAction("Room Status", `Room ${r.roomNumber} → ${st}`);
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

                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteRoom(r.id);
                        logAction("Room Removed", `Room ${r.roomNumber}`);
                        notify(`Removed Room ${r.roomNumber}`);
                      }}
                      className="w-full cursor-pointer rounded-lg border border-red-500/30 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-500/10"
                    >
                      Remove Room
                    </button>
                  )}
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
                        {b.checkIn} → {b.checkOut} ({b.nights} night(s)) • KES{" "}
                        {b.totalKes.toLocaleString()}
                        {b.mpesaCode ? ` • Code: ${b.mpesaCode}` : ""}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {b.paymentStatus === "Paid" && !isOwner ? (
                        <span className="rounded-xl bg-mpesa/15 px-3 py-2 text-xs font-bold text-mpesa">
                          ✓ Paid
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const next = b.paymentStatus === "Paid" ? "Unpaid" : "Paid";
                            onUpdateBookingPayment(b.id, next);
                            logAction("Booking Payment", `${b.id} → ${next}`);
                            notify(`Booking ${b.id} marked ${next}`);
                          }}
                          className={`min-h-[38px] cursor-pointer rounded-xl px-3.5 text-xs font-bold ${
                            b.paymentStatus === "Paid"
                              ? "bg-mpesa text-white"
                              : "bg-accent text-accent-ink"
                          }`}
                        >
                          {b.paymentStatus === "Paid" ? "Undo Paid" : "Mark Paid"}
                        </button>
                      )}
                      {isOwner && b.paymentStatus !== "Cancelled" && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateBookingPayment(b.id, "Cancelled");
                            logAction("Booking Cancelled", `${b.id} (Room ${b.roomNumber})`);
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

      {/* ==================== TAB 3: MENU (RECEPTION: STOCK ONLY; OWNER: FULL CRUD) ==================== */}
      {section === "menu" && (
        <div className="no-print space-y-6">
          {isOwner && (
            <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
              <h3 className="text-lg font-bold text-ink">Add Daily Special / Menu Item (Owner Only)</h3>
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
          )}

          <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-ink">
                  {isOwner ? "Menu Stock & Live Prices" : "Menu Availability (Stock Toggle)"}
                </h3>
                {!isOwner && (
                  <p className="text-xs text-ink-muted">
                    Only the Owner can change prices or add/remove dishes.
                  </p>
                )}
              </div>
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
                    <div className="text-xs text-ink-muted">
                      {item.category} • KES {item.price.toLocaleString()}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {isOwner && (
                      <div className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface p-1">
                        <button
                          type="button"
                          onClick={() => {
                            const next = Math.max(50, item.price - 50);
                            onUpdateMenuPrice(item.id, next);
                            logAction("Menu Price", `${item.name} → KES ${next.toLocaleString()}`);
                          }}
                          className="h-8 w-8 cursor-pointer rounded-lg bg-surface-soft font-bold text-ink"
                        >
                          −
                        </button>
                        <span className="min-w-[82px] text-center text-xs font-bold tabular-nums text-ink">
                          KES {item.price.toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = item.price + 50;
                            onUpdateMenuPrice(item.id, next);
                            logAction("Menu Price", `${item.name} → KES ${next.toLocaleString()}`);
                          }}
                          className="h-8 w-8 cursor-pointer rounded-lg bg-surface-soft font-bold text-ink"
                        >
                          +
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        onToggleMenuStock(item.id);
                        logAction(
                          "Menu Stock",
                          `${item.name} → ${item.available ? "Sold Out" : "In Stock"}`
                        );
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

                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteMenuItem(item.id);
                          logAction("Menu Removed", item.name);
                          notify(`Removed "${item.name}"`);
                        }}
                        className="min-h-[38px] cursor-pointer rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-red-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 4: PRINTABLE QR CARDS (BOTH ROLES) ==================== */}
      {section === "qr" && (
        <section className="printable-qr-section space-y-6 rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-8">
          <div className="no-print space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-ink">Bedside Room QR Tent Cards</h3>
                <p className="text-sm text-ink-muted">
                  Updates automatically when Owner changes the Business Name or Payment Details.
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
              {getPaymentSummary(config.payment)}
            </div>
          </div>
        </section>
      )}

      {/* ==================== TAB 5: FINANCE & ACTIVITY LOG (OWNER ONLY) ==================== */}
      {isOwner && section === "finance" && (
        <div className="no-print space-y-6">
          <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-ink">Sales Breakdown by Payment Method</h3>
                <p className="text-sm text-ink-muted">Confirmed Paid orders and room bookings only.</p>
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="min-h-[42px] cursor-pointer rounded-xl bg-brand px-4 text-xs font-bold text-brand-ink"
              >
                Export Sales CSV
              </button>
            </div>

            {Object.keys(revenueByMethod).length === 0 ? (
              <p className="mt-4 text-sm text-ink-muted">
                No verified paid transactions yet. Mark an order or booking as Paid to see the breakdown.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Object.entries(revenueByMethod).map(([method, amount]) => (
                  <div
                    key={method}
                    className="rounded-2xl border border-line bg-surface-soft p-4"
                  >
                    <div className="text-xs font-semibold text-ink-muted">{method}</div>
                    <div className="mt-1 font-display text-xl font-extrabold tabular-nums text-mpesa">
                      KES {Number(amount).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <h3 className="text-lg font-bold text-ink">Staff Activity Log ({auditLog.length})</h3>
            <p className="mt-1 text-xs text-ink-muted">
              Tracks which role or staff member changed prices, verified payments, or updated rooms.
            </p>
            {auditLog.length === 0 ? (
              <p className="mt-4 text-sm text-ink-muted">No staff actions recorded yet.</p>
            ) : (
              <div className="mt-4 space-y-2">
                {auditLog.slice(0, 25).map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-soft/60 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-bold text-ink">{entry.actorName}</span>{" "}
                      <span className="text-ink-muted">({entry.actorRole})</span> —{" "}
                      <strong className="text-accent">{entry.action}:</strong>{" "}
                      <span className="text-ink">{entry.detail}</span>
                    </div>
                    <span className="tabular-nums text-ink-muted">{entry.at}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== TAB 6: BUSINESS, PAYMENTS & THEMES (OWNER ONLY) ==================== */}
      {isOwner && section === "settings" && (
        <div className="no-print space-y-6">
          <form
            onSubmit={handleSaveBusinessAndPayment}
            className="space-y-6 rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6"
          >
            <div>
              <h3 className="text-lg font-bold text-ink">Business Identity & Contact</h3>
              <p className="text-xs text-ink-muted">
                Changes update the Guest Header, Menu, Wi-Fi tab, Footer, and QR Cards immediately.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-ink-muted">
                Business Name
                <input
                  value={bizForm.name}
                  onChange={(e) => setBizForm({ ...bizForm, name: e.target.value })}
                  required
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
                />
              </label>
              <label className="block text-xs font-semibold text-ink-muted">
                Tagline
                <input
                  value={bizForm.tagline}
                  onChange={(e) => setBizForm({ ...bizForm, tagline: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
                />
              </label>
              <label className="block text-xs font-semibold text-ink-muted">
                Location
                <input
                  value={bizForm.location}
                  onChange={(e) => setBizForm({ ...bizForm, location: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
                />
              </label>
              <label className="block text-xs font-semibold text-ink-muted">
                WhatsApp Reception (2547...)
                <input
                  value={bizForm.whatsappPhone}
                  onChange={(e) => setBizForm({ ...bizForm, whatsappPhone: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
                />
              </label>
              <label className="block text-xs font-semibold text-ink-muted">
                Guest Wi-Fi Name (SSID)
                <input
                  value={bizForm.wifiSsid}
                  onChange={(e) => setBizForm({ ...bizForm, wifiSsid: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
                />
              </label>
              <label className="block text-xs font-semibold text-ink-muted">
                Guest Wi-Fi Password
                <input
                  value={bizForm.wifiPass}
                  onChange={(e) => setBizForm({ ...bizForm, wifiPass: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
                />
              </label>
            </div>

            <div className="space-y-4 border-t border-line pt-5">
              <div>
                <h3 className="text-lg font-bold text-ink">Payment Methods & M-Pesa Type</h3>
                <p className="text-xs text-ink-muted">
                  Choose which options guests see at checkout and switch between Buy Goods Till and Paybill.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  { key: "mpesaEnabled", label: "M-Pesa" },
                  { key: "roomBillEnabled", label: "Charge to Room" },
                  { key: "cashEnabled", label: "Cash on Delivery" },
                  { key: "cardEnabled", label: "Card / PDQ" },
                ].map((m) => {
                  const checked = Boolean(bizForm.payment[m.key]);
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() =>
                        setBizForm({
                          ...bizForm,
                          payment: { ...bizForm.payment, [m.key]: !checked },
                        })
                      }
                      className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-bold transition ${
                        checked
                          ? "border-mpesa bg-mpesa/15 text-mpesa"
                          : "border-line bg-surface-soft text-ink-muted"
                      }`}
                    >
                      {checked ? "✓ " : "○ "}
                      {m.label}
                    </button>
                  );
                })}
              </div>

              {bizForm.payment.mpesaEnabled && (
                <div className="grid grid-cols-1 gap-4 rounded-2xl border border-mpesa/30 bg-mpesa/5 p-4 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-ink-muted">
                    M-Pesa Payment Type
                    <select
                      value={bizForm.payment.mpesaType}
                      onChange={(e) =>
                        setBizForm({
                          ...bizForm,
                          payment: { ...bizForm.payment, mpesaType: e.target.value },
                        })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                    >
                      <option value="till">Buy Goods (Till Number)</option>
                      <option value="paybill">Paybill (Business + Account Number)</option>
                    </select>
                  </label>

                  <label className="block text-xs font-semibold text-ink-muted">
                    {bizForm.payment.mpesaType === "paybill" ? "Paybill Number" : "Till Number"}
                    <input
                      value={bizForm.payment.mpesaNumber}
                      onChange={(e) =>
                        setBizForm({
                          ...bizForm,
                          payment: { ...bizForm.payment, mpesaNumber: e.target.value },
                        })
                      }
                      placeholder={bizForm.payment.mpesaType === "paybill" ? "e.g., 522522" : "e.g., 514 820"}
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                    />
                  </label>

                  <label className="block text-xs font-semibold text-ink-muted">
                    Business Name on M-Pesa Prompt
                    <input
                      value={bizForm.payment.mpesaAccountName}
                      onChange={(e) =>
                        setBizForm({
                          ...bizForm,
                          payment: { ...bizForm.payment, mpesaAccountName: e.target.value },
                        })
                      }
                      placeholder="e.g., 123 RESTAURANT LTD"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                    />
                  </label>

                  {bizForm.payment.mpesaType === "paybill" ? (
                    <label className="block text-xs font-semibold text-ink-muted">
                      Account Number / Reference Hint
                      <input
                        value={bizForm.payment.mpesaAccountRef}
                        onChange={(e) =>
                          setBizForm({
                            ...bizForm,
                            payment: { ...bizForm.payment, mpesaAccountRef: e.target.value },
                          })
                        }
                        placeholder="e.g., Room # or Guest Name"
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                      />
                    </label>
                  ) : (
                    <div className="flex items-end">
                      <label className="flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink">
                        <input
                          type="checkbox"
                          checked={Boolean(bizForm.payment.requireMpesaCode)}
                          onChange={(e) =>
                            setBizForm({
                              ...bizForm,
                              payment: {
                                ...bizForm.payment,
                                requireMpesaCode: e.target.checked,
                              },
                            })
                          }
                          className="h-4 w-4 accent-emerald-600"
                        />
                        Require M-Pesa code on food checkout
                      </label>
                    </div>
                  )}

                  {bizForm.payment.mpesaType === "paybill" && (
                    <label className="flex min-h-[42px] cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={Boolean(bizForm.payment.requireMpesaCode)}
                        onChange={(e) =>
                          setBizForm({
                            ...bizForm,
                            payment: {
                              ...bizForm.payment,
                              requireMpesaCode: e.target.checked,
                            },
                          })
                        }
                        className="h-4 w-4 accent-emerald-600"
                      />
                      Require M-Pesa confirmation code before guest places food order
                    </label>
                  )}
                </div>
              )}
            </div>

            <button
              type="submit"
              className="min-h-[46px] cursor-pointer rounded-xl bg-accent px-6 text-sm font-bold text-accent-ink shadow-sm transition hover:opacity-90"
            >
              Save Business & Payment Settings
            </button>
          </form>

          <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <h3 className="text-lg font-bold text-ink">
              Top 10 Restaurant 60-30-10 Color Palettes
            </h3>
            <p className="mt-1 text-sm text-ink-muted">
              Switch the entire Guest + Staff portal palette live for any client pitch.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
                            style={{ backgroundColor: hex }}
                            className="h-6 w-6 rounded-full border border-black/15"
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

          <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-red-500/30 bg-surface p-5">
            <div>
              <h3 className="text-base font-bold text-ink">Reset Demo Workspace</h3>
              <p className="text-xs text-ink-muted">
                Restores default menu, rooms, staff PINs, and clears test orders/logs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onResetDemo();
                notify("Workspace reset to defaults");
              }}
              className="min-h-[42px] cursor-pointer rounded-xl bg-red-600 px-5 text-sm font-bold text-white"
            >
              Reset Demo Data
            </button>
          </section>
        </div>
      )}

      {/* ==================== TAB 7: STAFF ACCOUNTS & ACCESS (OWNER ONLY) ==================== */}
      {isOwner && section === "staff" && (
        <div className="no-print space-y-6">
          <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <h3 className="text-lg font-bold text-ink">Add Reception Staff Account</h3>
            <p className="text-xs text-ink-muted">
              Give each shift or receptionist their own PIN so the Activity Log tracks actions clearly.
            </p>
            <form
              onSubmit={handleAddStaff}
              className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12"
            >
              <input
                value={newStaffName}
                onChange={(e) => setNewStaffName(e.target.value)}
                placeholder="Name (e.g., Mary — Reception)"
                required
                className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-4"
              />
              <input
                value={newStaffShift}
                onChange={(e) => setNewStaffShift(e.target.value)}
                placeholder="Shift (e.g., Night Desk)"
                className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-4"
              />
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={newStaffPin}
                onChange={(e) => setNewStaffPin(e.target.value)}
                placeholder="4–6 digit PIN"
                required
                className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-2"
              />
              <button
                type="submit"
                className="min-h-[44px] cursor-pointer rounded-xl bg-accent px-4 text-sm font-bold text-accent-ink sm:col-span-2"
              >
                + Add Staff
              </button>
            </form>
          </section>

          <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <h3 className="text-lg font-bold text-ink">Active & Disabled Accounts</h3>
            <div className="mt-4 space-y-3">
              {staffAccounts.map((s) => (
                <StaffAccountRow
                  key={s.id}
                  account={s}
                  onUpdatePin={handleUpdateStaffPin}
                  onToggleActive={handleToggleStaffActive}
                  onRemove={handleRemoveStaff}
                />
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function StaffAccountRow({ account, onUpdatePin, onToggleActive, onRemove }) {
  const [editing, setEditing] = useState(false);
  const [draftPin, setDraftPin] = useState(account.pin);

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-soft/60 p-4 ${
        !account.active ? "opacity-60" : ""
      }`}
    >
      <div>
        <div className="flex items-center gap-2">
          <strong className="text-sm text-ink">{account.name}</strong>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
              account.role === "owner" ? "bg-brand text-brand-ink" : "bg-mpesa/15 text-mpesa"
            }`}
          >
            {account.role}
          </span>
          {!account.active && (
            <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-600">
              Disabled
            </span>
          )}
        </div>
        <div className="text-xs text-ink-muted">{account.shift}</div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {editing ? (
          <>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={draftPin}
              onChange={(e) => setDraftPin(e.target.value)}
              className="min-h-[36px] w-24 rounded-lg border border-line bg-surface px-2.5 text-xs text-ink"
            />
            <button
              type="button"
              onClick={() => {
                onUpdatePin(account.id, draftPin);
                setEditing(false);
              }}
              className="min-h-[36px] cursor-pointer rounded-lg bg-mpesa px-3 text-xs font-bold text-white"
            >
              Save PIN
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="min-h-[36px] cursor-pointer rounded-lg border border-line px-2.5 text-xs text-ink"
            >
              Cancel
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraftPin(account.pin);
              setEditing(true);
            }}
            className="min-h-[36px] cursor-pointer rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink"
          >
            Change PIN
          </button>
        )}

        {account.role !== "owner" && (
          <>
            <button
              type="button"
              onClick={() => onToggleActive(account.id)}
              className="min-h-[36px] cursor-pointer rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink"
            >
              {account.active ? "Disable" : "Enable"}
            </button>
            <button
              type="button"
              onClick={() => onRemove(account.id)}
              className="min-h-[36px] cursor-pointer rounded-lg border border-red-500/30 px-3 text-xs font-semibold text-red-600"
            >
              Remove
            </button>
          </>
        )}
      </div>
    </div>
  );
}