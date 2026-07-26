import { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** Optional reset key — when it changes, the boundary clears its error state. */
  resetKey?: string;
}

interface State {
  error: Error | null;
}

/**
 * Catches render-time exceptions in any descendant so that a single failing
 * page degrades to an inline error card instead of blanking the entire app.
 * (The original app crashed to a white screen whenever any route threw.)
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidUpdate(prev: Props) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Surface to the console for the Phase 12 "zero console errors" audit trail.
    console.error("[IKE] Render error caught by boundary:", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="m-8 rounded-lg border border-red-700 bg-red-950/40 p-6">
          <h2 className="text-lg font-semibold text-red-200">This view hit an error</h2>
          <p className="mt-2 text-sm text-red-300/80">
            The rest of the application is still usable — pick another screen from the sidebar.
          </p>
          <pre className="mt-4 overflow-auto rounded bg-black/40 p-3 text-xs text-red-300">
            {this.state.error.message}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}
