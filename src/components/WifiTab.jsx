import { useState } from "react";
import QrBox from "./QrBox";

export default function WifiTab({ config, room }) {
  const [copied, setCopied] = useState(false);
  const wifiQrString = `WIFI:T:${config.wifiSecurity || "WPA"};S:${config.wifiSsid};P:${config.wifiPass};;`;

  function copyPassword() {
    navigator.clipboard?.writeText(config.wifiPass);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink sm:text-2xl">Guest Wi-Fi Access</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Complimentary high-speed fiber for Room <strong>{room}</strong>
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-mpesa/15 px-3.5 py-1.5 text-xs font-bold text-mpesa">
          <span className="h-2 w-2 rounded-full bg-mpesa" /> Online • {config.wifiSpeed || "50 Mbps"}
        </span>
      </div>

      <div className="mt-6 grid grid-cols-1 items-center gap-6 md:grid-cols-12">
        <div className="space-y-4 md:col-span-7">
          <div className="rounded-2xl border border-line bg-surface-soft p-4">
            <div className="text-xs font-semibold text-ink-muted">Network Name (SSID)</div>
            <div className="mt-1 font-mono text-base font-bold text-ink">{config.wifiSsid}</div>
          </div>

          <div className="rounded-2xl border border-line bg-surface-soft p-4">
            <div className="text-xs font-semibold text-ink-muted">Password</div>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-base font-bold text-ink">{config.wifiPass}</span>
              <button
                type="button"
                onClick={copyPassword}
                className="min-h-[40px] cursor-pointer rounded-xl bg-accent px-4 text-sm font-bold text-accent-ink transition hover:opacity-90"
              >
                {copied ? "✓ Copied!" : "Copy Password"}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-accent/30 bg-accent/10 p-4 text-xs leading-relaxed text-ink">
            <strong>Quick Connect:</strong> Open your phone camera and point at the QR code to join
            automatically—or use the sticky Wi-Fi bar at the top of any page.
          </div>
        </div>

        <div className="flex justify-center md:col-span-5">
          <QrBox
            value={wifiQrString}
            size={200}
            caption="Scan with phone camera to join Wi-Fi"
          />
        </div>
      </div>
    </section>
  );
}