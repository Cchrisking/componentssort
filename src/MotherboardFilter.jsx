import React, { useMemo, useState } from "react";
import dataRaw from "./motherboards.json";

// Map some friendly color names to hex for the swatch
const COLOR_MAP = {
  white: "#ffffff",
  black: "#000000",
  silver: "#c0c0c0",
  grey: "#808080",
  gray: "#808080",
  green: "#2ecc71",
  orange: "#f39c12",
  ice: "#e9f3ff",
  stealth: "#1f2937"
};

function colorToHex(c) {
  if (!c || typeof c !== "string") return null;
  const s = c.trim();
  if (s.startsWith("#")) return s;
  const key = s.toLowerCase();
  return COLOR_MAP[key] || null;
}

// Ensure we always have an array (some people wrap as {motherboards:[...]})
function coerceArray(raw) {
  if (Array.isArray(raw)) return raw;
  if (raw && Array.isArray(raw.motherboards)) return raw.motherboards;
  return [];
}

export default function MotherboardFilter() {
  const [search, setSearch] = useState("");
  const [wifi, setWifi] = useState("");      // e.g., "", "WiFi 7", "WiFi 6E"
  const [lan, setLan] = useState("");        // e.g., "", "10Gb", "5Gb", "2.5Gb", "1Gb"
  const [minGen5, setMinGen5] = useState(0);
  const [minUSB3, setMinUSB3] = useState(0);
  const [minVRM, setMinVRM] = useState(0);

  const data = useMemo(() => coerceArray(dataRaw), [dataRaw]);

  // Helper: parse total VRM phases from strings like "14+2+1 phase 80A"
  function getTotalPhases(vrm) {
    if (typeof vrm !== "string") return 0;
    const m = vrm.match(/(\d+)(\s*\+\s*\d+)*?/g);
    // Better: sum all numbers separated by '+'
    const parts = vrm.split("+")
      .map(s => parseInt(s.replace(/\D/g, ""), 10))
      .filter(n => !Number.isNaN(n));
    return parts.length ? parts.reduce((a,b)=>a+b, 0) : 0;
  }

  const filtered = useMemo(() => {
    return data.filter((m) => {
      // Guard against missing structure
      const name = m?.name || "";
      const pcie = m?.pcie_x16 || {};
      const m2   = m?.m2_slots || {};
      const usb  = m?.usb_ports || {};
      const wifiStr = (m?.wifi || "").toString();
      const lanStr  = (m?.lan || "").toString();
      const vrmStr  = (m?.vcore_vrm || "").toString();

      // Text search
      if (search && !name.toLowerCase().includes(search.toLowerCase())) return false;

      // WiFi contains (case-insensitive)
      if (wifi && !wifiStr.toLowerCase().includes(wifi.toLowerCase())) return false;

      // LAN contains (e.g., "2.5Gb", "5Gb", "10Gb")
      if (lan && !lanStr.toLowerCase().includes(lan.toLowerCase())) return false;

      // Minimum Gen5 M.2
      const gen5 = Number(m2.gen5 || 0);
      if (gen5 < Number(minGen5 || 0)) return false;

      // Minimum USB 3.x
      const usb3 = Number(usb.usb3 || 0);
      if (usb3 < Number(minUSB3 || 0)) return false;

      // Minimum total VRM phases
      const totalPhases = getTotalPhases(vrmStr);
      if (totalPhases < Number(minVRM || 0)) return false;

      return true;
    });
  }, [data, search, wifi, lan, minGen5, minUSB3, minVRM]);

  return (
    <div className="container">
      <h1>Motherboard Catalog</h1>

      {/* Controls */}
      <div className="filters">
        <input
          type="text"
          placeholder="Search by name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select value={wifi} onChange={(e) => setWifi(e.target.value)}>
          <option value="">Any WiFi</option>
          <option>WiFi 7</option>
          <option>WiFi 6E</option>
          <option>WiFi 6</option>
          <option>None</option>
        </select>

        <select value={lan} onChange={(e) => setLan(e.target.value)}>
          <option value="">Any LAN</option>
          <option>10Gb</option>
          <option>5Gb</option>
          <option>2.5Gb</option>
          <option>1Gb</option>
        </select>

        <label className="num">
          Min M.2 Gen5:
          <input
            type="number"
            min="0"
            value={minGen5}
            onChange={(e) => setMinGen5(e.target.value)}
          />
        </label>

        <label className="num">
          Min USB 3.x:
          <input
            type="number"
            min="0"
            value={minUSB3}
            onChange={(e) => setMinUSB3(e.target.value)}
          />
        </label>

        <label className="num">
          Min VRM phases:
          <input
            type="number"
            min="0"
            value={minVRM}
            onChange={(e) => setMinVRM(e.target.value)}
          />
        </label>
      </div>

      {/* Table */}
      <table>
        <thead>
          <tr>
            <th>Motherboard</th>
            <th>Price</th>
            <th>Vcore VRM</th>
            <th>PCIe x16</th>
            <th>M.2 (Gen 5.0)</th>
            <th>M.2 (Gen 4.0 / 3.0)</th>
            <th>USB 3.x</th>
            <th>USB 2.0</th>
            <th>WiFi</th>
            <th>LAN</th>
            <th>Color</th>
          </tr>
        </thead>
        <tbody>
          {filtered.length === 0 ? (
            <tr><td colSpan={11} style={{ padding: 24 }}>No results.</td></tr>
          ) : (
            filtered.map((mobo, idx) => {
              const pcie = mobo.pcie_x16 || {};
              const m2 = mobo.m2_slots || {};
              const usb = mobo.usb_ports || {};
              const colorHex = colorToHex(mobo.color);

              return (
                <tr key={idx}>
                  <td>{mobo.name || "—"}</td>
                  <td>{mobo.price != null ? `${mobo.price} €` : "N/A"}</td>
                  <td>{mobo.vcore_vrm || "—"}</td>
                  <td>
                    {(pcie.slots ?? "—")} {pcie.version ? `(${pcie.version})` : ""}
                  </td>
                  <td>{m2.gen5 ?? 0}</td>
                  <td>{(m2.gen4 ?? 0) + (m2.gen3 ?? 0)}</td>
                  <td>{usb.usb3 ?? 0}</td>
                  <td>{usb.usb2 ?? 0}</td>
                  <td>{mobo.wifi || "—"}</td>
                  <td>{mobo.lan || "—"}</td>
                  <td>
                    <span className="colorCell">
                      {colorHex && <span className="swatch" style={{ backgroundColor: colorHex }} />}
                      <span className="badge">{mobo.color || "N/A"}</span>
                    </span>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
