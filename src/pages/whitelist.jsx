// src/pages/whitelist.jsx
import { useEffect, useMemo, useState } from "react";
import { ethers } from "ethers";
import { getContract } from "../web3/contract";

const STORE_KEY = "HEC_UNI_LIST_V1";

// Small helper to dedupe by address (case-insensitive)
function mergeByAddress(oldList, newList) {
  const by = new Map(oldList.map(u => [u.address.toLowerCase(), u]));
  for (const r of newList || []) {
    const addr = (r.address || "").toLowerCase();
    if (!addr) continue;
    const prev = by.get(addr) || {};
    by.set(addr, {
      ...prev,
      ...r,
      // Prefer explicit booleans for status
      isWhitelisted: r.isWhitelisted ?? prev.isWhitelisted ?? null,
      name: r.name ?? prev.name ?? "",
      contact: r.contact ?? prev.contact ?? "",
      address: r.address ?? prev.address,
      updatedAt: Date.now(),
    });
  }
  return Array.from(by.values()).sort((a, b) => (a.name || "").localeCompare(b.name || ""));
}

export default function Whitelist({ universities = [] }) {
  // Form fields inside overlay
  const [address, setAddress] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");

  // Status + list
  const [status, setStatus] = useState("");
  const [list, setList] = useState([]); // {address,name,contact,isWhitelisted,updatedAt}
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Bootstrap: pull cached + prop universities
  useEffect(() => {
    let cached = [];
    try { cached = JSON.parse(localStorage.getItem(STORE_KEY) || "[]"); } catch {}
    setList(prev => mergeByAddress(mergeByAddress(cached, prev), universities));
  }, [universities]);

  // Persist whenever list changes
  useEffect(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); } catch {}
  }, [list]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(u =>
      (u.name || "").toLowerCase().includes(q) ||
      (u.contact || "").toLowerCase().includes(q) ||
      (u.address || "").toLowerCase().includes(q)
    );
  }, [list, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * pageSize, (safePage - 1) * pageSize + pageSize);

  // ───────────────── Contract actions (inside overlay) ─────────────────
  async function addOrUpdate(updating = false) {
    try {
      if (!ethers.utils.isAddress(address)) return alert("Enter a valid university address (0x…).");
      if (!name.trim()) return alert("Enter university name.");
      if (!contact.trim()) return alert("Enter contact (email/phone).");

      setStatus(updating ? "Updating on-chain…" : "Adding on-chain…");
      const c = await getContract();
      // Same function works as upsert in most patterns
      const tx = await c.addUniversity(address, name, contact);
      await tx.wait();

      setList(prev => mergeByAddress(prev, [{ address, name, contact, isWhitelisted: true }]));
      setStatus(`${updating ? "Updated" : "Added"} ✅ Tx: ${tx.hash}`);
      alert(`${updating ? "Updated" : "Added"} ✅`);
    } catch (e) {
      console.error(e);
      const msg = e?.error?.message || e?.message || (updating ? "Update failed" : "Add failed");
      setStatus(msg);
      alert(msg);
    }
  }

  async function removeUni() {
    try {
      if (!ethers.utils.isAddress(address)) return alert("Enter a valid university address (0x…).");
      if (!confirm("Remove this university from the whitelist?")) return;
      setStatus("Removing on-chain…");
      const c = await getContract();
      const tx = await c.removeUniversity(address);
      await tx.wait();

      setList(prev => mergeByAddress(prev, [{ address, isWhitelisted: false }]));
      setStatus(`Removed ✅ Tx: ${tx.hash}`);
      alert("Removed ✅");
    } catch (e) {
      console.error(e);
      const msg = e?.error?.message || e?.message || "Remove failed";
      setStatus(msg);
      alert(msg);
    }
  }

  async function checkUni() {
    try {
      if (!ethers.utils.isAddress(address)) return alert("Enter a valid university address (0x…).");
      setStatus("Checking on-chain…");
      const c = await getContract();
      const res = await c.universities(address);
      const isWhitelisted = Boolean(res.isWhitelisted ?? res[0]);
      const chainName = String(res.name ?? res[1] ?? "");
      const chainContact = String(res.contact ?? res[2] ?? "");

      setList(prev => mergeByAddress(prev, [{
        address,
        name: chainName || name,
        contact: chainContact || contact,
        isWhitelisted,
      }]));

      setStatus(
        isWhitelisted
          ? `Whitelisted ✅ Name: ${chainName || "(none)"}`
          : "NOT whitelisted ❌"
      );
      alert(isWhitelisted ? "Whitelisted ✅" : "NOT whitelisted ❌");
    } catch (e) {
      console.error(e);
      const msg = e?.error?.message || e?.message || "Check failed";
      setStatus(msg);
      alert(msg);
    }
  }

  // ───────────────── UI helpers ─────────────────
  function badge(ok) {
    return ok
      ? <span className="px-2 py-0.5 rounded text-xs bg-green-600/20 text-green-300">Whitelisted</span>
      : <span className="px-2 py-0.5 rounded text-xs bg-red-600/20 text-red-300">Not WL</span>;
  }

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold mb-2">HEC Whitelist (Owner Panel)</h2>

      {/* Status */}
      {status && (
        <div className="rounded bg-gray-100 text-gray-800 border border-gray-300 p-2 text-sm">
          {status}
        </div>
      )}

      {/* Form inside overlay */}
      <div className="grid gap-3">
        <input
          placeholder="University address (0x…)"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="w-full border rounded px-3 py-2"
        />
        <input
          placeholder="University name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full border rounded px-3 py-2"
        />
        <input
          placeholder="University contact (email/phone)"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          className="w-full border rounded px-3 py-2"
        />

        <div className="flex flex-wrap gap-2">
          <button onClick={() => addOrUpdate(false)} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded">
            Add University
          </button>
          <button onClick={() => addOrUpdate(true)} className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded">
            Update Info
          </button>
          <button onClick={removeUni} className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded">
            Remove
          </button>
          <button onClick={checkUni} className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded">
            Check
          </button>

          {/* Utilities */}
          <div className="ml-auto flex gap-2">
            <button
              onClick={() => {
                navigator.clipboard.writeText(JSON.stringify(list, null, 2));
                alert("Whitelist exported to clipboard (JSON).");
              }}
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-2 rounded"
              title="Copy current list as JSON"
            >
              Export JSON
            </button>
            <button
              onClick={() => {
                try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); alert("List synced to device."); }
                catch { alert("Failed to save locally."); }
              }}
              className="bg-slate-700 hover:bg-slate-600 text-white px-3 py-2 rounded"
              title="Persist current list"
            >
              Save Local
            </button>
          </div>
        </div>
      </div>

      {/* Search + table */}
      <div className="space-y-3">
        <input
          placeholder="Search (name / address / contact)…"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setPage(1); }}
          className="w-full border rounded px-3 py-2"
        />

        <div className="overflow-auto rounded border">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-3 py-2">#</th>
                <th className="text-left px-3 py-2">Name</th>
                <th className="text-left px-3 py-2">Address</th>
                <th className="text-left px-3 py-2">Contact</th>
                <th className="text-left px-3 py-2">Status</th>
                <th className="text-left px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td className="px-3 py-3 text-gray-500" colSpan={6}>No universities yet.</td>
                </tr>
              ) : (
                rows.map((u, i) => (
                  <tr key={u.address} className="border-t">
                    <td className="px-3 py-2">{(safePage - 1) * pageSize + i + 1}</td>
                    <td className="px-3 py-2">{u.name || "—"}</td>
                    <td className="px-3 py-2 font-mono break-all">{u.address}</td>
                    <td className="px-3 py-2">{u.contact || "—"}</td>
                    <td className="px-3 py-2">{badge(u.isWhitelisted)}</td>
                    <td className="px-3 py-2">
                      <div className="flex gap-2">
                        <button
                          className="text-xs bg-gray-800 text-white px-2 py-1 rounded"
                          onClick={() => navigator.clipboard.writeText(u.address)}
                        >
                          Copy Address
                        </button>
                        <button
                          className="text-xs bg-gray-800 text-white px-2 py-1 rounded"
                          onClick={() => {
                            setAddress(u.address);
                            setName(u.name || "");
                            setContact(u.contact || "");
                          }}
                          title="Load into form"
                        >
                          Load
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination + show more */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            className="px-3 py-1 rounded bg-gray-800 text-white disabled:opacity-50"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Prev
          </button>
          {Array.from({ length: totalPages }).map((_, i) => {
            const p = i + 1;
            const active = p === safePage;
            return (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`px-3 py-1 rounded ${active ? "bg-blue-600 text-white" : "bg-gray-800 text-white hover:bg-gray-700"}`}
              >
                {p}
              </button>
            );
          })}
          <button
            className="px-3 py-1 rounded bg-gray-800 text-white disabled:opacity-50"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </button>
          <button
            className="ml-2 px-3 py-1 rounded bg-emerald-600 text-white"
            onClick={() => setPageSize((s) => s + 10)}
          >
            Show more (+10)
          </button>
          <span className="text-sm text-gray-600 ml-2">
            Showing {Math.min(filtered.length, safePage * pageSize)} of {filtered.length}
          </span>
        </div>
      </div>
    </div>
  );
}
