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

    // Find unclassified domains from user's activity
    const { data: unclassifiedActivities, error: activitiesError } = await supabaseClient
      .from('activity_logs')
      .select('domain')
      .eq('user_id', userId)
      .is('category', null)
      .order('created_at', { ascending: false })
      .limit(50)

    if (activitiesError) {
      throw activitiesError
    }

    // Get unique domains
    const uniqueDomains = [...new Set(unclassifiedActivities?.map(a => a.domain) || [])]

    if (uniqueDomains.length === 0) {
      return new Response(
        JSON.stringify({ success: true, classified: 0 }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        },
      )
    }

    // Classify domains using AI or fallback heuristics
    const classifications = await classifyDomains(uniqueDomains)

    // Save classifications to database
    const classificationsToSave = classifications.map(classification => ({
      domain: classification.domain,
      category: classification.category,
      default_usefulness: classification.usefulness,
      user_id: userId,
      is_user_override: false
    }))

    const { error: insertError } = await supabaseClient
      .from('domain_categories')
      .upsert(classificationsToSave, {
        onConflict: 'domain,user_id'
      })

    if (insertError) {
      throw insertError
    }

    // Update existing activity logs with categories
    for (const classification of classifications) {
      await supabaseClient
        .from('activity_logs')
        .update({ category: classification.category })
        .eq('user_id', userId)
        .eq('domain', classification.domain)
        .is('category', null)
    }

    return new Response(
      JSON.stringify({
        success: true,
        classified: classifications.length,
        domains: classifications
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )

  } catch (error) {
    console.error('Error classifying domains:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    )
  }
})

async function classifyDomains(domains: string[]) {
  try {
    const prompt = `Classify each domain into exactly one category and rate its default usefulness (0-100):

Categories:
- development (coding, GitHub, Stack Overflow, dev docs)
- productivity (docs, spreadsheets, project management)
- learning (courses, tutorials, educational)
- communication (email, chat, video calls)
- social (social media, forums)
- entertainment (video streaming, games, music)
- shopping (e-commerce, product sites)
- news (news sites, blogs)
- reference (Wikipedia, documentation, research)
- other (doesn't fit above)

Usefulness scale:
- 80-100: Highly productive (coding, learning, documentation)
- 60-79: Productive (communication, docs)
- 40-59: Neutral (news, reference)
- 20-39: Potentially distracting (social)
- 0-19: Typically unproductive (entertainment, games)

Domains to classify:
${domains.join(', ')}

Return JSON array:
[{"domain": "github.com", "category": "development", "usefulness": 90}, ...]`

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
            content: 'You are a domain classification expert. Always return valid JSON arrays only.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 1000
      }),
    })

    const aiResult = await openaiResponse.json()

    if (aiResult.choices && aiResult.choices[0]) {
      return JSON.parse(aiResult.choices[0].message.content)
    }

    // Fallback to heuristic classification
    return domains.map(domain => classifyByHeuristics(domain))

  } catch (error) {
    console.error('AI classification error:', error)
    // Fallback to heuristic classification
    return domains.map(domain => classifyByHeuristics(domain))
  }
}

function classifyByHeuristics(domain: string) {
  const lowerDomain = domain.toLowerCase()

  // Development
  if (lowerDomain.includes('github') || lowerDomain.includes('gitlab') ||
      lowerDomain.includes('stackoverflow') || lowerDomain.includes('code')) {
    return { domain, category: 'development', usefulness: 90 }
  }

  // Productivity
  if (lowerDomain.includes('docs.google') || lowerDomain.includes('notion') ||
      lowerDomain.includes('asana') || lowerDomain.includes('trello') ||
      lowerDomain.includes('slack') || lowerDomain.includes('discord')) {
    return { domain, category: 'productivity', usefulness: 80 }
  }

  // Learning
  if (lowerDomain.includes('udemy') || lowerDomain.includes('coursera') ||
      lowerDomain.includes('udacity') || lowerDomain.includes('khan') ||
      lowerDomain.includes('medium.com')) {
    return { domain, category: 'learning', usefulness: 85 }
  }

  // Communication
  if (lowerDomain.includes('gmail') || lowerDomain.includes('outlook') ||
      lowerDomain.includes('zoom') || lowerDomain.includes('teams') ||
      lowerDomain.includes('meet.google')) {
    return { domain, category: 'communication', usefulness: 70 }
  }

  // Social
  if (lowerDomain.includes('twitter') || lowerDomain.includes('facebook') ||
      lowerDomain.includes('instagram') || lowerDomain.includes('reddit') ||
      lowerDomain.includes('linkedin') || lowerDomain.includes('tiktok')) {
    return { domain, category: 'social', usefulness: 25 }
  }

  // Entertainment
  if (lowerDomain.includes('youtube') || lowerDomain.includes('netflix') ||
      lowerDomain.includes('twitch') || lowerDomain.includes('spotify') ||
      lowerDomain.includes('hulu') || lowerDomain.includes('disney')) {
    return { domain, category: 'entertainment', usefulness: 15 }
  }

  // Shopping
  if (lowerDomain.includes('amazon') || lowerDomain.includes('ebay') ||
      lowerDomain.includes('etsy') || lowerDomain.includes('shopify')) {
    return { domain, category: 'shopping', usefulness: 30 }
  }

  // News
  if (lowerDomain.includes('news') || lowerDomain.includes('cnn') ||
      lowerDomain.includes('bbc') || lowerDomain.includes('nytimes') ||
      lowerDomain.includes('washingtonpost')) {
    return { domain, category: 'news', usefulness: 50 }
  }

  // Reference
  if (lowerDomain.includes('wikipedia') || lowerDomain.includes('mdn') ||
      lowerDomain.includes('developer.mozilla') || lowerDomain.includes('docs')) {
    return { domain, category: 'reference', usefulness: 75 }
  }

  // Default
  return { domain, category: 'other', usefulness: 50 }
}