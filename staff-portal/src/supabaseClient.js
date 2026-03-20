import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://obhmgszztpugcvgbuofd.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9iaG1nc3p6dHB1Z2N2Z2J1b2ZkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIyMTcxNTcsImV4cCI6MjA4Nzc5MzE1N30.FnfEHNH1LmH5ey3UMbSfHMLdQ5OZbE8fxoRWa4V_8g4'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)