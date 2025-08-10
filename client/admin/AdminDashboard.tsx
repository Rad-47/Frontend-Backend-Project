
import React, { useEffect, useMemo, useState } from "react";
import { uiModels } from "./models.generated";
import CrudTable from "./CrudTable";
import CrudForm from "./CrudForm";
import { api, auth } from "../sdk";

export default function AdminDashboard() {
  const [token, setToken] = useState("");
  const [active, setActive] = useState(uiModels[0]?.table || "");

  function setAuth() {
    auth.setToken(token);
    alert("Token set");
  }

  const current = useMemo(() => uiModels.find(m => m.table === active), [active]);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", minHeight: "100vh", fontFamily: "Inter, system-ui, Arial" }}>
      <aside style={{ borderRight: "1px solid #eee", padding: 16 }}>
        <h2>Admin</h2>
        <div style={{ marginTop: 16 }}>
          <h4>Auth</h4>
          <input placeholder="Supabase access token" value={token} onChange={e=>setToken(e.target.value)} />
          <button onClick={setAuth}>Use token</button>
        </div>
        <div style={{ marginTop: 24 }}>
          <h4>Models</h4>
          <ul style={{ listStyle: "none", padding: 0 }}>
            {uiModels.map(m => (
              <li key={m.table} style={{ margin: "6px 0" }}>
                <button onClick={()=>setActive(m.table)} style={{ fontWeight: active===m.table ? 700 : 400 }}>{m.table}</button>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <main style={{ padding: 16 }}>
        {current ? (
          <>
            <h2 style={{ marginBottom: 12 }}>{current.table}</h2>
            <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 16 }}>
              <div>
                <h3>Create</h3>
                <CrudForm table={current.table} fields={current.fields} onCreated={()=>{}} />
              </div>
              <div>
                <h3 style={{ marginBottom: 8 }}>List</h3>
                <CrudTable table={current.table} columns={[{ key: "id", label: "id" }, ...current.fields.slice(0,4).map(f=>({ key: f.name, label: f.name }))]} />
              </div>
            </div>
          </>
        ) : (
          <p>No models found. Add /models/*.json and run <code>npm run gen:crud</code>.</p>
        )}
      </main>
    </div>
  );
}
