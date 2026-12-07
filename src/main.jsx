import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import StoreProviders from "./components/StoreProviders.jsx";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <StoreProviders>
      <App />
    </StoreProviders>
  </StrictMode>,
);
