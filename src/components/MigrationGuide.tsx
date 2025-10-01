import React, { useState } from 'react';
import { Database, Copy, ExternalLink, CheckCircle, AlertTriangle, RefreshCw, FileText, Table, Shield, Zap } from 'lucide-react';
import { testSupabaseConnection } from '../lib/supabase';

export default function MigrationGuide() {
  const [copied, setCopied] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<'success' | 'error' | null>(null);

  const migrationPath = 'supabase/migrations/20250709123113_polished_glade.sql';

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText(migrationPath);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy path:', error);
    }
  };

  const handleVerifySetup = async () => {
    setIsVerifying(true);
    setVerificationResult(null);
    
    try {
      const isConnected = await testSupabaseConnection();
      setVerificationResult(isConnected ? 'success' : 'error');
    } catch (error) {
      setVerificationResult('error');
    } finally {
      setIsVerifying(false);
    }
  };

  const migrationContent = {
    tables: [
      {
        name: 'profiles',
        description: 'User profile information with credits and subscription status',
        columns: [
          'id (uuid) - References auth.users',
          'email (text) - User email address',
          'full_name (text) - User display name',
          'avatar_url (text) - Profile picture URL',
          'credits (integer) - Available credits (default: 50)',
          'subscription_status (enum) - free, pro, premium',
          'created_at, updated_at (timestamps)'
        ]
      },
      {
        name: 'generations',
        description: 'History of image and video generations',
        columns: [
          'id (uuid) - Primary key',
          'user_id (uuid) - References profiles.id',
          'type (enum) - image or video',
          'prompt (text) - Generation prompt',
          'negative_prompt (text) - What to avoid',
          'parameters (jsonb) - Generation settings',
          'result_url (text) - Generated content URL',
          'status (enum) - pending, processing, completed, failed',
          'credits_used (integer) - Credits consumed',
          'ai_service (text) - Which AI service was used',
          'created_at, updated_at (timestamps)'
        ]
      },
      {
        name: 'payments',
        description: 'Payment transactions and credit purchases',
        columns: [
          'id (uuid) - Primary key',
          'user_id (uuid) - References profiles.id',
          'stripe_payment_intent_id (text) - Stripe transaction ID',
          'amount (integer) - Payment amount in cents',
          'currency (text) - Payment currency',
          'credits_purchased (integer) - Credits bought',
          'status (enum) - pending, succeeded, failed',
          'created_at (timestamp)'
        ]
      }
    ],
    functions: [
      {
        name: 'handle_new_user()',
        description: 'Automatically creates profile when user signs up'
      },
      {
        name: 'deduct_credits(user_id, amount)',
        description: 'Safely deducts credits from user account'
      },
      {
        name: 'add_credits(user_id, amount)',
        description: 'Adds credits to user account'
      },
      {
        name: 'get_user_credits(user_id)',
        description: 'Returns current credit balance'
      }
    ],
    security: [
      'Row Level Security (RLS) enabled on all tables',
      'Users can only access their own data',
      'Secure credit management functions',
      'Automatic profile creation trigger',
      'Optimized indexes for performance'
    ]
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="text-center">
        <div className="w-16 h-16 bg-gradient-primary rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Database className="h-8 w-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Database Migration Guide
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Complete setup instructions for your AI Media Generator database
        </p>
      </div>

      {/* Quick Setup Steps */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-2xl p-6 border border-blue-200 dark:border-blue-800">
        <h2 className="text-xl font-bold text-blue-900 dark:text-blue-100 mb-4 flex items-center">
          <Zap className="h-5 w-5 mr-2" />
          🚀 Quick Setup (5 minutes)
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-2 font-bold">
              1
            </div>
            <h3 className="font-medium text-blue-900 dark:text-blue-100">Open SQL Editor</h3>
            <a
              href="https://supabase.com/dashboard/project/ugzfwewygszkkdhtquqr/sql"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800 dark:text-blue-400 text-sm inline-flex items-center mt-1"
            >
              Open Editor <ExternalLink className="h-3 w-3 ml-1" />
            </a>
          </div>
          
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-2 font-bold">
              2
            </div>
            <h3 className="font-medium text-blue-900 dark:text-blue-100">Copy Migration</h3>
            <button
              onClick={handleCopyPath}
              className="text-blue-600 hover:text-blue-800 dark:text-blue-400 text-sm inline-flex items-center mt-1"
            >
              <Copy className="h-3 w-3 mr-1" />
              {copied ? 'Copied!' : 'Copy Path'}
            </button>
          </div>
          
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-2 font-bold">
              3
            </div>
            <h3 className="font-medium text-blue-900 dark:text-blue-100">Run Migration</h3>
            <p className="text-blue-700 dark:text-blue-300 text-sm mt-1">Paste & Execute</p>
          </div>
          
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-2 font-bold">
              4
            </div>
            <h3 className="font-medium text-blue-900 dark:text-blue-100">Verify Setup</h3>
            <button
              onClick={handleVerifySetup}
              disabled={isVerifying}
              className="text-blue-600 hover:text-blue-800 dark:text-blue-400 text-sm inline-flex items-center mt-1"
            >
              <RefreshCw className={`h-3 w-3 mr-1 ${isVerifying ? 'animate-spin' : ''}`} />
              {isVerifying ? 'Checking...' : 'Test'}
            </button>
          </div>
        </div>
      </div>

      {/* Migration File Info */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center">
          <FileText className="h-5 w-5 mr-2" />
          Migration File Details
        </h2>
        
        <div className="bg-gray-100 dark:bg-gray-700 rounded-lg p-4 mb-4">
          <div className="flex items-center justify-between">
            <code className="text-sm text-gray-800 dark:text-gray-200">
              {migrationPath}
            </code>
            <button
              onClick={handleCopyPath}
              className="flex items-center space-x-1 text-blue-600 hover:text-blue-800 dark:text-blue-400 text-sm"
            >
              <Copy className="h-3 w-3" />
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Tables */}
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
              <Table className="h-4 w-4 mr-2" />
              Tables Created
            </h3>
            <div className="space-y-3">
              {migrationContent.tables.map((table, index) => (
                <div key={index} className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
                  <h4 className="font-medium text-gray-900 dark:text-white">{table.name}</h4>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">{table.description}</p>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    <p className="font-medium mb-1">Key columns:</p>
                    <ul className="space-y-1">
                      {table.columns.slice(0, 3).map((column, i) => (
                        <li key={i}>• {column}</li>
                      ))}
                      {table.columns.length > 3 && (
                        <li className="text-blue-600 dark:text-blue-400">
                          +{table.columns.length - 3} more...
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Functions */}
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
              <Zap className="h-4 w-4 mr-2" />
              Functions Created
            </h3>
            <div className="space-y-3">
              {migrationContent.functions.map((func, index) => (
                <div key={index} className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
                  <h4 className="font-medium text-gray-900 dark:text-white text-sm">{func.name}</h4>
                  <p className="text-xs text-gray-600 dark:text-gray-400">{func.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Security */}
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
              <Shield className="h-4 w-4 mr-2" />
              Security Features
            </h3>
            <div className="space-y-2">
              {migrationContent.security.map((feature, index) => (
                <div key={index} className="flex items-start space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-gray-700 dark:text-gray-300">{feature}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Instructions */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
          📋 Detailed Setup Instructions
        </h2>
        
        <div className="space-y-6">
          <div className="border-l-4 border-blue-500 pl-4">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Step 1: Access Supabase SQL Editor</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-2">
              Open your Supabase project's SQL Editor where you'll run the migration.
            </p>
            <a
              href="https://supabase.com/dashboard/project/ugzfwewygszkkdhtquqr/sql"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Open SQL Editor</span>
            </a>
          </div>

          <div className="border-l-4 border-green-500 pl-4">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Step 2: Copy Migration Content</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-2">
              In your project, open the file <code className="bg-gray-100 dark:bg-gray-700 px-1 rounded">{migrationPath}</code> and copy its entire content.
            </p>
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
              <p className="text-yellow-800 dark:text-yellow-200 text-sm">
                <strong>Important:</strong> Make sure to copy the complete file content - it's quite long and contains all necessary SQL statements.
              </p>
            </div>
          </div>

          <div className="border-l-4 border-purple-500 pl-4">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Step 3: Execute Migration</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-2">
              In the Supabase SQL Editor:
            </p>
            <ol className="list-decimal list-inside space-y-1 text-gray-600 dark:text-gray-400 text-sm">
              <li>Paste the complete migration SQL</li>
              <li>Ensure all content is selected</li>
              <li>Click the "Run" button</li>
              <li>Wait for the success confirmation</li>
            </ol>
          </div>

          <div className="border-l-4 border-orange-500 pl-4">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Step 4: Verify Installation</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-3">
              After running the migration, verify that everything was created correctly:
            </p>
            <div className="flex space-x-3">
              <button
                onClick={handleVerifySetup}
                disabled={isVerifying}
                className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors text-sm"
              >
                <RefreshCw className={`h-4 w-4 ${isVerifying ? 'animate-spin' : ''}`} />
                <span>{isVerifying ? 'Verifying...' : 'Test Database Connection'}</span>
              </button>
              
              <a
                href="https://supabase.com/dashboard/project/ugzfwewygszkkdhtquqr/editor"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm"
              >
                <Table className="h-4 w-4" />
                <span>View Tables</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Verification Result */}
      {verificationResult && (
        <div className={`rounded-2xl p-6 border ${
          verificationResult === 'success' 
            ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' 
            : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
        }`}>
          <div className="flex items-center space-x-3">
            {verificationResult === 'success' ? (
              <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
            ) : (
              <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
            )}
            <div>
              <h3 className={`font-bold ${
                verificationResult === 'success' 
                  ? 'text-green-900 dark:text-green-100' 
                  : 'text-red-900 dark:text-red-100'
              }`}>
                {verificationResult === 'success' 
                  ? '✅ Database Setup Successful!' 
                  : '❌ Database Setup Failed'
                }
              </h3>
              <p className={`text-sm ${
                verificationResult === 'success' 
                  ? 'text-green-700 dark:text-green-300' 
                  : 'text-red-700 dark:text-red-300'
              }`}>
                {verificationResult === 'success' 
                  ? 'Your database is properly configured. You can now register users and use all features!' 
                  : 'Please check that you ran the complete migration SQL in Supabase.'
                }
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Troubleshooting */}
      <div className="bg-gray-50 dark:bg-gray-800/50 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
          🔧 Troubleshooting
        </h2>
        
        <div className="space-y-4">
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Common Issues:</h3>
            <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <li className="flex items-start space-x-2">
                <span className="text-red-500 font-bold">•</span>
                <span><strong>Migration fails:</strong> Make sure you copied the complete file content, not just a portion</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-red-500 font-bold">•</span>
                <span><strong>Tables not created:</strong> Check the SQL Editor for error messages and re-run if needed</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-red-500 font-bold">•</span>
                <span><strong>Still can't register:</strong> Restart your application after successful migration</span>
              </li>
            </ul>
          </div>
          
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">After Successful Setup:</h3>
            <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <li className="flex items-start space-x-2">
                <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
                <span>New users will automatically get 50 free credits</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
                <span>User registration and login will work properly</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
                <span>Generation history will be tracked per user</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
                <span>Payment system will be ready for Stripe integration</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}