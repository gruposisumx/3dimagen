import React, { useState } from 'react';
import { X, CreditCard, Check, Loader2, Zap, Star, Crown, Sparkles } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { stripePromise, CREDIT_PACKAGES, formatPrice } from '../../lib/stripe';
import axios from 'axios';

interface CreditsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CreditsModal({ isOpen, onClose }: CreditsModalProps) {
  const [loading, setLoading] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<string | null>(null);
  const { user, profile, refreshProfile } = useAuth();

  const handlePurchase = async (packageId: string) => {
    if (!user) return;

    setLoading(true);
    setSelectedPackage(packageId);

    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
      
      // Create payment intent
      const { data } = await axios.post(`${API_BASE_URL}/create-payment-intent`, {
        packageId,
        userId: user.id,
      });

      const stripe = await stripePromise;
      if (!stripe) throw new Error('Stripe not loaded');

      // Redirect to Stripe Checkout
      const { error } = await stripe.redirectToCheckout({
        sessionId: data.sessionId,
      });

      if (error) {
        console.error('Stripe error:', error);
      }
    } catch (error: any) {
      console.error('Payment error:', error);
      alert('Payment failed. Please try again.');
    } finally {
      setLoading(false);
      setSelectedPackage(null);
    }
  };

  if (!isOpen) return null;

  const getPackageIcon = (packageId: string) => {
    switch (packageId) {
      case 'starter':
        return <Zap className="h-6 w-6 text-white" />;
      case 'pro':
        return <Star className="h-6 w-6 text-white" />;
      case 'premium':
        return <Crown className="h-6 w-6 text-white" />;
      default:
        return <Sparkles className="h-6 w-6 text-white" />;
    }
  };

  const getPackageGradient = (packageId: string) => {
    switch (packageId) {
      case 'starter':
        return 'from-blue-500 to-blue-600';
      case 'pro':
        return 'from-primary-500 to-orange-600';
      case 'premium':
        return 'from-purple-500 to-purple-600';
      default:
        return 'from-gray-500 to-gray-600';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-dark-800 rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-dark-700">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-dark-700 bg-gradient-primary rounded-t-2xl">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white bg-opacity-20 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Buy Credits</h2>
              <p className="text-sm text-orange-100">Choose a package to continue creating</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="text-center mb-8">
            <div className="inline-flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-primary-50 to-orange-50 dark:from-primary-900/20 dark:to-orange-900/20 rounded-full border border-primary-200 dark:border-primary-800 mb-4">
              <Zap className="h-4 w-4 text-primary-500" />
              <span className="text-sm font-semibold text-primary-700 dark:text-primary-300">
                Current Balance: {profile?.credits || 0} Credits
              </span>
            </div>
            <p className="text-gray-600 dark:text-gray-400">
              Choose a credit package to continue generating amazing content
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CREDIT_PACKAGES.map((pkg) => (
              <div
                key={pkg.id}
                className={`relative border-2 rounded-2xl p-6 transition-all duration-300 hover:scale-105 ${
                  pkg.popular
                    ? 'border-primary-500 bg-gradient-to-br from-primary-50 to-orange-50 dark:from-primary-900/20 dark:to-orange-900/20 shadow-orange'
                    : 'border-gray-200 dark:border-dark-700 hover:border-primary-300 dark:hover:border-primary-700 bg-white dark:bg-dark-800'
                }`}
              >
                {pkg.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <div className="bg-gradient-primary text-white px-4 py-2 rounded-full text-sm font-bold shadow-orange">
                      <Star className="inline h-3 w-3 mr-1" />
                      Most Popular
                    </div>
                  </div>
                )}

                <div className="text-center">
                  <div className={`w-16 h-16 bg-gradient-to-br ${getPackageGradient(pkg.id)} rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg`}>
                    {getPackageIcon(pkg.id)}
                  </div>
                  
                  <h4 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                    {pkg.name}
                  </h4>
                  
                  <div className="mb-4">
                    <span className="text-4xl font-bold text-gray-900 dark:text-white">
                      {formatPrice(pkg.price)}
                    </span>
                  </div>
                  
                  <div className="mb-4">
                    <span className="text-3xl font-bold text-primary-600 dark:text-primary-400">
                      {pkg.credits}
                    </span>
                    <span className="text-gray-600 dark:text-gray-400 ml-2">credits</span>
                  </div>
                  
                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-6">
                    {pkg.description}
                  </p>

                  <div className="space-y-3 mb-6 text-sm text-gray-600 dark:text-gray-400">
                    <div className="flex items-center justify-center space-x-2">
                      <Check className="h-4 w-4 text-green-500 flex-shrink-0" />
                      <span>Generate {Math.floor(pkg.credits / 4)} HD images</span>
                    </div>
                    <div className="flex items-center justify-center space-x-2">
                      <Check className="h-4 w-4 text-green-500 flex-shrink-0" />
                      <span>Generate {Math.floor(pkg.credits / 20)} videos</span>
                    </div>
                    <div className="flex items-center justify-center space-x-2">
                      <Check className="h-4 w-4 text-green-500 flex-shrink-0" />
                      <span>All AI services included</span>
                    </div>
                    <div className="flex items-center justify-center space-x-2">
                      <Check className="h-4 w-4 text-green-500 flex-shrink-0" />
                      <span>Priority support</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handlePurchase(pkg.id)}
                    disabled={loading}
                    className={`w-full py-4 px-6 rounded-xl font-semibold transition-all duration-200 flex items-center justify-center space-x-3 ${
                      pkg.popular
                        ? 'bg-gradient-primary text-white hover:shadow-orange'
                        : 'bg-gray-900 dark:bg-dark-600 text-white hover:bg-gray-800 dark:hover:bg-dark-500'
                    } disabled:bg-gray-400 disabled:cursor-not-allowed`}
                  >
                    {loading && selectedPackage === pkg.id ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        <span>Processing...</span>
                      </>
                    ) : (
                      <>
                        <CreditCard className="h-5 w-5" />
                        <span>Purchase Credits</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 p-6 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-dark-700 dark:to-dark-600 rounded-2xl border border-gray-200 dark:border-dark-600">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-8 h-8 bg-gradient-primary rounded-lg flex items-center justify-center">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <h4 className="font-bold text-gray-900 dark:text-white">Credit Usage Guide</h4>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-gray-600 dark:text-gray-400">
              <div className="space-y-3">
                <h5 className="font-semibold text-gray-900 dark:text-white flex items-center">
                  <Image className="h-4 w-4 mr-2 text-blue-500" />
                  Image Generation:
                </h5>
                <ul className="space-y-2 ml-6">
                  <li className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-primary-500 rounded-full"></div>
                    <span>Stability AI: 4 credits</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <span>Replicate: 2 credits</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span>Hugging Face: 1 credit</span>
                  </li>
                </ul>
              </div>
              <div className="space-y-3">
                <h5 className="font-semibold text-gray-900 dark:text-white flex items-center">
                  <Video className="h-4 w-4 mr-2 text-purple-500" />
                  Video Generation:
                </h5>
                <ul className="space-y-2 ml-6">
                  <li className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                    <span>Replicate: 20 credits</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}