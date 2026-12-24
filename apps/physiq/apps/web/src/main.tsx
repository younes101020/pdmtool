import React from "react";
import ReactDOM from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import { App } from "./router.js";
import { ThemeProvider } from "@pdm/theme/react";
import "./styles.css";

registerSW({ immediate: true });

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider themeColors={{ light: "#f3f5f2", dark: "#101512" }}>
      <App />
    </ThemeProvider>
  </React.StrictMode>,
);
