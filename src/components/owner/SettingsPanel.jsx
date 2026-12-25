import { useEffect, useRef, useState } from "react";
import { RESTAURANT_THEMES, getPaymentSummary } from "../../data/demoStore";
import { getNairobiDate } from "../../lib/dataService";

export default function SettingsPanel({
  config,
  menu,
  rooms,
  services,
  onUpdateConfig,
  onImportPreset,
  onResetDemo,
  onLogOwnerAction,
  onNotify,
}) {
  const [bizForm, setBizForm] = useState(config);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setBizForm(config);
  }, [config]);

  function handleSaveBusinessAndPayment(e) {
    e.preventDefault();
    const p = bizForm.payment;
    if (!p.mpesaEnabled && !p.roomBillEnabled && !p.cashEnabled && !p.cardEnabled) {
      onNotify("Keep at least one payment method enabled.");
      return;
    }
    if (p.mpesaEnabled && !p.mpesaNumber.trim()) {
      onNotify("Enter your M-Pesa Till or Paybill number.");
      return;
    }
    onUpdateConfig(bizForm);
    onLogOwnerAction(
      "Business / Payment Updated",
      `${bizForm.name} • ${getPaymentSummary(bizForm.payment)}`
    );
    onNotify("Saved business, venue & payment settings live!");
  }

  function applyTheme(themeObj) {
    const next = { ...bizForm, theme: themeObj.id };
    setBizForm(next);
    onUpdateConfig(next);
    onLogOwnerAction("Theme Changed", `#${themeObj.num} ${themeObj.name}`);
    onNotify(`Switched palette to #${themeObj.num} ${themeObj.name}`);
  }

  function handleExportPreset() {
    const payload = {
      schemaVersion: 1,
      exportedAt: getNairobiDate(0),
      config,
      menu,
      rooms,
      services,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = config.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    a.href = url;
    a.download = `${slug}-preset.json`;
    a.click();
    URL.revokeObjectURL(url);
    onLogOwnerAction("Preset Exported", `${config.name} JSON snapshot`);
    onNotify(`Saved ${slug}-preset.json`);
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        if (!parsed || typeof parsed !== "object" || !parsed.config) {
          onNotify("Invalid preset file — missing config data.");
          return;
        }
        onImportPreset(parsed);
        onLogOwnerAction("Preset Imported", parsed.config.name || file.name);
        onNotify(`Loaded preset: ${parsed.config.name || file.name}`);
      } catch {
        onNotify("Could not read JSON file. Please pick a valid preset.");
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="no-print space-y-6">
      <form
        onSubmit={handleSaveBusinessAndPayment}
        className="space-y-6 rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6"
      >
        <div>
          <h3 className="text-lg font-bold text-ink">
            Business Identity, Sticky Bar & Venue Info
          </h3>
          <p className="text-xs text-ink-muted">
            Updates the Header, Sticky Wi-Fi Bar, Venue Highlights, Guest Menu, Footer, and QR Cards.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-ink-muted">
            Business Name
            <input
              value={bizForm.name}
              onChange={(e) => setBizForm({ ...bizForm, name: e.target.value })}
              required
              className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
            />
          </label>
          <label className="block text-xs font-semibold text-ink-muted">
            Tagline
            <input
              value={bizForm.tagline}
              onChange={(e) => setBizForm({ ...bizForm, tagline: e.target.value })}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
            />
          </label>
          <label className="block text-xs font-semibold text-ink-muted">
            Location
            <input
              value={bizForm.location}
              onChange={(e) => setBizForm({ ...bizForm, location: e.target.value })}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
            />
          </label>
          <label className="block text-xs font-semibold text-ink-muted">
            WhatsApp Reception (2547...)
            <input
              value={bizForm.whatsappPhone}
              onChange={(e) => setBizForm({ ...bizForm, whatsappPhone: e.target.value })}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
            />
          </label>
          <label className="block text-xs font-semibold text-ink-muted">
            Guest Wi-Fi Name (SSID)
            <input
              value={bizForm.wifiSsid}
              onChange={(e) => setBizForm({ ...bizForm, wifiSsid: e.target.value })}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
            />
          </label>
          <label className="block text-xs font-semibold text-ink-muted">
            Guest Wi-Fi Password
            <input
              value={bizForm.wifiPass}
              onChange={(e) => setBizForm({ ...bizForm, wifiPass: e.target.value })}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
            />
          </label>
          <label className="block text-xs font-semibold text-ink-muted">
            Wi-Fi Speed Label
            <input
              value={bizForm.wifiSpeed}
              onChange={(e) => setBizForm({ ...bizForm, wifiSpeed: e.target.value })}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
            />
          </label>
          <label className="block text-xs font-semibold text-ink-muted">
            Opening Hours
            <input
              value={bizForm.openingHours}
              onChange={(e) => setBizForm({ ...bizForm, openingHours: e.target.value })}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
            />
          </label>
          <label className="block text-xs font-semibold text-ink-muted">
            Check-In / Check-Out Times
            <div className="mt-1 grid grid-cols-2 gap-2">
              <input
                value={bizForm.checkInTime}
                onChange={(e) => setBizForm({ ...bizForm, checkInTime: e.target.value })}
                className="min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
              />
              <input
                value={bizForm.checkOutTime}
                onChange={(e) => setBizForm({ ...bizForm, checkOutTime: e.target.value })}
                className="min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
              />
            </div>
          </label>
          <label className="block text-xs font-semibold text-ink-muted">
            Parking Note & Display Rating
            <div className="mt-1 grid grid-cols-3 gap-2">
              <input
                value={bizForm.parkingNote}
                onChange={(e) => setBizForm({ ...bizForm, parkingNote: e.target.value })}
                className="col-span-2 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
              />
              <input
                value={bizForm.rating}
                onChange={(e) => setBizForm({ ...bizForm, rating: e.target.value })}
                className="min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
              />
            </div>
          </label>
        </div>

        <div className="space-y-4 border-t border-line pt-5">
          <div>
            <h3 className="text-lg font-bold text-ink">Payment Methods & M-Pesa Type</h3>
            <p className="text-xs text-ink-muted">
              Toggle guest payment options and switch between Buy Goods Till and Paybill.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { key: "mpesaEnabled", label: "M-Pesa" },
              { key: "roomBillEnabled", label: "Charge to Room" },
              { key: "cashEnabled", label: "Cash on Delivery" },
              { key: "cardEnabled", label: "Card / PDQ" },
            ].map((m) => {
              const checked = Boolean(bizForm.payment[m.key]);
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() =>
                    setBizForm({
                      ...bizForm,
                      payment: { ...bizForm.payment, [m.key]: !checked },
                    })
                  }
                  className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-bold transition ${
                    checked
                      ? "border-mpesa bg-mpesa/15 text-mpesa"
                      : "border-line bg-surface-soft text-ink-muted"
                  }`}
                >
                  {checked ? "✓ " : "○ "}
                  {m.label}
                </button>
              );
            })}
          </div>

          {bizForm.payment.mpesaEnabled && (
            <div className="grid grid-cols-1 gap-4 rounded-2xl border border-mpesa/30 bg-mpesa/5 p-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-ink-muted">
                M-Pesa Payment Type
                <select
                  value={bizForm.payment.mpesaType}
                  onChange={(e) =>
                    setBizForm({
                      ...bizForm,
                      payment: { ...bizForm.payment, mpesaType: e.target.value },
                    })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                >
                  <option value="till">Buy Goods (Till Number)</option>
                  <option value="paybill">Paybill (Business + Account Number)</option>
                </select>
              </label>

              <label className="block text-xs font-semibold text-ink-muted">
                {bizForm.payment.mpesaType === "paybill" ? "Paybill Number" : "Till Number"}
                <input
                  value={bizForm.payment.mpesaNumber}
                  onChange={(e) =>
                    setBizForm({
                      ...bizForm,
                      payment: { ...bizForm.payment, mpesaNumber: e.target.value },
                    })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                />
              </label>

              <label className="block text-xs font-semibold text-ink-muted">
                Business Name on M-Pesa Prompt
                <input
                  value={bizForm.payment.mpesaAccountName}
                  onChange={(e) =>
                    setBizForm({
                      ...bizForm,
                      payment: { ...bizForm.payment, mpesaAccountName: e.target.value },
                    })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                />
              </label>

              {bizForm.payment.mpesaType === "paybill" ? (
                <label className="block text-xs font-semibold text-ink-muted">
                  Account Number / Reference Hint
                  <input
                    value={bizForm.payment.mpesaAccountRef}
                    onChange={(e) =>
                      setBizForm({
                        ...bizForm,
                        payment: { ...bizForm.payment, mpesaAccountRef: e.target.value },
                      })
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                  />
                </label>
              ) : (
                <div className="flex items-end">
                  <label className="flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink">
                    <input
                      type="checkbox"
                      checked={Boolean(bizForm.payment.requireMpesaCode)}
                      onChange={(e) =>
                        setBizForm({
                          ...bizForm,
                          payment: {
                            ...bizForm.payment,
                            requireMpesaCode: e.target.checked,
                          },
                        })
                      }
                      className="h-4 w-4 accent-emerald-600"
                    />
                    Require 10-char M-Pesa code on food checkout
                  </label>
                </div>
              )}

              {bizForm.payment.mpesaType === "paybill" && (
                <label className="flex min-h-[42px] cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={Boolean(bizForm.payment.requireMpesaCode)}
                    onChange={(e) =>
                      setBizForm({
                        ...bizForm,
                        payment: {
                          ...bizForm.payment,
                          requireMpesaCode: e.target.checked,
                        },
                      })
                    }
                    className="h-4 w-4 accent-emerald-600"
                  />
                  Require 10-char M-Pesa confirmation code before guest places food order
                </label>
              )}
            </div>
          )}
        </div>

        <button
          type="submit"
          className="min-h-[46px] cursor-pointer rounded-xl bg-accent px-6 text-sm font-bold text-accent-ink shadow-sm transition hover:opacity-90"
        >
          Save Business & Payment Settings
        </button>
      </form>

      {/* 1-CLICK JSON PRESET BACKUP / RESTORE FOR PITCHING MULTIPLE CLIENTS */}
      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-ink">Client Pitch Presets (JSON Backup & Restore)</h3>
            <p className="mt-1 text-xs text-ink-muted">
              Save a client's custom brand, Till/Paybill, theme, menu & rooms as a `.json` file and reload it in 1 click before meetings.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportPreset}
              className="min-h-[42px] cursor-pointer rounded-xl bg-brand px-4 text-xs font-bold text-brand-ink"
            >
              Save Preset (.json)
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[42px] cursor-pointer rounded-xl border border-line bg-surface-soft px-4 text-xs font-bold text-ink"
            >
              Import Preset (.json)
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-bold text-ink">Top 10 Restaurant 60-30-10 Color Palettes</h3>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {RESTAURANT_THEMES.map((t) => {
            const active = (config.theme || "bistro") === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => applyTheme(t)}
                className={`flex cursor-pointer flex-col gap-2 rounded-2xl border-2 p-4 text-left transition ${
                  active
                    ? "border-accent bg-accent/10 shadow-sm"
                    : "border-line bg-surface-soft/50 hover:bg-surface-soft"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {t.colors.map((hex, i) => (
                      <span
                        key={i}
                        style={{ backgroundColor: hex }}
                        className="h-6 w-6 rounded-full border border-black/15"
                      />
                    ))}
                  </div>
                  <span className="rounded-full bg-surface px-2.5 py-0.5 text-[10px] font-bold text-ink-muted">
                    #{t.num} • {t.badge}
                  </span>
                </div>
                <strong className="text-sm text-ink">{t.name}</strong>
                <span className="font-mono text-[11px] text-ink-muted">
                  {t.colors.join(" • ")}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-red-500/30 bg-surface p-5">
        <div>
          <h3 className="text-base font-bold text-ink">Reset Demo Workspace</h3>
          <p className="text-xs text-ink-muted">
            Restores default menu, rooms, staff PINs, and clears test orders/logs.
          </p>
        </div>

        {confirmReset ? (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onResetDemo();
                setConfirmReset(false);
                onNotify("Workspace reset to defaults");
              }}
              className="min-h-[42px] cursor-pointer rounded-xl bg-red-600 px-4 text-sm font-bold text-white"
            >
              Yes, Wipe & Reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="min-h-[42px] cursor-pointer rounded-xl border border-line bg-surface-soft px-4 text-sm font-semibold text-ink"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="min-h-[42px] cursor-pointer rounded-xl bg-red-600 px-5 text-sm font-bold text-white"
          >
            Reset Demo Data
          </button>
        )}
      </section>
    </div>
  );
}