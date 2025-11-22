import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Switch } from '../components/ui/switch';
import { Badge } from '../components/ui/badge';
import { Separator } from '../components/ui/separator';
import {
  User,
  Shield,
  Clock,
  Globe,
  Smartphone,
  Trash2,
  Download,
  AlertTriangle
} from 'lucide-react';

export function Settings() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [newIgnoredDomain, setNewIgnoredDomain] = useState('');

  // Fetch user settings
  const { data: settings, isLoading } = useQuery({
    queryKey: ['user-settings', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_settings')
        .select('*, sync_frequency_minutes')
        .eq('user_id', user?.id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data;
    },
    enabled: !!user,
  });

  // Fetch user profile
  const { data: profile } = useQuery({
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

  // Fetch connected devices
  const { data: devices } = useQuery({
    queryKey: ['user-devices', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('devices')
        .select('*')
        .eq('user_id', user?.id)
        .order('last_sync_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Update settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (updates: Record<string, unknown>) => {
      const { error } = await supabase
        .from('user_settings')
        .upsert({
          user_id: user?.id,
          ...updates
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-settings'] });
    },
  });

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (updates: Record<string, unknown>) => {
      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user?.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
    },
  });

  // Add ignored domain mutation
  const addIgnoredDomainMutation = useMutation({
    mutationFn: async (domain: string) => {
      const currentDomains = settings?.ignored_domains || [];
      if (currentDomains.includes(domain)) {
        throw new Error('Domain already ignored');
      }
      const { error } = await supabase
        .from('user_settings')
        .update({ ignored_domains: [...currentDomains, domain] })
        .eq('user_id', user?.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-settings'] });
      setNewIgnoredDomain('');
    },
    onError: (error) => {
      console.error('Error adding domain:', error);
      alert('Failed to add domain. Please try again.');
    },
  });

  // Remove ignored domain mutation
  const removeIgnoredDomainMutation = useMutation({
    mutationFn: async (domain: string) => {
      const currentDomains = settings?.ignored_domains || [];
      const { error } = await supabase
        .from('user_settings')
        .update({ ignored_domains: currentDomains.filter((d: string) => d !== domain) })
        .eq('user_id', user?.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-settings'] });
    },
    onError: (error) => {
      console.error('Error removing domain:', error);
      alert('Failed to remove domain. Please try again.');
    },
  });

  // Remove device mutation
  const removeDeviceMutation = useMutation({
    mutationFn: async (deviceId: string) => {
      const { error } = await supabase
        .from('devices')
        .delete()
        .eq('id', deviceId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-devices'] });
    },
    onError: (error) => {
      console.error('Error removing device:', error);
      alert('Failed to remove device. Please try again.');
    },
  });

  // Delete all data mutation
  const deleteAllDataMutation = useMutation({
    mutationFn: async () => {
      // Delete in order to avoid foreign key constraints
      await supabase.from('activity_logs').delete().eq('user_id', user?.id);
      await supabase.from('daily_reports').delete().eq('user_id', user?.id);
      await supabase.from('domain_categories').delete().eq('user_id', user?.id);
      await supabase.from('devices').delete().eq('user_id', user?.id);
      await supabase.from('user_settings').delete().eq('user_id', user?.id);
      // Note: profiles table is not deleted as it's linked to auth.users
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
      alert('All data has been deleted successfully.');
    },
    onError: (error) => {
      console.error('Error deleting data:', error);
      alert('Failed to delete data. Please try again.');
    },
  });

  const handleSettingChange = (key: string, value: unknown) => {
    updateSettingsMutation.mutate({ [key]: value });
  };

  const handleProfileChange = (key: string, value: string) => {
    updateProfileMutation.mutate({ [key]: value });
  };

  const exportData = async (type: 'json' | 'csv') => {
    try {
      // Fetch all user data
      const [activityLogs, reports, devicesData, settingsData] = await Promise.all([
        supabase.from('activity_logs').select('*').eq('user_id', user?.id),
        supabase.from('daily_reports').select('*').eq('user_id', user?.id),
        supabase.from('devices').select('*').eq('user_id', user?.id),
        supabase.from('user_settings').select('*').eq('user_id', user?.id),
      ]);

      const data = {
        activity_logs: activityLogs.data || [],
        daily_reports: reports.data || [],
        devices: devicesData.data || [],
        settings: settingsData.data || [],
        exported_at: new Date().toISOString(),
      };

      if (type === 'json') {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `browsing-data-${user?.id}-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
      } else if (type === 'csv') {
        // Convert to CSV - for simplicity, just activity logs as CSV
        const csvData = data.activity_logs.map(log => ({
          date: log.date,
          domain: log.domain,
          duration_seconds: log.duration_seconds,
          active_seconds: log.active_seconds,
          category: log.category,
        }));

        const csvString = [
          Object.keys(csvData[0] || {}).join(','),
          ...csvData.map(row => Object.values(row).join(','))
        ].join('\n');

        const blob = new Blob([csvString], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `browsing-data-${user?.id}-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Error exporting data:', error);
      alert('Failed to export data. Please try again.');
    }
  };

  const deleteAllData = () => {
    if (window.confirm('Are you sure you want to delete all your data? This action cannot be undone.')) {
      deleteAllDataMutation.mutate();
    }
  };

  if (isLoading) {
    return <div className="text-center py-8">Loading settings...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600">Configure your tracking preferences and account settings</p>
      </div>

      {/* Profile Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <User className="h-5 w-5 mr-2" />
            Profile Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Display Name
              </label>
              <Input
                value={profile?.display_name || ''}
                onChange={(e) => handleProfileChange('display_name', e.target.value)}
                placeholder="Your display name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <Input
                value={profile?.email || ''}
                disabled
                className="bg-gray-50"
              />
              <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Timezone
              </label>
              <Select
                value={profile?.timezone || 'UTC'}
                onValueChange={(value) => handleProfileChange('timezone', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UTC">UTC</SelectItem>
                  <SelectItem value="America/New_York">Eastern Time</SelectItem>
                  <SelectItem value="America/Chicago">Central Time</SelectItem>
                  <SelectItem value="America/Denver">Mountain Time</SelectItem>
                  <SelectItem value="America/Los_Angeles">Pacific Time</SelectItem>
                  <SelectItem value="Europe/London">London</SelectItem>
                  <SelectItem value="Europe/Paris">Paris</SelectItem>
                  <SelectItem value="Asia/Tokyo">Tokyo</SelectItem>
                  <SelectItem value="Asia/Kolkata">India (Kolkata)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Plan
              </label>
              <div className="flex items-center space-x-2">
                <Badge variant={profile?.plan === 'pro' ? 'default' : 'secondary'}>
                  {profile?.plan === 'pro' ? 'Pro' : 'Free'}
                </Badge>
                {profile?.plan !== 'pro' && (
                  <Button variant="outline" size="sm">
                    Upgrade to Pro
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tracking Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Clock className="h-5 w-5 mr-2" />
            Tracking Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium">Idle Timeout</label>
              <p className="text-sm text-gray-600">Seconds before considering you idle</p>
            </div>
            <Select
              value={settings?.idle_timeout_seconds?.toString() || '120'}
              onValueChange={(value) => handleSettingChange('idle_timeout_seconds', parseInt(value))}
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="30">30 seconds</SelectItem>
                <SelectItem value="60">1 minute</SelectItem>
                <SelectItem value="120">2 minutes</SelectItem>
                <SelectItem value="300">5 minutes</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium">Track Incognito Mode</label>
              <p className="text-sm text-gray-600">Monitor browsing in private windows</p>
            </div>
            <Switch
              checked={settings?.track_incognito || false}
              onCheckedChange={(checked) => handleSettingChange('track_incognito', checked)}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium">Sync Frequency</label>
              <p className="text-sm text-gray-600">How often to sync data to cloud</p>
            </div>
            <Select
              value={settings?.sync_frequency_minutes?.toString() || '5'}
              onValueChange={(value) => {
                if (value === 'manual') {
                  handleSettingChange('sync_enabled', false);
                } else {
                  handleSettingChange('sync_enabled', true);
                  handleSettingChange('sync_frequency_minutes', parseInt(value));
                }
              }}
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">1 minute</SelectItem>
                <SelectItem value="5">5 minutes</SelectItem>
                <SelectItem value="15">15 minutes</SelectItem>
                <SelectItem value="manual">Manual only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Privacy Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Shield className="h-5 w-5 mr-2" />
            Privacy Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium">Local-Only Mode</label>
              <p className="text-sm text-gray-600">Keep all data on your device only</p>
            </div>
            <Switch
              checked={settings?.local_only_mode || false}
              onCheckedChange={(checked) => handleSettingChange('local_only_mode', checked)}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium">Data Retention</label>
              <p className="text-sm text-gray-600">How long to keep your browsing data</p>
            </div>
            <Select
              value={settings?.data_retention_days?.toString() || '90'}
              onValueChange={(value) => handleSettingChange('data_retention_days', parseInt(value))}
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="30">30 days</SelectItem>
                <SelectItem value="90">90 days</SelectItem>
                <SelectItem value="365">1 year</SelectItem>
                <SelectItem value="-1">Forever</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Ignored Domains */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Globe className="h-5 w-5 mr-2" />
            Ignored Domains
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Add Domain to Ignore
              </label>
              <div className="flex gap-2">
                <Input
                  placeholder="example.com"
                  value={newIgnoredDomain}
                  onChange={(e) => setNewIgnoredDomain(e.target.value)}
                />
                <Button
                  onClick={() => addIgnoredDomainMutation.mutate(newIgnoredDomain)}
                  disabled={!newIgnoredDomain.trim() || addIgnoredDomainMutation.isPending}
                >
                  Add
                </Button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Currently Ignored
              </label>
              <div className="flex flex-wrap gap-2">
                {(settings?.ignored_domains || []).map((domain: string, index: number) => (
                  <Badge key={index} variant="outline" className="flex items-center gap-1">
                    {domain}
                    <button
                      className="ml-1 hover:text-red-500"
                      onClick={() => removeIgnoredDomainMutation.mutate(domain)}
                      disabled={removeIgnoredDomainMutation.isPending}
                    >
                      ×
                    </button>
                  </Badge>
                ))}
                {(settings?.ignored_domains || []).length === 0 && (
                  <p className="text-sm text-gray-500">No domains ignored</p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Connected Devices */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Smartphone className="h-5 w-5 mr-2" />
            Connected Devices
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {devices?.map((device: { id: string; device_name: string; browser: string; last_sync_at: string; is_active: boolean }) => (
              <div key={device.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium">{device.device_name}</p>
                  <p className="text-sm text-gray-600">{device.browser}</p>
                  <p className="text-xs text-gray-500">
                    Last sync: {device.last_sync_at ? new Date(device.last_sync_at).toLocaleString() : 'Never'}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge variant={device.is_active ? 'default' : 'secondary'}>
                    {device.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => removeDeviceMutation.mutate(device.id)}
                    disabled={removeDeviceMutation.isPending}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))}
            {(!devices || devices.length === 0) && (
              <p className="text-sm text-gray-500 text-center py-4">No devices connected</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Data Export */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Download className="h-5 w-5 mr-2" />
            Export Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Download your browsing data in various formats for backup or analysis.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => exportData('json')}>
                Export as JSON
              </Button>
              <Button variant="outline" onClick={() => exportData('csv')}>
                Export as CSV
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-red-200">
        <CardHeader>
          <CardTitle className="flex items-center text-red-600">
            <AlertTriangle className="h-5 w-5 mr-2" />
            Danger Zone
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-1">Delete All Data</h4>
              <p className="text-sm text-gray-600 mb-3">
                Permanently delete all your browsing data, reports, and settings. This action cannot be undone.
              </p>
              <Button
                variant="destructive"
                onClick={deleteAllData}
                disabled={deleteAllDataMutation.isPending}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete All Data
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}