import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Catches unexpected render errors so a single broken page cannot blank the
 * whole lesson. Students get a friendly reload button instead of a white screen.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('App render error:', error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          style={{
            padding: 24,
            fontFamily: 'Vazirmatn, Tahoma, sans-serif',
            textAlign: 'center',
            color: '#1e293b',
          }}
        >
          <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 12 }}>مشکلی پیش آمد</h1>
          <p style={{ marginBottom: 16 }}>لطفاً صفحه را دوباره بارگذاری کنید.</p>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: '10px 20px',
              borderRadius: 12,
              background: '#1d4ed8',
              color: '#fff',
              fontWeight: 700,
              border: 0,
              cursor: 'pointer',
            }}
          >
            بارگذاری مجدد
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
