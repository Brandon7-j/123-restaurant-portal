import { useState } from "react";
import { formatKeWhatsApp } from "../../data/demoStore";

export default function QueuePanel({
  config,
  isOwner,
  orders,
  requests,
  actionCount,
  onUpdateOrder,
  onDeleteOrder,
  onUpdateRequest,
  onDeleteRequest,
  onSimulateOrder,
  onOpenKot,
  onLogOwnerAction,
  onNotify,
}) {
  const [queueFilter, setQueueFilter] = useState("active");
  const [editingOrderId, setEditingOrderId] = useState("");
  const [orderDraft, setOrderDraft] = useState(null);
  const [confirmOrderDelId, setConfirmOrderDelId] = useState("");
  const [confirmReqDelId, setConfirmReqDelId] = useState("");

  function startEditOrder(o) {
    setEditingOrderId(o.id);
    setConfirmOrderDelId("");
    setOrderDraft({
      room: o.room || "",
      customerName: o.customerName || "",
      phone: o.phone || "",
      paymentMethod: o.paymentMethod || "M-Pesa Till",
      mpesaCode: o.mpesaCode || "",
      note: o.note || "",
    });
  }

  function saveEditOrder(e) {
    e.preventDefault();
    if (!isOwner || !editingOrderId || !orderDraft) return;
    onUpdateOrder(editingOrderId, {
      room: orderDraft.room.trim() || "101",
      customerName: orderDraft.customerName.trim() || "Guest",
      phone: orderDraft.phone.trim(),
      paymentMethod: orderDraft.paymentMethod,
      mpesaCode: orderDraft.mpesaCode.trim().toUpperCase(),
      note: orderDraft.note.trim(),
    });
    onLogOwnerAction("Order Edited", editingOrderId);
    onNotify(`Updated order ${editingOrderId}`);
    setEditingOrderId("");
    setOrderDraft(null);
  }

  const filteredOrders = orders.filter((o) => {
    if (queueFilter === "active") {
      return o.orderStatus !== "Delivered" || o.paymentStatus !== "Paid";
    }
    if (queueFilter === "done") {
      return o.orderStatus === "Delivered" && o.paymentStatus === "Paid";
    }
    return true;
  });

  const filteredHk = requests.filter((r) => {
    const unpaidPaidSvc = Number(r.price || 0) > 0 && r.paymentStatus !== "Paid";
    if (queueFilter === "active") return r.status !== "Done" || unpaidPaidSvc;
    if (queueFilter === "done") return r.status === "Done" && !unpaidPaidSvc;
    return true;
  });

  return (
    <div className="no-print space-y-5">
      <div className="flex flex-wrap gap-2">
        {[
          { id: "active", label: `Needs Action (${actionCount})` },
          { id: "all", label: `All (${orders.length + requests.length})` },
          { id: "done", label: "Completed" },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setQueueFilter(f.id)}
            className={`min-h-[38px] cursor-pointer rounded-full px-4 text-xs font-bold transition ${
              queueFilter === f.id
                ? "bg-brand text-brand-ink"
                : "border border-line bg-surface text-ink-muted"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-bold text-ink">Kitchen & Room-Service Orders</h3>
        {filteredOrders.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-line bg-surface-soft/50 py-10 text-center">
            <p className="text-sm text-ink-muted">No orders in this filter.</p>
            {isOwner && (
              <button
                type="button"
                onClick={() => {
                  onSimulateOrder();
                  onLogOwnerAction("Test Order Simulated", "Sample Room 104 order");
                  onNotify("Sample order created");
                }}
                className="mt-3 min-h-[40px] cursor-pointer rounded-xl bg-accent px-4 text-xs font-bold text-accent-ink"
              >
                + Simulate Guest Order
              </button>
            )}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredOrders.map((o) => {
              const isEditing = isOwner && editingOrderId === o.id && orderDraft;
              if (isEditing) {
                return (
                  <form
                    key={o.id}
                    onSubmit={saveEditOrder}
                    className="space-y-3 rounded-2xl border-2 border-accent bg-surface-soft p-4"
                  >
                    <strong className="text-sm text-ink">Editing Order {o.id}</strong>
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        value={orderDraft.room}
                        onChange={(e) => setOrderDraft({ ...orderDraft, room: e.target.value })}
                        placeholder="Room #"
                        className="min-h-[38px] rounded-xl border border-line bg-surface px-3 text-xs text-ink"
                      />
                      <input
                        value={orderDraft.customerName}
                        onChange={(e) =>
                          setOrderDraft({ ...orderDraft, customerName: e.target.value })
                        }
                        placeholder="Guest Name"
                        className="min-h-[38px] rounded-xl border border-line bg-surface px-3 text-xs text-ink"
                      />
                      <input
                        value={orderDraft.phone}
                        onChange={(e) => setOrderDraft({ ...orderDraft, phone: e.target.value })}
                        placeholder="Phone"
                        className="min-h-[38px] rounded-xl border border-line bg-surface px-3 text-xs text-ink"
                      />
                      <input
                        value={orderDraft.mpesaCode}
                        maxLength={10}
                        onChange={(e) =>
                          setOrderDraft({ ...orderDraft, mpesaCode: e.target.value.toUpperCase() })
                        }
                        placeholder="M-Pesa Code"
                        className="min-h-[38px] rounded-xl border border-line bg-surface px-3 font-mono text-xs uppercase text-ink"
                      />
                    </div>
                    <input
                      value={orderDraft.note}
                      onChange={(e) => setOrderDraft({ ...orderDraft, note: e.target.value })}
                      placeholder="Kitchen note"
                      className="min-h-[38px] w-full rounded-xl border border-line bg-surface px-3 text-xs text-ink"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingOrderId("");
                          setOrderDraft(null);
                        }}
                        className="min-h-[36px] cursor-pointer rounded-xl border border-line bg-surface px-3 text-xs text-ink"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="min-h-[36px] cursor-pointer rounded-xl bg-mpesa px-4 text-xs font-bold text-white"
                      >
                        Save Order
                      </button>
                    </div>
                  </form>
                );
              }

              const nextStatus =
                o.orderStatus === "Pending"
                  ? "Preparing"
                  : o.orderStatus === "Preparing"
                  ? "Delivered"
                  : null;
              const waPhone = formatKeWhatsApp(o.phone);
              const waMsg = `Hello ${o.customerName}, your ${config.name} order ${o.id} (Room ${o.room}) status is: ${o.orderStatus}.`;

              return (
                <article
                  key={o.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-surface-soft/60 p-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-brand px-2.5 py-1 text-xs font-bold text-brand-ink">
                          Room {o.room}
                        </span>
                        <strong className="text-sm text-ink">{o.id}</strong>
                        <span className="text-xs text-ink-muted">• {o.createdAt}</span>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          o.orderStatus === "Delivered"
                            ? "bg-mpesa/15 text-mpesa"
                            : "bg-accent/15 text-accent"
                        }`}
                      >
                        {o.orderStatus}
                      </span>
                    </div>

                    <div className="space-y-1 rounded-xl border border-line bg-surface p-3 text-sm">
                      {o.items.map((i, idx) => (
                        <div key={idx} className="flex justify-between gap-2">
                          <span className="text-ink">
                            <strong>{i.qty}×</strong> {i.name}
                          </span>
                          <span className="tabular-nums text-xs text-ink-muted">
                            KES {(i.qty * i.price).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>

                    {o.note && (
                      <div className="rounded-xl bg-accent/10 px-3 py-2 text-xs font-medium text-accent">
                        Note: “{o.note}”
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-ink-muted">
                        {o.customerName} {o.phone ? `• ${o.phone}` : ""}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-sm tabular-nums text-ink">
                          KES {o.totalKes.toLocaleString()}
                        </strong>
                        <span className="rounded-full bg-surface px-2.5 py-0.5 font-semibold text-ink-muted">
                          {o.paymentMethod}: {o.paymentStatus}
                        </span>
                        {o.mpesaCode && (
                          <span className="rounded-md border border-dashed border-mpesa px-2 py-0.5 font-mono font-bold text-mpesa">
                            {o.mpesaCode}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                    {isOwner ? (
                      <>
                        {nextStatus ? (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateOrder(o.id, { orderStatus: nextStatus });
                              onLogOwnerAction("Order Status", `${o.id} → ${nextStatus}`);
                              onNotify(`${o.id} marked ${nextStatus}`);
                            }}
                            className="min-h-[38px] flex-1 cursor-pointer rounded-xl bg-accent px-3 text-xs font-bold text-accent-ink transition hover:opacity-90"
                          >
                            {nextStatus === "Preparing"
                              ? "Accept & Prepare →"
                              : "Mark Delivered ✓"}
                          </button>
                        ) : (
                          <span className="px-2 text-xs font-bold text-mpesa">✓ Delivered</span>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            const nextPay = o.paymentStatus === "Paid" ? "Unpaid" : "Paid";
                            onUpdateOrder(o.id, { paymentStatus: nextPay });
                            onLogOwnerAction("Order Payment", `${o.id} → ${nextPay}`);
                            onNotify(`${o.id} marked ${nextPay}`);
                          }}
                          className={`min-h-[38px] cursor-pointer rounded-xl px-3 text-xs font-bold transition ${
                            o.paymentStatus === "Paid"
                              ? "bg-mpesa text-white"
                              : "border border-line bg-surface text-ink"
                          }`}
                        >
                          {o.paymentStatus === "Paid" ? "Undo Paid" : "Verify Paid"}
                        </button>

                        <button
                          type="button"
                          onClick={() => startEditOrder(o)}
                          className="min-h-[38px] cursor-pointer rounded-xl border border-line bg-surface px-2.5 text-xs font-bold text-ink"
                        >
                          Edit
                        </button>

                        {confirmOrderDelId === o.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteOrder(o.id);
                                setConfirmOrderDelId("");
                                onLogOwnerAction("Order Deleted", o.id);
                                onNotify(`Deleted ${o.id}`);
                              }}
                              className="min-h-[38px] cursor-pointer rounded-xl bg-red-600 px-2.5 text-xs font-bold text-white"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmOrderDelId("")}
                              className="min-h-[38px] cursor-pointer rounded-xl border border-line bg-surface px-2.5 text-xs text-ink"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmOrderDelId(o.id)}
                            className="min-h-[38px] cursor-pointer rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-red-600"
                          >
                            Del
                          </button>
                        )}
                      </>
                    ) : (
                      <span className="flex-1 text-xs font-semibold text-ink-muted">
                        View only • Owner updates status
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenKot(o)}
                      className="min-h-[38px] cursor-pointer rounded-xl border border-line bg-surface px-3 text-xs font-bold text-ink hover:opacity-85"
                    >
                      Print KOT
                    </button>

                    {waPhone && (
                      <a
                        href={`https://wa.me/${waPhone}?text=${encodeURIComponent(waMsg)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[38px] items-center rounded-xl bg-mpesa px-3 text-xs font-bold text-white no-underline hover:opacity-90"
                      >
                        WhatsApp
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-bold text-ink">Service & Housekeeping Requests</h3>
        {filteredHk.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">No service requests in this view.</p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredHk.map((r) => {
              const fee = Number(r.price || 0);
              const isPaidSvc = fee > 0;
              const nextHk =
                r.status === "Pending"
                  ? "In Progress"
                  : r.status === "In Progress"
                  ? "Done"
                  : null;
              return (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-soft/60 p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-brand px-2 py-0.5 text-xs font-bold text-brand-ink">
                        Room {r.room}
                      </span>
                      <strong className="text-sm text-ink">{r.service}</strong>
                      {isPaidSvc && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            r.paymentStatus === "Paid"
                              ? "bg-mpesa/15 text-mpesa"
                              : "bg-accent/15 text-accent"
                          }`}
                        >
                          KES {fee.toLocaleString()} ({r.paymentStatus || "Unpaid"})
                        </span>
                      )}
                    </div>
                    {r.details && <div className="mt-1 text-xs text-ink-muted">{r.details}</div>}
                  </div>

                  {isOwner ? (
                    <div className="flex flex-wrap items-center gap-2">
                      {nextHk ? (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateRequest(r.id, { status: nextHk });
                            onLogOwnerAction("Service Request", `Room ${r.room} ${r.service} → ${nextHk}`);
                            onNotify(`Room ${r.room}: ${nextHk}`);
                          }}
                          className="min-h-[38px] cursor-pointer rounded-xl bg-accent px-3.5 text-xs font-bold text-accent-ink"
                        >
                          {nextHk === "In Progress" ? "Dispatch →" : "Mark Done ✓"}
                        </button>
                      ) : (
                        <span className="text-xs font-bold text-mpesa">✓ Done</span>
                      )}

                      {isPaidSvc && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextPay = r.paymentStatus === "Paid" ? "Unpaid" : "Paid";
                            onUpdateRequest(r.id, { paymentStatus: nextPay });
                            onLogOwnerAction("Service Payment", `${r.id} → ${nextPay}`);
                            onNotify(`${r.service} marked ${nextPay}`);
                          }}
                          className={`min-h-[38px] cursor-pointer rounded-xl px-3 text-xs font-bold ${
                            r.paymentStatus === "Paid"
                              ? "bg-mpesa text-white"
                              : "border border-line bg-surface text-ink"
                          }`}
                        >
                          {r.paymentStatus === "Paid" ? "Undo Paid" : "Verify Paid"}
                        </button>
                      )}

                      {confirmReqDelId === r.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteRequest(r.id);
                              setConfirmReqDelId("");
                              onLogOwnerAction("Service Request Removed", `${r.id} (Room ${r.room})`);
                              onNotify(`Removed ${r.id}`);
                            }}
                            className="min-h-[38px] cursor-pointer rounded-xl bg-red-600 px-2.5 text-xs font-bold text-white"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmReqDelId("")}
                            className="min-h-[38px] cursor-pointer rounded-xl border border-line bg-surface px-2.5 text-xs text-ink"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmReqDelId(r.id)}
                          className="min-h-[38px] cursor-pointer rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-red-600"
                        >
                          Del
                        </button>
                      )}
                    </div>
                  ) : (
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        r.status === "Done"
                          ? "bg-mpesa/15 text-mpesa"
                          : "bg-accent/15 text-accent"
                      }`}
                    >
                      {r.status}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}