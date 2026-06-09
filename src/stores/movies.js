import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase } from '../lib/supabase'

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
      .order('created_at', { ascending: false })

    if (familyMemberIds.value.length > 0) {
      query = query.in('added_by', familyMemberIds.value)
    }

    const { data } = await query
    watchlist.value = (data || []).map(w => ({ ...w.movies, watchlist_id: w.id }))
  }

  async function ensureMovie(movie) {
    const { data: existing } = await supabase
      .from('movies')
      .select('id')
      .eq('tmdb_id', movie.tmdb_id)
      .maybeSingle()

    if (existing) return existing.id

    const { data: inserted, error } = await supabase
      .from('movies')
      .insert({
        tmdb_id: movie.tmdb_id,
        title: movie.title,
        poster_url: movie.poster_url,
        genre: movie.genre || null,
        year: movie.year || null,
        director: movie.director || null,
      })
      .select('id')
      .single()

    if (error) throw error
    return inserted.id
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

  async function removeWatched(tmdbId) {
    const { data: { user } } = await supabase.auth.getUser()
    const movie = watched.value.find(m => m.tmdb_id === tmdbId)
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
    fetchWatched, fetchWatchlist,
    addToWatchlist, removeFromWatchlist,
    saveReview, deleteReview, removeWatched, markMovieAsWatched, ensureMovie,
  }
})
