import { useState } from "react";
import { getNairobiDate } from "../../lib/dataService";

function csvCell(val) {
  const str = String(val ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? "'" + str : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export default function FinancePanel({
  config,
  orders,
  bookings,
  requests = [],
  auditLog,
  onLogOwnerAction,
  onNotify,
}) {
  const [range, setRange] = useState("today");
  const todayEat = getNairobiDate(0);

  const scopedOrders =
    range === "today"
      ? orders.filter((o) => (o.createdDate || todayEat) === todayEat)
      : orders;
  const scopedBookings =
    range === "today"
      ? bookings.filter((b) => (b.createdDate || todayEat) === todayEat)
      : bookings;
  const scopedPaidServices = (
    range === "today"
      ? requests.filter((r) => (r.createdDate || todayEat) === todayEat)
      : requests
  ).filter((r) => Number(r.price || 0) > 0);

  const paidOrders = scopedOrders.filter((o) => o.paymentStatus === "Paid");
  const paidBookings = scopedBookings.filter((b) => b.paymentStatus === "Paid");
  const verifiedServices = scopedPaidServices.filter((r) => r.paymentStatus === "Paid");

  const totalPaid =
    paidOrders.reduce((s, o) => s + o.totalKes, 0) +
    paidBookings.reduce((s, b) => s + b.totalKes, 0) +
    verifiedServices.reduce((s, r) => s + Number(r.price || 0), 0);

  const totalPending =
    scopedOrders
      .filter((o) => o.paymentStatus !== "Paid")
      .reduce((s, o) => s + o.totalKes, 0) +
    scopedBookings
      .filter((b) => b.paymentStatus !== "Paid" && b.paymentStatus !== "Cancelled")
      .reduce((s, b) => s + b.totalKes, 0) +
    scopedPaidServices
      .filter((r) => r.paymentStatus !== "Paid")
      .reduce((s, r) => s + Number(r.price || 0), 0);

  const revenueByMethod = [...paidOrders, ...paidBookings].reduce((acc, row) => {
    const key = row.paymentMethod || "Reception";
    acc[key] = (acc[key] || 0) + row.totalKes;
    return acc;
  }, {});
  const serviceRevenue = verifiedServices.reduce((s, r) => s + Number(r.price || 0), 0);
  if (serviceRevenue > 0) {
    revenueByMethod["Guest Services"] = (revenueByMethod["Guest Services"] || 0) + serviceRevenue;
  }

  function handleExportCsv() {
    const header = [
      "Type",
      "ID",
      "Room",
      "Guest",
      "Phone",
      "Items / Stay / Service",
      "Payment Method",
      "Payment Status",
      "Fulfillment Status",
      "M-Pesa Code",
      "Amount (KES)",
      "Date (EAT)",
      "Time",
    ];
    const rows = [
      ...scopedOrders.map((o) => [
        "Food Order",
        o.id,
        o.room,
        o.customerName,
        o.phone,
        (o.items || []).map((i) => `${i.qty}x ${i.name}`).join("; "),
        o.paymentMethod,
        o.paymentStatus,
        o.orderStatus,
        o.mpesaCode || "",
        o.totalKes,
        o.createdDate || todayEat,
        o.createdAt,
      ]),
      ...scopedBookings.map((b) => [
        "Room Booking",
        b.id,
        b.roomNumber,
        b.customerName,
        b.phone,
        `Room ${b.roomNumber} (${b.checkIn} to ${b.checkOut}, ${b.nights} nights)`,
        b.paymentMethod || "M-Pesa / Reception",
        b.paymentStatus,
        b.paymentStatus,
        b.mpesaCode || "",
        b.totalKes,
        b.createdDate || todayEat,
        b.createdAt,
      ]),
      ...scopedPaidServices.map((r) => [
        "Guest Service",
        r.id,
        r.room,
        `Room ${r.room} Guest`,
        "",
        `${r.service}${r.details ? ` (${r.details})` : ""}`,
        "Guest Services",
        r.paymentStatus || "Unpaid",
        r.status,
        "",
        Number(r.price || 0),
        r.createdDate || todayEat,
        r.createdAt,
      ]),
    ];

    const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const slug = config.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    a.download = `${slug}-sales-${range === "today" ? todayEat : "all-time"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onLogOwnerAction("CSV Exported", `${rows.length} record(s) (${range})`);
    onNotify(`Downloaded ${range === "today" ? "Today's" : "All-Time"} sales CSV`);
  }

  return (
    <div className="no-print space-y-6">
      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-ink">Sales Breakdown & Reconciliation</h3>
            <p className="text-xs text-ink-muted">
              {range === "today" ? `Nairobi Date: ${todayEat}` : "All recorded demo transactions"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-line bg-surface-soft p-1">
              {[
                { id: "today", label: "Today (EAT)" },
                { id: "all", label: "All Time" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`min-h-[34px] cursor-pointer rounded-lg px-3 text-xs font-bold transition ${
                    range === opt.id
                      ? "bg-brand text-brand-ink"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[40px] cursor-pointer rounded-xl bg-brand px-4 text-xs font-bold text-brand-ink"
            >
              Export CSV (All Revenue)
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-line bg-surface-soft p-4">
            <div className="text-xs text-ink-muted">Verified Paid</div>
            <div className="mt-1 font-display text-xl font-extrabold tabular-nums text-mpesa">
              KES {totalPaid.toLocaleString()}
            </div>
          </div>
          <div className="rounded-2xl border border-line bg-surface-soft p-4">
            <div className="text-xs text-ink-muted">Unpaid / Pending</div>
            <div className="mt-1 font-display text-xl font-extrabold tabular-nums text-ink">
              KES {totalPending.toLocaleString()}
            </div>
          </div>
          <div className="rounded-2xl border border-line bg-surface-soft p-4">
            <div className="text-xs text-ink-muted">Orders & Paid Services</div>
            <div className="mt-1 font-display text-xl font-extrabold tabular-nums text-ink">
              {scopedOrders.length + scopedPaidServices.length}
            </div>
          </div>
          <div className="rounded-2xl border border-line bg-surface-soft p-4">
            <div className="text-xs text-ink-muted">Room Bookings</div>
            <div className="mt-1 font-display text-xl font-extrabold tabular-nums text-ink">
              {scopedBookings.length}
            </div>
          </div>
        </div>

        <h4 className="mt-5 text-sm font-bold text-ink">Confirmed Revenue by Channel</h4>
        {Object.keys(revenueByMethod).length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">
            No verified paid transactions in this date range yet.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(revenueByMethod).map(([method, amount]) => (
              <div key={method} className="rounded-2xl border border-line bg-surface-soft p-4">
                <div className="text-xs font-semibold text-ink-muted">{method}</div>
                <div className="mt-1 font-display text-xl font-extrabold tabular-nums text-mpesa">
                  KES {Number(amount).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-bold text-ink">Owner Change Log ({auditLog.length})</h3>
        <p className="mt-1 text-xs text-ink-muted">
          Only Owner accounts can write changes; Reception Staff accounts are strictly read-only.
        </p>
        {auditLog.length === 0 ? (
          <p className="mt-4 text-sm text-ink-muted">No Owner changes recorded yet.</p>
        ) : (
          <div className="mt-4 space-y-2">
            {auditLog.slice(0, 25).map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-soft/60 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-bold text-ink">{entry.actorName}</span> —{" "}
                  <strong className="text-accent">{entry.action}:</strong>{" "}
                  <span className="text-ink">{entry.detail}</span>
                </div>
                <span className="tabular-nums text-ink-muted">{entry.at}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}