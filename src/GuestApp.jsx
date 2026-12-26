import { useEffect, useState } from "react";
import {
  DEFAULT_CONFIG,
  DEFAULT_MENU,
  DEFAULT_ROOMS,
  DEFAULT_SERVICES,
  RESTAURANT_THEMES,
  STORAGE_KEYS,
  getPaymentSummary,
  hydrateImages,
  loadStored,
  mergeConfig,
  saveStored,
} from "./data/demoStore";
import { getNairobiDate } from "./lib/dataService";
import StickyInfoBar from "./components/StickyInfoBar";
import VenueHighlights from "./components/VenueHighlights";
import MenuTab from "./components/MenuTab";
import RoomsTab from "./components/RoomsTab";
import WifiTab from "./components/WifiTab";
import HousekeepingTab from "./components/HousekeepingTab";

function readRoomParam() {
  const params = new URLSearchParams(window.location.search);
  return params.get("room") || "104";
}

export default function GuestApp() {
  const [room, setRoom] = useState(readRoomParam);
  const [tab, setTab] = useState("menu");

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

  useEffect(() => {
    const validTheme = RESTAURANT_THEMES.some((t) => t.id === config.theme)
      ? config.theme
      : "bistro";
    document.title = `${config.name} — Guest Portal & Room Service`;
    document.documentElement.dataset.theme = validTheme;
  }, [config]);

  useEffect(() => saveStored(STORAGE_KEYS.orders, orders), [orders]);
  useEffect(() => saveStored(STORAGE_KEYS.bookings, bookings), [bookings]);
  useEffect(() => saveStored(STORAGE_KEYS.requests, requests), [requests]);
  useEffect(() => saveStored(STORAGE_KEYS.dnd, dndRooms), [dndRooms]);

  // Live sync whenever the Owner edits settings, themes, stock, rooms, or order statuses in admin.html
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
      if (e.key === STORAGE_KEYS.orders) setOrders(loadStored(STORAGE_KEYS.orders, []));
      if (e.key === STORAGE_KEYS.bookings) setBookings(loadStored(STORAGE_KEYS.bookings, []));
      if (e.key === STORAGE_KEYS.requests) setRequests(loadStored(STORAGE_KEYS.requests, []));
      if (e.key === STORAGE_KEYS.dnd) setDndRooms(loadStored(STORAGE_KEYS.dnd, {}));
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function handleSwitchTab(nextTab) {
    setTab(nextTab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handlePlaceOrder(order) {
    setOrders((prev) => [order, ...prev]);
  }

  function handleCreateBooking(booking) {
    setBookings((prev) => [booking, ...prev]);
  }

  function handleCreateRequest(req) {
    const stamped = { ...req, createdDate: req.createdDate || getNairobiDate() };
    setRequests((prev) => [stamped, ...prev]);
  }

  const roomNumbers = rooms.map((r) => r.roomNumber);
  const activeRoomOrders = orders.filter(
    (o) => o.room === room && o.orderStatus !== "Delivered"
  ).length;

  return (
    <div className="flex min-h-screen w-full flex-col bg-canvas text-ink">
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

            <a
              href="./admin.html"
              className="inline-flex min-h-[38px] items-center rounded-xl border border-white/25 bg-white/15 px-3.5 text-xs font-bold text-brand-ink no-underline transition hover:bg-white/25 sm:min-h-[42px] sm:px-4 sm:text-sm"
            >
              Owner &amp; Staff Portal
            </a>
          </div>
        </header>

        <StickyInfoBar
          config={config}
          room={room}
          roomNumbers={roomNumbers}
          onChangeRoom={setRoom}
          adminView={false}
          currentUser={null}
          activeRoomOrders={activeRoomOrders}
          onJumpToMenu={() => handleSwitchTab("menu")}
        />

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
      </div>

      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
        <div className="space-y-6">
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
      </div>

      <footer className="no-print mt-auto w-full border-t border-line bg-surface/70 py-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-ink-muted sm:px-6 lg:px-8">
          <span>
            <strong>{config.name}</strong> • {config.location} • {config.openingHours}
          </span>
          <div className="flex items-center gap-4">
            <span>{getPaymentSummary(config.payment)}</span>
            <a href="./admin.html" className="font-semibold text-ink-muted hover:text-ink">
              Owner Login
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}