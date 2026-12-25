import { useEffect, useState } from "react";
import QrBox from "./QrBox";
import { formatKeWhatsApp, getPaymentSummary } from "../data/demoStore";

export default function StickyInfoBar({
  config,
  room,
  roomNumbers,
  onChangeRoom,
  adminView,
  currentUser,
  activeRoomOrders,
  onJumpToMenu,
}) {
  const [copiedField, setCopiedField] = useState("");
  const [qrOpen, setQrOpen] = useState(false);

  const payment = config.payment || {};
  const waPhone = formatKeWhatsApp(config.whatsappPhone);
  const wifiQrString = `WIFI:T:${config.wifiSecurity || "WPA"};S:${config.wifiSsid};P:${config.wifiPass};;`;

  function copyValue(key, text) {
    navigator.clipboard?.writeText(String(text || ""));
    setCopiedField(key);
    setTimeout(() => setCopiedField(""), 1800);
  }

  useEffect(() => {
    if (!qrOpen) return;
    function onKey(e) {
      if (e.key === "Escape") setQrOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [qrOpen]);

  return (
    <>
      <div className="no-print sticky top-0 z-40 w-full border-b border-line bg-surface/95 backdrop-blur-md shadow-xs">
        <div className="no-scrollbar mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-4 py-2.5 sm:px-6 lg:px-8">
          {/* 1. INLINE WI-FI SSID + PASSWORD + COPY + QR */}
          <div className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line bg-surface-soft px-3 py-1.5 text-xs">
            <span className="h-2 w-2 rounded-full bg-mpesa" title="Wi-Fi Online" />
            <span className="font-bold text-ink">Wi-Fi:</span>
            <span className="font-mono font-semibold text-ink">{config.wifiSsid}</span>
            <span className="text-ink-muted">|</span>
            <span className="text-ink-muted">Pass:</span>
            <span className="font-mono font-bold text-ink">{config.wifiPass}</span>
            <button
              type="button"
              onClick={() => copyValue("wifi", config.wifiPass)}
              className="cursor-pointer rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-ink transition hover:opacity-90"
            >
              {copiedField === "wifi" ? "Copied!" : "Copy"}
            </button>
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="cursor-pointer rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11px] font-bold text-ink transition hover:opacity-85"
            >
              QR
            </button>
          </div>

          {/* 2. INLINE M-PESA / PAYMENT DETAIL + COPY */}
          <div className="inline-flex shrink-0 items-center gap-2 rounded-full border border-mpesa/30 bg-mpesa/10 px-3 py-1.5 text-xs">
            <span className="font-bold text-mpesa">
              {payment.mpesaEnabled
                ? payment.mpesaType === "paybill"
                  ? `Paybill: ${payment.mpesaNumber}`
                  : `Till: ${payment.mpesaNumber}`
                : getPaymentSummary(payment)}
            </span>
            {payment.mpesaEnabled && (
              <button
                type="button"
                onClick={() => copyValue("mpesa", String(payment.mpesaNumber).replace(/\s+/g, ""))}
                className="cursor-pointer rounded-full bg-mpesa px-2.5 py-0.5 text-[11px] font-bold text-white transition hover:opacity-90"
              >
                {copiedField === "mpesa" ? "Copied!" : "Copy"}
              </button>
            )}
          </div>

          {/* 3. HOURS INLINE */}
          <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface-soft px-3 py-1.5 text-xs text-ink">
            <span className="font-semibold text-ink-muted">Open:</span>
            <span className="font-semibold">{config.openingHours}</span>
          </div>

          {/* 4. GUEST ROOM QUICK SWITCHER OR STAFF ACCESS BADGE */}
          {!adminView ? (
            <label className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-brand px-3 py-1 text-xs font-bold text-brand-ink">
              <span>Room</span>
              <select
                value={room}
                onChange={(e) => onChangeRoom(e.target.value)}
                aria-label="Active room number"
                className="cursor-pointer bg-transparent font-extrabold text-brand-ink focus:outline-none"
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
          ) : (
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                currentUser?.role === "owner"
                  ? "bg-brand text-brand-ink"
                  : currentUser?.role === "reception"
                  ? "border border-accent/40 bg-accent/15 text-accent"
                  : "border border-line bg-surface-soft text-ink-muted"
              }`}
            >
              {currentUser?.role === "owner"
                ? "Owner • Read & Write"
                : currentUser?.role === "reception"
                ? "Reception • Read-Only"
                : "Staff Sign-In"}
            </span>
          )}

          {/* 5. ACTIVE ROOM ORDER PILL */}
          {!adminView && activeRoomOrders > 0 && (
            <button
              type="button"
              onClick={onJumpToMenu}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-xs font-bold text-accent-ink"
            >
              {activeRoomOrders} Active Order{activeRoomOrders === 1 ? "" : "s"}
            </button>
          )}

          {/* 6. WHATSAPP CONCIERGE LINK */}
          {waPhone && (
            <a
              href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                `Hello ${config.name} Reception! I need assistance${!adminView ? ` in Room ${room}` : ""}.`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-mpesa px-3 py-1.5 text-xs font-bold text-white no-underline transition hover:opacity-90"
            >
              WhatsApp Help
            </a>
          )}
        </div>
      </div>

      {/* WI-FI AUTO-JOIN QR MODAL */}
      {qrOpen && (
        <div
          className="no-print fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setQrOpen(false)}
        >
          <div
            className="w-full max-w-sm space-y-4 rounded-3xl border border-line bg-surface p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="text-left">
                <h3 className="text-lg font-bold text-ink">Scan to Join Wi-Fi</h3>
                <p className="text-xs text-ink-muted">
                  {config.name} • {config.wifiSpeed || "50 Mbps"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQrOpen(false)}
                aria-label="Close Wi-Fi QR modal"
                className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-line bg-surface-soft text-lg font-bold text-ink"
              >
                ×
              </button>
            </div>

            <div className="flex justify-center">
              <QrBox value={wifiQrString} size={200} caption="Point phone camera to connect" />
            </div>

            <div className="rounded-2xl border border-line bg-surface-soft p-3 text-xs text-ink">
              <div>
                Network: <strong className="font-mono">{config.wifiSsid}</strong>
              </div>
              <div className="mt-1">
                Password: <strong className="font-mono">{config.wifiPass}</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => copyValue("modal-wifi", config.wifiPass)}
              className="min-h-[44px] w-full cursor-pointer rounded-xl bg-accent font-bold text-accent-ink"
            >
              {copiedField === "modal-wifi" ? "✓ Password Copied!" : "Copy Wi-Fi Password"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}