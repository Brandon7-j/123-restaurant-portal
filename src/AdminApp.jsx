import { useEffect, useRef, useState } from "react";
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
import OwnerDashboard from "./components/OwnerDashboard";

const SESSION_KEY = "r123_active_staff_session_v1";

function hasNewId(prevSet, nextList) {
  return Array.isArray(nextList) && nextList.some((item) => item?.id && !prevSet.has(item.id));
}

export default function AdminApp() {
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
      // Ignore
    }
  }, [activeStaffId]);

  useEffect(() => {
    const validTheme = RESTAURANT_THEMES.some((t) => t.id === config.theme)
      ? config.theme
      : "bistro";
    document.title = `${config.name} — Owner Dashboard`;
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

  // Live sync whenever a customer submits an order, booking, or service request in index.html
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

  function handleAddAudit(entry) {
    const stamped = {
      id: "LOG-" + Date.now() + Math.floor(Math.random() * 100),
      ...entry,
      at: getNairobiTime(),
    };
    setAuditLog((prev) => [stamped, ...prev].slice(0, 100));
  }

  function handleSimulateOrder() {
    setOrders((prev) => [
      {
        id: "ORD-" + Math.floor(1000 + Math.random() * 9000),
        room: "104",
        customerName: "Grace Wanjiku",
        phone: "0712345678",
        items: [
          { name: "Signature Mbuzi Choma (1/2 Kg)", qty: 1, price: 1100 },
          { name: "Dawa Hot Honey-Lemon-Ginger", qty: 1, price: 250 },
        ],
        totalKes: 1350,
        paymentMethod: "Room Bill",
        paymentStatus: "Unpaid",
        orderStatus: "Pending",
        note: "Extra kachumbari please",
        createdDate: getNairobiDate(),
        createdAt: getNairobiTime(),
      },
      ...prev,
    ]);
    playOrderChime();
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

  return (
    <div className="flex min-h-screen w-full flex-col bg-canvas text-ink">
      <div className="no-print sticky top-0 z-40 w-full shadow-sm">
        <header className="w-full bg-brand text-brand-ink">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-3.5 lg:px-8">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/25 bg-accent font-display text-xs font-extrabold tracking-wider text-accent-ink shadow-sm">
                {config.name.slice(0, 3).toUpperCase()}
              </div>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-brand-ink sm:text-2xl">
                  {config.name} — Staff &amp; Owner Portal
                </h1>
                <p className="text-[11px] text-brand-ink/80 sm:text-xs">
                  Live Two-Tab Demo Sync • Owner Full Write / Reception Read-Only
                </p>
              </div>
            </div>

            <a
              href="./index.html"
              className="inline-flex min-h-[38px] items-center rounded-xl border border-white/25 bg-white/15 px-3.5 text-xs font-bold text-brand-ink no-underline transition hover:bg-white/25 sm:min-h-[42px] sm:text-sm"
            >
              ← Guest View
            </a>
          </div>
        </header>

        <StickyInfoBar
          config={config}
          room="104"
          roomNumbers={rooms.map((r) => r.roomNumber)}
          onChangeRoom={() => {}}
          adminView
          currentUser={currentUser}
          activeRoomOrders={0}
          onJumpToMenu={() => {}}
        />
      </div>

      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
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
          onUpdateRequest={ownerOnly((id, patch) =>
            setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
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
      </div>

      <footer className="no-print mt-auto w-full border-t border-line bg-surface/70 py-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-ink-muted sm:px-6 lg:px-8">
          <span>
            <strong>{config.name}</strong> • Owner &amp; Staff Portal
          </span>
          <span>{getPaymentSummary(config.payment)}</span>
        </div>
      </footer>
    </div>
  );
}