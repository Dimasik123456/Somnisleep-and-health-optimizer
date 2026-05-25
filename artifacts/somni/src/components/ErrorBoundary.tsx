import { Component, type ReactNode, type ErrorInfo } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): State {
    const message = error instanceof Error ? error.message : String(error);
    return { hasError: true, message };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] bg-[#0d0b14] flex items-center justify-center px-6">
          <div className="text-center max-w-xs">
            <div className="text-5xl mb-4">🌙</div>
            <h2 className="text-white font-bold text-lg mb-2">Something went wrong</h2>
            <p className="text-white/40 text-sm mb-6 leading-relaxed">
              The app hit an unexpected error. Try refreshing the page.
            </p>
            <button
              onClick={this.handleReset}
              className="bg-primary hover:bg-primary/85 text-white font-semibold px-6 py-2.5 rounded-xl transition-all active:scale-95"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
