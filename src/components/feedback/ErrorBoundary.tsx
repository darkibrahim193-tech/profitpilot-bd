import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ProfitPilot BD interface error', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-5">
        <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <p className="eyebrow">ProfitPilot BD</p>
          <h1 className="mt-3 text-2xl font-extrabold text-slate-950">Something went wrong</h1>
          <p className="mt-3 leading-6 text-slate-500">
            The page could not finish loading. Your saved business data has not been deleted.
          </p>
          <button
            type="button"
            className="primary-button mt-6"
            onClick={() => window.location.reload()}
          >
            Reload ProfitPilot BD
          </button>
        </section>
      </main>
    );
  }
}
