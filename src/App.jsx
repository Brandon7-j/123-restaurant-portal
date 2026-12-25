import { useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_CONFIG,
  DEFAULT_MENU,
  DEFAULT_ROOMS,
  DEFAULT_SERVICES,
  DEFAULT_STAFF,
  RESTAURANT_THEMES,
  STORAGE_KEYS,
  getPaymentSummary,
  hydrateImages,
  loadStored,
  mergeConfig,
  saveStored,
} from "./data/demoStore";
import { dataService, getNairobiDate, getNairobiTime } from "./lib/dataService";
import { playOrderChime } from "./lib/sound";
import StickyInfoBar from "./components/StickyInfoBar";
import VenueHighlights from "./components/VenueHighlights";
import MenuTab from "./components/MenuTab";
import RoomsTab from "./components/RoomsTab";
import WifiTab from "./components/WifiTab";
import HousekeepingTab from "./components/HousekeepingTab";
import OwnerDashboard from "./components/OwnerDashboard";

const SESSION_KEY = "r123_active_staff_session_v1";

function readRoomParam() {
  const params = new URLSearchParams(window.location.search);
  return params.get("room") || "104";
}

function isAdminHash() {
  return window.location.hash.startsWith("#/admin");
}

function hasNewId(prevSet, nextList) {
  return Array.isArray(nextList) && nextList.some((item) => item?.id && !prevSet.has(item.id));
}

export default function App() {
  const [room, setRoom] = useState(readRoomParam);
  const [adminView, setAdminView] = useState(isAdminHash);
  const [tab, setTab] = useState("menu");
  const [chimeReady, setChimeReady] = useState(false);

  const [config, setConfig] = useState(() =>
    mergeConfig(loadStored(STORAGE_KEYS.config, DEFAULT_CONFIG))
  );
  const [menu, setMenu] = useState(() =>
    hydrateImages(loadStored(STORAGE_KEYS.menu, DEFAULT_MENU), DEFAULT_MENU)
  );
  const [rooms, setRooms] = useState(() =>
    hydrateImages(loadStored(STORAGE_KEYS.rooms, DEFAULT_ROOMS), DEFAULT_ROOMS)
  );
  const [services, setServices] = useState(() =>
    hydrateImages(loadStored(STORAGE_KEYS.services, DEFAULT_SERVICES), DEFAULT_SERVICES)
  );
  const [orders, setOrders] = useState(() => loadStored(STORAGE_KEYS.orders, []));
  const [bookings, setBookings] = useState(() => loadStored(STORAGE_KEYS.bookings, []));
  const [requests, setRequests] = useState(() => loadStored(STORAGE_KEYS.requests, []));
  const [dndRooms, setDndRooms] = useState(() => loadStored(STORAGE_KEYS.dnd, {}));
  const [staffAccounts, setStaffAccounts] = useState(() =>
    loadStored(STORAGE_KEYS.staff, DEFAULT_STAFF)
  );
  const [auditLog, setAuditLog] = useState(() => loadStored(STORAGE_KEYS.audit, []));
  const [activeStaffId, setActiveStaffId] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY) || "";
    } catch {
      return "";
    }
  });

  const seenOrderIds = useRef(new Set(orders.map((o) => o.id)));
  const seenBookingIds = useRef(new Set(bookings.map((b) => b.id)));
  const seenRequestIds = useRef(new Set(requests.map((r) => r.id)));

  const currentUser =
    staffAccounts.find((s) => s.id === activeStaffId && s.active) || null;
  const isOwnerSession = currentUser?.role === "owner";

  useEffect(() => {
    try {
      if (activeStaffId) sessionStorage.setItem(SESSION_KEY, activeStaffId);
      else sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore sessionStorage restrictions
    }
  }, [activeStaffId]);

  useEffect(() => {
    const validTheme = RESTAURANT_THEMES.some((t) => t.id === config.theme)
      ? config.theme
      : "bistro";
    document.title = `${config.name} — Guest Portal & Room Service`;
    document.documentElement.dataset.theme = validTheme;
    saveStored(STORAGE_KEYS.config, config);
  }, [config]);

  useEffect(() => saveStored(STORAGE_KEYS.menu, menu), [menu]);
  useEffect(() => saveStored(STORAGE_KEYS.rooms, rooms), [rooms]);
  useEffect(() => saveStored(STORAGE_KEYS.services, services), [services]);
  useEffect(() => {
    seenOrderIds.current = new Set(orders.map((o) => o.id));
    saveStored(STORAGE_KEYS.orders, orders);
  }, [orders]);
  useEffect(() => {
    seenBookingIds.current = new Set(bookings.map((b) => b.id));
    saveStored(STORAGE_KEYS.bookings, bookings);
  }, [bookings]);
  useEffect(() => {
    seenRequestIds.current = new Set(requests.map((r) => r.id));
    saveStored(STORAGE_KEYS.requests, requests);
  }, [requests]);
  useEffect(() => saveStored(STORAGE_KEYS.dnd, dndRooms), [dndRooms]);
  useEffect(() => saveStored(STORAGE_KEYS.staff, staffAccounts), [staffAccounts]);
  useEffect(() => saveStored(STORAGE_KEYS.audit, auditLog), [auditLog]);

  useEffect(() => {
    const onHash = () => setAdminView(isAdminHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    function onStorage(e) {
      if (e.key === STORAGE_KEYS.config) {
        setConfig(mergeConfig(loadStored(STORAGE_KEYS.config, DEFAULT_CONFIG)));
      }
      if (e.key === STORAGE_KEYS.menu) {
        setMenu(hydrateImages(loadStored(STORAGE_KEYS.menu, DEFAULT_MENU), DEFAULT_MENU));
      }
      if (e.key === STORAGE_KEYS.rooms) {
        setRooms(hydrateImages(loadStored(STORAGE_KEYS.rooms, DEFAULT_ROOMS), DEFAULT_ROOMS));
      }
      if (e.key === STORAGE_KEYS.services) {
        setServices(
          hydrateImages(loadStored(STORAGE_KEYS.services, DEFAULT_SERVICES), DEFAULT_SERVICES)
        );
      }
      if (e.key === STORAGE_KEYS.orders) {
        const next = loadStored(STORAGE_KEYS.orders, []);
        if (hasNewId(seenOrderIds.current, next)) playOrderChime();
        setOrders(next);
      }
      if (e.key === STORAGE_KEYS.bookings) {
        const next = loadStored(STORAGE_KEYS.bookings, []);
        if (hasNewId(seenBookingIds.current, next)) playOrderChime();
        setBookings(next);
      }
      if (e.key === STORAGE_KEYS.requests) {
        const next = loadStored(STORAGE_KEYS.requests, []);
        if (hasNewId(seenRequestIds.current, next)) playOrderChime();
        setRequests(next);
      }
      if (e.key === STORAGE_KEYS.dnd) setDndRooms(loadStored(STORAGE_KEYS.dnd, {}));
      if (e.key === STORAGE_KEYS.staff) {
        setStaffAccounts(loadStored(STORAGE_KEYS.staff, DEFAULT_STAFF));
      }
      if (e.key === STORAGE_KEYS.audit) setAuditLog(loadStored(STORAGE_KEYS.audit, []));
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function ownerOnly(fn) {
    return (...args) => {
      if (!isOwnerSession) return;
      return fn(...args);
    };
  }

  function handleSwitchTab(nextTab) {
    setTab(nextTab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handlePlaceOrder(order) {
    setOrders((prev) => [order, ...prev]);
    playOrderChime();
  }

  function handleCreateBooking(booking) {
    setBookings((prev) => [booking, ...prev]);
    playOrderChime();
  }

  function handleCreateRequest(req) {
    const stamped = { ...req, createdDate: req.createdDate || getNairobiDate() };
    setRequests((prev) => [stamped, ...prev]);
    playOrderChime();
  }

  function handleAddAudit(entry) {
    const stamped = {
      id: "LOG-" + Date.now() + Math.floor(Math.random() * 100),
      ...entry,
      at: getNairobiTime(),
    };
    setAuditLog((prev) => [stamped, ...prev].slice(0, 100));
  }

  function handleSimulateOrder() {
    const p = config.payment || {};
    const method = p.mpesaEnabled
      ? p.mpesaType === "paybill"
        ? "M-Pesa Paybill"
        : "M-Pesa Till"
      : p.roomBillEnabled
      ? "Room Bill"
      : p.cashEnabled
      ? "Cash"
      : "Card / PDQ";
    const uniqueDemoCode = p.mpesaEnabled
      ? "SLK" + Math.floor(1000000 + Math.random() * 9000000)
      : "";

    handlePlaceOrder({
      id: "ORD-" + Math.floor(1000 + Math.random() * 9000),
      room: "104",
      customerName: "Grace Wanjiku",
      phone: "0712345678",
      items: [
        { name: "Signature Mbuzi Choma (1/2 Kg)", qty: 1, price: 1100 },
        { name: "Dawa Hot Honey-Lemon-Ginger", qty: 1, price: 250 },
      ],
      totalKes: 1350,
      paymentMethod: method,
      mpesaCode: uniqueDemoCode,
      paymentStatus: uniqueDemoCode ? "Pending Verification" : "Unpaid",
      orderStatus: "Pending",
      note: "Extra kachumbari please",
      createdDate: getNairobiDate(),
      createdAt: getNairobiTime(),
    });
  }

  function handleImportPreset(preset) {
    if (!preset || typeof preset !== "object") return;
    if (preset.config && typeof preset.config === "object") {
      setConfig(mergeConfig(preset.config));
    }
    if (Array.isArray(preset.menu) && preset.menu.length > 0) {
      setMenu(hydrateImages(preset.menu, DEFAULT_MENU));
    }
    if (Array.isArray(preset.rooms) && preset.rooms.length > 0) {
      setRooms(hydrateImages(preset.rooms, DEFAULT_ROOMS));
    }
    if (Array.isArray(preset.services) && preset.services.length > 0) {
      setServices(hydrateImages(preset.services, DEFAULT_SERVICES));
    }
  }

  function handleResetDemo() {
    dataService.clearKeys(Object.values(STORAGE_KEYS));
    setConfig(DEFAULT_CONFIG);
    setMenu(DEFAULT_MENU);
    setRooms(DEFAULT_ROOMS);
    setServices(DEFAULT_SERVICES);
    setOrders([]);
    setBookings([]);
    setRequests([]);
    setDndRooms({});
    setStaffAccounts(DEFAULT_STAFF);
    setAuditLog([]);
  }

  const usedMpesaCodes = useMemo(() => {
    return [
      ...orders.map((o) => o.mpesaCode),
      ...bookings.filter((b) => b.paymentStatus !== "Cancelled").map((b) => b.mpesaCode),
    ].filter(Boolean);
  }, [orders, bookings]);

  const roomNumbers = rooms.map((r) => r.roomNumber);
  const pendingCount =
    orders.filter((o) => o.orderStatus !== "Delivered").length +
    requests.filter((r) => r.status !== "Done").length;
  const activeRoomOrders = orders.filter(
    (o) => o.room === room && o.orderStatus !== "Delivered"
  ).length;

  return (
    <div className="flex min-h-screen w-full flex-col bg-canvas text-ink">
      {/* UNIFIED STICKY TOP STACK */}
      <div className="no-print sticky top-0 z-40 w-full shadow-sm">
        <header className="w-full bg-brand text-brand-ink">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-3.5 lg:px-8">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/25 bg-accent font-display text-xs font-extrabold tracking-wider text-accent-ink shadow-sm sm:h-11 sm:w-11 sm:text-sm">
                {config.name.slice(0, 3).toUpperCase()}
              </div>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-brand-ink sm:text-2xl">
                  {config.name}
                </h1>
                <p className="text-[11px] text-brand-ink/80 sm:text-xs">
                  {config.tagline} • {config.location}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                window.location.hash = adminView ? "" : "#/admin";
              }}
              className="min-h-[38px] cursor-pointer rounded-xl border border-white/25 bg-white/15 px-3.5 text-xs font-bold text-brand-ink transition hover:bg-white/25 sm:min-h-[42px] sm:px-4 sm:text-sm"
            >
              {adminView
                ? "← Guest View"
                : `Staff Portal${pendingCount > 0 ? ` (${pendingCount})` : ""}`}
            </button>
          </div>
        </header>

        <StickyInfoBar
          config={config}
          room={room}
          roomNumbers={roomNumbers}
          onChangeRoom={setRoom}
          adminView={adminView}
          currentUser={currentUser}
          activeRoomOrders={activeRoomOrders}
          onJumpToMenu={() => handleSwitchTab("menu")}
        />

        {!adminView && (
          <div className="w-full border-b border-line bg-canvas/95 backdrop-blur-md">
            <div className="mx-auto max-w-6xl px-4 py-2 sm:px-6 lg:px-8">
              <nav className="grid grid-cols-4 gap-1.5 rounded-2xl border border-line bg-surface p-1.5 shadow-xs">
                {[
                  { id: "menu", label: "Menu" },
                  { id: "rooms", label: "Rooms" },
                  { id: "wifi", label: "Wi-Fi" },
                  { id: "housekeeping", label: "Service" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSwitchTab(t.id)}
                    className={`min-h-[40px] cursor-pointer rounded-xl text-xs font-bold transition sm:min-h-[42px] sm:text-sm ${
                      tab === t.id
                        ? "bg-brand text-brand-ink shadow-xs"
                        : "text-ink-muted hover:bg-surface-soft hover:text-ink"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </nav>
            </div>
          </div>
        )}
      </div>

      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
        {adminView ? (
          <main>
            <OwnerDashboard
              config={config}
              menu={menu}
              rooms={rooms}
              services={services}
              orders={orders}
              bookings={bookings}
              requests={requests}
              dndRooms={dndRooms}
              staffAccounts={staffAccounts}
              auditLog={auditLog}
              currentUser={currentUser}
              onSelectUser={setActiveStaffId}
              onSignOut={() => setActiveStaffId("")}
              chimeReady={chimeReady}
              onEnableChime={setChimeReady}
              onUpdateConfig={ownerOnly(setConfig)}
              onUpdateOrder={ownerOnly((id, patch) =>
                setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)))
              )}
              onDeleteOrder={ownerOnly((id) =>
                setOrders((prev) => prev.filter((o) => o.id !== id))
              )}
              onUpdateBooking={ownerOnly((id, patch) =>
                setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)))
              )}
              onDeleteBooking={ownerOnly((id) =>
                setBookings((prev) => prev.filter((b) => b.id !== id))
              )}
              onUpdateRequestStatus={ownerOnly((id, status) =>
                setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)))
              )}
              onDeleteRequest={ownerOnly((id) =>
                setRequests((prev) => prev.filter((r) => r.id !== id))
              )}
              onAddMenuItem={ownerOnly((item) => setMenu((prev) => [item, ...prev]))}
              onUpdateMenuItem={ownerOnly((id, patch) =>
                setMenu((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)))
              )}
              onDeleteMenuItem={ownerOnly((id) =>
                setMenu((prev) => prev.filter((m) => m.id !== id))
              )}
              onAddRoom={ownerOnly((r) => setRooms((prev) => [...prev, r]))}
              onUpdateRoom={ownerOnly((id, patch) =>
                setRooms((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
              )}
              onDeleteRoom={ownerOnly((id) =>
                setRooms((prev) => prev.filter((r) => r.id !== id))
              )}
              onAddService={ownerOnly((svc) => setServices((prev) => [svc, ...prev]))}
              onUpdateService={ownerOnly((id, patch) =>
                setServices((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
              )}
              onDeleteService={ownerOnly((id) =>
                setServices((prev) => prev.filter((s) => s.id !== id))
              )}
              onUpdateStaffAccounts={ownerOnly(setStaffAccounts)}
              onAddAudit={ownerOnly(handleAddAudit)}
              onSimulateOrder={ownerOnly(handleSimulateOrder)}
              onImportPreset={ownerOnly(handleImportPreset)}
              onResetDemo={ownerOnly(handleResetDemo)}
            />
          </main>
        ) : (
          <div className="space-y-6">
            <main>
              {tab === "menu" && (
                <MenuTab
                  config={config}
                  menu={menu}
                  room={room}
                  onPlaceOrder={handlePlaceOrder}
                  roomOrders={orders.filter((o) => o.room === room)}
                  usedMpesaCodes={usedMpesaCodes}
                />
              )}
              {tab === "rooms" && (
                <RoomsTab
                  config={config}
                  rooms={rooms}
                  bookings={bookings}
                  onCreateBooking={handleCreateBooking}
                  usedMpesaCodes={usedMpesaCodes}
                />
              )}
              {tab === "wifi" && <WifiTab config={config} room={room} />}
              {tab === "housekeeping" && (
                <HousekeepingTab
                  services={services}
                  room={room}
                  isDnd={Boolean(dndRooms[room])}
                  onToggleDnd={(r) => setDndRooms((prev) => ({ ...prev, [r]: !prev[r] }))}
                  onCreateRequest={handleCreateRequest}
                  roomRequests={requests.filter((r) => r.room === room)}
                />
              )}
            </main>

            <VenueHighlights config={config} room={room} onGoTab={handleSwitchTab} />
          </div>
        )}
      </div>

      <footer className="no-print mt-auto w-full border-t border-line bg-surface/70 py-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-ink-muted sm:px-6 lg:px-8">
          <span>
            <strong>{config.name}</strong> • {config.location} • {config.openingHours}
          </span>
          <span>{getPaymentSummary(config.payment)}</span>
        </div>
      </footer>
    </div>
  );
}