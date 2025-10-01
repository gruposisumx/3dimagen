import { AuthError } from '@supabase/supabase-js';

export interface AppError {
  code: string;
  message: string;
  details?: any;
  timestamp: Date;
  context?: string;
}

export class ErrorHandler {
  private static instance: ErrorHandler;
  private errorLog: AppError[] = [];
  private maxLogSize = 100;

  static getInstance(): ErrorHandler {
    if (!ErrorHandler.instance) {
      ErrorHandler.instance = new ErrorHandler();
    }
    return ErrorHandler.instance;
  }

  logError(error: any, context?: string): AppError {
    const appError: AppError = {
      code: this.getErrorCode(error),
      message: this.getErrorMessage(error),
      details: error,
      timestamp: new Date(),
      context
    };

    this.errorLog.unshift(appError);
    if (this.errorLog.length > this.maxLogSize) {
      this.errorLog = this.errorLog.slice(0, this.maxLogSize);
    }

    console.error(`[${appError.code}] ${appError.message}`, {
      context,
      details: error,
      timestamp: appError.timestamp
    });

    return appError;
  }

  getErrorLogs(): AppError[] {
    return [...this.errorLog];
  }

  clearErrorLogs(): void {
    this.errorLog = [];
  }

  private getErrorCode(error: any): string {
    if (error?.code) return error.code;
    if (error?.name) return error.name;
    if (error?.response?.status) return `HTTP_${error.response.status}`;
    if (error instanceof TypeError) return 'TYPE_ERROR';
    if (error instanceof ReferenceError) return 'REFERENCE_ERROR';
    return 'UNKNOWN_ERROR';
  }

  private getErrorMessage(error: any): string {
    // Handle Supabase Auth errors
    if (error?.message) {
      const message = error.message;
      
      // Database connection errors
      if (message.includes('relation') && message.includes('does not exist')) {
        return 'Las tablas de la base de datos no existen. Ejecuta la migración de Supabase.';
      }
      
      if (message.includes('Invalid API key') || message.includes('JWT')) {
        return 'Clave de API de Supabase inválida. Verifica tu configuración.';
      }
      
      if (message.includes('Project not found')) {
        return 'Proyecto de Supabase no encontrado. Verifica la URL del proyecto.';
      }
      
      // Auth errors
      if (message.includes('Invalid login credentials')) {
        return 'Credenciales de inicio de sesión incorrectas.';
      }
      
      if (message.includes('User already registered')) {
        return 'Ya existe una cuenta con este correo electrónico.';
      }
      
      if (message.includes('Email rate limit exceeded')) {
        return 'Límite de intentos excedido. Espera unos minutos.';
      }
      
      if (message.includes('Email not confirmed')) {
        return 'Correo electrónico no confirmado. Revisa tu bandeja de entrada.';
      }
      
      // Network errors
      if (message.includes('Failed to fetch') || message.includes('NetworkError')) {
        return 'Error de conexión. Verifica tu conexión a internet.';
      }
      
      if (message.includes('timeout')) {
        return 'Tiempo de espera agotado. Intenta de nuevo.';
      }
      
      // API errors
      if (message.includes('Insufficient credits')) {
        return 'Créditos insuficientes. Compra más créditos para continuar.';
      }
      
      if (message.includes('Rate limit exceeded')) {
        return 'Límite de velocidad excedido. Espera un momento.';
      }
      
      if (message.includes('Invalid API key')) {
        return 'Clave de API inválida. Verifica tu configuración.';
      }
      
      return message;
    }
    
    return 'Ha ocurrido un error inesperado.';
  }

  // Specific error handlers for different contexts
  handleAuthError(error: AuthError | any, context: string = 'authentication'): AppError {
    return this.logError(error, context);
  }

  handleDatabaseError(error: any, context: string = 'database'): AppError {
    return this.logError(error, context);
  }

  handleAPIError(error: any, service: string): AppError {
    return this.logError(error, `api_${service.toLowerCase()}`);
  }

  handleGenerationError(error: any, type: 'image' | 'video'): AppError {
    return this.logError(error, `generation_${type}`);
  }

  handlePaymentError(error: any): AppError {
    return this.logError(error, 'payment');
  }

  // User-friendly error messages for UI
  getUserFriendlyMessage(error: any): string {
    const appError = this.logError(error);
    return appError.message;
  }

  // Check if error is recoverable
  isRecoverableError(error: any): boolean {
    const message = error?.message || '';
    
    // Network errors are usually recoverable
    if (message.includes('Failed to fetch') || 
        message.includes('NetworkError') || 
        message.includes('timeout')) {
      return true;
    }
    
    // Rate limit errors are recoverable
    if (message.includes('Rate limit exceeded')) {
      return true;
    }
    
    // Temporary service errors
    if (message.includes('Service temporarily unavailable') ||
        message.includes('503') ||
        message.includes('502')) {
      return true;
    }
    
    return false;
  }

  // Get suggested action for error
  getSuggestedAction(error: any): string | null {
    const message = error?.message || '';
    
    if (message.includes('base de datos') || message.includes('migración')) {
      return 'Ejecuta la migración de Supabase en el SQL Editor.';
    }
    
    if (message.includes('API key')) {
      return 'Verifica tu configuración de API keys en Settings.';
    }
    
    if (message.includes('créditos') || message.includes('credits')) {
      return 'Compra más créditos para continuar.';
    }
    
    if (message.includes('conexión') || message.includes('connection')) {
      return 'Verifica tu conexión a internet y configuración.';
    }
    
    if (message.includes('Rate limit')) {
      return 'Espera unos minutos antes de intentar de nuevo.';
    }
    
    return 'Intenta de nuevo o contacta soporte si el problema persiste.';
  }
}

export const errorHandler = ErrorHandler.getInstance();

// Utility functions for common error scenarios
export const withErrorHandling = async <T>(
  operation: () => Promise<T>,
  context: string,
  fallback?: T
): Promise<{ data: T | null; error: AppError | null }> => {
  try {
    const data = await operation();
    return { data, error: null };
  } catch (error) {
    const appError = errorHandler.logError(error, context);
    return { data: fallback || null, error: appError };
  }
};

export const handleAsyncError = (error: any, context: string): void => {
  errorHandler.logError(error, context);
};

// React hook for error handling
export const useErrorHandler = () => {
  const [errors, setErrors] = React.useState<AppError[]>([]);

  const addError = React.useCallback((error: any, context?: string) => {
    const appError = errorHandler.logError(error, context);
    setErrors(prev => [appError, ...prev.slice(0, 4)]); // Keep only last 5 errors
  }, []);

  const removeError = React.useCallback((timestamp: Date) => {
    setErrors(prev => prev.filter(err => err.timestamp !== timestamp));
  }, []);

  const clearErrors = React.useCallback(() => {
    setErrors([]);
  }, []);

  return {
    errors,
    addError,
    removeError,
    clearErrors,
    hasErrors: errors.length > 0
  };
};