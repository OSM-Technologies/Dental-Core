import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-svh items-center justify-center bg-white p-4">
          <div className="text-center">
            <h1 className="text-xl font-bold text-[#1D2B2E] mb-2">Something went wrong</h1>
            <p className="text-sm text-[rgba(29,43,46,0.70)] mb-4">
              {this.state.error?.message || 'An unexpected error occurred'}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.href = '/login';
              }}
              className="text-sm text-[#4FC3F7] hover:underline"
            >
              Return to login
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
