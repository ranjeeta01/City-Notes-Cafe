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
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [user, setUser] = useState(() => localStorage.getItem("username") || "");
  const [authMode, setAuthMode] = useState("login");
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState("");

  const [city, setCity] = useState("");
  const [content, setContent] = useState("");
  const [coords, setCoords] = useState({ lat: 35.6762, lng: 139.6503 });
  const [noteError, setNoteError] = useState("");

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

  async function handleAuth(e) {
    e.preventDefault();
    setAuthError("");
    const endpoint = authMode === "register" ? "/api/auth/register" : "/api/auth/login";
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: usernameInput, password: passwordInput }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setAuthError(data.detail || "Authentication failed");
      return;
    }
    localStorage.setItem("token", data.access_token);
    localStorage.setItem("username", data.username);
    setToken(data.access_token);
    setUser(data.username);
    setUsernameInput("");
    setPasswordInput("");
  }

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    setToken("");
    setUser("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setNoteError("");
    const res = await fetch(`${API_BASE}/api/notes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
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
      setNoteError(data.detail || "Failed to post note");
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

        {!token ? (
          <form onSubmit={handleAuth} style={{ display: "grid", gap: "8px", marginBottom: "16px", padding: "12px", background: "#f9fafb", borderRadius: "6px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong>{authMode === "login" ? "Sign In" : "Create Account"}</strong>
              <button
                type="button"
                onClick={() => {
                  setAuthMode(authMode === "login" ? "register" : "login");
                  setAuthError("");
                }}
                style={{ background: "none", border: "none", color: "#2563eb", cursor: "pointer", padding: 0 }}
              >
                {authMode === "login" ? "Need an account?" : "Have an account?"}
              </button>
            </div>
            <input
              required
              minLength={2}
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder="Username"
              style={{ padding: "8px" }}
            />
            <input
              required
              minLength={4}
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Password"
              style={{ padding: "8px" }}
            />
            {authError && <div style={{ color: "#dc2626", fontSize: "13px" }}>{authError}</div>}
            <button type="submit" style={{ padding: "8px" }}>
              {authMode === "login" ? "Login" : "Register"}
            </button>
          </form>
        ) : (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", padding: "8px 12px", background: "#f0fdf4", borderRadius: "6px" }}>
            <span>Signed in as <strong>{user}</strong></span>
            <button onClick={handleLogout} style={{ padding: "4px 8px" }}>Logout</button>
          </div>
        )}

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

        {token ? (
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
            {noteError && <div style={{ color: "#dc2626", fontSize: "13px" }}>{noteError}</div>}
            <button type="submit" style={{ padding: "8px" }}>Post Note</button>
          </form>
        ) : (
          <p style={{ color: "#6b7280", fontSize: "14px", marginBottom: "20px" }}>
            Sign in above to add a note on the map.
          </p>
        )}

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
