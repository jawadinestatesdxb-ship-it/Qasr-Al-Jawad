import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase.js";

// ---------------------------------------------------------------
// Your buildings. Edit the name/address values for your real
// portfolio — keep the id values (B1–B6) as they are, since the
// database rows reference tenants to buildings by this id.
// ---------------------------------------------------------------
const BUILDINGS = [
  { id: "B1", name: "Maqam 953", address: "14 Sunrise Ave" },
  { id: "B2", name: "Greenfield Flats", address: "22 Greenfield Rd" },
  { id: "B3", name: "Palm Heights", address: "8 Palm Drive" },
  { id: "B4", name: "Riverside Towers", address: "101 River Rd" },
  { id: "B5", name: "Oakwood Estate", address: "55 Oakwood Lane" },
  { id: "B6", name: "Maple Gardens", address: "30 Maple St" },
];

const LOOKS_LIKE_PLACEHOLDER =
  supabase.supabaseUrl?.includes("YOUR_PROJECT_ID") ||
  supabase.supabaseKey?.includes("YOUR_ANON_KEY");

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key) {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, {
    month: "short",
    year: "2-digit",
  });
}

function lastNMonths(n) {
  const out = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push(monthKey(d));
  }
  return out;
}

function currency(n) {
  if (n === null || n === undefined) return "—";
  return Number(n).toLocaleString(undefined, { maximumFractionDigits: 0 });
}

const emptyForm = {
  building_id: BUILDINGS[0].id,
  unit: "",
  name: "",
  phone: "",
  email: "",
  rent: "",
  lease_start: "",
  lease_end: "",
};

export default function App() {
  const [view, setView] = useState("dashboard");
  const [tenants, setTenants] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!LOOKS_LIKE_PLACEHOLDER) loadData();
    else setLoading(false);
  }, []);

  async function loadData() {
    setLoading(true);
    setError("");
    const [tRes, pRes] = await Promise.all([
      supabase.from("tenants").select("*").order("building_id").order("unit"),
      supabase.from("payments").select("*"),
    ]);
    if (tRes.error) setError(tRes.error.message);
    else setTenants(tRes.data);
    if (pRes.error) setError((e) => e || pRes.error.message);
    else setPayments(pRes.data);
    setLoading(false);
  }

  const tenantsById = useMemo(() => {
    const map = {};
    tenants.forEach((t) => (map[t.id] = t));
    return map;
  }, [tenants]);

  if (LOOKS_LIKE_PLACEHOLDER) {
    return (
      <div className="shell">
        <Sidebar view={view} setView={setView} />
        <main className="main">
          <div className="page-head">
            <h1>Connect your database</h1>
          </div>
          <p className="page-sub">One file left to edit before this app can load any data.</p>
          <div className="setup-banner">
            Open <code>src/supabase.js</code> and replace the placeholder{" "}
            <code>SUPABASE_URL</code> and <code>SUPABASE_ANON_KEY</code> with
            the real values from your Supabase project (Settings → API), then
            restart <code>npm run dev</code>.
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="shell">
      <Sidebar view={view} setView={setView} />
      <main className="main">
        {error && <div className="banner">{error}</div>}
        {loading ? (
          <div className="loading">Loading…</div>
        ) : view === "dashboard" ? (
          <Dashboard tenants={tenants} payments={payments} />
        ) : view === "tenants" ? (
          <Tenants tenants={tenants} reload={loadData} setError={setError} />
        ) : (
          <Payments
            tenants={tenants}
            payments={payments}
            tenantsById={tenantsById}
            reload={loadData}
            setError={setError}
          />
        )}
      </main>
    </div>
  );
}

function Sidebar({ view, setView }) {
  const items = [
    { id: "dashboard", label: "Dashboard" },
    { id: "tenants", label: "Tenants" },
    { id: "payments", label: "Payments" },
  ];
  return (
    <aside className="sidebar">
      <div className="brand">Qasr Al Jawad Real Estate LLC</div>
      <div className="brand-sub">Rent Ledger</div>
      {items.map((it) => (
        <button
          key={it.id}
          className={`nav-item ${view === it.id ? "active" : ""}`}
          onClick={() => setView(it.id)}
        >
          {it.label}
        </button>
      ))}
      <div className="sidebar-foot">
        6-building portfolio
        <br />
        Data stored in Supabase
      </div>
    </aside>
  );
}

// ---------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------
function Dashboard({ tenants, payments }) {
  const currentMonth = monthKey(new Date());

  const perBuilding = BUILDINGS.map((b) => {
    const bTenants = tenants.filter((t) => t.building_id === b.id);
    const rentRoll = bTenants.reduce((sum, t) => sum + Number(t.rent || 0), 0);
    const collected = bTenants.reduce((sum, t) => {
      const p = payments.find(
        (p) => p.tenant_id === t.id && p.month_key === currentMonth && p.status === "paid"
      );
      return sum + (p ? Number(p.amount || 0) : 0);
    }, 0);
    const rate = rentRoll > 0 ? Math.round((collected / rentRoll) * 100) : 0;
    return { ...b, tenantCount: bTenants.length, rentRoll, collected, rate };
  });

  return (
    <>
      <div className="page-head">
        <h1>Dashboard</h1>
      </div>
      <p className="page-sub">
        Collection status across your portfolio for {monthLabel(currentMonth)}.
      </p>
      {tenants.length === 0 ? (
        <div className="empty-state">
          No tenants yet. Add your first one from the Tenants page.
        </div>
      ) : (
        <div className="card-grid">
          {perBuilding.map((b) => (
            <div className="card" key={b.id}>
              <div className="card-eyebrow">{b.id}</div>
              <div className="card-title">{b.name}</div>
              <div className="card-row">
                <span>Tenants</span>
                <strong>{b.tenantCount}</strong>
              </div>
              <div className="card-row">
                <span>Rent roll</span>
                <strong>{currency(b.rentRoll)}</strong>
              </div>
              <div className="card-row">
                <span>Collected</span>
                <strong>{currency(b.collected)}</strong>
              </div>
              <div className="card-rate">
                <div style={{ width: `${b.rate}%` }} />
              </div>
              <div className="card-row" style={{ marginTop: 6 }}>
                <span>Collection rate</span>
                <strong>{b.rate}%</strong>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------
// Tenants
// ---------------------------------------------------------------
function Tenants({ tenants, reload, setError }) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  function startAdd() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
  }

  function startEdit(t) {
    setForm({
      building_id: t.building_id,
      unit: t.unit,
      name: t.name,
      phone: t.phone || "",
      email: t.email || "",
      rent: t.rent,
      lease_start: t.lease_start || "",
      lease_end: t.lease_end || "",
    });
    setEditingId(t.id);
    setShowForm(true);
  }

  async function save() {
    if (!form.name || !form.unit || !form.rent) {
      setError("Name, unit, and rent are required.");
      return;
    }
    setSaving(true);
    const payload = {
      building_id: form.building_id,
      unit: form.unit,
      name: form.name,
      phone: form.phone || null,
      email: form.email || null,
      rent: Number(form.rent),
      lease_start: form.lease_start || null,
      lease_end: form.lease_end || null,
    };
    const res = editingId
      ? await supabase.from("tenants").update(payload).eq("id", editingId)
      : await supabase.from("tenants").insert([payload]);
    setSaving(false);
    if (res.error) {
      setError(res.error.message);
      return;
    }
    setShowForm(false);
    setEditingId(null);
    reload();
  }

  async function remove(id) {
    if (!confirm("Delete this tenant? This also removes their payment history.")) return;
    const res = await supabase.from("tenants").delete().eq("id", id);
    if (res.error) setError(res.error.message);
    else reload();
  }

  const buildingName = (id) => BUILDINGS.find((b) => b.id === id)?.name || id;

  return (
    <>
      <div className="page-head">
        <h1>Tenants</h1>
        <button className="btn" onClick={startAdd}>
          + Add Tenant
        </button>
      </div>
      <p className="page-sub">{tenants.length} tenant{tenants.length === 1 ? "" : "s"} across the portfolio.</p>

      {showForm && (
        <div className="form-grid">
          <div className="field">
            <label>Building</label>
            <select
              value={form.building_id}
              onChange={(e) => setForm({ ...form, building_id: e.target.value })}
            >
              {BUILDINGS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Unit</label>
            <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
          </div>
          <div className="field">
            <label>Full name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="field">
            <label>Phone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="field">
            <label>Email</label>
            <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="field">
            <label>Monthly rent</label>
            <input
              type="number"
              value={form.rent}
              onChange={(e) => setForm({ ...form, rent: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Lease start</label>
            <input
              type="date"
              value={form.lease_start}
              onChange={(e) => setForm({ ...form, lease_start: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Lease end</label>
            <input
              type="date"
              value={form.lease_end}
              onChange={(e) => setForm({ ...form, lease_end: e.target.value })}
            />
          </div>
          <div className="form-actions">
            <button className="btn" onClick={save} disabled={saving}>
              {saving ? "Saving…" : editingId ? "Save changes" : "Add tenant"}
            </button>
            <button className="btn ghost" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {tenants.length === 0 ? (
        <div className="empty-state">No tenants yet. Click "+ Add Tenant" to add your first one.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Building</th>
                <th>Unit</th>
                <th>Name</th>
                <th>Contact</th>
                <th>Rent</th>
                <th>Lease</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {tenants.map((t) => (
                <tr key={t.id}>
                  <td>
                    <span className="building-tag">{buildingName(t.building_id)}</span>
                  </td>
                  <td>{t.unit}</td>
                  <td>{t.name}</td>
                  <td>
                    {t.phone && <div>{t.phone}</div>}
                    {t.email && (
                      <div className="card-row" style={{ padding: 0 }}>
                        {t.email}
                      </div>
                    )}
                  </td>
                  <td className="mono">{currency(t.rent)}</td>
                  <td className="mono" style={{ fontSize: 12 }}>
                    {t.lease_start || "—"} → {t.lease_end || "—"}
                  </td>
                  <td>
                    <div className="row-actions">
                      <button className="btn ghost small" onClick={() => startEdit(t)}>
                        Edit
                      </button>
                      <button className="btn danger" onClick={() => remove(t.id)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------
// Payments ledger
// ---------------------------------------------------------------
function Payments({ tenants, payments, reload, setError }) {
  const [buildingFilter, setBuildingFilter] = useState("all");
  const months = useMemo(() => lastNMonths(6), []);
  const currentMonth = monthKey(new Date());

  const visibleTenants =
    buildingFilter === "all" ? tenants : tenants.filter((t) => t.building_id === buildingFilter);

  function paymentFor(tenantId, month) {
    return payments.find((p) => p.tenant_id === tenantId && p.month_key === month);
  }

  async function markPaid(tenant, month) {
    const res = await supabase.from("payments").upsert(
      {
        tenant_id: tenant.id,
        month_key: month,
        status: "paid",
        date_paid: new Date().toISOString().slice(0, 10),
        amount: tenant.rent,
      },
      { onConflict: "tenant_id,month_key" }
    );
    if (res.error) setError(res.error.message);
    else reload();
  }

  async function markUnpaid(tenant, month) {
    const res = await supabase
      .from("payments")
      .delete()
      .eq("tenant_id", tenant.id)
      .eq("month_key", month);
    if (res.error) setError(res.error.message);
    else reload();
  }

  function toggle(tenant, month) {
    const p = paymentFor(tenant.id, month);
    if (p && p.status === "paid") markUnpaid(tenant, month);
    else markPaid(tenant, month);
  }

  return (
    <>
      <div className="page-head">
        <h1>Payments</h1>
      </div>
      <p className="page-sub">Click a cell to mark a month paid or unpaid.</p>

      <div className="ledger-controls">
        <select value={buildingFilter} onChange={(e) => setBuildingFilter(e.target.value)}>
          <option value="all">All buildings</option>
          {BUILDINGS.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <div className="legend">
          <span>
            <span className="dot paid" /> Paid
          </span>
          <span>
            <span className="dot overdue" /> Overdue
          </span>
          <span>
            <span className="dot pending" /> Due this month
          </span>
        </div>
      </div>

      {visibleTenants.length === 0 ? (
        <div className="empty-state">No tenants to show for this building.</div>
      ) : (
        <div className="ledger-scroll">
          <table className="ledger">
            <thead>
              <tr>
                <th style={{ textAlign: "left" }}>Tenant</th>
                {months.map((m) => (
                  <th key={m}>{monthLabel(m)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleTenants.map((t) => (
                <tr key={t.id}>
                  <td className="tenant-cell">
                    <div className="tenant-name">{t.name}</div>
                    <div className="tenant-meta">
                      {BUILDINGS.find((b) => b.id === t.building_id)?.name} · Unit {t.unit}
                    </div>
                  </td>
                  {months.map((m) => {
                    const p = paymentFor(t.id, m);
                    const isPaid = p && p.status === "paid";
                    const isPast = m < currentMonth;
                    const kind = isPaid ? "paid" : isPast ? "overdue" : "pending";
                    return (
                      <td
                        key={m}
                        className="ledger-cell"
                        onClick={() => toggle(t, m)}
                        title={isPaid ? `Paid ${p.date_paid || ""}` : "Click to mark paid"}
                      >
                        <span className={`stamp ${kind}`}>
                          {isPaid ? "PAID" : isPast ? "DUE" : "—"}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
