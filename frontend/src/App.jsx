import { useEffect, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMapEvents } from "react-leaflet";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

function LocationPicker({ onPick }) {
  useMapEvents({
    click(e) {
      onPick({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

export default function App() {
  const [notes, setNotes] = useState([]);
  const [searchCity, setSearchCity] = useState("");
  const [user, setUser] = useState("");
  const [city, setCity] = useState("");
  const [content, setContent] = useState("");
  const [coords, setCoords] = useState({ lat: 35.6762, lng: 139.6503 });
  const [error, setError] = useState("");

  async function fetchNotes(cityQuery = "") {
    const url = cityQuery
      ? `${API_BASE}/api/notes?city=${encodeURIComponent(cityQuery)}`
      : `${API_BASE}/api/notes`;
    const res = await fetch(url);
    if (res.ok) {
      setNotes(await res.json());
    }
  }

  useEffect(() => {
    fetchNotes();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!user.trim()) {
      setError("Please sign in with a username first.");
      return;
    }
    const res = await fetch(`${API_BASE}/api/notes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-User": user.trim(),
      },
      body: JSON.stringify({
        city,
        content,
        lat: coords.lat,
        lng: coords.lng,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.detail || "Failed to post note");
      return;
    }
    setCity("");
    setContent("");
    fetchNotes(searchCity);
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "340px 1fr", height: "100vh" }}>
      <aside style={{ padding: "16px", borderRight: "1px solid #e5e7eb", overflowY: "auto" }}>
        <h2 style={{ marginTop: 0 }}>City Notes Cafe</h2>

        <div style={{ marginBottom: "16px" }}>
          <label style={{ display: "block", fontSize: "12px", fontWeight: 600 }}>Sign In (Username)</label>
          <input
            value={user}
            onChange={(e) => setUser(e.target.value)}
            placeholder="e.g. alex"
            style={{ width: "100%", padding: "8px", boxSizing: "border-box" }}
          />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchNotes(searchCity);
          }}
          style={{ display: "flex", gap: "8px", marginBottom: "16px" }}
        >
          <input
            value={searchCity}
            onChange={(e) => setSearchCity(e.target.value)}
            placeholder="Search city..."
            style={{ flex: 1, padding: "8px" }}
          />
          <button type="submit">Search</button>
        </form>

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "8px", marginBottom: "20px" }}>
          <h4 style={{ margin: "4px 0" }}>Add a Note (click map to set pin)</h4>
          <input
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City name"
            style={{ padding: "8px" }}
          />
          <textarea
            required
            maxLength={300}
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share a note (max 300 chars)"
            style={{ padding: "8px" }}
          />
          <small style={{ color: "#6b7280" }}>
            {content.length}/300 chars | Pin: {coords.lat.toFixed(3)}, {coords.lng.toFixed(3)}
          </small>
          {error && <div style={{ color: "#dc2626", fontSize: "13px" }}>{error}</div>}
          <button type="submit" style={{ padding: "8px" }}>Post Note</button>
        </form>

        <div>
          <h4>Notes ({notes.length})</h4>
          {notes.map((n) => (
            <div key={n.id} style={{ padding: "8px 0", borderBottom: "1px solid #f3f4f6" }}>
              <strong>{n.city}</strong> <span style={{ color: "#6b7280" }}>by {n.author}</span>
              <p style={{ margin: "4px 0 0" }}>{n.content}</p>
            </div>
          ))}
        </div>
      </aside>

      <MapContainer center={[coords.lat, coords.lng]} zoom={3} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <LocationPicker onPick={setCoords} />
        {notes.map((n) => (
          <Marker key={n.id} position={[n.lat, n.lng]}>
            <Popup>
              <strong>{n.city}</strong> ({n.author})
              <br />
              {n.content}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
