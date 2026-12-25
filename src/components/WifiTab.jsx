import { useState } from "react";
import QrBox from "./QrBox";

export default function WifiTab({ config, room }) {
  const [copied, setCopied] = useState(false);

  const wifiQrString = `WIFI:T:${config.wifiSecurity};S:${config.wifiSsid};P:${config.wifiPass};;`;

  function copyPassword() {
    navigator.clipboard?.writeText(config.wifiPass);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Guest Wi-Fi Access</h2>
          <p className="muted small">Complimentary high-speed fiber for Room {room}</p>
        </div>
        <span className="pill pill-green">Online • 50 Mbps</span>
      </div>

      <div className="wifi-grid">
        <div className="wifi-details">
          <div className="info-row">
            <span className="label">Network Name (SSID)</span>
            <strong className="mono">{config.wifiSsid}</strong>
          </div>

          <div className="info-row">
            <span className="label">Password</span>
            <div className="inline-copy">
              <strong className="mono">{config.wifiPass}</strong>
              <button type="button" className="btn btn-amber" onClick={copyPassword}>
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>

          <div className="tip-box">
            <strong>Quick Connect:</strong> Point your phone camera at the QR code to join automatically, or tap <em>Copy</em> and paste into your Wi-Fi settings.
          </div>
        </div>

        <QrBox
          value={wifiQrString}
          size={190}
          caption="Scan with phone camera to join Wi-Fi"
        />
      </div>
    </section>
  );
}
