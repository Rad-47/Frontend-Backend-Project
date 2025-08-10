
import React, { useEffect, useState } from "react";
import { api, auth, uploads } from "../sdk";

export default function AdminPanel() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState<number>(0);
  const [products, setProducts] = useState<any[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [imgUrl, setImgUrl] = useState<string>("");

  useEffect(() => {
    (async () => {
      const list = await api.products.list({ page: 1, pageSize: 50 });
      if (!("error" in list)) setProducts(list.products);
    })();
  }, []);

  async function sendMagic() {
    await api.auth.magicLink(email);
    alert("Check your email for a magic link. Paste the access token here after logging in.");
  }

  function setAuth() {
    auth.setToken(token);
    alert("Token set. You can now create products and presign uploads.");
  }

  async function createProduct() {
    const res = await api.products.create({ name, price, imageUrls: imgUrl ? [imgUrl] : [] });
    if (!("error" in res)) {
      setProducts([res.product, ...products]);
      setName(""); setPrice(0); setImgUrl("");
    } else {
      alert("Error: " + res.error);
    }
  }

  async function uploadFile() {
    if (!file) return;
    const key = `uploads/${Date.now()}-${file.name}`;
    const presigned = await uploads.presign(key, file.type || "application/octet-stream");
    if ("error" in presigned) return alert(presigned.error);
    const put = await fetch(presigned.url, { method: "PUT", headers: presigned.headers, body: file });
    if (!put.ok) return alert("Upload failed");
    if (presigned.publicUrl) setImgUrl(presigned.publicUrl);
    else alert("Uploaded. Set S3_PUBLIC_BASE_URL for a public URL.");
  }

  return (
    <div style={{ maxWidth: 720, margin: "40px auto", fontFamily: "Inter, system-ui, Arial", padding: 16 }}>
      <h1>Admin Panel</h1>

      <section style={{ marginTop: 24 }}>
        <h2>Auth (Magic Link)</h2>
        <input placeholder="your@email.com" value={email} onChange={e=>setEmail(e.target.value)} />
        <button onClick={sendMagic}>Send magic link</button>
        <p style={{ fontSize: 12 }}>After logging in via magic link, copy your Supabase access token here:</p>
        <input placeholder="supabase access token" value={token} onChange={e=>setToken(e.target.value)} />
        <button onClick={setAuth}>Use token</button>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>Upload image</h2>
        <input type="file" onChange={e=>setFile(e.target.files?.[0] || null)} />
        <button onClick={uploadFile}>Upload</button>
        {imgUrl && <div><small>Image URL:</small><br/><code>{imgUrl}</code></div>}
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>Create product</h2>
        <input placeholder="Name" value={name} onChange={e=>setName(e.target.value)} />
        <input placeholder="Price" type="number" value={price} onChange={e=>setPrice(Number(e.target.value))} />
        <button onClick={createProduct}>Create</button>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>Products</h2>
        <ul>
          {products.map(p => <li key={p.id}>{p.name} — ${p.price} {p.image_urls?.[0] && <a href={p.image_urls[0]} target="_blank">image</a>}</li>)}
        </ul>
      </section>
    </div>
  );
}
