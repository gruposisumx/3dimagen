import React, { useState } from 'react';
import { X, Mail, Lock, User, Loader2, Eye, EyeOff, AlertCircle, CheckCircle, Sparkles } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToastContext } from '../../contexts/ToastContext';
import { errorHandler } from '../../services/errorService';
import { ErrorBoundary } from '../ErrorBoundary';
import DatabaseSetupAlert from '../DatabaseSetupAlert';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'signin' | 'signup' | 'reset';
}

export default function AuthModal({ isOpen, onClose, initialMode = 'signin' }: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showDatabaseAlert, setShowDatabaseAlert] = useState(false);

  const { signIn, signUp, resetPassword, connectionError } = useAuth();
  const { showError: showToastError, showSuccess: showToastSuccess } = useToastContext();

  React.useEffect(() => {
    if (connectionError) {
      if (connectionError.includes('base de datos') || connectionError.includes('migración')) {
        setShowDatabaseAlert(true);
      } else {
        setError(connectionError);
      }
    }
  }, [connectionError]);

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password: string) => {
    return password.length >= 6;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (connectionError) {
      if (connectionError.includes('base de datos') || connectionError.includes('migración')) {
        setShowDatabaseAlert(true);
      } else {
        setError('No se puede conectar a la base de datos. Por favor, verifica tu configuración de Supabase y asegúrate de haber ejecutado la migración.');
      }
      showToastError('Database Error', connectionError);
      return;
    }
    
    setLoading(true);
    setError(null);
    setSuccess(null);

    if (!validateEmail(email)) {
      const errorMsg = 'Por favor, introduce una dirección de correo electrónico válida.';
      setError(errorMsg);
      showToastError('Invalid Email', errorMsg);
      setLoading(false);
      return;
    }

    if (mode !== 'reset' && !validatePassword(password)) {
      const errorMsg = 'La contraseña debe tener al menos 6 caracteres.';
      setError(errorMsg);
      showToastError('Invalid Password', errorMsg);
      setLoading(false);
      return;
    }

    if (mode === 'signup') {
      if (!fullName.trim()) {
        const errorMsg = 'Por favor, introduce tu nombre completo.';
        setError(errorMsg);
        showToastError('Missing Name', errorMsg);
        setLoading(false);
        return;
      }

      if (password !== confirmPassword) {
        const errorMsg = 'Las contraseñas no coinciden.';
        setError(errorMsg);
        showToastError('Password Mismatch', errorMsg);
        setLoading(false);
        return;
      }
    }

    try {
      let result;
      
      if (mode === 'signup') {
        result = await signUp(email, password, fullName);
        if (!result.error) {
          const successMsg = '¡Cuenta creada con éxito! Revisa tu correo para confirmar tu cuenta o inicia sesión si la confirmación no es requerida.';
          setSuccess(successMsg);
          showToastSuccess('Account Created', successMsg);
          setTimeout(() => {
            setMode('signin');
            setPassword('');
            setConfirmPassword('');
            setFullName('');
            setSuccess(null);
          }, 3000);
        }
      } else if (mode === 'signin') {
        result = await signIn(email, password);
        if (!result.error) {
          const successMsg = '¡Inicio de sesión exitoso!';
          setSuccess(successMsg);
          showToastSuccess('Welcome Back', successMsg);
          setTimeout(() => {
            onClose();
            resetForm();
          }, 1000);
        }
      } else if (mode === 'reset') {
        result = await resetPassword(email);
        if (!result.error) {
          const successMsg = '¡Correo de restablecimiento de contraseña enviado! Revisa tu bandeja de entrada.';
          setSuccess(successMsg);
          showToastSuccess('Reset Email Sent', successMsg);
          setTimeout(() => {
            setMode('signin');
            setSuccess(null);
          }, 3000);
        }
      }

      if (result?.error) {
        const appError = errorHandler.handleAuthError(result.error, `auth_${mode}`);
        const errorMessage = appError.message;
        
        setError(errorMessage);
        showToastError('Authentication Error', errorMessage);
      }
    } catch (error: any) {
      const appError = errorHandler.handleAuthError(error, `auth_${mode}_exception`);
      setError(appError.message);
      showToastError('Authentication Error', appError.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setFullName('');
    setError(null);
    setSuccess(null);
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const switchMode = (newMode: 'signin' | 'signup' | 'reset') => {
    setMode(newMode);
    resetForm();
  };

  if (!isOpen) return null;

  const getTitle = () => {
    switch (mode) {
      case 'signin': return 'Bienvenido de nuevo';
      case 'signup': return 'Crear cuenta';
      case 'reset': return 'Restablecer contraseña';
      default: return 'Autenticación';
    }
  };

  const getSubtitle = () => {
    switch (mode) {
      case 'signin': return 'Inicia sesión en tu cuenta para continuar creando';
      case 'signup': return 'Únete a AI Studio y comienza a crear contenido increíble';
      case 'reset': return 'Ingresa tu correo electrónico para restablecer tu contraseña';
      default: return '';
    }
  };

  return (
    <ErrorBoundary context="auth_modal">
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-dark-800 rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-dark-700">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-dark-700 bg-gradient-primary rounded-t-2xl">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white bg-opacity-20 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">
                {getTitle()}
              </h2>
              <p className="text-sm text-orange-100 mt-1">
                {getSubtitle()}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              onClose();
              resetForm();
            }}
            className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {mode === 'signup' && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Nombre completo *
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-dark-600 dark:bg-dark-700 dark:text-white rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200"
                  placeholder="Ingresa tu nombre completo"
                  required
                  disabled={loading}
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Correo electrónico *
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-dark-600 dark:bg-dark-700 dark:text-white rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200"
                placeholder="Ingresa tu correo electrónico"
                required
                disabled={loading}
              />
            </div>
          </div>

          {mode !== 'reset' && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Contraseña *
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-12 py-3 border border-gray-300 dark:border-dark-600 dark:bg-dark-700 dark:text-white rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200"
                  placeholder="Ingresa tu contraseña"
                  required
                  minLength={6}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  disabled={loading}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              {mode === 'signup' && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  La contraseña debe tener al menos 6 caracteres
                </p>
              )}
            </div>
          )}

          {mode === 'signup' && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Confirmar contraseña *
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-10 pr-12 py-3 border border-gray-300 dark:border-dark-600 dark:bg-dark-700 dark:text-white rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all duration-200"
                  placeholder="Confirma tu contraseña"
                  required
                  minLength={6}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  disabled={loading}
                >
                  {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
              <div className="flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
                <p className="text-red-700 dark:text-red-300 text-sm">{error}</p>
              </div>
            </div>
          )}

          {success && (
            <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl">
              <div className="flex items-start space-x-3">
                <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                <p className="text-green-700 dark:text-green-300 text-sm">{success}</p>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-primary text-white py-4 px-6 rounded-xl hover:shadow-orange disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center space-x-3 font-semibold"
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>
                  {mode === 'signin' && 'Iniciando sesión...'}
                  {mode === 'signup' && 'Creando cuenta...'}
                  {mode === 'reset' && 'Enviando correo...'}
                </span>
              </>
            ) : (
              <span>
                {mode === 'signin' && 'Iniciar sesión'}
                {mode === 'signup' && 'Crear cuenta'}
                {mode === 'reset' && 'Enviar correo de restablecimiento'}
              </span>
            )}
          </button>

          <div className="text-center space-y-3">
            {mode === 'signin' && (
              <>
                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  className="text-primary-600 hover:text-primary-800 dark:text-primary-400 dark:hover:text-primary-300 text-sm font-medium transition-colors"
                  disabled={loading}
                >
                  ¿Olvidaste tu contraseña?
                </button>
                <div>
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="text-primary-600 hover:text-primary-800 dark:text-primary-400 dark:hover:text-primary-300 text-sm font-medium transition-colors"
                    disabled={loading}
                  >
                    ¿No tienes una cuenta? Regístrate
                  </button>
                </div>
              </>
            )}
            
            {mode === 'signup' && (
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="text-primary-600 hover:text-primary-800 dark:text-primary-400 dark:hover:text-primary-300 text-sm font-medium transition-colors"
                disabled={loading}
              >
                ¿Ya tienes una cuenta? Inicia sesión
              </button>
            )}
            
            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="text-primary-600 hover:text-primary-800 dark:text-primary-400 dark:hover:text-primary-300 text-sm font-medium transition-colors"
                disabled={loading}
              >
                Volver a iniciar sesión
              </button>
            )}
          </div>
        </form>
      </div>

      <DatabaseSetupAlert
        isVisible={showDatabaseAlert}
        onDismiss={() => setShowDatabaseAlert(false)}
      />
    </div>
    </ErrorBoundary>
  );
}
