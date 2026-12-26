import { useState } from "react";
import QrBox from "../QrBox";
import { getPaymentSummary } from "../../data/demoStore";

function TentCard({ config, roomNumber, roomUrl, compact = false }) {
  return (
    <div
      className={`qr-tent-card mx-auto w-full rounded-3xl border-4 border-brand bg-white text-center text-stone-900 shadow-lg ${
        compact ? "max-w-xs p-5" : "max-w-sm p-7"
      }`}
    >
      <div className="font-display text-sm font-extrabold tracking-widest text-accent">
        {config.name.toUpperCase()}
      </div>
      <div
        className={`mt-1 font-display font-extrabold text-stone-900 ${
          compact ? "text-2xl" : "text-3xl"
        }`}
      >
        ROOM {roomNumber || "101"}
      </div>
      <p className="mt-1 mb-3 text-xs text-stone-600">
        Scan for Free Wi-Fi, Menu & Room Service
      </p>
      <QrBox value={roomUrl} size={compact ? 155 : 195} />
      <div className="mt-3 text-xs text-stone-700">
        Wi-Fi: <strong>{config.wifiSsid}</strong> • Pass: <strong>{config.wifiPass}</strong>
      </div>
      <div className="mt-2 inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
        {getPaymentSummary(config.payment)}
      </div>
    </div>
  );
}

export default function QrCardsPanel({ config, rooms, onNotify }) {
  const [qrRoom, setQrRoom] = useState(() => rooms[0]?.roomNumber || "104");
  const [mode, setMode] = useState("single"); // "single" | "bulk"
  const [copiedUrl, setCopiedUrl] = useState(false);

  const baseUrl = `${window.location.origin}${window.location.pathname.replace(/admin\.html$/i, "")}`;
  const singleUrl = `${baseUrl}?room=${encodeURIComponent(qrRoom.trim() || "101")}`;

  function handlePrintQr() {
    document.body.dataset.printMode = "qr";
    const cleanup = () => {
      delete document.body.dataset.printMode;
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
    setTimeout(cleanup, 1500);
  }

  return (
    <section className="printable-qr-section space-y-6 rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-8">
      <div className="no-print space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-ink">Bedside Room QR Tent Cards</h3>
            <p className="text-sm text-ink-muted">
              Print one room card or a bulk A4 print sheet (4 cards/page) for the whole lodge.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setMode(mode === "single" ? "bulk" : "single")}
              className="min-h-[42px] cursor-pointer rounded-xl border border-line bg-surface-soft px-4 text-xs font-bold text-ink"
            >
              {mode === "single"
                ? `Bulk A4 Sheet (${rooms.length} Rooms)`
                : "← Single Room Mode"}
            </button>
            <button
              type="button"
              onClick={handlePrintQr}
              className="min-h-[42px] cursor-pointer rounded-xl bg-accent px-5 text-sm font-bold text-accent-ink shadow-xs"
            >
              {mode === "bulk" ? `Print All ${rooms.length} Cards (A4)` : "Print Single Card"}
            </button>
          </div>
        </div>

        {mode === "single" && (
          <>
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
                placeholder="Preview Room / Table #"
                className="min-h-[42px] w-44 rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(singleUrl);
                  setCopiedUrl(true);
                  onNotify(`Copied Room ${qrRoom} link`);
                  setTimeout(() => setCopiedUrl(false), 2000);
                }}
                className="min-h-[42px] cursor-pointer rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink"
              >
                {copiedUrl ? "✓ Link Copied!" : "Copy Room Link"}
              </button>
            </div>
          </>
        )}
      </div>

      {mode === "single" ? (
        <TentCard config={config} roomNumber={qrRoom} roomUrl={singleUrl} />
      ) : (
        <div className="qr-bulk-grid grid grid-cols-1 gap-6 sm:grid-cols-2">
          {rooms.map((r) => (
            <TentCard
              key={r.id}
              config={config}
              roomNumber={r.roomNumber}
              roomUrl={`${baseUrl}?room=${encodeURIComponent(r.roomNumber)}`}
              compact
            />
          ))}
        </div>
      )}
    </section>
  );
}