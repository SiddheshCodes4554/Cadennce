import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { OverlayApp } from "./overlay/OverlayApp";
import "./index.css";
import "./listening-ui.css";
import "./workspace.css";
import "./sleeve.css";

const isOverlayWindow =
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).get("window") === "overlay";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {isOverlayWindow ? <OverlayApp /> : <App />}
  </React.StrictMode>
);
