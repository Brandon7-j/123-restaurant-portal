import { useEffect, useState } from "react";
import { getPaymentSummary } from "../data/demoStore";
import { unlockOrderChime } from "../lib/sound";
import StaffLogin from "./owner/StaffLogin";
import QueuePanel from "./owner/QueuePanel";
import KotPrintModal from "./owner/KotPrintModal";
import RoomsPanel from "./owner/RoomsPanel";
import MenuPanel from "./owner/MenuPanel";
import ServicesPanel from "./owner/ServicesPanel";
import QrCardsPanel from "./owner/QrCardsPanel";
import FinancePanel from "./owner/FinancePanel";
import SettingsPanel from "./owner/SettingsPanel";
import StaffPanel from "./owner/StaffPanel";

export default function OwnerDashboard({
  config,
  menu,
  rooms,
  services,
  orders,
  bookings,
  requests,
  dndRooms,
  staffAccounts,
  auditLog,
  currentUser,
  onSelectUser,
  onSignOut,
  chimeReady,
  onEnableChime,
  onUpdateConfig,
  onUpdateOrder,
  onDeleteOrder,
  onUpdateBooking,
  onDeleteBooking,
  onUpdateRequest,
  onDeleteRequest,
  onAddMenuItem,
  onUpdateMenuItem,
  onDeleteMenuItem,
  onAddRoom,
  onUpdateRoom,
  onDeleteRoom,
  onAddService,
  onUpdateService,
  onDeleteService,
  onUpdateStaffAccounts,
  onAddAudit,
  onSimulateOrder,
  onImportPreset,
  onResetDemo,
}) {
  const [section, setSection] = useState("queue");
  const [toast, setToast] = useState("");
  const [kotOrder, setKotOrder] = useState(null);

  const isOwner = currentUser?.role === "owner";
  const activeStaff = staffAccounts.filter((s) => s.active);

  useEffect(() => {
    const ownerOnlyTabs = ["finance", "settings", "staff"];
    if (currentUser && !isOwner && ownerOnlyTabs.includes(section)) {
      setSection("queue");
    }
  }, [currentUser, isOwner, section]);

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }

  function logOwnerAction(action, detail) {
    if (!isOwner || !currentUser) return;
    onAddAudit({
      actorName: currentUser.name,
      actorRole: "Owner",
      action,
      detail,
    });
  }

  if (!currentUser) {
    return (
      <StaffLogin
        config={config}
        activeStaff={activeStaff}
        onSelectUser={(id) => {
          onSelectUser(id);
          setSection("queue");
        }}
      />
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
    bookings.filter((b) => b.paymentStatus === "Paid").reduce((s, b) => s + b.totalKes, 0) +
    requests.filter((r) => Number(r.price || 0) > 0 && r.paymentStatus === "Paid").reduce((s, r) => s + Number(r.price || 0), 0);
  const unpaidAmount =
    orders.filter((o) => o.paymentStatus !== "Paid").reduce((s, o) => s + o.totalKes, 0) +
    unpaidBookings.reduce((s, b) => s + b.totalKes, 0) +
    requests.filter((r) => Number(r.price || 0) > 0 && r.paymentStatus !== "Paid").reduce((s, r) => s + Number(r.price || 0), 0);
  const availableRooms = rooms.filter((r) => r.status === "Available").length;
  const activeDnd = Object.entries(dndRooms)
    .filter(([, v]) => v)
    .map(([r]) => r);

  const navTabs = isOwner
    ? [
        { id: "queue", label: "Live Queue", badge: actionCount },
        { id: "rooms", label: "Rooms", badge: unpaidBookings.length },
        { id: "menu", label: `Menu (${menu.filter((m) => m.available).length}/${menu.length})`, badge: 0 },
        { id: "services", label: `Services (${services.length})`, badge: 0 },
        { id: "qr", label: "QR Cards", badge: 0 },
        { id: "finance", label: "Finance & Log", badge: 0 },
        { id: "settings", label: "Business & Pay", badge: 0 },
        { id: "staff", label: "Staff & Access", badge: 0 },
      ]
    : [
        { id: "queue", label: "Live Queue (View)", badge: actionCount },
        { id: "rooms", label: "Rooms (View)", badge: unpaidBookings.length },
        { id: "menu", label: `Menu (${menu.filter((m) => m.available).length}/${menu.length})`, badge: 0 },
        { id: "services", label: `Services (${services.length})`, badge: 0 },
        { id: "qr", label: "QR Cards", badge: 0 },
      ];

  return (
    <div className="space-y-6">
      {toast && (
        <div className="no-print fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-2xl bg-mpesa px-5 py-3 text-sm font-bold text-white shadow-xl">
          <span>✓</span> <span>{toast}</span>
        </div>
      )}

      <div className="app-shell-print-hide space-y-6">
        {!isOwner && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-accent/40 bg-accent/12 px-4 py-3 text-xs text-ink sm:text-sm">
            <div>
              <strong>Read-Only Mode ({currentUser.name}):</strong> Monitor orders, bookings, rooms,
              menu, services, and print KOT receipts or QR cards. <strong>Only the Owner</strong>{" "}
              has write access.
            </div>
            <span className="rounded-full bg-surface px-2.5 py-1 text-[11px] font-bold uppercase text-accent">
              No Write Access
            </span>
          </div>
        )}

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
                    isOwner
                      ? "bg-brand text-brand-ink"
                      : "border border-line bg-surface-soft text-ink-muted"
                  }`}
                >
                  {isOwner ? "Owner • All Write Roles" : "Reception Staff • Read-Only"}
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
                  notify("Browser alert chime enabled");
                }}
                className={`min-h-[40px] cursor-pointer rounded-xl px-3.5 text-xs font-bold transition ${
                  chimeReady
                    ? "bg-mpesa text-white"
                    : "border border-line bg-surface-soft text-ink hover:opacity-85"
                }`}
              >
                {chimeReady ? "🔔 Chime On" : "🔇 Chime"}
              </button>

              {isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    onSimulateOrder();
                    logOwnerAction("Test Order Simulated", "Sample Room 104 order");
                    setSection("queue");
                    notify("Incoming test order simulated!");
                  }}
                  className="min-h-[40px] cursor-pointer rounded-xl bg-accent px-3.5 text-xs font-bold text-accent-ink shadow-xs transition hover:opacity-90"
                >
                  + Simulate Order
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  setSection("queue");
                }}
                className="min-h-[40px] cursor-pointer rounded-xl border border-line bg-surface-soft px-3.5 text-xs font-bold text-ink hover:opacity-85"
              >
                Switch User
              </button>
            </div>
          </div>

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
              <div className="text-[11px] text-ink-muted">Awaiting Owner verification</div>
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

        {section === "queue" && (
          <QueuePanel
            config={config}
            isOwner={isOwner}
            orders={orders}
            requests={requests}
            actionCount={actionCount}
            onUpdateOrder={onUpdateOrder}
            onDeleteOrder={onDeleteOrder}
            onUpdateRequest={onUpdateRequest}
            onDeleteRequest={onDeleteRequest}
            onSimulateOrder={onSimulateOrder}
            onOpenKot={setKotOrder}
            onLogOwnerAction={logOwnerAction}
            onNotify={notify}
          />
        )}

        {section === "rooms" && (
          <RoomsPanel
            isOwner={isOwner}
            rooms={rooms}
            bookings={bookings}
            onAddRoom={onAddRoom}
            onUpdateRoom={onUpdateRoom}
            onDeleteRoom={onDeleteRoom}
            onUpdateBooking={onUpdateBooking}
            onDeleteBooking={onDeleteBooking}
            onLogOwnerAction={logOwnerAction}
            onNotify={notify}
          />
        )}

        {section === "menu" && (
          <MenuPanel
            isOwner={isOwner}
            menu={menu}
            onAddMenuItem={onAddMenuItem}
            onUpdateMenuItem={onUpdateMenuItem}
            onDeleteMenuItem={onDeleteMenuItem}
            onLogOwnerAction={logOwnerAction}
            onNotify={notify}
          />
        )}

        {section === "services" && (
          <ServicesPanel
            isOwner={isOwner}
            services={services}
            onAddService={onAddService}
            onUpdateService={onUpdateService}
            onDeleteService={onDeleteService}
            onLogOwnerAction={logOwnerAction}
            onNotify={notify}
          />
        )}

        {section === "qr" && (
          <QrCardsPanel config={config} rooms={rooms} onNotify={notify} />
        )}

        {isOwner && section === "finance" && (
          <FinancePanel
            config={config}
            orders={orders}
            bookings={bookings}
            requests={requests}
            auditLog={auditLog}
            onLogOwnerAction={logOwnerAction}
            onNotify={notify}
          />
        )}

        {isOwner && section === "settings" && (
          <SettingsPanel
            config={config}
            menu={menu}
            rooms={rooms}
            services={services}
            onUpdateConfig={onUpdateConfig}
            onImportPreset={onImportPreset}
            onResetDemo={onResetDemo}
            onLogOwnerAction={logOwnerAction}
            onNotify={notify}
          />
        )}

        {isOwner && section === "staff" && (
          <StaffPanel
            staffAccounts={staffAccounts}
            onUpdateStaffAccounts={onUpdateStaffAccounts}
            onLogOwnerAction={logOwnerAction}
            onNotify={notify}
          />
        )}
      </div>

      {kotOrder && (
        <KotPrintModal
          order={kotOrder}
          config={config}
          onClose={() => setKotOrder(null)}
        />
      )}
    </div>
  );
}