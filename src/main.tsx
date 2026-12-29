import Practice from "./Practice";
const coach = new URLSearchParams(location.search).has("stepcoach");
if (coach) document.title = "StepCoach";
import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/geist/400.css";
import "@fontsource/geist/500.css";
import "@fontsource/geist/600.css";
import "@fontsource/geist/700.css";
import "@fontsource/geist-mono/400.css";
import App from "./App";
import "./styles.css";
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {coach ? <Practice /> : <App />}
  </React.StrictMode>,
);
