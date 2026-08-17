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

export async function searchMulti(query) {
  const res = await fetch(`${BASE}/search/multi?api_key=${API_KEY}&query=${encodeURIComponent(query)}&language=pt-BR`)
  const data = await res.json()
  return (data.results || []).filter(r => r.media_type === 'movie' || r.media_type === 'tv')
}

export async function getTvDetails(tmdbId) {
  const res = await fetch(`${BASE}/tv/${tmdbId}?api_key=${API_KEY}&language=pt-BR&append_to_response=credits`)
  return res.json()
}

export async function getPopularTv(page = 1) {
  const res = await fetch(`${BASE}/tv/popular?api_key=${API_KEY}&language=pt-BR&page=${page}`)
  const data = await res.json()
  return { results: data.results || [], totalPages: data.total_pages || 1 }
}

export async function getTvPosters(tmdbId) {
  const res = await fetch(`${BASE}/tv/${tmdbId}/images?api_key=${API_KEY}`)
  const data = await res.json()
  return (data.posters || []).slice(0, 20)
}

// Backdrops (imagens largas de cena) de um filme ou série.
// Prioriza imagens sem texto/logo sobreposto (iso_639_1 = null) e melhor avaliadas.
export async function getBackdrops(tmdbId, mediaType = 'movie') {
  const path = mediaType === 'tv' ? 'tv' : 'movie'
  const res = await fetch(`${BASE}/${path}/${tmdbId}/images?api_key=${API_KEY}`)
  const data = await res.json()
  return (data.backdrops || [])
    .sort((a, b) => {
      const an = a.iso_639_1 ? 1 : 0
      const bn = b.iso_639_1 ? 1 : 0
      if (an !== bn) return an - bn            // sem idioma (limpas) primeiro
      return (b.vote_average || 0) - (a.vote_average || 0)
    })
    .slice(0, 20)
}

// Diretor + sinopse não vêm da busca; exigem o endpoint de detalhes (1 chamada).
export async function getTitleMeta(tmdbId, mediaType = 'movie') {
  try {
    const details = mediaType === 'tv'
      ? await getTvDetails(tmdbId)
      : await getMovieDetails(tmdbId)
    if (!details) return { director: null, overview: null }
    const crew = details.credits?.crew || []
    const director = crew.find(c => c.job === 'Director')?.name
      || (details.created_by || []).map(c => c.name).join(', ')
      || null
    return { director, overview: details.overview || null }
  } catch (e) {
    return { director: null, overview: null }
  }
}

// Normaliza um resultado TMDB (movie ou tv) para o shape interno do app.
// Resolve title/name, release_date/first_air_date e deriva media_type + is_anime.
export function normalizeTmdbResult(r) {
  const mediaType = r.media_type === 'tv' ? 'tv' : 'movie'
  const releaseDate = r.release_date || r.first_air_date || ''
  // Heurística de anime: Animação (gênero 16) + idioma original japonês.
  // Ajustável no futuro (origin_country / keywords).
  const isAnime = !!(r.genre_ids?.includes(16) && r.original_language === 'ja')
  return {
    tmdb_id: r.id,
    title: r.title || r.name || '',
    poster_url: r.poster_path ? `https://image.tmdb.org/t/p/w500${r.poster_path}` : null,
    year: releaseDate ? parseInt(releaseDate.slice(0, 4)) : null,
    media_type: mediaType,
    is_anime: isAnime,
  }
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
