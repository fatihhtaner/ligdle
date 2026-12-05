import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import KimBu from "./KimBu";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <KimBu />
  </StrictMode>,
);
