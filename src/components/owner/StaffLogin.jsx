import { useEffect, useState } from "react";

export default function StaffLogin({ config, activeStaff, onSelectUser }) {
  const [selectedStaffId, setSelectedStaffId] = useState(
    () => activeStaff[0]?.id || "st-owner"
  );
  const [pin, setPin] = useState("");
  const [pinErr, setPinErr] = useState("");

  useEffect(() => {
    if (!activeStaff.some((s) => s.id === selectedStaffId) && activeStaff[0]) {
      setSelectedStaffId(activeStaff[0].id);
    }
  }, [activeStaff, selectedStaffId]);

  const selectedObj = activeStaff.find((s) => s.id === selectedStaffId);

  function handleUnlock(e) {
    e.preventDefault();
    if (!selectedObj) {
      setPinErr("Select a valid staff account.");
      return;
    }
    if (pin.trim() === selectedObj.pin) {
      onSelectUser(selectedObj.id);
      setPin("");
      setPinErr("");
    } else {
      setPinErr(`Incorrect PIN for ${selectedObj.name}.`);
    }
  }

  function quickDemoLogin(role) {
    const match = activeStaff.find((s) => s.role === role);
    if (!match) return;
    onSelectUser(match.id);
    setPin("");
    setPinErr("");
  }

  return (
    <section className="mx-auto my-8 max-w-lg space-y-5 rounded-3xl border border-line bg-surface p-6 shadow-md sm:p-8">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand text-brand-ink">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      </div>

      <div className="text-center">
        <h2 className="text-xl font-bold text-ink">{config.name} — Staff Portal</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Only the <strong>Owner</strong> has write access. <strong>Reception Staff</strong> is strictly read-only.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {activeStaff.map((s) => {
          const active = s.id === selectedStaffId;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setSelectedStaffId(s.id);
                setPinErr("");
              }}
              className={`cursor-pointer rounded-2xl border-2 p-3.5 text-left transition ${
                active
                  ? "border-accent bg-accent/10"
                  : "border-line bg-surface-soft/50 hover:bg-surface-soft"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="text-sm text-ink">{s.name}</strong>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    s.role === "owner"
                      ? "bg-brand text-brand-ink"
                      : "border border-line bg-surface text-ink-muted"
                  }`}
                >
                  {s.role === "owner" ? "Write" : "Read-Only"}
                </span>
              </div>
              <div className="mt-1 text-xs text-ink-muted">{s.shift}</div>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleUnlock} className="space-y-3">
        <label className="block text-xs font-semibold text-ink-muted">
          PIN for {selectedObj?.name || "Account"}{" "}
          <span className="font-normal">
            (Demo: {selectedObj?.role === "owner" ? "1234" : "2222"})
          </span>
          <input
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="Enter PIN"
            maxLength={6}
            className="mt-1 min-h-[46px] w-full rounded-xl border border-line bg-surface-soft px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </label>
        <button
          type="submit"
          className="min-h-[48px] w-full cursor-pointer rounded-xl bg-accent font-bold text-accent-ink shadow-sm transition hover:opacity-90"
        >
          Sign In ({selectedObj?.role === "owner" ? "Owner — Full Write" : "Staff — Read-Only"})
        </button>
      </form>

      <div className="grid grid-cols-1 gap-2 border-t border-line pt-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => quickDemoLogin("reception")}
          className="min-h-[42px] cursor-pointer rounded-xl border border-line bg-surface-soft px-3 text-xs font-bold text-ink transition hover:opacity-85"
        >
          Demo: Reception (Read-Only)
        </button>
        <button
          type="button"
          onClick={() => quickDemoLogin("owner")}
          className="min-h-[42px] cursor-pointer rounded-xl bg-brand px-3 text-xs font-bold text-brand-ink transition hover:opacity-90"
        >
          Demo: Owner (Full Write)
        </button>
      </div>

      {pinErr && (
        <p role="alert" className="text-center text-xs font-semibold text-red-600">
          {pinErr}
        </p>
      )}
    </section>
  );
}