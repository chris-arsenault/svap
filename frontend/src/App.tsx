import { useState, useEffect, useCallback } from "react";
import type { User } from "oidc-client-ts";
import { Routes, Route } from "react-router-dom";
import { usePipelineStore } from "./data/pipelineStore";
import { useLoading, useError, useRefresh } from "./data/usePipelineSelectors";
import { useStatusSubscription } from "./data/useStatusSubscription";
import Sidebar from "./components/Sidebar";
import Dashboard from "./views/Dashboard";
import SourcesView from "./views/SourcesView";
import CaseSourcing from "./views/CaseSourcing";
import PolicyExplorer from "./views/PolicyExplorer";
import TaxonomyView from "./views/TaxonomyView";
import ConvergenceMatrix from "./views/ConvergenceMatrix";
import PredictionView from "./views/PredictionView";
import DetectionView from "./views/DetectionView";
import DiscoveryView from "./views/DiscoveryView";
import ResearchView from "./views/ResearchView";
import DimensionRegistryView from "./views/DimensionRegistryView";
import ManagementView from "./views/ManagementView";
import { signIn, signOut, loadUser, onUserChanged } from "./auth";

type AuthState = {
  status: "loading" | "signedOut" | "signedIn";
  token: string;
  username: string;
};

const signedOutAuth: AuthState = { status: "signedOut", token: "", username: "" };

const getDisplayName = (user: User) => {
  const profile = user.profile as Record<string, unknown>;
  const name = [profile.name, profile.email, profile["cognito:username"]].find(
    (value) => typeof value === "string" && value.length > 0
  );
  return typeof name === "string" ? name : "";
};

const authFor = (user: User | null): AuthState =>
  user?.access_token
    ? { status: "signedIn", token: user.access_token, username: getDisplayName(user) }
    : signedOutAuth;

export default function App() {
  const [auth, setAuth] = useState<AuthState>({ status: "loading", token: "", username: "" });
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    loadUser()
      .then((user) => setAuth(authFor(user)))
      .catch((error: unknown) => {
        console.error("Session load failed:", error);
        setAuth(signedOutAuth);
      });
    return onUserChanged((user) => setAuth(authFor(user)));
  }, []);

  const handleSignIn = () => {
    setErrorMessage("");
    signIn().catch((error: unknown) => {
      setErrorMessage((error as Error).message || "Sign in failed");
    });
  };

  const handleSignOut = useCallback(() => {
    setAuth(signedOutAuth);
    signOut().catch((error: unknown) => console.error("Sign out failed:", error));
  }, []);

  // Loading state
  if (auth.status === "loading") {
    return (
      <div className="splash-screen">
        <div className="splash-title">SVAP</div>
      </div>
    );
  }

  // Unauthenticated — splash + login
  if (auth.status === "signedOut") {
    return (
      <div className="splash-screen">
        <div className="splash-card">
          <div className="splash-title">SVAP</div>
          <div className="login-form">
            {errorMessage && <div className="login-error">{errorMessage}</div>}
            <button type="button" className="login-btn" onClick={handleSignIn}>
              Sign in
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated — full app
  return <AuthenticatedApp token={auth.token} username={auth.username} onSignOut={handleSignOut} />;
}

const ROUTE_ELEMENTS = {
  dashboard: <Dashboard />,
  sources: <SourcesView />,
  cases: <CaseSourcing />,
  policies: <PolicyExplorer />,
  taxonomy: <TaxonomyView />,
  matrix: <ConvergenceMatrix />,
  predictions: <PredictionView />,
  detection: <DetectionView />,
  discovery: <DiscoveryView />,
  research: <ResearchView />,
  dimensions: <DimensionRegistryView />,
  management: <ManagementView />,
};

function AuthenticatedApp({ token, username, onSignOut }: { token: string; username: string; onSignOut: () => void }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Initialize the store with the auth token (triggers first fetch)
  useEffect(() => {
    usePipelineStore.getState()._setToken(token);
  }, [token]);

  // Poll for pipeline status updates when a run is active
  useStatusSubscription();

  return (
    <div className={`app-layout ${sidebarOpen ? "sidebar-open" : ""}`}>
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events */}
      <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      <Sidebar onSignOut={onSignOut} username={username} />
      <main className="main-content">
        <button
          className="mobile-menu-btn"
          onClick={() => setSidebarOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          <span className="hamburger-icon" />
        </button>
        <ApiGate>
          <Routes>
            <Route path="/" element={ROUTE_ELEMENTS.dashboard} />
            <Route path="/sources" element={ROUTE_ELEMENTS.sources} />
            <Route path="/cases" element={ROUTE_ELEMENTS.cases} />
            <Route path="/policies" element={ROUTE_ELEMENTS.policies} />
            <Route path="/taxonomy" element={ROUTE_ELEMENTS.taxonomy} />
            <Route path="/matrix" element={ROUTE_ELEMENTS.matrix} />
            <Route path="/predictions" element={ROUTE_ELEMENTS.predictions} />
            <Route path="/detection" element={ROUTE_ELEMENTS.detection} />
            <Route path="/discovery" element={ROUTE_ELEMENTS.discovery} />
            <Route path="/research" element={ROUTE_ELEMENTS.research} />
            <Route path="/dimensions" element={ROUTE_ELEMENTS.dimensions} />
            <Route path="/management" element={ROUTE_ELEMENTS.management} />
          </Routes>
        </ApiGate>
      </main>
    </div>
  );
}

function ApiGate({ children }: { children: React.ReactNode }) {
  const loading = useLoading();
  const error = useError();
  const refresh = useRefresh();

  if (loading) {
    return (
      <div className="api-gate">
        <div className="api-gate-spinner" />
        <p>Connecting to SVAP API&hellip;</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="api-gate">
        <h2>Service Unavailable</h2>
        <p>{error}</p>
        <button className="btn btn-accent" onClick={refresh}>Retry</button>
      </div>
    );
  }

  return <>{children}</>;
}
