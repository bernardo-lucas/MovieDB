<template>
  <div class="wl-wrap">
    <div class="section-head">
      <span class="title-icon" style="background:var(--yellow)"><PhHeart :size="17" weight="fill" /></span>
      <h2>Desejos</h2>
      <span class="pill">{{ store.watchlist.length }} filmes</span>
      <div class="view-toggle">
        <button :class="{ active: viewMode === 'list' }" @click="viewMode = 'list'" title="Lista">
          <PhRows :size="16" weight="fill" />
        </button>
        <button :class="{ active: viewMode === 'table' }" @click="viewMode = 'table'" title="Tabela">
          <PhList :size="16" weight="bold" />
        </button>
      </div>
    </div>

    <div v-if="store.watchlist.length === 0" class="wl-empty">
      <svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
      </svg>
      <p>Sua lista de desejos está vazia</p>
    </div>

    <!-- Lista normal (com thumb) -->
    <div v-else-if="viewMode === 'list'" class="wl-list">
      <div v-for="(movie, i) in store.watchlist" :key="movie.id" class="wl-row">
        <span class="wl-num">{{ String(i + 1).padStart(2, '0') }}</span>
        <img v-if="movie.poster_url" :src="movie.poster_url" class="wl-thumb" :alt="movie.title" />
        <div v-else class="wl-no-img">🎬</div>
        <div class="wl-info">
          <div class="wl-title">{{ movie.title }}</div>
          <div class="wl-year">{{ movie.year || '—' }}</div>
        </div>
        <div class="wl-actions">
          <button class="sr-btn sr-btn-watched" @click="markWatched(movie)">Já assisti</button>
          <button class="sr-btn sr-btn-remove" @click="remove(movie)">Remover</button>
        </div>
      </div>
    </div>

    <!-- Tabela compacta -->
    <div v-else class="wl-table">
      <div class="wl-table-row wl-table-header">
        <span class="wl-col-num">#</span>
        <span class="wl-col-title">Título</span>
        <span class="wl-col-year">Ano</span>
        <span class="wl-col-actions"></span>
      </div>
      <div v-for="(movie, i) in store.watchlist" :key="movie.id" class="wl-table-row">
        <span class="wl-col-num">{{ String(i + 1).padStart(2, '0') }}</span>
        <span class="wl-col-title wl-col-name">{{ movie.title }}</span>
        <span class="wl-col-year">{{ movie.year || '—' }}</span>
        <div class="wl-col-actions">
          <button class="sr-btn sr-btn-watched" @click="markWatched(movie)">Já assisti</button>
          <button class="sr-btn sr-btn-remove" @click="remove(movie)">Remover</button>
        </div>
      </div>
    </div>
  </div>

  <MovieModal
    v-if="modalMovie"
    :movie="modalMovie"
    :all-users="allUsers"
    @close="modalMovie = null"
    @saved="onSaved(modalMovie)"
  />
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useMoviesStore } from '../stores/movies'
import MovieModal from './MovieModal.vue'
import { PhHeart, PhRows, PhList } from '@phosphor-icons/vue'

const props = defineProps({ allUsers: Array })
const store = useMoviesStore()
const modalMovie = ref(null)
const viewMode = ref('list')

onMounted(() => store.fetchWatchlist())

async function remove(movie) {
  await store.removeFromWatchlist(movie.id)
}

function markWatched(movie) {
  modalMovie.value = { ...movie, reviews: [] }
}

async function onSaved(movie) {
  modalMovie.value = null
  if (movie?.id) await store.removeFromWatchlist(movie.id)
  await store.fetchWatched()
}
</script>

<style scoped>
.wl-wrap {
  padding-bottom: 2rem;
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow-y: auto;
}

.wl-empty {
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
.wl-empty svg { opacity: 0.3; }

/* ── Tabela compacta ── */
.wl-table {
  padding: 0 1.75rem 1.75rem;
  display: flex;
  flex-direction: column;
}
.wl-table-row {
  display: grid;
  grid-template-columns: 40px 1fr 60px auto;
  align-items: center;
  gap: 0.75rem;
  padding: 0.55rem 0.75rem;
  border-bottom: 1px solid var(--beige-border);
  border-radius: 8px;
  transition: background 0.15s;
}
.wl-table-row:hover { background: var(--beige); }
.wl-table-header {
  cursor: default;
  padding-bottom: 0.4rem;
  border-bottom: 2px solid var(--beige-border);
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted2);
  border-radius: 0;
}
.wl-table-header:hover { background: transparent; }

.wl-col-num {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1.1rem;
  color: var(--beige-border);
  text-align: right;
}
.wl-col-name {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--black);
}
.wl-col-year {
  font-size: 0.75rem;
  color: var(--muted);
  font-weight: 600;
}
.wl-col-actions {
  display: flex;
  gap: 0.4rem;
  justify-content: flex-end;
}

@media (max-width: 768px) {
  .wl-empty { padding-bottom: 40%; font-size: 0.85rem; }
  .wl-empty svg { width: 48px; height: 48px; }
  .wl-table { padding: 0 1rem 1rem; }
  .wl-table-row { grid-template-columns: 32px 1fr 48px auto; gap: 0.4rem; padding: 0.5rem 0.4rem; }
  .wl-col-actions { flex-direction: column; gap: 0.25rem; }
}
</style>
