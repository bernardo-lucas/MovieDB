<template>
  <div class="mg-wrap">
    <div class="section-head">
      <span class="title-icon" style="background:var(--blue)"><PhEye :size="17" weight="fill" /></span>
      <h2>Assistidos</h2>
      <span class="pill">{{ store.watched.length }} filmes</span>
    </div>

    <div v-if="store.loading && store.watched.length === 0" class="mg-empty">
      <svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="2" y="2" width="20" height="20" rx="2.5"/>
        <path d="M10 8l6 4-6 4V8z"/>
      </svg>
      <p>Carregando…</p>
    </div>
    <div v-else-if="!store.loading && store.watched.length === 0" class="mg-empty">
      <svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="2" y="2" width="20" height="20" rx="2.5"/>
        <path d="M10 8l6 4-6 4V8z"/>
      </svg>
      <p>Nenhum filme assistido ainda</p>
    </div>
    <div v-if="store.watched.length > 0" class="movie-grid">
      <MovieCard
        v-for="(movie, i) in store.watched"
        :key="movie.id"
        :movie="movie"
        :all-users="allUsers"
        :index="i"
        @open="emit('open-modal', $event)"
      />
    </div>
  </div>
</template>

<style scoped>
.mg-wrap {
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow-y: auto;
  padding-bottom: 2rem;
}

.mg-empty {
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
.mg-empty svg { opacity: 0.3; }

@media (max-width: 768px) {
  .mg-empty { padding-bottom: 50%; font-size: 0.85rem; }
  .mg-empty svg { width: 48px; height: 48px; }
}
</style>

<script setup>
import { onMounted } from 'vue'
import { useMoviesStore } from '../stores/movies'
import MovieCard from './MovieCard.vue'
import { PhEye } from '@phosphor-icons/vue'

const props = defineProps({ allUsers: Array })
const emit = defineEmits(['open-modal'])
const store = useMoviesStore()

onMounted(() => store.fetchWatched())
</script>
