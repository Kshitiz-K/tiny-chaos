import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
  programName: string;
  onRetry?: () => void;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected error occurred.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`[TinyChaos] Error in "${this.props.programName}":`, error, info);
  }

  handleRetry = () => {
    this.setState({ hasError: false, message: '' });
    this.props.onRetry?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-4 bg-slate-900 p-6 text-center text-white">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-400">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <div className="max-w-md space-y-1">
            <h3 className="font-display text-xl font-bold">Too much chaos!</h3>
            <p className="text-sm text-slate-300">
              {this.props.programName} hit a hiccup: {this.state.message}
            </p>
          </div>
          <button
            type="button"
            onClick={this.handleRetry}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-teal-500 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-teal-400"
          >
            <RotateCcw className="h-4 w-4" />
            Reload Program
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
