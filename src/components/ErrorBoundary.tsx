import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let message = 'Something went wrong while loading this view.';
    if (error.message.includes('quota exceeded')) {
      message = 'Daily database limit reached. Please try again after midnight Pacific.';
    } else if (error.message.includes('Missing or insufficient permissions')) {
      message = 'You do not have permission to access this data.';
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F5F5F7] dark:bg-[#000000] px-6">
          <div className="max-w-md w-full bg-white dark:bg-[#1C1C1E] rounded-[20px] p-8 border border-black/[0.06] dark:border-white/[0.08] text-center">
            <h1 className="text-xl font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] mb-2">
              Unable to load view
            </h1>
            <p className="text-sm text-[#6E6E73] dark:text-[#A1A1A6] mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-6 rounded-full bg-[#0071E3] text-white text-sm font-medium hover:bg-[#0077ED] transition-colors cursor-pointer"
            >
              Reload app
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
