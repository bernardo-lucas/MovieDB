<template>
  <div class="sv-wrap">
    <!-- Header da view -->
    <div class="section-head">
      <span class="title-icon ic-search" style="background:var(--green)"><PhMagnifyingGlass :size="17" weight="fill" /></span>
      <h2>Buscar</h2>
      <span class="pill" v-if="results.length">{{ results.length }} resultados</span>
    </div>

    <!-- Input -->
    <div class="sv-input-wrap">
      <input
        ref="inputRef"
        v-model="query"
        type="text"
        placeholder="Pesquisar por título de filme…"
        @input="onInput"
      />
    </div>

    <!-- Estados -->
    <div v-if="actionError" class="error-banner" style="margin: 0 1.75rem 0.75rem;">{{ actionError }}</div>
    <div v-if="searching" class="feedback-msg">Buscando…</div>
    <div v-else-if="results.length === 0 && query.trim()" class="feedback-msg">
      Nenhum resultado para "{{ query }}"
    </div>
    <div v-else-if="!query.trim()" class="sv-empty">
      <svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="10.5" cy="10.5" r="7.5"/>
        <path d="M16.5 16.5 L22 22"/>
      </svg>
      <p>Busque por um filme para começar</p>
    </div>

    <!-- Resultados -->
    <div class="sv-results">
      <div
        v-for="r in results"
        :key="keyOf(r)"
        class="search-result-row"
      >
        <img
          v-if="r.poster_path"
          :src="`https://image.tmdb.org/t/p/w92${r.poster_path}`"
          :alt="r.title || r.name"
        />
        <div v-else class="no-img">🎬</div>

        <div class="r-info">
          <div class="r-title">{{ r.title || r.name }}</div>
          <div class="r-year">
            {{ (r.release_date || r.first_air_date)?.slice(0, 4) || '—' }}
            · {{ r.media_type === 'tv' ? 'Série' : 'Filme' }}
          </div>
        </div>

        <div class="r-actions">
          <button
            class="sr-btn sr-btn-wish"
            :class="{ 'sr-btn-done': statusMap[keyOf(r)] === 'watchlist', 'sr-btn-disabled': statusMap[keyOf(r)] === 'watched' }"
            :disabled="statusMap[keyOf(r)] === 'watched'"
            @click="toggleWatchlist(r)"
          >
            {{ statusMap[keyOf(r)] === 'watchlist' ? '✓ Desejos' : statusMap[keyOf(r)] === 'watched' ? '✓ Visto' : '+ Desejos' }}
          </button>
          <button
            class="sr-btn sr-btn-watched"
            :class="{ 'sr-btn-done': statusMap[keyOf(r)] === 'watched' }"
            @click="toggleWatched(r)"
          >
            {{ statusMap[keyOf(r)] === 'watched' ? '✓ Assistido' : 'Mais informações' }}
          </button>
        </div>
      </div>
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
import { ref, computed, onMounted } from 'vue'
import { searchMulti, normalizeTmdbResult } from '../lib/tmdb'
import { useMoviesStore } from '../stores/movies'
import MovieModal from './MovieModal.vue'
import { PhMagnifyingGlass } from '@phosphor-icons/vue'

const props = defineProps({ allUsers: Array })

const store = useMoviesStore()
const query = ref('')
const results = ref([])
const searching = ref(false)
const inputRef = ref(null)
const modalMovie = ref(null)
const actionError = ref('')
let timer = null

onMounted(() => {
  inputRef.value?.focus()
})

// Chave composta tmdb_id+media_type (um filme e uma série podem ter o mesmo id)
const keyOf = r => `${r.id ?? r.tmdb_id}:${r.media_type ?? 'movie'}`

const statusMap = computed(() => {
  const map = {}
  for (const m of store.watchlist) map[`${m.tmdb_id}:${m.media_type}`] = 'watchlist'
  for (const m of store.watched)   map[`${m.tmdb_id}:${m.media_type}`] = 'watched'
  return map
})

function onInput() {
  clearTimeout(timer)
  if (!query.value.trim()) { results.value = []; return }
  timer = setTimeout(async () => {
    searching.value = true
    results.value = await searchMulti(query.value)
    searching.value = false
  }, 400)
}

async function toggleWatchlist(r) {
  actionError.value = ''
  try {
    if (statusMap.value[keyOf(r)] === 'watchlist') {
      const item = store.watchlist.find(m => m.tmdb_id === r.id && m.media_type === r.media_type)
      if (item) await store.removeFromWatchlist(item.id)
    } else {
      await store.addToWatchlist(normalizeTmdbResult(r))
    }
  } catch (e) {
    actionError.value = `Erro: ${e.message}`
  }
}

async function toggleWatched(r) {
  actionError.value = ''
  try {
    if (statusMap.value[keyOf(r)] === 'watched') {
      await store.removeWatched(r.id, r.media_type)
    } else {
      const payload = normalizeTmdbResult(r)
      const movieId = await store.markMovieAsWatched(payload)
      modalMovie.value = { ...payload, id: movieId, reviews: [] }
    }
  } catch (e) {
    actionError.value = `Erro: ${e.message}`
  }
}
</script>

<style scoped>
.sv-wrap {
  padding-bottom: 2rem;
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow-y: auto;
}

.sv-hint {
  font-size: 0.72rem;
  color: var(--muted);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.sv-input-wrap {
  padding: 0 1.75rem 1.25rem;
}
.sv-input-wrap input {
  font-size: 1rem;
  padding: 0.75rem 1rem;
  border-radius: 10px;
}

.sv-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  padding-bottom: 10%;
  color: var(--muted);
  font-size: 0.95rem;
}
.sv-empty svg { opacity: 0.3; }

@media (max-width: 768px) {
  .sv-empty { padding-bottom: 40%; font-size: 0.85rem; }
  .sv-empty svg { width: 48px; height: 48px; }
}

.sv-results {
  padding: 0;
}

.search-result-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.85rem 1.75rem;
  border-top: 1.5px solid var(--beige-border);
  transition: background 0.15s;
  cursor: default;
}
.search-result-row:hover { background: var(--beige); }
.sv-results .search-result-row:first-child { border-top: none; }

.search-result-row img,
.search-result-row .no-img {
  width: 40px;
  height: 60px;
  border-radius: 6px;
  object-fit: cover;
  flex-shrink: 0;
}
.search-result-row .no-img {
  background: var(--beige);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.3rem;
}

.search-result-row .r-info {
  flex: 1;
  min-width: 0;
}
.search-result-row .r-title {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1.05rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.search-result-row .r-year {
  font-size: 0.72rem;
  color: var(--muted);
  font-weight: 600;
  margin-top: 0.15rem;
}

.r-actions {
  display: flex;
  gap: 0.5rem;
  flex-shrink: 0;
  align-items: center;
}

@media (max-width: 768px) {
  .sv-input-wrap { padding: 0 1rem 1rem; }
  .search-result-row { padding: 0.65rem 1rem; }
}
@media (max-width: 480px) {
  .r-actions { flex-direction: column; gap: 0.3rem; }
}
</style>
