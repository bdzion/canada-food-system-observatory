import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import "./canada.css";
import "./decisions.css";

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
