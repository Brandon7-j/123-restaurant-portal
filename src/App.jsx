import { useEffect, useState } from "react";
import {
  DEFAULT_CONFIG,
  DEFAULT_MENU,
  DEFAULT_ROOMS,
  RESTAURANT_THEMES,
  STORAGE_KEYS,
  loadStored,
  saveStored,
} from "./data/demoStore";
import { playOrderChime } from "./lib/sound";
import MenuTab from "./components/MenuTab";
import RoomsTab from "./components/RoomsTab";
import WifiTab from "./components/WifiTab";
import HousekeepingTab from "./components/HousekeepingTab";
import OwnerDashboard from "./components/OwnerDashboard";

function readRoomParam() {
  const params = new URLSearchParams(window.location.search);
  return params.get("room") || "104";
}

function isAdminHash() {
  return window.location.hash.startsWith("#/admin");
}

export default function App() {
  const [room, setRoom] = useState(readRoomParam);
  const [adminView, setAdminView] = useState(isAdminHash);
  const [tab, setTab] = useState("menu");
  const [chimeReady, setChimeReady] = useState(false);

  const [config, setConfig] = useState(() => loadStored(STORAGE_KEYS.config, DEFAULT_CONFIG));
  const [menu, setMenu] = useState(() => loadStored(STORAGE_KEYS.menu, DEFAULT_MENU));
  const [rooms, setRooms] = useState(() => loadStored(STORAGE_KEYS.rooms, DEFAULT_ROOMS));
  const [orders, setOrders] = useState(() => loadStored(STORAGE_KEYS.orders, []));
  const [bookings, setBookings] = useState(() => loadStored(STORAGE_KEYS.bookings, []));
  const [requests, setRequests] = useState(() => loadStored(STORAGE_KEYS.requests, []));
  const [dndRooms, setDndRooms] = useState(() => loadStored(STORAGE_KEYS.dnd, {}));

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
  useEffect(() => saveStored(STORAGE_KEYS.orders, orders), [orders]);
  useEffect(() => saveStored(STORAGE_KEYS.bookings, bookings), [bookings]);
  useEffect(() => saveStored(STORAGE_KEYS.requests, requests), [requests]);
  useEffect(() => saveStored(STORAGE_KEYS.dnd, dndRooms), [dndRooms]);

  useEffect(() => {
    const onHash = () => setAdminView(isAdminHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // Cross-tab live sync (Guest tab <-> Owner tab)
  useEffect(() => {
    function onStorage(e) {
      if (e.key === STORAGE_KEYS.config) setConfig(loadStored(STORAGE_KEYS.config, DEFAULT_CONFIG));
      if (e.key === STORAGE_KEYS.menu) setMenu(loadStored(STORAGE_KEYS.menu, DEFAULT_MENU));
      if (e.key === STORAGE_KEYS.rooms) setRooms(loadStored(STORAGE_KEYS.rooms, DEFAULT_ROOMS));
      if (e.key === STORAGE_KEYS.orders) {
        setOrders(loadStored(STORAGE_KEYS.orders, []));
        playOrderChime();
      }
      if (e.key === STORAGE_KEYS.bookings) {
        setBookings(loadStored(STORAGE_KEYS.bookings, []));
        playOrderChime();
      }
      if (e.key === STORAGE_KEYS.requests) {
        setRequests(loadStored(STORAGE_KEYS.requests, []));
        playOrderChime();
      }
      if (e.key === STORAGE_KEYS.dnd) setDndRooms(loadStored(STORAGE_KEYS.dnd, {}));
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function handlePlaceOrder(order) {
    setOrders((prev) => [order, ...prev]);
    playOrderChime();
  }

  function handleCreateBooking(booking) {
    setBookings((prev) => [booking, ...prev]);
    playOrderChime();
  }

  function handleCreateRequest(req) {
    setRequests((prev) => [req, ...prev]);
    playOrderChime();
  }

  function handleSimulateOrder() {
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
      paymentMethod: "M-Pesa Till",
      mpesaCode: "SLK9DEMO21",
      paymentStatus: "Pending Verification",
      orderStatus: "Pending",
      note: "Extra kachumbari please",
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    });
  }

  function handleResetDemo() {
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
    setConfig(DEFAULT_CONFIG);
    setMenu(DEFAULT_MENU);
    setRooms(DEFAULT_ROOMS);
    setOrders([]);
    setBookings([]);
    setRequests([]);
    setDndRooms({});
  }

  const roomNumbers = rooms.map((r) => r.roomNumber);
  const pendingCount =
    orders.filter((o) => o.orderStatus !== "Delivered").length +
    requests.filter((r) => r.status !== "Done").length;

  return (
    <div className="flex min-h-screen w-full flex-col bg-canvas text-ink">
      {/* EXPANDED FULL-BLEED 30% BRAND HEADER */}
      <header className="no-print w-full bg-brand text-brand-ink shadow-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3.5">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/25 bg-accent font-display text-sm font-extrabold tracking-wider text-accent-ink shadow-sm">
              {config.name.slice(0, 3).toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-brand-ink sm:text-2xl">
                {config.name}
              </h1>
              <p className="text-xs text-brand-ink/80 sm:text-sm">
                {config.tagline} • {config.location}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!adminView && (
              <label className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-brand-ink">
                <span>Room</span>
                <select
                  value={room}
                  onChange={(e) => setRoom(e.target.value)}
                  className="cursor-pointer bg-transparent font-bold text-brand-ink focus:outline-none"
                >
                  {!roomNumbers.includes(room) && (
                    <option value={room} className="text-stone-900">
                      {room}
                    </option>
                  )}
                  {roomNumbers.map((r) => (
                    <option key={r} value={r} className="text-stone-900">
                      {r}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button
              type="button"
              onClick={() => {
                window.location.hash = adminView ? "" : "#/admin";
              }}
              className="min-h-[42px] cursor-pointer rounded-xl border border-white/25 bg-white/15 px-4 text-sm font-bold text-brand-ink transition hover:bg-white/25"
            >
              {adminView
                ? "← Guest View"
                : `Owner Portal${pendingCount > 0 ? ` (${pendingCount})` : ""}`}
            </button>
          </div>
        </div>
      </header>

      {/* EXPANSIVE WORKSPACE CONTAINER (max-w-6xl) */}
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {adminView ? (
          <main>
            <OwnerDashboard
              config={config}
              menu={menu}
              rooms={rooms}
              orders={orders}
              bookings={bookings}
              requests={requests}
              dndRooms={dndRooms}
              chimeReady={chimeReady}
              onEnableChime={setChimeReady}
              onUpdateConfig={setConfig}
              onUpdateOrder={(id, patch) =>
                setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)))
              }
              onUpdateBookingPayment={(id, paymentStatus) =>
                setBookings((prev) =>
                  prev.map((b) => (b.id === id ? { ...b, paymentStatus } : b))
                )
              }
              onUpdateRequestStatus={(id, status) =>
                setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)))
              }
              onToggleMenuStock={(id) =>
                setMenu((prev) =>
                  prev.map((m) => (m.id === id ? { ...m, available: !m.available } : m))
                )
              }
              onAddMenuItem={(item) => setMenu((prev) => [item, ...prev])}
              onUpdateMenuPrice={(id, price) =>
                setMenu((prev) => prev.map((m) => (m.id === id ? { ...m, price } : m)))
              }
              onDeleteMenuItem={(id) => setMenu((prev) => prev.filter((m) => m.id !== id))}
              onUpdateRoomStatus={(id, status) =>
                setRooms((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)))
              }
              onSimulateOrder={handleSimulateOrder}
              onResetDemo={handleResetDemo}
            />
          </main>
        ) : (
          <div className="space-y-6">
            <nav className="no-print grid grid-cols-4 gap-2 rounded-2xl border border-line bg-surface p-1.5 shadow-xs">
              {[
                { id: "menu", label: "Menu" },
                { id: "rooms", label: "Rooms" },
                { id: "wifi", label: "Wi-Fi" },
                { id: "housekeeping", label: "Service" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`min-h-[44px] cursor-pointer rounded-xl text-sm font-bold transition ${
                    tab === t.id
                      ? "bg-brand text-brand-ink shadow-xs"
                      : "text-ink-muted hover:bg-surface-soft hover:text-ink"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </nav>

            <main>
              {tab === "menu" && (
                <MenuTab
                  config={config}
                  menu={menu}
                  room={room}
                  onPlaceOrder={handlePlaceOrder}
                  roomOrders={orders.filter((o) => o.room === room)}
                />
              )}
              {tab === "rooms" && (
                <RoomsTab
                  config={config}
                  rooms={rooms}
                  bookings={bookings}
                  onCreateBooking={handleCreateBooking}
                />
              )}
              {tab === "wifi" && <WifiTab config={config} room={room} />}
              {tab === "housekeeping" && (
                <HousekeepingTab
                  room={room}
                  isDnd={Boolean(dndRooms[room])}
                  onToggleDnd={(r) => setDndRooms((prev) => ({ ...prev, [r]: !prev[r] }))}
                  onCreateRequest={handleCreateRequest}
                  roomRequests={requests.filter((r) => r.room === room)}
                />
              )}
            </main>
          </div>
        )}
      </div>

      {/* CLEAN TRUST FOOTER */}
      <footer className="no-print mt-auto w-full border-t border-line bg-surface/70 py-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-ink-muted sm:px-6 lg:px-8">
          <span>
            <strong>{config.name}</strong> • {config.location}
          </span>
          <span>M-Pesa Buy Goods Till: {config.mpesaTill}</span>
        </div>
      </footer>
    </div>
  );
}