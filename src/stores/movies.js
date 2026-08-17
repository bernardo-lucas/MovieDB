import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase } from '../lib/supabase'
import { getTitleMeta } from '../lib/tmdb'

export const useMoviesStore = defineStore('movies', () => {
  const watched = ref([])
  const watchlist = ref([])
  const loading = ref(false)
  const familyMemberIds = ref([])

  function setFamilyMembers(userIds) {
    familyMemberIds.value = userIds
  }

  async function fetchWatched() {
    loading.value = true
    let query = supabase
      .from('reviews')
      .select('*, movies(*)')
      .order('watched_at', { ascending: false })

    if (familyMemberIds.value.length > 0) {
      query = query.in('user_id', familyMemberIds.value)
    }

    const { data: reviews, error } = await query

    if (!error && reviews) {
      const map = {}
      for (const r of reviews) {
        const mid = r.movie_id
        if (!map[mid]) map[mid] = { ...r.movies, reviews: [] }
        map[mid].reviews.push({ user_id: r.user_id, rating: r.rating, comment: r.comment })
      }
      watched.value = Object.values(map)
    }
    loading.value = false
  }

  async function fetchWatchlist() {
    let query = supabase
      .from('watchlist')
      .select('*, movies(*)')
      .order('position', { ascending: true, nullsFirst: false })

    if (familyMemberIds.value.length > 0) {
      query = query.in('added_by', familyMemberIds.value)
    }

    const { data } = await query
    watchlist.value = (data || []).map(w => ({ ...w.movies, watchlist_id: w.id, position: w.position }))
  }

  async function reorderWatchlist(newOrder) {
    // newOrder: array of watchlist_id in the new desired order
    watchlist.value = newOrder

    const updates = newOrder.map((movie, i) =>
      supabase.from('watchlist').update({ position: i + 1 }).eq('id', movie.watchlist_id)
    )
    await Promise.all(updates)
  }

  async function ensureMovie(movie) {
    const mediaType = movie.media_type ?? 'movie'
    const { data: existing } = await supabase
      .from('movies')
      .select('id')
      .eq('tmdb_id', movie.tmdb_id)
      .eq('media_type', mediaType)
      .maybeSingle()

    if (existing) return existing.id

    // Diretor e sinopse não vêm da busca — captura via detalhes ao adicionar
    let director = movie.director || null
    let overview = movie.overview || null
    if (!director || !overview) {
      const meta = await getTitleMeta(movie.tmdb_id, mediaType)
      director = director || meta.director
      overview = overview || meta.overview
    }

    const { data: inserted, error } = await supabase
      .from('movies')
      .insert({
        tmdb_id: movie.tmdb_id,
        title: movie.title,
        poster_url: movie.poster_url,
        genre: movie.genre || null,
        year: movie.year || null,
        director,
        overview,
        media_type: mediaType,
        is_anime: movie.is_anime ?? false,
      })
      .select('id')
      .single()

    if (error) throw error
    return inserted.id
  }

  // Backfill único: preenche diretor/sinopse dos filmes antigos que estão sem
  async function backfillMeta() {
    const { data } = await supabase
      .from('movies')
      .select('id, tmdb_id, media_type, director, overview')
      .or('director.is.null,overview.is.null')
    if (!data?.length) return
    let changed = false
    for (const m of data) {
      const meta = await getTitleMeta(m.tmdb_id, m.media_type || 'movie')
      const patch = {}
      if (!m.director && meta.director) patch.director = meta.director
      if (!m.overview && meta.overview) patch.overview = meta.overview
      if (Object.keys(patch).length) {
        await supabase.from('movies').update(patch).eq('id', m.id)
        changed = true
      }
    }
    if (changed) await Promise.all([fetchWatched(), fetchWatchlist()])
  }

  async function addToWatchlist(movie) {
    const movieId = await ensureMovie(movie)
    const { data: { user } } = await supabase.auth.getUser()

    const { data: existing } = await supabase
      .from('watchlist')
      .select('id')
      .eq('movie_id', movieId)
      .maybeSingle()

    if (!existing) {
      const { error } = await supabase
        .from('watchlist')
        .insert({ movie_id: movieId, added_by: user.id })
      if (error) throw error
    }

    await fetchWatchlist()
  }

  // TODO (IMPORTANTE): poster_url está na tabela `movies`, que é global entre todas as famílias.
  // Trocar o poster de um filme afeta TODAS as famílias que têm esse filme.
  // A solução correta é criar uma tabela `family_movie_preferences` (ou coluna em `watchlist`)
  // para armazenar customizações por família, como poster_url, e usar isso na exibição.
  async function updatePoster(movieId, posterUrl) {
    console.log('[updatePoster] movieId:', movieId, 'url:', posterUrl)
    const { data, error, count } = await supabase
      .from('movies')
      .update({ poster_url: posterUrl })
      .eq('id', movieId)
      .select()
    console.log('[updatePoster] resultado:', { data, error, count })
    if (error) throw error
    await fetchWatched()
    await fetchWatchlist()
  }

  async function saveDirector(movieId, director) {
    if (!movieId || !director) return
    const { error } = await supabase
      .from('movies')
      .update({ director })
      .eq('id', movieId)
    if (error) throw error
    await Promise.all([fetchWatched(), fetchWatchlist()])
  }

  async function removeFromWatchlist(movieId) {
    await supabase.from('watchlist').delete().eq('movie_id', movieId)
    await fetchWatchlist()
  }

  async function saveReview(movieId, rating, comment) {
    const { data: { user } } = await supabase.auth.getUser()

    const { data: existing } = await supabase
      .from('reviews')
      .select('id')
      .eq('movie_id', movieId)
      .eq('user_id', user.id)
      .maybeSingle()

    let error
    if (existing) {
      ;({ error } = await supabase
        .from('reviews')
        .update({ rating, comment, watched_at: new Date().toISOString() })
        .eq('id', existing.id))
    } else {
      ;({ error } = await supabase
        .from('reviews')
        .insert({ movie_id: movieId, user_id: user.id, rating, comment, watched_at: new Date().toISOString() }))
    }

    if (error) throw error
    await fetchWatched()
  }

  async function markMovieAsWatched(movie) {
    const movieId = await ensureMovie(movie)
    return movieId
  }

  async function deleteReview(movieId) {
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase
      .from('reviews')
      .delete()
      .eq('movie_id', movieId)
      .eq('user_id', user.id)
    if (error) throw error
    await fetchWatched()
  }

  async function removeWatched(tmdbId, mediaType = 'movie') {
    const { data: { user } } = await supabase.auth.getUser()
    const movie = watched.value.find(m => m.tmdb_id === tmdbId && m.media_type === mediaType)
    if (!movie) return
    const { error } = await supabase
      .from('reviews')
      .delete()
      .eq('movie_id', movie.id)
      .eq('user_id', user.id)
    if (error) throw error
    await fetchWatched()
  }

  return {
    watched, watchlist, loading,
    setFamilyMembers,
    fetchWatched, fetchWatchlist, reorderWatchlist,
    addToWatchlist, removeFromWatchlist, updatePoster, saveDirector, backfillMeta,
    saveReview, deleteReview, removeWatched, markMovieAsWatched, ensureMovie,
  }
})
