<template>
  <div class="explore-wrap">

    <section class="ex-section ex-section-top">
      <div v-if="loadingRecent" class="ex-loading">Carregando…</div>
      <MovieCarousel
        v-else
        :movies="recentMovies"
        @toggle-list="toggleList"
        @toggle-watched="toggleWatched"
        @open-info="openCarouselMovie"
      >
        <template #title>
          <div class="ex-main-title">
            <span class="title-icon" style="background:var(--red)"><PhCompass :size="17" weight="fill" /></span>
            <h2>Explorar</h2>
          </div>
        </template>
      </MovieCarousel>
    </section>

    <div class="ex-bottom-grid">

      <section class="ex-section">
        <div class="ex-label">
          <span class="ex-dot" style="background:var(--purple)"></span>
          Últimas avaliações
        </div>
        <div v-if="loadingReviews" class="ex-loading">Carregando…</div>
        <div v-else-if="recentReviews.length === 0" class="ex-empty">Nenhuma avaliação ainda.</div>
        <div v-else class="ex-reviews">
          <div v-for="r in recentReviews" :key="r.id" class="ex-review-card" style="cursor:pointer" @click="openReviewMovie(r)">
            <img
              v-if="r.movies?.poster_url"
              :src="r.movies.poster_url"
              class="ex-rev-poster"
              :alt="r.movies?.title"
            />
            <div v-else class="ex-rev-poster ex-no-img">🎬</div>
            <div class="ex-rev-body">
              <p class="ex-rev-title">{{ r.movies?.title }}</p>
              <div class="ex-rev-stars">
                <PhStar v-for="n in 5" :key="n" class="ex-star" :class="{ on: n <= r.rating }" :size="13" weight="fill" />
              </div>
              <p v-if="r.comment" class="ex-rev-comment">"{{ r.comment }}"</p>
              <p class="ex-rev-meta">
                <strong>{{ userName(r.user_id) }}</strong> · {{ formatDate(r.watched_at) }}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section class="ex-section">
        <div class="ex-label">
          <span class="ex-dot" style="background:var(--blue)"></span>
          Em breve
        </div>
        <div v-if="loadingUpcoming" class="ex-loading">Carregando…</div>
        <div v-else-if="upcomingMovies.length === 0" class="ex-empty">Nenhum lançamento encontrado.</div>
        <div v-else class="ex-upcoming">
          <div v-for="m in upcomingMovies" :key="m.id" class="ex-upcoming-row" style="cursor:pointer" @click="openUpcomingMovie(m)">
            <div class="ex-upcoming-date">
              <span class="ex-up-day">{{ releaseDay(m.release_date) }}</span>
              <span class="ex-up-month">{{ releaseMonth(m.release_date) }}</span>
            </div>
            <img
              v-if="m.poster_path"
              :src="`https://image.tmdb.org/t/p/w92${m.poster_path}`"
              class="ex-up-thumb"
              :alt="m.title"
            />
            <div v-else class="ex-up-thumb ex-no-img">🎬</div>
            <div class="ex-up-info">
              <p class="ex-up-title">{{ m.title }}</p>
              <p class="ex-up-genres">{{ formatGenres(m.genre_ids) }}</p>
            </div>
            <button
              class="ex-up-add"
              :class="{ added: isListed(m.id) }"
              @click.stop="toggleList(m)"
              :title="isListed(m.id) ? 'Remover da lista' : 'Adicionar à lista'"
            >
              <svg v-if="isListed(m.id)" class="icon-check" width="13" height="13" viewBox="0 0 13 13" fill="none">
                <path d="M2 7l3.5 3.5L11 3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <svg v-if="isListed(m.id)" class="icon-x" width="13" height="13" viewBox="0 0 13 13" fill="none">
                <path d="M2 2l9 9M11 2l-9 9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
              <svg v-if="!isListed(m.id)" width="13" height="13" viewBox="0 0 13 13" fill="none">
                <path d="M6.5 1v11M1 6.5h11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
          </div>
        </div>
      </section>

    </div>
  </div>

  <MovieModal
    v-if="modalMovie"
    :movie="modalMovie"
    :all-users="allUsers"
    @close="modalMovie = null"
    @saved="modalMovie = null"
  />
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getPopularMovies, getUpcomingMovies, getGenres } from '../lib/tmdb'
import { supabase } from '../lib/supabase'
import { useMoviesStore } from '../stores/movies'
import MovieCarousel from './MovieCarousel.vue'
import MovieModal from './MovieModal.vue'
import { PhStar, PhCompass } from '@phosphor-icons/vue'

const props = defineProps({ allUsers: Array })
const store = useMoviesStore()

const recentMovies   = ref([])
const recentReviews  = ref([])
const upcomingMovies = ref([])
const genreMap       = ref({})

const loadingRecent   = ref(true)
const loadingReviews  = ref(true)
const loadingUpcoming = ref(true)

const modalMovie = ref(null)

onMounted(async () => {
  await Promise.all([store.fetchWatched(), store.fetchWatchlist()])
  await Promise.all([fetchRecent(), fetchReviews(), fetchUpcoming()])
})

async function fetchRecent() {
  loadingRecent.value = true
  const [p1, p2, p3] = await Promise.all([
    getPopularMovies(1), getPopularMovies(2), getPopularMovies(3),
  ])
  recentMovies.value = [...p1.results, ...p2.results, ...p3.results]
  loadingRecent.value = false
}

async function fetchReviews() {
  loadingReviews.value = true
  const { data } = await supabase
    .from('reviews').select('*, movies(*)')
    .order('watched_at', { ascending: false }).limit(5)
  recentReviews.value = data || []
  loadingReviews.value = false
}

async function fetchUpcoming() {
  loadingUpcoming.value = true
  const [movies, genres] = await Promise.all([getUpcomingMovies(), getGenres()])
  genres.forEach(g => { genreMap.value[g.id] = g.name })
  upcomingMovies.value = movies.slice(0, 7)
  loadingUpcoming.value = false
}

function userName(userId) {
  const u = (props.allUsers || []).find(u => u.id === userId)
  if (!u) return 'Usuário'
  if (u.first_name) return u.first_name
  return u.email?.split('@')[0] || 'Usuário'
}

function formatDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

function releaseDay(iso) {
  if (!iso) return '—'
  return new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit' })
}

function releaseMonth(iso) {
  if (!iso) return ''
  return new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '').toUpperCase()
}

function formatGenres(ids = []) {
  return ids.slice(0, 2).map(id => genreMap.value[id]).filter(Boolean).join(' · ') || '—'
}

function buildPayload(m) {
  return {
    tmdb_id: m.id,
    title: m.title,
    poster_url: m.poster_path ? `https://image.tmdb.org/t/p/w500${m.poster_path}` : null,
    year: m.release_date ? parseInt(m.release_date.slice(0, 4)) : null,
  }
}

function isListed(tmdbId) {
  return store.watchlist.some(m => m.tmdb_id === tmdbId)
}

async function toggleList(m) {
  try {
    const item = store.watchlist.find(w => w.tmdb_id === m.id)
    if (item) await store.removeFromWatchlist(item.id)
    else await store.addToWatchlist(buildPayload(m))
  } catch (e) {}
}

function openCarouselMovie(m) {
  modalMovie.value = buildPayload(m)
}

function openReviewMovie(r) {
  if (!r.movies) return
  modalMovie.value = { ...r.movies, reviews: [] }
}

function openUpcomingMovie(m) {
  modalMovie.value = buildPayload(m)
}

async function toggleWatched(m) {
  try {
    if (store.watched.some(w => w.tmdb_id === m.id)) {
      await store.removeWatched(m.id)
    } else {
      const dbId = await store.markMovieAsWatched(buildPayload(m))
      modalMovie.value = {
        id: dbId, tmdb_id: m.id, title: m.title,
        poster_url: m.poster_path ? `https://image.tmdb.org/t/p/w500${m.poster_path}` : null,
        year: m.release_date ? parseInt(m.release_date.slice(0, 4)) : null,
        reviews: [],
      }
    }
  } catch (e) {}
}
</script>

<style scoped>
.explore-wrap {
  padding-bottom: 2.5rem;
  overflow-y: auto;
  flex: 1;
  min-height: 0;
}

.ex-main-title {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.ex-main-title h2 {
  font-size: 3rem;
  color: var(--black);
  line-height: 1;
}

.ex-section { padding: 0 1.75rem 1.75rem; }
.ex-section-top { padding-top: 1.5rem; }

.ex-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--muted);
  margin-bottom: 1rem;
  padding-bottom: 0.6rem;
  border-bottom: 1.5px solid var(--beige-border);
}
.ex-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 2px;
  flex-shrink: 0;
}

.ex-loading, .ex-empty {
  color: var(--muted);
  font-size: 0.85rem;
  padding: 0.5rem 0 1rem;
}

.ex-no-img {
  background: var(--beige);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
}

/* ── Grid inferior ── */
.ex-bottom-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
}

/* ── Avaliações ── */
.ex-reviews {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.ex-review-card {
  display: flex;
  gap: 0.85rem;
  padding: 0.75rem;
  border-radius: 10px;
  background: #fff;
  border: 1.5px solid var(--beige-border);
  transition: border-color 0.15s;
}
.ex-review-card:hover { border-color: var(--beige-border); box-shadow: 0 2px 12px rgba(0,0,0,0.06); }

.ex-rev-poster {
  width: 48px;
  height: 72px;
  object-fit: cover;
  border-radius: 6px;
  flex-shrink: 0;
  border: 1.5px solid var(--beige-border);
}

.ex-rev-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.2rem; }

.ex-rev-title {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1.05rem;
  letter-spacing: 0.02em;
  color: var(--black);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ex-rev-stars { display: flex; gap: 0.15rem; align-items: center; }
.ex-star { color: var(--beige-border); display: inline-flex; }
.ex-star.on { color: var(--star); }

.ex-rev-comment {
  font-size: 0.73rem;
  color: var(--muted);
  font-style: italic;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
}

.ex-rev-meta {
  font-size: 0.68rem;
  color: var(--muted2);
  margin-top: auto;
}
.ex-rev-meta strong { color: var(--muted); font-weight: 700; }

/* ── Em Breve ── */
.ex-upcoming {
  display: flex;
  flex-direction: column;
}

.ex-upcoming-row {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  padding: 0.65rem 0;
  border-bottom: 1px solid var(--beige-border);
}
.ex-upcoming-row:last-child { border-bottom: none; }

.ex-upcoming-date {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 36px;
  flex-shrink: 0;
  background: var(--beige);
  border-radius: 7px;
  padding: 0.3rem 0.25rem;
  border: 1.5px solid var(--beige-border);
}
.ex-up-day {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1.3rem;
  line-height: 1;
  color: var(--black);
}
.ex-up-month {
  font-size: 0.55rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--muted);
  text-transform: uppercase;
  line-height: 1.2;
}

.ex-up-thumb {
  width: 36px;
  height: 54px;
  object-fit: cover;
  border-radius: 5px;
  flex-shrink: 0;
  border: 1.5px solid var(--beige-border);
}

.ex-up-info { flex: 1; min-width: 0; }
.ex-up-title {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 0.95rem;
  letter-spacing: 0.02em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--black);
}
.ex-up-genres {
  font-size: 0.68rem;
  color: var(--muted);
  margin-top: 0.1rem;
  font-weight: 500;
}

.ex-up-add {
  flex-shrink: 0;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 1.5px solid var(--beige-border);
  background: #fff;
  color: var(--muted);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  transition: border-color 0.15s, color 0.15s, background 0.15s;
}
.ex-up-add:hover:not(.added) { border-color: var(--black); background: var(--black); color: #fff; opacity: 1; transform: none; }
.ex-up-add.added { border-color: var(--green); background: var(--green); color: #fff; }
.ex-up-add.added:hover { border-color: var(--orange); background: var(--orange); color: #fff; opacity: 1; transform: none; }

/* Troca check por X no hover */
.ex-up-add.added .icon-x   { display: none; }
.ex-up-add.added .icon-check { display: block; }
.ex-up-add.added:hover .icon-check { display: none; }
.ex-up-add.added:hover .icon-x     { display: block; }

@media (max-width: 900px) {
  .ex-bottom-grid { grid-template-columns: 1fr; }
}
@media (max-width: 768px) {
  .ex-section { padding: 0 1rem 1rem; }
  .ex-section-top { padding-top: 1rem; }
  .ex-main-title h2 { font-size: 2.2rem; }
}
</style>
