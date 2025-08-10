
import React, { useState } from "react";
import { crud } from "../sdk";

type Field = { name: string; type: "string"|"number"|"boolean"|"date"; required?: boolean };
type Props = { table: string; fields: Field[]; onCreated?: (item: any)=>void };

export default function CrudForm({ table, fields, onCreated }: Props) {
  const [values, setValues] = useState<Record<string, any>>({});
  const [busy, setBusy] = useState(false);

  function set(name: string, v: any) {
    setValues(prev => ({ ...prev, [name]: v }));
  }

  async function submit() {
    setBusy(true);
    const payload: any = {};
    for (const f of fields) {
      if (values[f.name] !== undefined && values[f.name] !== "") payload[f.name] = values[f.name];
    }
    const res = await crud.create(table, payload);
    setBusy(false);
    if ("error" in res) return alert(res.error);
    setValues({});
    onCreated?.(res.item);
  }

  return (
    <div style={{ display: "grid", gap: 8 }}>
      {fields.map(f => {
        const common = {
          id: f.name,
          value: values[f.name] ?? "",
          onChange: (e:any)=> set(f.name, f.type==="number" ? Number(e.target.value) : f.type==="boolean" ? !!e.target.checked : e.target.value)
        };
        return (
          <label key={f.name} style={{ display: "grid", gap: 4 }}>
            <span>{f.name}{f.required ? " *" : ""}</span>
            {f.type === "boolean" ? (
              <input type="checkbox" checked={!!values[f.name]} onChange={(e:any)=> set(f.name, !!e.target.checked)} />
            ) : f.type === "number" ? (
              <input type="number" {...common} />
            ) : f.type === "date" ? (
              <input type="date" {...common} />
            ) : (
              <input type="text" {...common} />
            )}
          </label>
        );
      })}
      <button onClick={submit} disabled={busy}>{busy ? "Saving..." : "Create"}</button>
    </div>
  );
}
