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
  const [showAuthModal, setShowAuthModal] = useState(false);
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
    setShowAuthModal(false);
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
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", color: "#3e2723", background: "#fffaf3" }}>
      {/* Top Navbar */}
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "12px 20px",
          background: "#fdf6ec",
          borderBottom: "2px dashed #d7ccc8",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ fontSize: "22px" }}>☕📍</span>
          <h2 style={{ margin: 0, fontSize: "20px", color: "#3e2723" }}>City Notes Fan Cafe</h2>
        </div>

        <div>
          {!token ? (
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                onClick={() => {
                  setAuthMode("login");
                  setAuthError("");
                  setShowAuthModal(true);
                }}
                style={{
                  padding: "8px 14px",
                  borderRadius: "8px",
                  border: "1px solid #6f4e37",
                  background: "transparent",
                  color: "#6f4e37",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Sign In
              </button>
              <button
                onClick={() => {
                  setAuthMode("register");
                  setAuthError("");
                  setShowAuthModal(true);
                }}
                style={{
                  padding: "8px 14px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#6f4e37",
                  color: "#fff",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Sign Up
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <span style={{ fontSize: "14px" }}>
                Signed in as <strong>{user}</strong>
              </span>
              <button
                onClick={handleLogout}
                style={{
                  padding: "6px 12px",
                  borderRadius: "8px",
                  border: "1px solid #d7ccc8",
                  background: "#fffaf3",
                  color: "#3e2723",
                  cursor: "pointer",
                }}
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div style={{ display: "grid", gridTemplateColumns: "340px 1fr", flex: 1, minHeight: 0 }}>
        <aside
          style={{
            padding: "16px",
            borderRight: "1px solid #e0cfc1",
            overflowY: "auto",
            background: "#fffaf3",
          }}
        >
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
              style={{ flex: 1, padding: "8px 10px", borderRadius: "8px", border: "1px solid #d7ccc8" }}
            />
            <button
              type="submit"
              style={{
                padding: "8px 12px",
                borderRadius: "8px",
                border: "none",
                background: "#6f4e37",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              Search
            </button>
          </form>

          {token ? (
            <form
              onSubmit={handleSubmit}
              style={{
                display: "grid",
                gap: "8px",
                marginBottom: "20px",
                padding: "12px",
                background: "#fdf6ec",
                borderRadius: "10px",
                border: "1px solid #e0cfc1",
              }}
            >
              <h4 style={{ margin: "0 0 4px" }}>Add a Note (click map to set pin)</h4>
              <input
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City name"
                style={{ padding: "8px", borderRadius: "6px", border: "1px solid #d7ccc8" }}
              />
              <textarea
                required
                maxLength={300}
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Share a note (max 300 chars)"
                style={{ padding: "8px", borderRadius: "6px", border: "1px solid #d7ccc8" }}
              />
              <small style={{ color: "#6d4c41" }}>
                {content.length}/300 chars | Pin: {coords.lat.toFixed(3)}, {coords.lng.toFixed(3)}
              </small>
              {noteError && <div style={{ color: "#c62828", fontSize: "13px" }}>{noteError}</div>}
              <button
                type="submit"
                style={{
                  padding: "10px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#6f4e37",
                  color: "#fff",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Post Note ☕
              </button>
            </form>
          ) : (
            <div
              style={{
                padding: "12px",
                marginBottom: "20px",
                background: "#fdf6ec",
                borderRadius: "10px",
                border: "1px dashed #d7ccc8",
                fontSize: "14px",
                color: "#5d4037",
              }}
            >
              Want to pin a note on the map?{" "}
              <button
                onClick={() => {
                  setAuthMode("login");
                  setAuthError("");
                  setShowAuthModal(true);
                }}
                style={{
                  background: "none",
                  border: "none",
                  color: "#8d4e2a",
                  textDecoration: "underline",
                  cursor: "pointer",
                  padding: 0,
                  fontWeight: 600,
                }}
              >
                Sign in
              </button>{" "}
              to share your story.
            </div>
          )}

          <div>
            <h4 style={{ margin: "0 0 8px" }}>Notes ({notes.length})</h4>
            {notes.map((n) => (
              <div key={n.id} style={{ padding: "10px 0", borderBottom: "1px solid #efe4d8" }}>
                <strong>{n.city}</strong>{" "}
                <span style={{ color: "#8d6e63", fontSize: "13px" }}>by {n.author}</span>
                <p style={{ margin: "4px 0 0", fontSize: "14px", lineHeight: 1.4 }}>{n.content}</p>
              </div>
            ))}
          </div>
        </aside>

        <MapContainer center={[coords.lat, coords.lng]} zoom={3} style={{ height: "100%", width: "100%" }}>
          <TileLayer
            attribution="&copy; OpenStreetMap contributors &copy; CARTO"
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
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

      {/* Sign In / Sign Up Modal */}
      {showAuthModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(62, 39, 35, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
        >
          <form
            onSubmit={handleAuth}
            style={{
              width: "100%",
              maxWidth: "360px",
              display: "grid",
              gap: "12px",
              padding: "24px",
              background: "#fffaf3",
              borderRadius: "16px",
              border: "2px dashed #d7ccc8",
              boxShadow: "0 20px 50px rgba(62, 39, 35, 0.25)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>
                {authMode === "login" ? "Step Inside (Sign In)" : "Join the Cafe"}
              </h3>
              <button
                type="button"
                onClick={() => setShowAuthModal(false)}
                style={{ background: "none", border: "none", fontSize: "18px", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>

            <input
              required
              minLength={2}
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder="Username"
              style={{ padding: "10px 12px", borderRadius: "8px", border: "1px solid #d7ccc8" }}
            />
            <input
              required
              minLength={4}
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Password"
              style={{ padding: "10px 12px", borderRadius: "8px", border: "1px solid #d7ccc8" }}
            />
            {authError && <div style={{ color: "#c62828", fontSize: "13px" }}>{authError}</div>}
            <button
              type="submit"
              style={{
                padding: "12px",
                borderRadius: "8px",
                border: "none",
                background: "#6f4e37",
                color: "#fff",
                fontWeight: 600,
                cursor: "pointer",
                fontSize: "15px",
              }}
            >
              {authMode === "login" ? "Enter the Cafe ☕" : "Create Account & Enter ☕"}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode(authMode === "login" ? "register" : "login");
                setAuthError("");
              }}
              style={{
                background: "none",
                border: "none",
                color: "#8d4e2a",
                cursor: "pointer",
                textDecoration: "underline",
                fontSize: "13px",
              }}
            >
              {authMode === "login" ? "New here? Create an account" : "Already a regular? Sign in"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
