import { useEffect, useState } from "react";
import {
  DEFAULT_CONFIG,
  DEFAULT_MENU,
  DEFAULT_ROOMS,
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
    document.title = `${config.name} — Guest Portal & Room Service`;
    document.documentElement.dataset.theme = config.theme || "hotel";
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
    const sample = {
      id: "ORD-" + Math.floor(1000 + Math.random() * 9000),
      room: "104",
      customerName: "Grace Wanjiku",
      phone: "0712345678",
      items: [
        { name: "Full Kenyan Breakfast", qty: 1, price: 650 },
        { name: "Dawa Hot Honey-Lemon-Ginger", qty: 1, price: 250 },
      ],
      totalKes: 900,
      paymentMethod: "M-Pesa Till",
      mpesaCode: "SLK9DEMO21",
      paymentStatus: "Pending Verification",
      orderStatus: "Pending",
      note: "Extra ginger please",
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    handlePlaceOrder(sample);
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
    <div className="app-shell">
      <header className="topbar no-print">
        <div className="brand">
          <div className="brand-mark">{config.name.slice(0, 3).toUpperCase()}</div>
          <div>
            <h1>{config.name}</h1>
            <p>{config.tagline}</p>
          </div>
        </div>

        <div className="topbar-actions">
          {!adminView && (
            <label className="room-picker">
              <span>Room</span>
              <select value={room} onChange={(e) => setRoom(e.target.value)}>
                {!roomNumbers.includes(room) && <option value={room}>{room}</option>}
                {roomNumbers.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="button"
            className="btn btn-topbar"
            onClick={() => {
              window.location.hash = adminView ? "" : "#/admin";
            }}
          >
            {adminView
              ? "← Guest View"
              : `Owner Portal${pendingCount > 0 ? ` (${pendingCount})` : ""}`}
          </button>
        </div>
      </header>

      {adminView ? (
        <main className="content" style={{ marginTop: 16 }}>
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
              setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, paymentStatus } : b)))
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
        <>
          <nav className="tabs no-print">
            <button type="button" className={tab === "menu" ? "tab active" : "tab"} onClick={() => setTab("menu")}>
              Menu
            </button>
            <button type="button" className={tab === "rooms" ? "tab active" : "tab"} onClick={() => setTab("rooms")}>
              Rooms
            </button>
            <button type="button" className={tab === "wifi" ? "tab active" : "tab"} onClick={() => setTab("wifi")}>
              Wi-Fi
            </button>
            <button type="button" className={tab === "housekeeping" ? "tab active" : "tab"} onClick={() => setTab("housekeeping")}>
              Service
            </button>
          </nav>

          <main className="content">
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
        </>
      )}
    </div>
  );
}