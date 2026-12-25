import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || "Unexpected rendering error." };
  }

  handleClearCache = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center bg-canvas p-6 text-ink">
        <div className="w-full max-w-md space-y-4 rounded-3xl border border-line bg-surface p-6 text-center shadow-lg">
          <h1 className="text-xl font-extrabold text-ink">Something went wrong</h1>
          <p className="text-sm text-ink-muted">
            The portal ran into an unexpected error ({this.state.message}). Reloading or clearing
            local demo cache usually fixes this immediately.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[42px] cursor-pointer rounded-xl bg-accent px-4 text-sm font-bold text-accent-ink"
            >
              Reload Portal
            </button>
            <button
              type="button"
              onClick={this.handleClearCache}
              className="min-h-[42px] cursor-pointer rounded-xl border border-line bg-surface-soft px-4 text-sm font-bold text-ink"
            >
              Clear Local Cache
            </button>
          </div>
        </div>
      </div>
    );
  }
}