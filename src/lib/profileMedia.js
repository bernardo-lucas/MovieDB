import { supabase } from './supabase'

const BUCKET = 'profile-media'
const MAX_BYTES = 8 * 1024 * 1024 // 8 MB

// Extensão a partir do mime (gif incluso). Fallback para o sufixo do nome.
function extOf(file) {
  const fromType = {
    'image/gif': 'gif',
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/webp': 'webp',
  }[file.type]
  if (fromType) return fromType
  const m = file.name?.match(/\.([a-z0-9]+)$/i)
  return m ? m[1].toLowerCase() : 'png'
}

/**
 * Faz upload de avatar/background para o Storage e devolve a URL pública.
 * @param {File} file
 * @param {'avatar'|'background'} kind
 * @param {string} userId
 * @returns {Promise<string>} URL pública (com cache-bust)
 */
export async function uploadProfileMedia(file, kind, userId) {
  if (!file) throw new Error('Nenhum arquivo selecionado.')
  if (!file.type.startsWith('image/')) throw new Error('Selecione uma imagem (jpg, png, webp ou gif).')
  if (file.size > MAX_BYTES) throw new Error('Imagem muito grande (máx. 8 MB).')
  if (!userId) throw new Error('Usuário inválido.')

  const path = `${userId}/${kind}.${extOf(file)}`
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { upsert: true, cacheControl: '3600', contentType: file.type })
  if (error) throw error

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
  // cache-bust para refletir a troca imediatamente (mesmo caminho é sobrescrito)
  return `${data.publicUrl}?t=${Date.now()}`
}
