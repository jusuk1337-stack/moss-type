import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

const container = document.getElementById("root");

if (!container) {
  throw new Error("root 요소를 찾지 못했어요.");
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
