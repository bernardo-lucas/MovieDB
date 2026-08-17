import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase } from '../lib/supabase'

export const useProfileStore = defineStore('profile', () => {
  const loading        = ref(false)
  const meta           = ref(null)   // linha de profiles do usuário exibido
  const topMovies      = ref([])     // favoritos fixados (media_type = 'movie')
  const topSeries      = ref([])     // favoritos fixados (media_type = 'tv')
  const recentReviews  = ref([])     // últimas análises
  const recentWishlist = ref([])     // últimos adicionados aos desejos

  // Normaliza uma linha "join movies(*)" para o shape de filme do app + extras.
  function flatten(row, extra = {}) {
    return { ...row.movies, ...extra }
  }

  async function fetchProfileData(userId) {
    if (!userId) return
    loading.value = true

    const [favRes, revRes, wishRes, metaRes] = await Promise.all([
      supabase
        .from('profile_favorites')
        .select('position, media_type, movies(*)')
        .eq('user_id', userId)
        .order('position', { ascending: true }),
      supabase
        .from('reviews')
        .select('rating, comment, watched_at, movies(*)')
        .eq('user_id', userId)
        .order('watched_at', { ascending: false })
        .limit(6),
      supabase
        .from('watchlist')
        .select('id, created_at, movies(*)')
        .eq('added_by', userId)
        .order('created_at', { ascending: false, nullsFirst: false })
        .order('id', { ascending: false })
        .limit(8),
      supabase
        .from('profiles')
        .select('id, email, first_name, last_name, family_id, avatar_url, background_url')
        .eq('id', userId)
        .maybeSingle(),
    ])

    const favs = favRes.data || []
    topMovies.value = favs
      .filter(f => f.media_type === 'movie')
      .map(f => flatten(f, { position: f.position }))
    topSeries.value = favs
      .filter(f => f.media_type === 'tv')
      .map(f => flatten(f, { position: f.position }))

    recentReviews.value = (revRes.data || []).map(r =>
      flatten(r, { rating: r.rating, comment: r.comment, watched_at: r.watched_at })
    )
    recentWishlist.value = (wishRes.data || []).map(w =>
      flatten(w, { watchlist_id: w.id })
    )
    meta.value = metaRes.data || null

    loading.value = false
  }

  // ── Favoritos (somente o próprio usuário; RLS garante user_id = auth.uid) ──
  // Reescreve a lista inteira de um tipo, na ordem dada (posições 1..5).
  async function saveFavorites(userId, mediaType, movieIds) {
    await supabase.from('profile_favorites')
      .delete().eq('user_id', userId).eq('media_type', mediaType)
    const ids = movieIds.slice(0, 5)
    if (ids.length) {
      const rows = ids.map((movie_id, i) => ({
        user_id: userId, movie_id, media_type: mediaType, position: i + 1,
      }))
      const { error } = await supabase.from('profile_favorites').insert(rows)
      if (error) throw error
    }
    await fetchProfileData(userId)
  }

  return {
    loading, meta, topMovies, topSeries, recentReviews, recentWishlist,
    fetchProfileData, saveFavorites,
  }
})
