import { Component, type ErrorInfo, type ReactNode } from 'react';
import { LOCALE_STORAGE_KEY, SAVE_PREFIX } from '../game/simulation';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[AppErrorBoundary] Runtime render error:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReload = () => {
    try {
      for (const slot of [1, 2, 3]) {
        localStorage.removeItem(`${SAVE_PREFIX}${slot}`);
      }
      localStorage.removeItem(LOCALE_STORAGE_KEY);
    } catch {
      // ignore storage access issues inside restricted iframes
    }
    window.location.reload();
  };

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <div className="flex h-full w-full items-center justify-center bg-[#181310] p-6 text-[#F5EDE1]">
        <div className="w-full max-w-md rounded-xl border border-[#D97B29]/50 bg-[#241B15] p-6 shadow-2xl space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#FAF1DF]">Abhi Baaqi Hai</h1>
          <p className="text-sm text-[#E5D5BE]">
            Something went wrong while rendering the game.
          </p>
          <pre className="max-h-36 overflow-auto rounded-lg bg-[#140F0C] p-3 text-xs text-[#F4A261] whitespace-pre-wrap break-words">
            {this.state.error.message || String(this.state.error)}
          </pre>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className="rounded-lg bg-[#D97B29] px-4 py-2 text-sm font-bold text-[#1A110A] hover:bg-[#E88C3B]"
            >
              Reload Game
            </button>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="rounded-lg border border-[#F2C14E]/50 bg-[#2E241C] px-4 py-2 text-sm font-semibold text-[#FAF1DF] hover:bg-[#3F3025]"
            >
              Reset Saved Data &amp; Reload
            </button>
          </div>
        </div>
      </div>
    );
  }
}
