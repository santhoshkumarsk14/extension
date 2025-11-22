import { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Target, Eye, Shuffle, Clock } from 'lucide-react';

export function Dashboard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [generateError, setGenerateError] = useState<string | null>(null);

  // Fetch today's activity data
  const { data: todayData, isLoading } = useQuery({
    queryKey: ['today-activity', user?.id],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase
        .from('activity_logs')
        .select('*')
        .eq('user_id', user?.id)
        .eq('date', today);

      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Fetch today's report
  const { data: todayReport } = useQuery({
    queryKey: ['today-report', user?.id],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase
        .from('daily_reports')
        .select('*')
        .eq('user_id', user?.id)
        .eq('report_date', today)
        .single();

      if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows
      return data;
    },
    enabled: !!user,
  });

  // Generate report mutation
  const generateReportMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('generate-daily-report');
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['today-report', user?.id] });
      setGenerateError(null);
    },
    onError: (error: Error) => {
      setGenerateError(error.message || 'Failed to generate report');
    },
  });

  if (isLoading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  // Calculate basic stats
  const totalTracked = todayData?.reduce((sum, activity) => sum + activity.duration_seconds, 0) || 0;
  const tabSwitches = todayData?.reduce((sum, activity) => sum + activity.tab_switches_during, 0) || 0;

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  };

  return (
    <div className="space-y-6">
      {/* Score Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Usefulness Score</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {todayReport?.usefulness_score || 0}/100
            </div>
            <p className="text-xs text-muted-foreground">
              Based on productive activities
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Focus Score</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {todayReport?.focus_score || 0}/100
            </div>
            <p className="text-xs text-muted-foreground">
              Sustained attention measure
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Context Switches</CardTitle>
            <Shuffle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{tabSwitches}</div>
            <p className="text-xs text-muted-foreground">
              Tab switches today
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tracked</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatDuration(totalTracked)}</div>
            <p className="text-xs text-muted-foreground">
              Active time today
            </p>
          </CardContent>
        </Card>
      </div>

      {/* AI Summary Section */}
      <Card>
        <CardHeader>
          <CardTitle>Your Day in Review</CardTitle>
        </CardHeader>
        <CardContent>
          {todayReport?.ai_summary ? (
            <div className="prose prose-sm max-w-none">
              <p className="whitespace-pre-wrap">{todayReport.ai_summary}</p>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p>AI summary will be generated at the end of your day.</p>
              <Button
                className="mt-4"
                variant="outline"
                onClick={() => generateReportMutation.mutate()}
                disabled={generateReportMutation.isPending}
              >
                {generateReportMutation.isPending ? 'Generating...' : 'Generate Now'}
              </Button>
              {generateError && <p className="text-red-500 mt-2">{generateError}</p>}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Most Useful Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {todayData
                ?.sort((a, b) => b.duration_seconds - a.duration_seconds)
                .slice(0, 5)
                .map((activity, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-sm font-medium">{activity.domain}</span>
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {formatDuration(activity.duration_seconds)}
                    </span>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Most Time Spent</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {todayData
                ?.sort((a, b) => b.duration_seconds - a.duration_seconds)
                .slice(0, 5)
                .map((activity, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className="text-sm font-medium">{activity.domain}</span>
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {formatDuration(activity.duration_seconds)}
                    </span>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}