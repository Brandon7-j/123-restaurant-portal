import { useEffect, useRef, useState } from "react";
import { getPaymentSummary } from "../../data/demoStore";

export default function KotPrintModal({ order, config, onClose }) {
  const [slipType, setSlipType] = useState("receipt");
  const modalRef = useRef(null);
  const closeBtnRef = useRef(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    closeBtnRef.current?.focus();

    function onKeyDown(e) {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab" && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  function handlePrintSlip() {
    document.body.dataset.printMode = "kot";
    const cleanup = () => {
      delete document.body.dataset.printMode;
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
    setTimeout(cleanup, 1500);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="kot-modal-title"
      className="kot-print-backdrop fixed inset-0 z-50 grid place-items-center bg-black/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        className="w-full max-w-md space-y-4 rounded-3xl border border-line bg-surface p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="no-print flex items-center justify-between gap-2">
          <div>
            <h3 id="kot-modal-title" className="text-base font-bold text-ink">
              80mm Thermal Print Preview
            </h3>
            <p className="text-xs text-ink-muted">Order {order.id} • Room {order.room}</p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close receipt preview"
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-line bg-surface-soft text-lg font-bold text-ink"
          >
            ×
          </button>
        </div>

        <div className="no-print grid grid-cols-2 gap-2 rounded-xl bg-surface-soft p-1">
          <button
            type="button"
            onClick={() => setSlipType("receipt")}
            className={`min-h-[38px] cursor-pointer rounded-lg text-xs font-bold transition ${
              slipType === "receipt"
                ? "bg-brand text-brand-ink shadow-xs"
                : "text-ink-muted"
            }`}
          >
            Guest Receipt
          </button>
          <button
            type="button"
            onClick={() => setSlipType("kot")}
            className={`min-h-[38px] cursor-pointer rounded-lg text-xs font-bold transition ${
              slipType === "kot"
                ? "bg-brand text-brand-ink shadow-xs"
                : "text-ink-muted"
            }`}
          >
            Kitchen Ticket (KOT)
          </button>
        </div>

        <div className="kot-print-target mx-auto w-full max-w-[300px] rounded-xl border border-dashed border-stone-400 bg-white p-4 font-mono text-xs text-stone-900">
          <div className="border-b border-dashed border-stone-400 pb-2 text-center">
            <div className="text-sm font-extrabold uppercase tracking-wide">{config.name}</div>
            <div className="text-[11px] text-stone-600">{config.location}</div>
            <div className="mt-1 inline-block border border-stone-900 px-2 py-0.5 text-[11px] font-bold uppercase">
              {slipType === "kot" ? "KITCHEN ORDER TICKET" : "GUEST RECEIPT"}
            </div>
          </div>

          <div className="space-y-0.5 border-b border-dashed border-stone-400 py-2 text-[11px]">
            <div className="flex justify-between">
              <span>Order:</span>
              <strong>{order.id}</strong>
            </div>
            <div className="flex justify-between">
              <span>Room / Table:</span>
              <strong>ROOM {order.room}</strong>
            </div>
            <div className="flex justify-between">
              <span>Guest:</span>
              <span>{order.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span>Date / Time:</span>
              <span>
                {order.createdDate ? `${order.createdDate} ` : ""}
                {order.createdAt}
              </span>
            </div>
          </div>

          <div className="space-y-1.5 border-b border-dashed border-stone-400 py-2">
            {order.items.map((item, idx) => (
              <div key={idx} className="flex justify-between gap-2">
                <span>
                  <strong>{item.qty}x</strong> {item.name}
                </span>
                {slipType === "receipt" && (
                  <span className="shrink-0 tabular-nums">
                    {(item.qty * item.price).toLocaleString()}
                  </span>
                )}
              </div>
            ))}
          </div>

          {order.note && (
            <div className="border-b border-dashed border-stone-400 py-2 text-[11px]">
              <strong>KITCHEN NOTE:</strong> {order.note}
            </div>
          )}

          {slipType === "receipt" ? (
            <div className="space-y-1 pt-2 text-[11px]">
              <div className="flex justify-between text-sm font-extrabold">
                <span>TOTAL (KES)</span>
                <span className="tabular-nums">{order.totalKes.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Method:</span>
                <span>{order.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span>Status:</span>
                <strong>{order.paymentStatus}</strong>
              </div>
              {order.mpesaCode && (
                <div className="flex justify-between">
                  <span>M-Pesa Ref:</span>
                  <strong>{order.mpesaCode}</strong>
                </div>
              )}
              <div className="mt-2 border-t border-dashed border-stone-400 pt-2 text-center text-[10px] text-stone-600">
                <div>{getPaymentSummary(config.payment)}</div>
                <div className="mt-0.5">Asante! Thank you for dining with us.</div>
              </div>
            </div>
          ) : (
            <div className="pt-2 text-center text-[11px] font-bold">
              PREP STATUS: {order.orderStatus.toUpperCase()}
            </div>
          )}
        </div>

        <div className="no-print flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-line bg-surface-soft text-xs font-bold text-ink"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrintSlip}
            className="min-h-[44px] flex-1 cursor-pointer rounded-xl bg-accent text-xs font-bold text-accent-ink shadow-xs"
          >
            Print 80mm {slipType === "kot" ? "KOT" : "Receipt"}
          </button>
        </div>
      </div>
    </div>
  );
}