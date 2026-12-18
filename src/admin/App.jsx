/* Content Manager root: auth state machine (booting → login → shell). */
import { useCallback, useEffect, useRef, useState } from "react";
import { api, setUnauthorizedHandler } from "./services/api.js";
import { t } from "./i18n/index.js";
import { ToastProvider, useToast } from "./components/Toast.jsx";
import { ConfirmProvider } from "./components/Confirm.jsx";
import Login from "./pages/Login.jsx";
import Shell from "./Shell.jsx";

export default function App() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <AdminRoot />
      </ConfirmProvider>
    </ToastProvider>
  );
}

function AdminRoot() {
  const toast = useToast();
  const [status, setStatus] = useState("booting");
  const [admin, setAdmin] = useState(null);
  const [notice, setNotice] = useState("");
  const [bootError, setBootError] = useState("");
  const adminRef = useRef(null);

  const updateAdmin = useCallback((next) => {
    adminRef.current = next || null;
    setAdmin(next || null);
  }, []);

  /* Session check on first load. */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await api.get("/me", { noAuthHandler: true });
        if (!alive) return;
        updateAdmin(res.admin);
        setStatus("app");
      } catch (err) {
        if (!alive) return;
        if (err.status === 401) {
          setNotice("");
          setStatus("login");
        } else {
          setBootError(err.message || "");
          setStatus("bootError");
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [updateAdmin]);

  /* Any API 401 while signed in sends the editor back to the login screen. */
  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (!adminRef.current) return;
      adminRef.current = null;
      setAdmin(null);
      setNotice("Your session has expired. Please sign in again.");
      setStatus("login");
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const handleLoginSuccess = useCallback(
    (nextAdmin) => {
      updateAdmin(nextAdmin);
      setNotice("");
      setBootError("");
      setStatus("app");
      toast(`Welcome back, ${nextAdmin.display_name || nextAdmin.username}`);
    },
    [toast, updateAdmin]
  );

  const handleLogout = useCallback(async () => {
    try {
      await api.post("/logout", {}, { noAuthHandler: true });
    } catch (_) {
      /* session may already be gone */
    }
    adminRef.current = null;
    setAdmin(null);
    history.replaceState(null, "", location.pathname + location.search + "#/dashboard");
    setNotice("You have been signed out.");
    setStatus("login");
  }, []);

  if (status === "booting") {
    return (
      <div className="boot">
        <span className="spinner" />
        <p>{t("Loading the content manager…")}</p>
      </div>
    );
  }

  if (status === "bootError") {
    return (
      <div className="login-shell">
        <div className="boot boot-error">
          <h2>{t("Could not reach the server")}</h2>
          <p>{t(bootError || "Check that the server is running and try again.")}</p>
          <button className="btn btn-primary" type="button" onClick={() => location.reload()}>
            {t("Retry")}
          </button>
        </div>
      </div>
    );
  }

  if (status === "login") {
    return <Login notice={notice} onSuccess={handleLoginSuccess} />;
  }

  return <Shell admin={admin} setAdmin={updateAdmin} onLogout={handleLogout} />;
}
