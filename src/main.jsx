import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";

document.documentElement.classList.add("js", "no-splash");

createRoot(document.getElementById("root")).render(<App />);
