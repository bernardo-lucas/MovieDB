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
      <div v-for="(movie, i) in store.watchlist" :key="movie.id" class="wl-row" @click="viewMovie(movie)">
        <div class="wl-order-btns" @click.stop>
          <button class="wl-arrow" :disabled="i === 0" @click="move(i, -1)">
            <PhCaretUp :size="13" weight="bold" />
          </button>
          <button class="wl-arrow" :disabled="i === store.watchlist.length - 1" @click="move(i, 1)">
            <PhCaretDown :size="13" weight="bold" />
          </button>
        </div>
        <img v-if="movie.poster_url" :src="movie.poster_url" class="wl-thumb" :alt="movie.title" />
        <div v-else class="wl-no-img">🎬</div>
        <div class="wl-info">
          <div class="wl-title">{{ movie.title }}</div>
          <div class="wl-year">{{ movie.year || '—' }}</div>
        </div>
        <div class="wl-actions" @click.stop>
          <button class="sr-btn sr-btn-watched" @click="markWatched(movie)">Já assisti</button>
          <button class="sr-btn sr-btn-remove" @click="remove(movie)">Remover</button>
        </div>
      </div>
    </div>

    <!-- Tabela compacta -->
    <div v-else class="wl-table">
      <div class="wl-table-row wl-table-header">
        <span class="wl-col-order" style="justify-content:center">Ordem</span>
        <span class="wl-col-title">Título</span>
        <span class="wl-col-actions"></span>
      </div>
      <div v-for="(movie, i) in store.watchlist" :key="movie.id" class="wl-table-row" :class="{ selected: selectedId === movie.id }" @click="handleTableClick(movie)">
        <div class="wl-col-order" @click.stop>
          <div class="wl-order-cell">
            <button class="wl-arrow" :disabled="i === 0" @click="move(i, -1)">
              <PhCaretUp :size="11" weight="bold" />
            </button>
            <span class="wl-order-num">{{ String(i + 1).padStart(2, '0') }}</span>
            <button class="wl-arrow" :disabled="i === store.watchlist.length - 1" @click="move(i, 1)">
              <PhCaretDown :size="11" weight="bold" />
            </button>
          </div>
        </div>
        <div class="wl-col-title">
          <span class="wl-col-name">{{ movie.title }}</span>
        </div>
        <div class="wl-col-actions" @click.stop>
          <button class="wl-icon-btn wl-icon-watched" @click="markWatched(movie)" title="Já assisti">
            <PhEye :size="16" weight="fill" />
          </button>
          <button class="wl-icon-btn wl-icon-remove" @click="remove(movie)" title="Remover">
            <PhTrash :size="16" weight="bold" />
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
    @saved="onSaved(modalMovie)"
  />
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useMoviesStore } from '../stores/movies'
import MovieModal from './MovieModal.vue'
import { PhHeart, PhRows, PhList, PhCaretUp, PhCaretDown, PhEye, PhTrash } from '@phosphor-icons/vue'

const props = defineProps({ allUsers: Array })
const store = useMoviesStore()
const modalMovie = ref(null)
const viewMode = ref('list')
const selectedId = ref(null)
const isMobile = () => window.innerWidth <= 768

function handleTableClick(movie) {
  if (isMobile()) {
    if (selectedId.value === movie.id) {
      viewMovie(movie)
      selectedId.value = null
    } else {
      selectedId.value = movie.id
    }
  } else {
    viewMovie(movie)
  }
}

onMounted(() => store.fetchWatchlist())

function move(i, dir) {
  const list = [...store.watchlist]
  const j = i + dir
  if (j < 0 || j >= list.length) return
  ;[list[i], list[j]] = [list[j], list[i]]
  store.reorderWatchlist(list)
}

async function remove(movie) {
  await store.removeFromWatchlist(movie.id)
}

function viewMovie(movie) {
  modalMovie.value = { ...movie, reviews: movie.reviews || [] }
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

/* ── Setas de ordem ── */
.wl-order-btns {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex-shrink: 0;
}
.wl-arrow {
  all: unset;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 5px;
  color: var(--muted2);
  cursor: pointer;
  transition: background 0.12s, color 0.12s;
}
.wl-arrow:hover:not(:disabled) { background: var(--beige-border); color: var(--black); }
.wl-arrow:disabled { opacity: 0.25; cursor: default; }

/* ── Tabela compacta ── */
.wl-table {
  padding: 0;
  display: flex;
  flex-direction: column;
}
.wl-table-row {
  display: grid;
  grid-template-columns: 90px 1fr 72px;
  align-items: center;
  gap: 1rem;
  padding: 0.85rem 1.75rem;
  border-bottom: 1px solid var(--beige-border);
  transition: background 0.15s;
}
.wl-table-row:hover { background: var(--beige); }
.wl-table-row.selected { background: var(--beige); border-left: 3px solid var(--yellow); }
.wl-table-header {
  cursor: default;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  border-bottom: 2px solid var(--beige-border);
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted2);
}
.wl-table-header:hover { background: transparent; }

.wl-col-title {
  display: flex;
  align-items: center;
  min-width: 0;
}
.wl-col-name {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1.1rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--black);
}

.wl-col-order { display: flex; align-items: center; justify-content: center; }
.wl-order-cell {
  display: flex;
  align-items: center;
  gap: 4px;
  justify-content: center;
}
.wl-order-num {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1.3rem;
  color: var(--muted2);
  line-height: 1;
  min-width: 24px;
  text-align: center;
}

.wl-col-actions {
  display: flex;
  gap: 0.35rem;
  justify-content: flex-end;
  align-items: center;
}

.wl-icon-btn {
  all: unset;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.12s, color 0.12s;
}
.wl-icon-watched { color: var(--blue); }
.wl-icon-watched:hover { background: rgba(16, 94, 211, 0.1); }
.wl-icon-remove { color: var(--muted2); }
.wl-icon-remove:hover { background: rgba(224, 26, 43, 0.1); color: var(--red); }

@media (max-width: 768px) {
  .wl-empty { padding-bottom: 40%; font-size: 0.85rem; }
  .wl-empty svg { width: 48px; height: 48px; }
  .wl-table { padding: 0; }
  .wl-table-row { grid-template-columns: 80px 1fr 64px; gap: 0.75rem; padding: 0.75rem 1rem; }
}
</style>
