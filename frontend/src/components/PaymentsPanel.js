import React, { useEffect, useState } from "react";
import { api } from "../api";

export default function PaymentsPanel() {
  const [plans, setPlans] = useState([]);
  const [members, setMembers] = useState([]);
  const [overview, setOverview] = useState({ counts: {}, memberships: [] });
  const [payments, setPayments] = useState([]);
  const [statusTab, setStatusTab] = useState("");
  const [form, setForm] = useState({ memberId: "", planId: "", amount: "", method: "cash", paidOn: "", referenceNote: "" });
  const [receipt, setReceipt] = useState(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const loadAll = async (tab = statusTab) => {
    try {
      const [pRes, mRes, oRes, payRes] = await Promise.all([
        api("/memberships/plans"),
        api("/owner/users?role=member").catch(() => ({ users: [] })),
        api(`/memberships/overview${tab ? `?status=${encodeURIComponent(tab)}` : ""}`),
        api("/memberships/payments"),
      ]);
      setPlans(pRes.plans || []);
      setMembers(mRes.users || mRes.members || []);
      setOverview(oRes);
      setPayments(payRes.payments || []);
    } catch (e) {
      setErr(e.message);
    }
  };

  useEffect(() => {
    loadAll("");
  }, []);

  const handlePlanSelect = (planId) => {
    const found = plans.find((p) => p._id === planId);
    setForm((f) => ({ ...f, planId, amount: found ? String(found.fee) : f.amount }));
  };

  const handleRecord = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const res = await api("/memberships/payments", "POST", {
        ...form,
        amount: Number(form.amount),
      });
      setMsg(`Payment recorded. Receipt: ${res.payment.receiptNo}`);
      setReceipt(res.payment);
      setForm({ memberId: "", planId: "", amount: "", method: "cash", paidOn: "", referenceNote: "" });
      await loadAll();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  const counts = overview.counts || {};

  return (
    <div style={{ padding: 12 }}>
      <h3>Membership & Payments</h3>
      {err && <div style={{ color: "red", marginBottom: 8 }}>{err}</div>}
      {msg && <div style={{ color: "green", marginBottom: 8 }}>{msg}</div>}

      <form onSubmit={handleRecord} style={{ border: "1px solid #ccc", padding: 12, marginBottom: 16 }}>
        <h4>Record Payment</h4>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <select required value={form.memberId} onChange={(e) => setForm({ ...form, memberId: e.target.value })}>
            <option value="">Select Member</option>
            {members.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name} {m.surname} ({m.userId})
              </option>
            ))}
          </select>
          <select required value={form.planId} onChange={(e) => handlePlanSelect(e.target.value)}>
            <option value="">Select Plan</option>
            {plans.filter((p) => p.isActive).map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} ({p.durationDays}d — ₹{p.fee})
              </option>
            ))}
          </select>
          <input required type="number" placeholder="Amount" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} style={{ width: 100 }} />
          <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
            <option value="cash">Cash</option>
            <option value="upi">UPI</option>
            <option value="card">Card</option>
            <option value="bank_transfer">Bank Transfer</option>
          </select>
          <input type="date" value={form.paidOn} onChange={(e) => setForm({ ...form, paidOn: e.target.value })} />
          <input placeholder="Reference note" value={form.referenceNote} onChange={(e) => setForm({ ...form, referenceNote: e.target.value })} />
          <button type="submit" disabled={busy}>Record Payment</button>
        </div>
      </form>

      {receipt && (
        <div style={{ border: "1px solid #222", padding: 12, marginBottom: 16, background: "#f9f9f9" }}>
          <h4>Payment Receipt — {receipt.receiptNo}</h4>
          <p>Amount: ₹{receipt.amount} · Method: {receipt.method} · Paid On: {new Date(receipt.paidOn).toLocaleDateString()}</p>
          <p>Period: {new Date(receipt.periodStart).toLocaleDateString()} to {new Date(receipt.periodEnd).toLocaleDateString()}</p>
          <button onClick={() => window.print()}>Print Receipt</button>{" "}
          <button onClick={() => setReceipt(null)}>Close</button>
        </div>
      )}

      <div style={{ marginBottom: 12, display: "flex", gap: 8 }}>
        {["", "Due soon", "Overdue", "Deactivated", "Active"].map((st) => (
          <button key={st || "all"} onClick={() => { setStatusTab(st); loadAll(st); }}>
            {st || "All"} {st ? `(${counts[st] || 0})` : ""}
          </button>
        ))}
      </div>

      <table border="1" cellPadding="6" style={{ borderCollapse: "collapse", width: "100%", marginBottom: 16 }}>
        <thead>
          <tr>
            <th>Member</th>
            <th>Plan</th>
            <th>Start Date</th>
            <th>Next Due Date</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {(overview.memberships || []).map((m) => (
            <tr key={m._id}>
              <td>{m.memberId?.name} {m.memberId?.surname} ({m.memberId?.userId})</td>
              <td>{m.planId?.name}</td>
              <td>{new Date(m.startDate).toLocaleDateString()}</td>
              <td>{new Date(m.endDate).toLocaleDateString()}</td>
              <td>{m.status}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h4>Payment History ({payments.length})</h4>
      <table border="1" cellPadding="6" style={{ borderCollapse: "collapse", width: "100%" }}>
        <thead>
          <tr>
            <th>Receipt</th>
            <th>Member</th>
            <th>Plan</th>
            <th>Amount</th>
            <th>Method</th>
            <th>Paid On</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((p) => (
            <tr key={p._id}>
              <td>{p.receiptNo}</td>
              <td>{p.memberId?.name} {p.memberId?.surname}</td>
              <td>{p.planId?.name}</td>
              <td>₹{p.amount}</td>
              <td>{p.method}</td>
              <td>{new Date(p.paidOn).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
