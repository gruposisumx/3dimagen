import React, { Component, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, Settings, Bug } from 'lucide-react';
import { errorHandler } from '../services/errorService';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  context?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
  errorId: string | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      error,
      errorId: Date.now().toString()
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    const context = this.props.context || 'react_component';
    const appError = errorHandler.logError(error, context);
    
    this.setState({
      error,
      errorInfo,
      errorId: appError.timestamp.getTime().toString()
    });

    // Log additional React error info
    console.error('React Error Boundary caught an error:', {
      error: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      context
    });
  }

  handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null
    });
  };

  handleGoHome = () => {
    this.handleRetry();
    window.location.href = '/';
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const isRecoverable = this.state.error ? errorHandler.isRecoverableError(this.state.error) : false;
      const suggestedAction = this.state.error ? errorHandler.getSuggestedAction(this.state.error) : null;

      return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
          <div className="max-w-2xl w-full">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-8">
              <div className="text-center">
                <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
                  <AlertTriangle className="h-10 w-10 text-red-600 dark:text-red-400" />
                </div>
                
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  Oops! Something went wrong
                </h1>
                
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  {this.state.error?.message || 'An unexpected error occurred in the application.'}
                </p>

                {suggestedAction && (
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-6">
                    <p className="text-blue-800 dark:text-blue-200 text-sm">
                      <strong>Suggested action:</strong> {suggestedAction}
                    </p>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  {isRecoverable && (
                    <button
                      onClick={this.handleRetry}
                      className="flex items-center justify-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <RefreshCw className="h-4 w-4" />
                      <span>Try Again</span>
                    </button>
                  )}
                  
                  <button
                    onClick={this.handleGoHome}
                    className="flex items-center justify-center space-x-2 bg-gray-600 text-white px-6 py-3 rounded-lg hover:bg-gray-700 transition-colors"
                  >
                    <Home className="h-4 w-4" />
                    <span>Go Home</span>
                  </button>
                  
                  <button
                    onClick={this.handleReload}
                    className="flex items-center justify-center space-x-2 bg-orange-600 text-white px-6 py-3 rounded-lg hover:bg-orange-700 transition-colors"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>Reload Page</span>
                  </button>
                </div>

                {/* Error Details (Development) */}
                {process.env.NODE_ENV === 'development' && this.state.error && (
                  <details className="mt-8 text-left">
                    <summary className="cursor-pointer text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 flex items-center justify-center space-x-2">
                      <Bug className="h-4 w-4" />
                      <span>Show Error Details (Development)</span>
                    </summary>
                    <div className="mt-4 p-4 bg-gray-100 dark:bg-gray-700 rounded-lg text-xs">
                      <div className="mb-4">
                        <strong>Error:</strong>
                        <pre className="mt-1 whitespace-pre-wrap text-red-600 dark:text-red-400">
                          {this.state.error.message}
                        </pre>
                      </div>
                      
                      {this.state.error.stack && (
                        <div className="mb-4">
                          <strong>Stack Trace:</strong>
                          <pre className="mt-1 whitespace-pre-wrap text-gray-600 dark:text-gray-400 max-h-40 overflow-y-auto">
                            {this.state.error.stack}
                          </pre>
                        </div>
                      )}
                      
                      {this.state.errorInfo?.componentStack && (
                        <div>
                          <strong>Component Stack:</strong>
                          <pre className="mt-1 whitespace-pre-wrap text-gray-600 dark:text-gray-400 max-h-40 overflow-y-auto">
                            {this.state.errorInfo.componentStack}
                          </pre>
                        </div>
                      )}
                    </div>
                  </details>
                )}
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Higher-order component for wrapping components with error boundaries
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  context?: string
) {
  const WrappedComponent = (props: P) => (
    <ErrorBoundary context={context}>
      <Component {...props} />
    </ErrorBoundary>
  );
  
  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`;
  return WrappedComponent;
}

// Hook for handling async errors in components
export function useAsyncError() {
  const [, setError] = React.useState();
  
  return React.useCallback((error: any) => {
    setError(() => {
      throw error;
    });
  }, []);
}