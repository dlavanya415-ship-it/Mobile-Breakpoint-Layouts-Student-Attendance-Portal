import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error details intentionally withheld from rendered UI for safe error handling.
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="portal-container py-16">
          <div
            className="max-w-lg mx-auto p-6 rounded-xl"
            style={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
            }}
          >
            <h1 className="text-xl font-bold" style={{ color: 'var(--color-ink-primary)' }}>
              Unable to display attendance records
            </h1>
            <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--color-ink-secondary)' }}>
              Something unexpected interrupted the portal view. Reload the page to rebuild the local attendance index safely.
            </p>
            <button
              type="button"
              className="btn-primary touch-control mt-5"
              onClick={() => window.location.reload()}
            >
              Reload Portal
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
