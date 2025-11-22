import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { ChevronLeft, ChevronRight, Calendar, Download } from 'lucide-react';

export function Reports() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'daily' | 'weekly'>('daily');

  // Get current month
  const currentMonth = selectedDate.getMonth();
  const currentYear = selectedDate.getFullYear();

  // Fetch all reports for the current month (for heatmap)
  const { data: monthlyReports, isLoading: monthlyLoading } = useQuery({
    queryKey: ['monthly-reports', user?.id, currentYear, currentMonth],
    queryFn: async () => {
      const startOfMonth = new Date(currentYear, currentMonth, 1);
      const endOfMonth = new Date(currentYear, currentMonth + 1, 0);

      const { data, error } = await supabase
        .from('daily_reports')
        .select('*')
        .eq('user_id', user?.id)
        .gte('report_date', startOfMonth.toISOString().split('T')[0])
        .lte('report_date', endOfMonth.toISOString().split('T')[0])
        .order('report_date', { ascending: true });

      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Fetch selected day's detailed report
  const selectedDateStr = selectedDate.toISOString().split('T')[0];
  const { data: selectedReport, isLoading: reportLoading } = useQuery({
    queryKey: ['daily-report', user?.id, selectedDateStr],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('daily_reports')
        .select('*')
        .eq('user_id', user?.id)
        .eq('report_date', selectedDateStr)
        .single();

      if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows
      return data;
    },
    enabled: !!user,
  });

  // Fetch activity data for selected day
  const { data: dayActivities } = useQuery({
    queryKey: ['day-activities', user?.id, selectedDateStr],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('activity_logs')
        .select('*')
        .eq('user_id', user?.id)
        .eq('date', selectedDateStr)
        .order('started_at', { ascending: true });

      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(selectedDate);
    if (direction === 'prev') {
      newDate.setMonth(newDate.getMonth() - 1);
    } else {
      newDate.setMonth(newDate.getMonth() + 1);
    }
    setSelectedDate(newDate);
  };

  const selectDate = (day: number) => {
    const newDate = new Date(currentYear, currentMonth, day);
    setSelectedDate(newDate);
  };

  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  const getUsefulnessColor = (score: number) => {
    if (score >= 80) return 'bg-green-500';
    if (score >= 60) return 'bg-green-400';
    if (score >= 40) return 'bg-yellow-400';
    if (score >= 20) return 'bg-orange-400';
    return 'bg-red-400';
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  };

  const exportReport = () => {
    // Implement PDF export functionality
    console.log('Exporting report...');
  };

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDay = getFirstDayOfMonth(currentYear, currentMonth);

  // Create calendar grid
  const calendarDays = [];
  for (let i = 0; i < firstDay; i++) {
    calendarDays.push(null); // Empty cells for days before month starts
  }
  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push(day);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
          <p className="text-gray-600">View your historical productivity data</p>
        </div>
        <div className="flex space-x-2">
          <Button
            variant={viewMode === 'daily' ? 'default' : 'outline'}
            onClick={() => setViewMode('daily')}
          >
            Daily
          </Button>
          <Button
            variant={viewMode === 'weekly' ? 'default' : 'outline'}
            onClick={() => setViewMode('weekly')}
          >
            Weekly
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar Heatmap */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center">
                  <Calendar className="mr-2 h-5 w-5" />
                  {selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </CardTitle>
                <div className="flex space-x-2">
                  <Button variant="outline" size="sm" onClick={() => navigateMonth('prev')}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => navigateMonth('next')}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-1 mb-4">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <div key={day} className="text-center text-sm font-medium text-gray-500 py-2">
                    {day}
                  </div>
                ))}
                {calendarDays.map((day, index) => {
                  if (day === null) {
                    return <div key={index} className="aspect-square"></div>;
                  }

                  const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const report = monthlyReports?.find(r => r.report_date === dateStr);
                  const isSelected = selectedDate.getDate() === day &&
                                   selectedDate.getMonth() === currentMonth &&
                                   selectedDate.getFullYear() === currentYear;

                  return (
                    <button
                      key={index}
                      onClick={() => selectDate(day)}
                      className={`aspect-square rounded-md text-sm font-medium transition-colors ${
                        isSelected
                          ? 'ring-2 ring-blue-500 bg-blue-50 text-blue-700'
                          : report
                          ? `${getUsefulnessColor(report.usefulness_score)} text-white hover:opacity-80`
                          : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="flex items-center justify-center space-x-4 text-xs">
                <span className="flex items-center">
                  <div className="w-3 h-3 bg-red-400 rounded mr-1"></div>
                  {'Poor <20'}
                </span>
                <span className="flex items-center">
                  <div className="w-3 h-3 bg-orange-400 rounded mr-1"></div>
                  Fair 20-39
                </span>
                <span className="flex items-center">
                  <div className="w-3 h-3 bg-yellow-400 rounded mr-1"></div>
                  Good 40-59
                </span>
                <span className="flex items-center">
                  <div className="w-3 h-3 bg-green-400 rounded mr-1"></div>
                  Great 60-79
                </span>
                <span className="flex items-center">
                  <div className="w-3 h-3 bg-green-500 rounded mr-1"></div>
                  Excellent 80+
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Selected Day Report */}
        <div>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>
                  {selectedDate.toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric'
                  })}
                </CardTitle>
                <Button variant="outline" size="sm" onClick={exportReport}>
                  <Download className="h-4 w-4 mr-1" />
                  Export
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {reportLoading ? (
                <div className="text-center py-4">Loading...</div>
              ) : selectedReport ? (
                <div className="space-y-4">
                  {/* Scores */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {selectedReport.usefulness_score}/100
                      </div>
                      <div className="text-sm text-gray-600">Usefulness</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {selectedReport.focus_score}/100
                      </div>
                      <div className="text-sm text-gray-600">Focus</div>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Total Tracked:</span>
                      <span>{formatDuration(selectedReport.total_tracked_seconds)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Productive Time:</span>
                      <span>{formatDuration(selectedReport.productive_seconds)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tab Switches:</span>
                      <span>{selectedReport.total_tab_switches}</span>
                    </div>
                  </div>

                  {/* AI Summary */}
                  {selectedReport.ai_summary && (
                    <div className="mt-4">
                      <h4 className="font-medium mb-2">AI Summary</h4>
                      <p className="text-sm text-gray-700 line-clamp-3">
                        {selectedReport.ai_summary}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Calendar className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No data for this day</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Weekly View (when selected) */}
      {viewMode === 'weekly' && (
        <Card>
          <CardHeader>
            <CardTitle>Weekly Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-500">
              Weekly insights feature coming soon with AI analysis of your week
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}