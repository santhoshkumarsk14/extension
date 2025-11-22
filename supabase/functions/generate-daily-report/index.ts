import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    )

    // Get the authorization header from the request
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      throw new Error('No authorization header')
    }

    // Get user from JWT
    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token)

    if (userError || !user) {
      throw new Error('Invalid token')
    }

    const userId = user.id
    const today = new Date().toISOString().split('T')[0]

    // Fetch today's activity data
    const { data: activities, error: activitiesError } = await supabaseClient
      .from('activity_logs')
      .select('*')
      .eq('user_id', userId)
      .eq('date', today)
      .order('started_at', { ascending: true })

    if (activitiesError) {
      throw activitiesError
    }

    // Calculate statistics
    const stats = calculateStatistics(activities || [])

    // Generate AI summary using OpenAI
    const aiSummary = await generateAISummary(activities || [], stats)

    // Create or update daily report
    const { error: reportError } = await supabaseClient
      .from('daily_reports')
      .upsert({
        user_id: userId,
        report_date: today,
        usefulness_score: stats.usefulnessScore,
        focus_score: stats.focusScore,
        context_switch_score: stats.contextSwitchScore,
        total_tracked_seconds: stats.totalTrackedSeconds,
        productive_seconds: stats.productiveSeconds,
        distracted_seconds: stats.distractedSeconds,
        deep_work_sessions: stats.deepWorkSessions,
        total_tab_switches: stats.totalTabSwitches,
        ai_summary: aiSummary.summary,
        ai_top_useful: aiSummary.topUseful,
        ai_top_wasted: aiSummary.topWasted,
        ai_deep_work_periods: aiSummary.deepWorkPeriods,
        ai_distraction_timeline: aiSummary.distractionTimeline,
        ai_tomorrow_plan: aiSummary.tomorrowPlan,
        ai_optimal_focus_window: aiSummary.optimalFocusWindow,
        generated_at: new Date().toISOString()
      })

    if (reportError) {
      throw reportError
    }

    return new Response(
      JSON.stringify({
        success: true,
        report_date: today,
        stats,
        ai_summary: aiSummary
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )

  } catch (error) {
    console.error('Error generating daily report:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    )
  }
})

function calculateStatistics(activities: any[]) {
  if (activities.length === 0) {
    return {
      totalTrackedSeconds: 0,
      productiveSeconds: 0,
      distractedSeconds: 0,
      totalTabSwitches: 0,
      usefulnessScore: 0,
      focusScore: 0,
      contextSwitchScore: 100,
      deepWorkSessions: 0
    }
  }

  const totalTrackedSeconds = activities.reduce((sum, a) => sum + a.duration_seconds, 0)
  const totalTabSwitches = activities.reduce((sum, a) => sum + a.tab_switches_during, 0)

  // Simple categorization (in real implementation, this would use domain_categories table)
  const productiveSeconds = activities
    .filter(a => isProductiveDomain(a.domain))
    .reduce((sum, a) => sum + a.duration_seconds, 0)

  const distractedSeconds = totalTrackedSeconds - productiveSeconds

  // Calculate scores
  const usefulnessScore = Math.min(100, Math.max(0,
    (productiveSeconds / totalTrackedSeconds) * 100
  ))

  const avgSessionLength = totalTrackedSeconds / activities.length
  const focusScore = Math.min(100, Math.max(0,
    100 - (totalTabSwitches * 2) - ((totalTrackedSeconds - activities.reduce((sum, a) => sum + a.active_seconds, 0)) / totalTrackedSeconds * 50)
  ))

  const switchesPerHour = totalTabSwitches / (totalTrackedSeconds / 3600)
  const contextSwitchScore = Math.max(0, 100 - (switchesPerHour * 5))

  // Identify deep work sessions (25+ minutes of continuous productive work)
  const deepWorkSessions = activities
    .filter(a => isProductiveDomain(a.domain) && a.duration_seconds >= 1500) // 25 minutes
    .length

  return {
    totalTrackedSeconds,
    productiveSeconds,
    distractedSeconds,
    totalTabSwitches,
    usefulnessScore: Math.round(usefulnessScore),
    focusScore: Math.round(focusScore),
    contextSwitchScore: Math.round(contextSwitchScore),
    deepWorkSessions
  }
}

function isProductiveDomain(domain: string): boolean {
  const productiveDomains = [
    'github.com', 'stackoverflow.com', 'docs.google.com', 'notion.so',
    'udemy.com', 'coursera.org', 'medium.com', 'linkedin.com'
  ]
  return productiveDomains.some(pd => domain.includes(pd))
}

async function generateAISummary(activities: any[], stats: any) {
  console.log('[AI-SUMMARY] Starting AI summary generation');
  try {
    // Prepare activity summary for AI
    const activitySummary = activities.map(a => ({
      domain: a.domain,
      duration: Math.round(a.duration_seconds / 60), // minutes
      category: a.category || 'other',
      usefulness: a.usefulness_score || 50
    }))

    console.log(`[AI-SUMMARY] Processing ${activities.length} activities for AI analysis`);

    const prompt = `Analyze this user's browser activity for ${new Date().toISOString().split('T')[0]} and provide a daily summary.

SUMMARY STATISTICS:
- Total time tracked: ${Math.round(stats.totalTrackedSeconds / 3600 * 10) / 10} hours
- Productive time: ${Math.round(stats.productiveSeconds / 3600 * 10) / 10} hours
- Distracted time: ${Math.round(stats.distractedSeconds / 3600 * 10) / 10} hours
- Tab switches: ${stats.totalTabSwitches}
- Usefulness Score: ${stats.usefulnessScore}/100
- Focus Score: ${stats.focusScore}/100

TOP ACTIVITIES BY TIME:
${activitySummary.slice(0, 10).map(a => `- ${a.domain}: ${a.duration}min (${a.category})`).join('\n')}

Please provide a JSON response with:
{
  "summary": "A 300-500 word narrative summary of the user's day",
  "top_useful": [{"domain": "github.com", "duration_minutes": 120, "insight": "Deep coding work"}],
  "top_wasted": [{"domain": "twitter.com", "duration_minutes": 45, "insight": "Multiple short visits"}],
  "deep_work_periods": [{"start": "09:15", "end": "11:30", "duration_minutes": 135, "activity": "Coding on GitHub"}],
  "distraction_timeline": [{"time": "14:22", "domain": "reddit.com", "duration_minutes": 23, "trigger": "After long meeting"}],
  "tomorrow_plan": ["Specific actionable recommendation 1", "Specific actionable recommendation 2", "Specific actionable recommendation 3"],
  "optimal_focus_window": "Your peak focus time today was 9:00-11:30 AM"
}`

    console.log('[AI-SUMMARY] Calling OpenAI API');
    const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a friendly productivity coach. Provide helpful, encouraging analysis in JSON format only.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1500
      }),
    })

    console.log(`[AI-SUMMARY] OpenAI response status: ${openaiResponse.status}`);
    const aiResult = await openaiResponse.json()
    console.log('[AI-SUMMARY] OpenAI response received');

    if (aiResult.choices && aiResult.choices[0]) {
      console.log('[AI-SUMMARY] Successfully parsed AI response');
      return JSON.parse(aiResult.choices[0].message.content)
    }

    // Fallback response
    return {
      summary: `You spent ${Math.round(stats.totalTrackedSeconds / 3600 * 10) / 10} hours browsing today, with a usefulness score of ${stats.usefulnessScore}/100. ${stats.productiveSeconds > stats.distractedSeconds ? 'Great job focusing on productive activities!' : 'Consider reducing time on distracting sites tomorrow.'}`,
      top_useful: activitySummary.filter(a => a.usefulness > 70).slice(0, 3),
      top_wasted: activitySummary.filter(a => a.usefulness < 30).slice(0, 3),
      deep_work_periods: [],
      distraction_timeline: [],
      tomorrow_plan: [
        'Focus on your most important tasks during peak energy hours',
        'Limit social media to specific break times',
        'Use website blockers for known distractions'
      ],
      optimal_focus_window: 'Based on your activity patterns, try focusing between 9 AM - 11 AM'
    }

  } catch (error) {
    console.error('[AI-SUMMARY] AI generation error:', error)
    // Return fallback response
    return {
      summary: `You spent ${Math.round(stats.totalTrackedSeconds / 3600 * 10) / 10} hours browsing today. Keep up the good work!`,
      top_useful: [],
      top_wasted: [],
      deep_work_periods: [],
      distraction_timeline: [],
      tomorrow_plan: ['Continue tracking your productivity', 'Identify your most productive hours', 'Minimize distractions during focus time'],
      optimal_focus_window: 'Morning hours tend to be most productive for most people'
    }
  }
}