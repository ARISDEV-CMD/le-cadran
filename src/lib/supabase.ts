import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export const supabaseAdmin = createClient(
  supabaseUrl,
  process.env.SUPABASE_SERVICE_ROLE_KEY || 'dummy_key_to_prevent_client_crash_because_client_does_not_use_this_admin_client',
  { auth: { autoRefreshToken: false, persistSession: false } }
)

// Upload image to Supabase Storage
export async function uploadProductImage(
  file: File,
  productId: string
): Promise<{ url: string; error: Error | null }> {
  const ext = file.name.split('.').pop()
  const fileName = `products/${productId}/${Date.now()}.${ext}`

  const { data, error } = await supabaseAdmin.storage
    .from('le-cadran')
    .upload(fileName, file, { contentType: file.type, upsert: false })

  if (error) return { url: '', error: new Error(error.message) }

  const { data: urlData } = supabaseAdmin.storage
    .from('le-cadran')
    .getPublicUrl(data.path)

  return { url: urlData.publicUrl, error: null }
}

export async function deleteProductImage(path: string): Promise<void> {
  await supabaseAdmin.storage.from('le-cadran').remove([path])
}
