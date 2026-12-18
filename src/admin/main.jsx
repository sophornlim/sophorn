/* Admin entry: theme preferences, admin styles, language init and React root. */
import { createRoot } from "react-dom/client";
import "./styles/admin.css";
import "./styles/admin-views.css";
import "./i18n/index.js";
import App from "./App.jsx";

/* Apply saved theme preferences before the first render. */
try {
  if (localStorage.getItem("admin-dark") === "1") document.documentElement.classList.add("admin-dark");
  if (localStorage.getItem("admin-side-collapsed") === "1") {
    document.documentElement.classList.add("side-collapsed");
  }
} catch (_) {
  /* storage unavailable */
}

const host = document.getElementById("app");
createRoot(host).render(<App />);
