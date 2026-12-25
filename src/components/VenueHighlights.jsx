import { formatKeWhatsApp } from "../data/demoStore";

export default function VenueHighlights({ config, room, onGoTab }) {
  const waPhone = formatKeWhatsApp(config.whatsappPhone);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${config.name} ${config.location || ""}`.trim()
  )}`;

  return (
    <section className="no-print grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-xs">
        <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
          Dining & Grill Hours
        </div>
        <div className="mt-1 text-sm font-bold text-ink">{config.openingHours}</div>
        <button
          type="button"
          onClick={() => onGoTab("menu")}
          className="mt-2 cursor-pointer text-xs font-bold text-accent hover:underline"
        >
          Order Room Service →
        </button>
      </div>

      <div className="rounded-2xl border border-line bg-surface p-4 shadow-xs">
        <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
          Check-In & Check-Out
        </div>
        <div className="mt-1 text-sm font-bold text-ink">
          In {config.checkInTime} • Out {config.checkOutTime}
        </div>
        <button
          type="button"
          onClick={() => onGoTab("rooms")}
          className="mt-2 cursor-pointer text-xs font-bold text-accent hover:underline"
        >
          View Suites & Rates →
        </button>
      </div>

      <div className="rounded-2xl border border-line bg-surface p-4 shadow-xs">
        <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
          Location & Parking
        </div>
        <div className="mt-1 text-sm font-bold text-ink">{config.location}</div>
        <div className="text-xs text-ink-muted">{config.parkingNote}</div>
        <a
          href={mapsUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-block text-xs font-bold text-accent no-underline hover:underline"
        >
          Open in Google Maps →
        </a>
      </div>

      <div className="rounded-2xl border border-line bg-surface p-4 shadow-xs">
        <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
          Guest Rating & Help
        </div>
        <div className="mt-1 text-sm font-bold text-ink">
          {config.rating} ★ • Fiber {config.wifiSpeed || "50 Mbps"}
        </div>
        <div className="mt-2 flex flex-wrap gap-3 text-xs font-bold">
          <button
            type="button"
            onClick={() => onGoTab("housekeeping")}
            className="cursor-pointer text-accent hover:underline"
          >
            Housekeeping
          </button>
          {waPhone && (
            <a
              href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                `Hello ${config.name}, messaging from Room ${room}.`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="text-mpesa no-underline hover:underline"
            >
              WhatsApp Desk →
            </a>
          )}
        </div>
      </div>
    </section>
  );
}