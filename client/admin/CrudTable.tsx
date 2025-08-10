
import React, { useEffect, useMemo, useState } from "react";
import { auth } from "../sdk";
import { crud } from "../sdk";

type Column = { key: string; label: string };
type Props = { table: string; columns: Column[] };

export default function CrudTable({ table, columns }: Props) {
  const [items, setItems] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const pages = Math.max(1, Math.ceil(total / pageSize));

  async function load() {
    setLoading(true);
    const res = await crud.list(table, { page, pageSize });
    if (!("error" in res)) {
      setItems(res.items);
      setTotal(res.total || 0);
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, [table, page, pageSize]);

  async function onDelete(id: string) {
    if (!confirm("Delete item?")) return;
    const res = await crud.remove(table, id);
    if (!("error" in res)) load();
    else alert(res.error);
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <label>Page size: </label>
          <select value={pageSize} onChange={(e)=>setPageSize(Number(e.target.value))}>
            {[10,20,50,100].map(n=> <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div>{loading ? "Loading..." : `${total} total`}</div>
      </div>

      <div style={{ overflowX: "auto", marginTop: 8 }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {columns.map(c => <th key={c.key} style={{ borderBottom: "1px solid #eee", textAlign: "left", padding: 8 }}>{c.label}</th>)}
              <th style={{ borderBottom: "1px solid #eee", padding: 8 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map(row => (
              <tr key={row.id}>
                {columns.map(c => <td key={c.key} style={{ borderBottom: "1px solid #f3f3f3", padding: 8 }}>{String(row[c.key] ?? "")}</td>)}
                <td style={{ borderBottom: "1px solid #f3f3f3", padding: 8 }}>
                  <button onClick={()=>onDelete(row.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: 8, display: "flex", gap: 8, alignItems: "center" }}>
        <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page<=1}>Prev</button>
        <span>Page {page} / {pages}</span>
        <button onClick={()=>setPage(p=>Math.min(pages,p+1))} disabled={page>=pages}>Next</button>
      </div>
    </div>
  );
}
