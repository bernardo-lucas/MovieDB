<template>
  <div class="wl-wrap">
    <div class="section-head">
      <span class="title-icon" style="background:var(--yellow)"><PhHeart :size="17" weight="fill" /></span>
      <h2>Desejos</h2>
      <span class="pill">{{ store.watchlist.length }} filmes</span>
    </div>

    <div v-if="store.watchlist.length === 0" class="wl-empty">
      <svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
      </svg>
      <p>Sua lista de desejos está vazia</p>
    </div>

    <div v-else class="wl-list">
      <div
        v-for="(movie, i) in store.watchlist"
        :key="movie.id"
        class="wl-row"
      >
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
import { PhHeart } from '@phosphor-icons/vue'

const props = defineProps({ allUsers: Array })
const store = useMoviesStore()
const modalMovie = ref(null)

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

@media (max-width: 768px) {
  .wl-empty { padding-bottom: 20%; font-size: 0.85rem; }
  .wl-empty svg { width: 48px; height: 48px; }
}
</style>
