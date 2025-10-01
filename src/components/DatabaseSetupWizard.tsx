import React, { useState } from 'react';
import { Database, CheckCircle, Copy, ExternalLink, ArrowRight, AlertCircle, RefreshCw } from 'lucide-react';
import { testSupabaseConnection } from '../lib/supabase';

interface DatabaseSetupWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
}

export default function DatabaseSetupWizard({ isOpen, onClose, onComplete }: DatabaseSetupWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<'success' | 'error' | null>(null);
  const [copied, setCopied] = useState(false);

  const migrationSQL = `-- This is the complete migration SQL
-- Copy this entire content to Supabase SQL Editor

/*
  # Complete AI Media Generator Database Schema

  1. New Tables
    - profiles (user profiles with credits)
    - generations (image/video generation history)
    - payments (payment transactions)

  2. Security
    - Row Level Security enabled
    - User-specific access policies
    - Secure credit management functions

  3. Performance
    - Optimized indexes
    - Efficient queries
*/

-- The migration content is already in your project at:
-- supabase/migrations/20250709123113_polished_glade.sql
-- Please copy that file's content instead of this placeholder.`;

  const steps = [
    {
      title: 'Open Supabase SQL Editor',
      description: 'Navigate to your Supabase project SQL editor',
      action: 'Click the link below to open the SQL Editor',
      link: 'https://supabase.com/dashboard/project/ugzfwewygszkkdhtquqr/sql'
    },
    {
      title: 'Copy Migration SQL',
      description: 'Copy the complete database migration script',
      action: 'Copy the SQL migration from your project files'
    },
    {
      title: 'Execute Migration',
      description: 'Paste and run the SQL in Supabase',
      action: 'Paste the SQL and click "Run" in Supabase'
    },
    {
      title: 'Verify Setup',
      description: 'Confirm the database is properly configured',
      action: 'Test the database connection'
    }
  ];

  const handleCopySQL = async () => {
    try {
      await navigator.clipboard.writeText(migrationSQL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy SQL:', error);
    }
  };

  const handleVerifySetup = async () => {
    setIsVerifying(true);
    setVerificationResult(null);
    
    try {
      const isConnected = await testSupabaseConnection();
      if (isConnected) {
        setVerificationResult('success');
        setTimeout(() => {
          onComplete();
          onClose();
        }, 2000);
      } else {
        setVerificationResult('error');
      }
    } catch (error) {
      setVerificationResult('error');
    } finally {
      setIsVerifying(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="bg-gradient-primary p-6 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Database className="h-8 w-8 text-white" />
              <div>
                <h2 className="text-2xl font-bold text-white">Database Setup Wizard</h2>
                <p className="text-orange-100">Configure your Supabase database in 4 easy steps</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-6">
          {/* Progress Bar */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              {steps.map((step, index) => (
                <div key={index} className="flex items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    index + 1 < currentStep 
                      ? 'bg-green-500 text-white' 
                      : index + 1 === currentStep
                        ? 'bg-primary-500 text-white'
                        : 'bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
                  }`}>
                    {index + 1 < currentStep ? <CheckCircle className="h-4 w-4" /> : index + 1}
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`w-16 h-1 mx-2 ${
                      index + 1 < currentStep ? 'bg-green-500' : 'bg-gray-200 dark:bg-gray-700'
                    }`} />
                  )}
                </div>
              ))}
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 text-center">
              Step {currentStep} of {steps.length}: {steps[currentStep - 1].title}
            </p>
          </div>

          {/* Step Content */}
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-6 mb-6">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
              {steps[currentStep - 1].title}
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              {steps[currentStep - 1].description}
            </p>

            {currentStep === 1 && (
              <div className="space-y-4">
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  Click the button below to open your Supabase project's SQL Editor in a new tab.
                </p>
                <a
                  href={steps[0].link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Open SQL Editor</span>
                </a>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-4">
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                  <div className="flex items-start space-x-2">
                    <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
                    <div>
                      <p className="text-yellow-800 dark:text-yellow-200 font-medium">Important:</p>
                      <p className="text-yellow-700 dark:text-yellow-300 text-sm">
                        Copy the SQL migration from the file: <code className="bg-yellow-100 dark:bg-yellow-800 px-1 rounded">supabase/migrations/20250709123113_polished_glade.sql</code>
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Migration File Location:</span>
                    <button
                      onClick={handleCopySQL}
                      className="flex items-center space-x-1 text-blue-600 hover:text-blue-800 dark:text-blue-400 text-sm"
                    >
                      <Copy className="h-3 w-3" />
                      <span>{copied ? 'Copied!' : 'Copy Path'}</span>
                    </button>
                  </div>
                  <code className="text-sm text-gray-800 dark:text-gray-200 bg-white dark:bg-gray-900 p-2 rounded block">
                    supabase/migrations/20250709123113_polished_glade.sql
                  </code>
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-4">
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">In the SQL Editor:</h4>
                  <ol className="list-decimal list-inside space-y-1 text-blue-800 dark:text-blue-200 text-sm">
                    <li>Paste the complete SQL migration code</li>
                    <li>Make sure all the code is selected</li>
                    <li>Click the "Run" button</li>
                    <li>Wait for the success message</li>
                  </ol>
                </div>
                
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                  <h4 className="font-medium text-green-900 dark:text-green-100 mb-2">Expected Result:</h4>
                  <p className="text-green-800 dark:text-green-200 text-sm">
                    You should see tables created: profiles, generations, payments with RLS policies enabled.
                  </p>
                </div>
              </div>
            )}

            {currentStep === 4 && (
              <div className="space-y-4">
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  Click the button below to verify that your database is properly configured.
                </p>
                
                <button
                  onClick={handleVerifySetup}
                  disabled={isVerifying}
                  className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
                >
                  <RefreshCw className={`h-4 w-4 ${isVerifying ? 'animate-spin' : ''}`} />
                  <span>{isVerifying ? 'Verifying...' : 'Verify Database Setup'}</span>
                </button>

                {verificationResult === 'success' && (
                  <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                      <span className="text-green-800 dark:text-green-200 font-medium">
                        ✅ Database setup completed successfully!
                      </span>
                    </div>
                  </div>
                )}

                {verificationResult === 'error' && (
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                    <div className="flex items-center space-x-2">
                      <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
                      <span className="text-red-800 dark:text-red-200 font-medium">
                        ❌ Database setup verification failed. Please check the migration.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="flex justify-between">
            <button
              onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
              disabled={currentStep === 1}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            
            <div className="flex space-x-2">
              {currentStep < 4 ? (
                <button
                  onClick={() => setCurrentStep(Math.min(4, currentStep + 1))}
                  className="flex items-center space-x-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
                >
                  <span>Next</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  onClick={onClose}
                  disabled={verificationResult !== 'success'}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Complete Setup
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}