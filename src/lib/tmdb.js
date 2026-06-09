const API_KEY = import.meta.env.VITE_TMDB_API_KEY
const BASE = 'https://api.themoviedb.org/3'

export async function searchMovies(query) {
  const res = await fetch(`${BASE}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(query)}&language=pt-BR`)
  const data = await res.json()
  return data.results || []
}

export async function getMovieDetails(tmdbId) {
  const res = await fetch(`${BASE}/movie/${tmdbId}?api_key=${API_KEY}&language=pt-BR&append_to_response=credits`)
  return res.json()
}

export async function getPopularMovies(page = 1, genreId = null) {
  const genre = genreId ? `&with_genres=${genreId}` : ''
  const endpoint = genreId
    ? `${BASE}/discover/movie?api_key=${API_KEY}&language=pt-BR&sort_by=popularity.desc&page=${page}${genre}`
    : `${BASE}/movie/popular?api_key=${API_KEY}&language=pt-BR&page=${page}`
  const res = await fetch(endpoint)
  const data = await res.json()
  return { results: data.results || [], totalPages: data.total_pages || 1 }
}

export async function getGenres() {
  const res = await fetch(`${BASE}/genre/movie/list?api_key=${API_KEY}&language=pt-BR`)
  const data = await res.json()
  return data.genres || []
}

export async function getMoviePosters(tmdbId) {
  const res = await fetch(`${BASE}/movie/${tmdbId}/images?api_key=${API_KEY}`)
  const data = await res.json()
  return (data.posters || []).slice(0, 20)
}

export async function getUpcomingMovies() {
  const today = new Date()
  const future = new Date()
  future.setDate(today.getDate() + 60)

  const fmt = d => d.toISOString().slice(0, 10)

  // with_release_type=2|3 → apenas estreias em cinema (limited + wide theatrical)
  // popularity.gte=20     → filtra produções obscuras
  // sort_by=popularity    → os mais relevantes primeiro
  const res = await fetch(
    `${BASE}/discover/movie?api_key=${API_KEY}&language=pt-BR` +
    `&primary_release_date.gte=${fmt(today)}` +
    `&primary_release_date.lte=${fmt(future)}` +
    `&with_release_type=2|3` +
    `&popularity.gte=20` +
    `&sort_by=popularity.desc` +
    `&page=1`
  )
  const data = await res.json()
  // ordena por data de lançamento para exibir cronologicamente
  return (data.results || []).sort((a, b) =>
    new Date(a.release_date) - new Date(b.release_date)
  )
}
