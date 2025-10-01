import React from 'react';
import { AlertTriangle, Database, ExternalLink, CheckCircle } from 'lucide-react';

interface DatabaseSetupAlertProps {
  isVisible: boolean;
  onDismiss: () => void;
}

export default function DatabaseSetupAlert({ isVisible, onDismiss }: DatabaseSetupAlertProps) {
  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-red-200 dark:border-red-800">
        <div className="bg-gradient-to-r from-red-500 to-red-600 p-6 rounded-t-2xl">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="h-8 w-8 text-white" />
            <div>
              <h2 className="text-xl font-bold text-white">
                🚨 Configuración de Base de Datos Requerida
              </h2>
              <p className="text-red-100 mt-1">
                La aplicación no puede funcionar sin ejecutar la migración de Supabase
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <h3 className="font-semibold text-red-900 dark:text-red-100 mb-2">
              ❌ Problemas actuales:
            </h3>
            <ul className="text-red-700 dark:text-red-300 text-sm space-y-1">
              <li>• No puedes iniciar sesión ni registrarte</li>
              <li>• No puedes generar imágenes con seguimiento</li>
              <li>• No puedes gestionar créditos</li>
              <li>• Las tablas de base de datos no existen</li>
            </ul>
          </div>

          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
            <h3 className="font-semibold text-green-900 dark:text-green-100 mb-3 flex items-center">
              <Database className="h-5 w-5 mr-2" />
              🔧 SOLUCIÓN (5 minutos):
            </h3>
            
            <div className="space-y-4 text-sm">
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs font-bold">1</div>
                <div>
                  <p className="font-medium text-green-900 dark:text-green-100">Abre el SQL Editor de Supabase:</p>
                  <a 
                    href="https://supabase.com/dashboard/project/ugzfwewygszkkdhtquqr/sql" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 mt-1"
                  >
                    Abrir SQL Editor <ExternalLink className="h-3 w-3 ml-1" />
                  </a>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs font-bold">2</div>
                <div>
                  <p className="font-medium text-green-900 dark:text-green-100">Ejecuta la migración:</p>
                  <div className="mt-1 text-green-700 dark:text-green-300">
                    <p>• Abre el archivo: <code className="bg-green-100 dark:bg-green-800 px-1 rounded">supabase/migrations/20250709123113_polished_glade.sql</code></p>
                    <p>• Copia TODO el contenido del archivo</p>
                    <p>• Pégalo en el SQL Editor</p>
                    <p>• Haz clic en <strong>"Run"</strong></p>
                  </div>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs font-bold">3</div>
                <div>
                  <p className="font-medium text-green-900 dark:text-green-100">Verifica que funcionó:</p>
                  <div className="mt-1 text-green-700 dark:text-green-300">
                    <p>Ve al <a 
                      href="https://supabase.com/dashboard/project/ugzfwewygszkkdhtquqr/editor" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 underline"
                    >Table Editor</a> y verifica que existen estas tablas:</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span className="bg-green-100 dark:bg-green-800 px-2 py-1 rounded text-xs">profiles</span>
                      <span className="bg-green-100 dark:bg-green-800 px-2 py-1 rounded text-xs">generations</span>
                      <span className="bg-green-100 dark:bg-green-800 px-2 py-1 rounded text-xs">payments</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs font-bold">4</div>
                <div>
                  <p className="font-medium text-green-900 dark:text-green-100">Reinicia la aplicación:</p>
                  <div className="mt-1 text-green-700 dark:text-green-300">
                    <p>• Detén el servidor (Ctrl+C)</p>
                    <p>• Ejecuta: <code className="bg-green-100 dark:bg-green-800 px-1 rounded">npm run dev</code></p>
                    <p>• Recarga esta página</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-2 flex items-center">
              <CheckCircle className="h-5 w-5 mr-2" />
              ✅ Después de la migración podrás:
            </h3>
            <ul className="text-blue-700 dark:text-blue-300 text-sm space-y-1">
              <li>• Crear cuentas e iniciar sesión</li>
              <li>• Generar imágenes con seguimiento</li>
              <li>• Gestionar tus créditos (50 gratis para nuevos usuarios)</li>
              <li>• Ver tu historial de generaciones</li>
            </ul>
          </div>

          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
            <h3 className="font-semibold text-yellow-900 dark:text-yellow-100 mb-2">
              💡 Para generar imágenes reales:
            </h3>
            <p className="text-yellow-700 dark:text-yellow-300 text-sm">
              Después de la migración, ve a <strong>Settings</strong> y configura una API key de Stability AI, Replicate o Hugging Face para generar imágenes reales en lugar de demostraciones.
            </p>
          </div>
        </div>

        <div className="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 rounded-b-2xl">
          <div className="flex justify-between items-center">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              ⚠️ Sin la migración, la aplicación no funcionará correctamente
            </p>
            <button
              onClick={onDismiss}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm"
            >
              Entendido
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}