import { useCallback, useEffect, useState } from "react";
import { NavLink, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { api, BASE } from "./api.js";
import { followUps as sampleFollowUps, proposalsSeed, chart as sampleChart, topAccounts as sampleAccounts, reports } from "./data.js";

/* ---------- sample data used when the backend is unreachable ---------- */
const sampleDashboard = {
  totalOpportunities: 24, overdueFollowUps: 12, targetProgress: 72, pendingProposals: 8,
  chart: sampleChart,
  insight: "12 opportunities are overdue. Consider following up with high-value accounts first.",
};
const sampleAnalytics = {
  totalPipeline: "$4.8M", wonDeals: "$2.1M", lostDeals: "$1.2M",
  stages: [{ name: "Qualified", value: 35 }, { name: "Proposal", value: 40 }, { name: "Negotiation", value: 25 }],
  topAccounts: sampleAccounts,
};
const sampleInsights = {
  actions: ["Follow up with 12 overdue opportunities", "Focus on high-value accounts", "Consider extending offers for D-1003"],
  keyInsights: ["🎯 72% target achieved", "📈 20% increase in pipeline", "👥 Top team: West"],
};

/* ---------- data hook: loads from the backend, falls back to samples ---------- */
function useApi(path, fallback) {
  const [data, setData] = useState(fallback);
  
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const load = useCallback(() => {
    setLoading(true);
    api(path)
      .then((d) => { setData(d); setOffline(false); })
      .catch((e) => { console.error("API error for", path, e); setData(fallback); setOffline(true); })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  useEffect(load, [load]);
  return { data, loading, offline, reload: load };
}


const NAV = [
  ["/", "Dashboard", "🏠"], ["/follow-ups", "Follow-Ups", "📋"], ["/proposals", "Proposals", "📝"],
  ["/analytics", "Analytics", "📊"], ["/insights", "AI Insights", "✨"],
  ["/reports", "Reports", "📄"], ["/settings", "Settings", "⚙️"],
];
const pill = (s) => "pill " + String(s).toLowerCase().replace(" ", "-");

/* ---------- shared UI ---------- */
function Logo() {
  return (
    <div className="logo">
      <span className="logo-mark">📈</span>
      <b>Sales Operations<br />AI Agent</b>
    </div>
  );
}

function Shell({ children, onLogout }) {
  return (
    <div className="shell">
      <aside className="sidebar">
        <Logo />
        <nav>
          {NAV.map(([to, label, icon]) => (
            <NavLink key={to} to={to} end={to === "/"} className="nav-item">
              <span>{icon}</span> {label}
            </NavLink>
          ))}
        </nav>
        <button className="user" onClick={onLogout} title="Sign out">
          <span className="avatar">JD</span> Jane Doe ▾
        </button>
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}

const Head = ({ title, sub, action }) => (
  <div className="head">
    <div><h1>{title}</h1><p>{sub}</p></div>
    {action}
  </div>
);

const Notice = ({ loading, offline }) =>
  loading ? <p className="muted">Loading…</p>
    : offline ? <p className="error">Can't reach the backend, so sample data is shown. Check that it's running and VITE_API_URL is correct.</p>
    : null;

function Stat({ icon, value, label, delta, down }) {
  return (
    <div className="card stat">
      <div className="stat-icon">{icon}</div>
      <div className="stat-value">{value}</div>
      <div className="muted">{label}</div>
      {delta && <div className={down ? "delta down" : "delta"}>{down ? "↓" : "↑"} {delta}</div>}
    </div>
  );
}

/* ---------- pages ---------- */
function Dashboard() {
  const nav = useNavigate();
  const { data: d, loading, offline } = useApi("/dashboard", sampleDashboard);
  return (
    <>
      <Head title="Dashboard" sub="Track sales performance and manage follow-ups" />
      <Notice loading={loading} offline={offline} />
      <div className="grid4">
        <Stat icon="🏆" value={d.totalOpportunities} label="Total Opportunities" />
        <Stat icon="⏰" value={d.overdueFollowUps} label="Overdue Follow-Ups" />
        <Stat icon="🎯" value={d.targetProgress + "%"} label="Target Progress" />
        <Stat icon="🤝" value={d.pendingProposals} label="Pending Proposals" />
      </div>
      <div className="split">
        <div className="card">
          <div className="row between">
            <h3>Sales Performance</h3>
            <span className="legend"><i className="dot blue" /> Target <i className="dot green" /> Actual</span>
          </div>
          <div className="bars">
            {(d.chart || []).map((c) => (
              <div key={c.label} className="bar-group">
                <div className="bar-pair">
                  <div className="bar blue" style={{ height: c.target + "%" }} />
                  <div className="bar green" style={{ height: c.actual + "%" }} />
                </div>
                <small>{c.label}</small>
              </div>
            ))}
          </div>
        </div>
        <div className="card insight">
          <h3>💡 AI Insight</h3>
          <p>{d.insight}</p>
          <button className="btn sm" onClick={() => nav("/insights")}>View Details →</button>
        </div>
      </div>
    </>
  );
}

function FollowUps() {
const { data: raw, loading, offline } = useApi("/sales", sampleFollowUps);
const today = new Date().toISOString().slice(0, 10);
const data = raw.map((o) => {
  const date = o.nextFollowUpDate ?? o.date ?? null;
  const status = o.status ?? (!date || date === "-" ? "Missing" : date < today ? "Overdue" : "On Track");
  return {
    id: o.recordId ?? o.id,
    customer: o.customerName ?? o.customer,
    date: date ?? "-",
    status,
  };
});
  return (
    <>
      <Head title="Follow-Ups" sub="Track and manage follow-up actions" action={<button className="btn">+ New Proposal</button>} />
      <Notice loading={loading} offline={offline} />
      <div className="filters">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          {["All Status", "Missing", "On Track", "Overdue"].map((s) => <option key={s}>{s}</option>)}
        </select>
        <select><option>All Teams</option><option>West</option><option>East</option></select>
        <input type="date" aria-label="Select date" />
        <input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Record ID</th><th>Customer</th><th>Follow-Up Date</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.id}</td><td>{r.customer}</td><td>{r.date}</td>
                <td><span className={pill(r.status)}>{r.status}</span></td>
                <td><button className="link-btn">View</button></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan="5" className="muted">No follow-ups match these filters.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Proposals() {
  const [modal, setModal] = useState(null);
  const [err, setErr] = useState("");
  const { data: raw, loading, offline, reload } = useApi("/follow-ups/proposals", proposalsSeed);
const items = raw.map((p) => ({
  id: p.changeId ?? p.id,
  record: p.recordId ?? p.record,
  date: p.proposedDate ?? p.date,
  status: String(p.status ?? "PENDING").toUpperCase(),
}));
const confirm = async () => {
  try {
    await api(`/follow-ups/proposals/${modal.p.id}/decision`, {
      method: "POST",
      body: { approved: modal.type === "approve" },
    });
    setModal(null);
    setErr("");
    reload();
  } catch {
    setErr("Couldn't update the proposal. Try again.");
    setModal(null);
  }
};

  return (
    <>
      <Head title="Proposals" sub="Review and manage follow-up date change proposals"
        action={<button className="btn ghost" onClick={reload}>⟳ Refresh</button>} />
      <Notice loading={loading} offline={offline} />
      {err && <p className="error">{err}</p>}
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Change ID</th><th>Record ID</th><th>Proposed Date</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td><td>{p.record}</td><td>{p.date}</td>
                <td><span className={pill(p.status)}>{p.status}</span></td>
                <td className="actions">
                  {p.status === "PENDING" && <>
                    <button className="tag ok" onClick={() => setModal({ p, type: "approve" })}>Approve</button>
                    <button className="tag bad" onClick={() => setModal({ p, type: "reject" })}>Reject</button>
                  </>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {modal && (
        <div className="overlay" onClick={() => setModal(null)}>
          <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>{modal.type === "approve" ? "✅ Approve Proposal?" : "❌ Reject Proposal?"}</h3>
            <p>Are you sure you want to {modal.type} this proposal for {modal.p.record} with date {modal.p.date}?</p>
            <div className="row center">
              <button className="btn ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className={"btn " + (modal.type === "approve" ? "green" : "red")} onClick={confirm}>
                {modal.type === "approve" ? "Approve" : "Reject"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Analytics() {
  const [range, setRange] = useState("30D");
  const { data: a, loading, offline } = useApi(`/analytics?range=${range}`, sampleAnalytics);
  const colors = ["var(--blue)", "var(--green)", "var(--orange)"];
  let acc = 0;
  const stops = (a.stages || []).map((s, i) => {
    const from = acc; acc += s.value;
    return `${colors[i % 3]} ${from}% ${acc}%`;
  }).join(",");
  return (
    <>
      <Head title="Sales Analytics" sub="Deep insights into your sales performance"
        action={<div className="seg">{["7D", "30D", "90D", "1Y"].map((r) => (
          <button key={r} className={r === range ? "on" : ""} onClick={() => setRange(r)}>{r}</button>))}</div>} />
      <Notice loading={loading} offline={offline} />
      <div className="grid3">
        <Stat icon="📊" value={a.totalPipeline} label="Total Pipeline" />
        <Stat icon="🤝" value={a.wonDeals} label="Won Deals" />
        <Stat icon="🏆" value={a.lostDeals} label="Lost Deals" />
      </div>
      <div className="split">
        <div className="card">
          <h3>Deal Stage Distribution</h3>
          <div className="row gap">
            <div className="donut" style={{ background: `conic-gradient(${stops})` }}>
              <span>{a.stages?.[0]?.value}%</span>
            </div>
            <ul className="legend-list">
              {(a.stages || []).map((s, i) => (
                <li key={s.name}><i className="dot" style={{ background: colors[i % 3] }} /> {s.name} <b>{s.value}%</b></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="card">
          <h3>Top Accounts</h3>
          <ul className="accounts">
            {(a.topAccounts || []).map((t) => <li key={t.name}><span>🏢 {t.name}</span><b>{t.value}</b></li>)}
          </ul>
        </div>
      </div>
    </>
  );
}
  
function Insights() {
  const { data: d, loading, offline } = useApi("/insights", sampleInsights);
  const [question, setQuestion] = useState("");
  const [chat, setChat] = useState([]);
  const [busy, setBusy] = useState(false);

  const ask = async (e) => {
    e.preventDefault();
    const q = question.trim();
    if (!q || busy) return;
    setChat((c) => [...c, { role: "user", text: q }]);
    setQuestion("");
    setBusy(true);
    try {
      const res = await api("/agent/chat", { method: "POST", body: { question: q } });
      setChat((c) => [...c, { role: "ai", text: res.answer, mode: res.mode }]);
    } catch {
      setChat((c) => [...c, { role: "ai", text: "Couldn't reach the AI agent. Check that the backend is running." }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Head title="AI Insights" sub="Get AI-powered recommendations" />
      <Notice loading={loading} offline={offline} />
      <div className="split">
        <div className="card row gap">
          <div className="robot">🤖</div>
          <div>
            <h3 className="blue-text">Recommended Actions:</h3>
            <ul className="checks">{(d.actions || []).map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        </div>
        <div className="card">
          <h3>Key Insights</h3>
          <ul className="accounts">{(d.keyInsights || []).map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      </div>
      <div className="card">
        <h3>Ask the AI Agent</h3>
        <div className="chat">
          {!chat.length && <p className="muted">Try: "Which opportunities are overdue?"</p>}
          {chat.map((m, i) => (
            <div key={i} className={"msg " + m.role}>
              {m.text}{m.mode && <small> · {m.mode} mode</small>}
            </div>
          ))}
          {busy && <div className="msg ai muted">Thinking…</div>}
        </div>
        <form className="row" onSubmit={ask}>
          <input className="chat-input" value={question} onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about your sales pipeline…" aria-label="Question for the AI agent" />
          <button className="btn" disabled={busy}>Send</button>
        </form>
      </div>
    </>
  );
}

function Reports() {
  const ids = ["sales-performance", "overdue-followups", "pipeline"];
  const download = async (id) => {
    try {
      const res = await fetch(`${BASE}/reports/${id}/download`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (!res.ok) throw new Error();
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url; a.download = id + ".pdf"; a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("Couldn't download this report. Check that the backend is running.");
    }
  };
  return (
    <>
      <Head title="Reports" sub="Download and export reports" action={<button className="btn">Export Report ▾</button>} />
      <div className="card">
        {reports.map((r, i) => (
          <div className="report" key={r.title}>
            <span className="r-icon">{r.icon}</span>
            <div><b>{r.title}</b><div className="muted">{r.desc}</div></div>
            <button className="btn ghost sm" onClick={() => download(ids[i])}>⬇ Download</button>
          </div>
        ))}
      </div>
    </>
  );
}

function Settings() {
  const tabs = ["Profile", "Notifications", "Data Import", "Integrations", "Security"];
  const [tab, setTab] = useState("Profile");
  const [profile, setProfile] = useState({ name: "Jane Doe", email: "jane.doe@company.com" });
  const [msg, setMsg] = useState("");
  const save = async () => {
    try {
      await api("/profile", { method: "PUT", body: profile });
      setMsg("Saved ✓");
    } catch {
      setMsg("Couldn't save");
    }
    setTimeout(() => setMsg(""), 2000);
  };
  const set = (k) => (e) => setProfile({ ...profile, [k]: e.target.value });
  return (
    <>
      <Head title="Settings" sub="Configure your preferences"
        action={<button className="btn" onClick={save}>{msg || "Save Changes"}</button>} />
      <div className="split settings">
        <div className="card tabs">
          {tabs.map((t) => <button key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}
        </div>
        <div className="card">
          <h3>{tab} Settings</h3>
          {tab === "Profile" ? (
            <div className="row gap">
              <div className="avatar big">JD</div>
              <div className="form">
                <button className="btn ghost sm">Change Photo</button>
                <label>Name<input value={profile.name} onChange={set("name")} /></label>
                <label>Email<input value={profile.email} onChange={set("email")} /></label>
              </div>
            </div>
          ) : <p className="muted">Options for {tab.toLowerCase()} will appear here.</p>}
        </div>
      </div>
    </>
  );
}

function Login({ onLogin }) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const email = f.get("email"), password = f.get("password");
    if (!email || !password) return setErr("Enter your email and password to sign in.");
    setBusy(true);
    try {
      const { token } = await api("/auth/login", { method: "POST", body: { email, password } });
      localStorage.setItem("token", token);
      onLogin();
    } catch {
      setErr("Email or password is incorrect, or the backend isn't running.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="login">
      <div className="login-brand">
        <span className="logo-mark big">📈</span>
        <h1>Sales Operations<br />AI Agent</h1>
        <p>Smarter Sales. Greater Growth.</p>
      </div>
      <form className="login-form" onSubmit={submit}>
        <h2>Welcome Back!</h2>
        <p className="muted">Sign in to your account</p>
        <input name="email" type="email" placeholder="Email Address" />
        <input name="password" type="password" placeholder="Password" />
        <div className="row between small">
          <label><input type="checkbox" /> Remember me</label>
          <a href="#/">Forgot Password?</a>
        </div>
        {err && <div className="error">{err}</div>}
        <button className="btn full" disabled={busy}>{busy ? "Signing in…" : "Sign In"}</button>
        <p className="muted small center-text">Don't have an account? <a href="#/">Contact Admin</a></p>
      </form>
    </div>
  );
}

/* ---------- root ---------- */
export default function App() {
  const [authed, setAuthed] = useState(!!localStorage.getItem("token"));
  if (!authed) return <Login onLogin={() => setAuthed(true)} />;
  return (
    <Shell onLogout={() => { localStorage.removeItem("token"); setAuthed(false); }}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/follow-ups" element={<FollowUps />} />
        <Route path="/proposals" element={<Proposals />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/insights" element={<Insights />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Shell>
  );
}