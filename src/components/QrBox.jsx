import { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function QrBox({ value, size = 180, caption = "" }) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value || "https://123restaurant.local", {
      width: size,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [value, size]);

  return (
    <div className="qr-box">
      {src ? (
        <img src={src} alt={caption || "QR Code"} width={size} height={size} />
      ) : (
        <div className="qr-loading">Generating QR...</div>
      )}
      {caption && <p className="qr-caption">{caption}</p>}
    </div>
  );
}
