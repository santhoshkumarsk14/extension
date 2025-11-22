import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Separator } from '../components/ui/separator';
import { CreditCard, Check, Star, Download } from 'lucide-react';

export function Billing() {
  const { user } = useAuth();
  const [isUpgrading, setIsUpgrading] = useState(false);

  // Fetch user profile and subscription info
  const { data: profile, isLoading } = useQuery({
    queryKey: ['user-profile', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user?.id)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Mock subscription data (would come from Stripe in real implementation)
  const subscriptionData = {
    status: profile?.plan === 'pro' ? 'active' : 'none',
    currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    cancelAtPeriodEnd: false,
    paymentMethod: {
      last4: '4242',
      brand: 'visa'
    }
  };

  // Mock invoices data
  const invoices = [
    {
      id: 'inv_001',
      date: '2025-01-15',
      amount: 5.00,
      status: 'paid',
      downloadUrl: '#'
    },
    {
      id: 'inv_002',
      date: '2024-12-15',
      amount: 5.00,
      status: 'paid',
      downloadUrl: '#'
    }
  ];

  const handleUpgrade = async () => {
    setIsUpgrading(true);
    try {
      // In a real implementation, this would redirect to Stripe Checkout
      // For now, we'll simulate the upgrade
      alert('Upgrade functionality would redirect to Stripe Checkout');

      // Simulate successful upgrade
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (error) {
      console.error('Upgrade failed:', error);
    } finally {
      setIsUpgrading(false);
    }
  };

  const handleManageBilling = () => {
    // In a real implementation, this would redirect to Stripe Customer Portal
    alert('Billing management would redirect to Stripe Customer Portal');
  };

  const handleCancelSubscription = () => {
    if (window.confirm('Are you sure you want to cancel your subscription? You will lose access to Pro features at the end of your billing period.')) {
      // In a real implementation, this would call Stripe API
      alert('Subscription cancellation would be processed through Stripe');
    }
  };

  if (isLoading) {
    return <div className="text-center py-8">Loading billing information...</div>;
  }

  const isPro = profile?.plan === 'pro';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Billing</h1>
        <p className="text-gray-600">Manage your subscription and billing information</p>
      </div>

      {/* Current Plan */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <CreditCard className="h-5 w-5 mr-2" />
            Current Plan
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-2 mb-2">
                <h3 className="text-lg font-semibold">
                  {isPro ? 'Pro Plan' : 'Free Plan'}
                </h3>
                <Badge variant={isPro ? 'default' : 'secondary'}>
                  {isPro ? 'Active' : 'Current'}
                </Badge>
              </div>
              {isPro ? (
                <p className="text-sm text-gray-600">
                  Your subscription renews on {new Date(subscriptionData.currentPeriodEnd).toLocaleDateString()}
                </p>
              ) : (
                <p className="text-sm text-gray-600">
                  Upgrade to Pro for AI-powered insights and advanced features
                </p>
              )}
            </div>
            {!isPro && (
              <Button onClick={handleUpgrade} disabled={isUpgrading}>
                {isUpgrading ? 'Processing...' : 'Upgrade to Pro'}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Pro Features Comparison (only show for Free users) */}
      {!isPro && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Star className="h-5 w-5 mr-2" />
              Pro Features
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <h4 className="font-medium">AI-Powered Insights</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-center">
                    <Check className="h-4 w-4 text-green-500 mr-2" />
                    Daily AI summaries in plain English
                  </li>
                  <li className="flex items-center">
                    <Check className="h-4 w-4 text-green-500 mr-2" />
                    Deep work session detection
                  </li>
                  <li className="flex items-center">
                    <Check className="h-4 w-4 text-green-500 mr-2" />
                    Distraction timeline analysis
                  </li>
                  <li className="flex items-center">
                    <Check className="h-4 w-4 text-green-500 mr-2" />
                    Personalized improvement recommendations
                  </li>
                </ul>
              </div>
              <div className="space-y-3">
                <h4 className="font-medium">Advanced Analytics</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-center">
                    <Check className="h-4 w-4 text-green-500 mr-2" />
                    Weekly AI insights
                  </li>
                  <li className="flex items-center">
                    <Check className="h-4 w-4 text-green-500 mr-2" />
                    Burnout risk detection
                  </li>
                  <li className="flex items-center">
                    <Check className="h-4 w-4 text-green-500 mr-2" />
                    Optimal focus window discovery
                  </li>
                  <li className="flex items-center">
                    <Check className="h-4 w-4 text-green-500 mr-2" />
                    PDF report exports
                  </li>
                </ul>
              </div>
            </div>
            <Separator className="my-4" />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">$5<span className="text-lg font-normal">/month</span></p>
                <p className="text-sm text-gray-600">or $48/year (save 20%)</p>
              </div>
              <Button onClick={handleUpgrade} disabled={isUpgrading}>
                {isUpgrading ? 'Processing...' : 'Start 7-Day Free Trial'}
              </Button>
            </div>
            <p className="text-xs text-gray-500 mt-2">No credit card required for trial</p>
          </CardContent>
        </Card>
      )}

      {/* Subscription Management (only show for Pro users) */}
      {isPro && (
        <Card>
          <CardHeader>
            <CardTitle>Subscription Management</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Billing Cycle
                </label>
                <p className="text-sm">
                  Monthly • Next payment: {new Date(subscriptionData.currentPeriodEnd).toLocaleDateString()}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Method
                </label>
                <p className="text-sm">
                  {subscriptionData.paymentMethod.brand.toUpperCase()} **** {subscriptionData.paymentMethod.last4}
                </p>
              </div>
            </div>

            <Separator />

            <div className="flex space-x-3">
              <Button variant="outline" onClick={handleManageBilling}>
                Update Payment Method
              </Button>
              <Button variant="outline" onClick={handleManageBilling}>
                View Invoices
              </Button>
              <Button
                variant="destructive"
                onClick={handleCancelSubscription}
                className="ml-auto"
              >
                Cancel Subscription
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Billing History */}
      <Card>
        <CardHeader>
          <CardTitle>Billing History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {invoices.map((invoice) => (
              <div key={invoice.id} className="flex items-center justify-between py-3 border-b last:border-b-0">
                <div>
                  <p className="font-medium">Invoice {invoice.id}</p>
                  <p className="text-sm text-gray-600">
                    {new Date(invoice.date).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="font-medium">${invoice.amount.toFixed(2)}</span>
                  <Badge variant={invoice.status === 'paid' ? 'default' : 'secondary'}>
                    {invoice.status}
                  </Badge>
                  <Button variant="ghost" size="sm">
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
            {invoices.length === 0 && (
              <p className="text-sm text-gray-500 text-center py-4">No billing history</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}