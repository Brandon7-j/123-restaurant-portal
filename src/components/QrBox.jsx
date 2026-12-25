import { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function QrBox({ value, size = 185, caption = "" }) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value || "https://123restaurant.local", {
      width: size,
      margin: 2,
      color: { dark: "#1C1917", light: "#FFFFFF" },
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
    <div className="inline-flex flex-col items-center rounded-2xl border border-line bg-white p-3.5 text-stone-900 shadow-sm">
      {src ? (
        <img src={src} alt={caption || "QR Code"} width={size} height={size} className="rounded-lg" />
      ) : (
        <div
          style={{ width: size, height: size }}
          className="grid place-items-center text-xs text-stone-500"
        >
          Generating QR...
        </div>
      )}
      {caption && <p className="mt-2 text-center text-xs font-semibold text-stone-700">{caption}</p>}
    </div>
  );
}