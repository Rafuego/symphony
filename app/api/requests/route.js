import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'

// POST /api/requests - Create new request
export async function POST(request) {
  try {
    const supabase = createServerSupabaseClient()
    const body = await request.json()
    
    const { clientId, title, description } = body
    
    if (!clientId || !title) {
      return NextResponse.json({ error: 'Client ID and title are required' }, { status: 400 })
    }
    
    // Get the next priority number for this client's queue
    const { data: existingRequests } = await supabase
      .from('requests')
      .select('priority')
      .eq('client_id', clientId)
      .eq('status', 'in-queue')
      .order('priority', { ascending: false })
      .limit(1)
    
    const nextPriority = existingRequests?.length > 0 
      ? (existingRequests[0].priority || 0) + 1 
      : 1
    
    const { data: newRequest, error } = await supabase
      .from('requests')
      .insert({
        client_id: clientId,
        title,
        description,
        status: 'in-queue',
        priority: nextPriority
      })
      .select()
      .single()
    
    if (error) throw error
    
    return NextResponse.json({ request: newRequest })
  } catch (error) {
    console.error('Error creating request:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
