import { isSupabaseConfigured } from '@/lib/supabase'
import { mockRepo } from './mockRepo'
import { supabaseRepo } from './supabaseRepo'
import type { Repo } from './types'

/**
 * One seam, two adapters. With VITE_SUPABASE_URL set you get real accounts and
 * a shared database; without it the app runs entirely on localStorage so it can
 * be developed, demoed and design-reviewed offline.
 */
export const repo: Repo = isSupabaseConfigured ? supabaseRepo : mockRepo

export const isLocalMode = repo.kind === 'mock'

export * from './types'
