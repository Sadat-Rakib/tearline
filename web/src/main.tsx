import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, MemoryRouter, Navigate, Route, Routes } from "react-router-dom";
import "./index.css";
import Landing from "./pages/Landing";

// A preview runs inside another site's page, where the address isn't this app's, so it keeps routes in memory.
const Router = import.meta.env.VITE_PREVIEW === "1" ? MemoryRouter : BrowserRouter;

// The static build leaves the playground out, so it ships no API client.
const AppPage = import.meta.env.VITE_STATIC === "1" ? () => <Navigate to="/" replace /> : lazy(() => import("./pages/App"));

function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-ink-900 px-6 text-center">
      <h1 className="font-display text-5xl tracking-tight">This page isn't here</h1>
      <p className="text-ink-400">The address may be mistyped, or the page has moved.</p>
      <Link to="/" className="bg-shard-500 px-6 py-3 font-medium text-white hover:bg-shard-600">
        Go to the home page
      </Link>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Router>
      <Suspense fallback={<div className="min-h-dvh bg-ink-900" />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/app" element={<AppPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Router>
  </StrictMode>,
);
