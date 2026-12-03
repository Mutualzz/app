import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource/rubik/400.css";
import "@fontsource/rubik/500.css";
import "@fontsource/rubik/600.css";
import "@fontsource/rubik/700.css";
import { RouterProvider } from "@tanstack/react-router";
import { importRuntimeHandoff } from "./utils/runtimeHandoff";

async function importPendingHandoff() {
  try {
    const values = await window.api?.runtime?.takeHandoff();
    if (values) importRuntimeHandoff(values);
  } catch (error) {
    console.error("Could not import the runtime handoff:", error);
  }
}

async function start() {
  await importPendingHandoff();
  const { createRouter } = await import("./router");
  const router = createRouter();

  ReactDOM.createRoot(document.getElementById("app")!).render(
    <React.StrictMode>
      <RouterProvider router={router} />
    </React.StrictMode>
  );
}

void start();
