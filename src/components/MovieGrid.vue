<template>
  <div>
    <div class="section-head">
      <span class="title-sq" style="background:var(--blue)"></span>
      <h2>Assistidos</h2>
      <span class="pill">{{ store.watched.length }} filmes</span>
    </div>

    <div v-if="store.loading && store.watched.length === 0" class="state-msg">
      Carregando…
    </div>
    <div v-else-if="!store.loading && store.watched.length === 0" class="state-msg">
      <p>Nenhum filme avaliado ainda.</p>
      <p>Clique em <strong>+ Buscar</strong> para adicionar.</p>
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

<script setup>
import { onMounted } from 'vue'
import { useMoviesStore } from '../stores/movies'
import MovieCard from './MovieCard.vue'

const props = defineProps({ allUsers: Array })
const emit = defineEmits(['open-modal'])
const store = useMoviesStore()

onMounted(() => store.fetchWatched())
</script>
