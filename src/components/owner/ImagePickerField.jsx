import { useRef, useState } from "react";
import { compressImageFile } from "../../lib/imageUpload";

export default function ImagePickerField({
  value = "",
  onChange,
  label = "Photo (Upload from device or paste URL)",
}) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function handleFileSelect(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErr("");
    setBusy(true);
    try {
      const dataUrl = await compressImageFile(file);
      onChange(dataUrl);
    } catch (uploadErr) {
      setErr(uploadErr?.message || "Could not process image.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="text-xs font-semibold text-ink-muted">{label}</div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="url"
          value={value.startsWith("data:") ? "" : value}
          onChange={(e) => {
            setErr("");
            onChange(e.target.value);
          }}
          placeholder={
            value.startsWith("data:")
              ? "Uploaded photo saved (paste URL to replace)"
              : "https://... or tap Upload Photo"
          }
          className="min-h-[42px] min-w-[180px] flex-1 rounded-xl border border-line bg-surface px-3 text-xs text-ink"
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
          className="min-h-[42px] cursor-pointer rounded-xl bg-brand px-3.5 text-xs font-bold text-brand-ink transition hover:opacity-90 disabled:opacity-50"
        >
          {busy ? "Compressing..." : "Upload Photo"}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => {
              setErr("");
              onChange("");
            }}
            className="min-h-[42px] cursor-pointer rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-red-600"
          >
            Clear
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {err && <p className="text-xs font-semibold text-red-600">{err}</p>}

      {value && (
        <div className="inline-flex items-center gap-3 rounded-xl border border-line bg-surface p-2">
          <img
            src={value}
            alt="Preview"
            className="h-14 w-20 rounded-lg object-cover"
          />
          <span className="text-[11px] font-medium text-ink-muted">
            {value.startsWith("data:")
              ? `Uploaded & compressed (~${Math.round((value.length * 0.75) / 1024)} KB)`
              : "External image URL active"}
          </span>
        </div>
      )}
    </div>
  );
}