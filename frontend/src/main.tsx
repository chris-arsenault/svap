import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { finishSignIn } from "./auth";
import "./index.css";

// A redirect back from sign-in restores its page before the router reads it.
finishSignIn()
  .catch((error: unknown) => console.error("Sign-in failed:", error))
  .finally(() => {
    ReactDOM.createRoot(document.getElementById("root")!).render(
      <React.StrictMode>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </React.StrictMode>
    );
  });
