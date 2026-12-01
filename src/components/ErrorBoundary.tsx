import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan pada aplikasi.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main
          className="hero"
          style={{
            display: 'grid',
            placeItems: 'center',
            padding: '24px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              maxWidth: '420px',
              padding: '28px',
              borderRadius: '20px',
              background: 'rgba(255, 255, 255, 0.12)',
              border: '1px solid rgba(255, 255, 255, 0.24)',
            }}
          >
            <h1 style={{ margin: '0 0 10px', fontSize: '22px', fontWeight: 600 }}>
              Terjadi Gangguan
            </h1>
            <p style={{ margin: '0 0 18px', fontSize: '14px', opacity: 0.9, lineHeight: 1.5 }}>
              {this.state.message}
            </p>
            <button
              type="button"
              className="cta"
              style={{ marginLeft: 0 }}
              onClick={() => this.setState({ hasError: false, message: '' })}
            >
              Muat Ulang
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
