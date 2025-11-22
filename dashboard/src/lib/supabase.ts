import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hwacqqxbkyuigrmplhaj.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh3YWNxcXhia3l1aWdybXBsaGFqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM4MjYzNTIsImV4cCI6MjA3OTQwMjM1Mn0.JoJ_tLzceSK1YM4cNPq-FoIVjqHywEiQmfromuWtGDo';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);