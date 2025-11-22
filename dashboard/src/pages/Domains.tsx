import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { Search, Plus, Edit, Trash2, Globe } from 'lucide-react';

export function Domains() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [timeRange, setTimeRange] = useState('all');
  const [showAddDomain, setShowAddDomain] = useState(false);
  const [newDomain, setNewDomain] = useState('');
  const [editingDomain, setEditingDomain] = useState<string | null>(null);
  const [editCategory, setEditCategory] = useState('');

  // Fetch domain analytics
  const { data: domainStats, isLoading } = useQuery({
    queryKey: ['domain-stats', user?.id, timeRange],
    queryFn: async () => {
      let query = supabase
        .from('activity_logs')
        .select('domain, duration_seconds, category, usefulness_score, date')
        .eq('user_id', user?.id);

      // Apply time range filter
      if (timeRange !== 'all') {
        const now = new Date();
        let startDate: Date;

        switch (timeRange) {
          case 'today':
            startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            break;
          case 'week':
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
          case 'month':
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            break;
          default:
            startDate = new Date(0);
        }

        query = query.gte('date', startDate.toISOString().split('T')[0]);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Aggregate by domain
      const stats = data.reduce((acc: any, activity: any) => {
        const domain = activity.domain;
        if (!acc[domain]) {
          acc[domain] = {
            domain,
            totalTime: 0,
            sessions: 0,
            avgSessionLength: 0,
            usefulnessScore: activity.usefulness_score || 50,
            category: activity.category || 'other',
            lastVisited: activity.date
          };
        }
        acc[domain].totalTime += activity.duration_seconds;
        acc[domain].sessions += 1;
        acc[domain].avgSessionLength = acc[domain].totalTime / acc[domain].sessions;
        return acc;
      }, {});

      return Object.values(stats);
    },
    enabled: !!user,
  });

  // Fetch domain categories
  const { data: domainCategories } = useQuery({
    queryKey: ['domain-categories', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('domain_categories')
        .select('*')
        .or(`user_id.is.null,user_id.eq.${user?.id}`)
        .order('domain');

      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Add domain mutation
  const addDomainMutation = useMutation({
    mutationFn: async (domainData: { domain: string; category: string }) => {
      const { error } = await supabase
        .from('domain_categories')
        .insert({
          domain: domainData.domain,
          category: domainData.category,
          user_id: user?.id,
          is_user_override: true
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['domain-categories'] });
      setNewDomain('');
      setShowAddDomain(false);
    },
  });

  // Update domain category mutation
  const updateDomainMutation = useMutation({
    mutationFn: async (data: { domain: string; category: string }) => {
      const { error } = await supabase
        .from('domain_categories')
        .upsert({
          domain: data.domain,
          category: data.category,
          user_id: user?.id,
          is_user_override: true
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['domain-categories'] });
      setEditingDomain(null);
      setEditCategory('');
    },
  });

  // Delete domain override mutation
  const deleteDomainMutation = useMutation({
    mutationFn: async (domain: string) => {
      const { error } = await supabase
        .from('domain_categories')
        .delete()
        .eq('domain', domain)
        .eq('user_id', user?.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['domain-categories'] });
    },
  });

  const handleAddDomain = () => {
    if (newDomain.trim()) {
      addDomainMutation.mutate({ domain: newDomain.trim(), category: 'other' });
    }
  };

  const handleUpdateCategory = (domain: string) => {
    if (editCategory) {
      updateDomainMutation.mutate({ domain, category: editCategory });
    }
  };

  const startEditing = (domain: string, currentCategory: string) => {
    setEditingDomain(domain);
    setEditCategory(currentCategory);
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  };

  const getCategoryBadgeColor = (category: string) => {
    const colors: Record<string, string> = {
      development: 'bg-blue-100 text-blue-800',
      productivity: 'bg-green-100 text-green-800',
      learning: 'bg-purple-100 text-purple-800',
      social: 'bg-orange-100 text-orange-800',
      entertainment: 'bg-red-100 text-red-800',
      other: 'bg-gray-100 text-gray-800'
    };
    return colors[category] || colors.other;
  };

  // Filter domains
  const filteredDomains = domainStats?.filter((domain: any) => {
    const matchesSearch = domain.domain.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || domain.category === categoryFilter;
    return matchesSearch && matchesCategory;
  }) || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Domains</h1>
          <p className="text-gray-600">Analyze your browsing patterns by website</p>
        </div>
        <Button onClick={() => setShowAddDomain(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Domain
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search domains..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="development">Development</SelectItem>
                <SelectItem value="productivity">Productivity</SelectItem>
                <SelectItem value="learning">Learning</SelectItem>
                <SelectItem value="social">Social</SelectItem>
                <SelectItem value="entertainment">Entertainment</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
            <Select value={timeRange} onValueChange={setTimeRange}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Time Range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Add Domain Modal */}
      {showAddDomain && (
        <Card>
          <CardHeader>
            <CardTitle>Add Domain</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Input
                placeholder="example.com"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddDomain()}
              />
              <Button onClick={handleAddDomain} disabled={addDomainMutation.isPending}>
                Add
              </Button>
              <Button variant="outline" onClick={() => setShowAddDomain(false)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Domains Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Globe className="h-5 w-5 mr-2" />
            Domain Analytics
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading domain data...</div>
          ) : filteredDomains.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Globe className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No domain data found for the selected filters</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">Domain</th>
                    <th className="text-left py-3 px-4 font-medium">Category</th>
                    <th className="text-right py-3 px-4 font-medium">Total Time</th>
                    <th className="text-right py-3 px-4 font-medium">Sessions</th>
                    <th className="text-right py-3 px-4 font-medium">Avg Session</th>
                    <th className="text-right py-3 px-4 font-medium">Usefulness</th>
                    <th className="text-center py-3 px-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDomains.map((domain: any) => (
                    <tr key={domain.domain} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <div className="flex items-center">
                          <Globe className="h-4 w-4 mr-2 text-gray-400" />
                          {domain.domain}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {editingDomain === domain.domain ? (
                          <Select value={editCategory} onValueChange={setEditCategory}>
                            <SelectTrigger className="w-32">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="development">Development</SelectItem>
                              <SelectItem value="productivity">Productivity</SelectItem>
                              <SelectItem value="learning">Learning</SelectItem>
                              <SelectItem value="social">Social</SelectItem>
                              <SelectItem value="entertainment">Entertainment</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <Badge className={getCategoryBadgeColor(domain.category)}>
                            {domain.category}
                          </Badge>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {formatDuration(domain.totalTime)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {domain.sessions}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {formatDuration(domain.avgSessionLength)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {domain.usefulnessScore}/100
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex justify-center space-x-2">
                          {editingDomain === domain.domain ? (
                            <>
                              <Button
                                size="sm"
                                onClick={() => handleUpdateCategory(domain.domain)}
                                disabled={updateDomainMutation.isPending}
                              >
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setEditingDomain(null)}
                              >
                                Cancel
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => startEditing(domain.domain, domain.category)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => deleteDomainMutation.mutate(domain.domain)}
                                disabled={deleteDomainMutation.isPending}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}