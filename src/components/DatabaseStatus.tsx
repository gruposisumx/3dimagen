import React, { useState, useEffect } from 'react';
import { Database, CheckCircle, XCircle, AlertTriangle, RefreshCw, ExternalLink } from 'lucide-react';
import { supabase, testSupabaseConnection } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export default function DatabaseStatus() {
  const { connectionError } = useAuth();
  const [status, setStatus] = useState<'checking' | 'connected' | 'error' | 'setup-required'>('checking');
  const [details, setDetails] = useState<string>('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const checkDatabaseStatus = async () => {
    setIsRefreshing(true);
    try {
      const isConnected = await testSupabaseConnection();
      
      if (isConnected) {
        setStatus('connected');
        setDetails('Database is properly configured and accessible');
      } else {
        setStatus('setup-required');
        setDetails('Database migration required - please run the SQL migration');
      }
    } catch (error: any) {
      setStatus('error');
      setDetails(error.message || 'Database connection failed');
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    checkDatabaseStatus();
  }, []);

  useEffect(() => {
    if (connectionError) {
      setStatus('setup-required');
      setDetails(connectionError);
    }
  }, [connectionError]);

  const getStatusIcon = () => {
    switch (status) {
      case 'checking':
        return <RefreshCw className="h-5 w-5 animate-spin text-blue-500" />;
      case 'connected':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'setup-required':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      default:
        return <Database className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'connected':
        return 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/20';
      case 'error':
        return 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20';
      case 'setup-required':
        return 'border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-900/20';
      default:
        return 'border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-900/20';
    }
  };

  const getStatusTitle = () => {
    switch (status) {
      case 'checking':
        return 'Checking Database Connection...';
      case 'connected':
        return '✅ Database Connected';
      case 'error':
        return '❌ Database Error';
      case 'setup-required':
        return '⚠️ Database Setup Required';
      default:
        return 'Database Status';
    }
  };

  return (
    <div className={`rounded-lg border p-4 ${getStatusColor()}`}>
      <div className="flex items-start space-x-3">
        {getStatusIcon()}
        <div className="flex-1">
          <h3 className="font-medium text-gray-900 dark:text-white">
            {getStatusTitle()}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            {details}
          </p>
          
          {status === 'setup-required' && (
            <div className="mt-4 space-y-3">
              <div className="text-sm">
                <p className="font-medium text-gray-900 dark:text-white mb-2">
                  🔧 Quick Setup Steps:
                </p>
                <ol className="list-decimal list-inside space-y-1 text-gray-700 dark:text-gray-300">
                  <li>
                    Open{' '}
                    <a
                      href="https://supabase.com/dashboard/project/ugzfwewygszkkdhtquqr/sql"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      Supabase SQL Editor <ExternalLink className="h-3 w-3 ml-1" />
                    </a>
                  </li>
                  <li>Copy the content from <code className="bg-gray-200 dark:bg-gray-700 px-1 rounded">supabase/migrations/20250709123113_polished_glade.sql</code></li>
                  <li>Paste it in the SQL Editor and click "Run"</li>
                  <li>Refresh this page after running the migration</li>
                </ol>
              </div>
              
              <div className="flex space-x-2">
                <button
                  onClick={checkDatabaseStatus}
                  disabled={isRefreshing}
                  className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 flex items-center space-x-1"
                >
                  <RefreshCw className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>Recheck</span>
                </button>
                
                <a
                  href="https://supabase.com/dashboard/project/ugzfwewygszkkdhtquqr/editor"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700 flex items-center space-x-1"
                >
                  <Database className="h-3 w-3" />
                  <span>View Tables</span>
                </a>
              </div>
            </div>
          )}
          
          {status === 'connected' && (
            <div className="mt-3 flex space-x-2">
              <button
                onClick={checkDatabaseStatus}
                disabled={isRefreshing}
                className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700 disabled:opacity-50 flex items-center space-x-1"
              >
                <RefreshCw className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              
              <a
                href="https://supabase.com/dashboard/project/ugzfwewygszkkdhtquqr/editor"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 flex items-center space-x-1"
              >
                <ExternalLink className="h-3 w-3" />
                <span>Manage DB</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}