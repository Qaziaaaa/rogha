import {Component, type ErrorInfo, type ReactNode} from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {hasError: false, message: ''};

  static getDerivedStateFromError(error: Error): State {
    let readable = 'Something unexpected happened while loading this page.';
    try {
      const parsed = JSON.parse(error.message) as {error?: string};
      if (parsed?.error) readable = parsed.error;
    } catch {
      if (error.message) readable = error.message;
    }
    return {hasError: true, message: readable};
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen px-6 py-24 text-[#3D2112]">
          <div className="clay-surface mx-auto max-w-xl p-8 sm:p-10">
            <p className="font-pashto text-xl text-[#B86128]" dir="rtl">
              روغه
            </p>
            <h1 className="mt-3 font-serif text-3xl font-bold">
              We could not display this section
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#5C3723]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({hasError: false, message: ''});
                window.location.href = '/';
              }}
              className="clay-btn-primary mt-8 px-6 py-2.5 text-sm font-semibold"
            >
              Return to homepage
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
