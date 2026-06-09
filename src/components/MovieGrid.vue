<template>
  <div class="mg-wrap">
    <div class="section-head">
      <span class="title-icon" style="background:var(--blue)"><PhEye :size="17" weight="fill" /></span>
      <h2>Assistidos</h2>
      <span class="pill">{{ store.watched.length }} filmes</span>
      <div class="view-toggle">
        <button :class="{ active: viewMode === 'grid' }" @click="viewMode = 'grid'" title="Grade">
          <PhSquaresFour :size="16" weight="fill" />
        </button>
        <button :class="{ active: viewMode === 'table' }" @click="viewMode = 'table'" title="Tabela">
          <PhList :size="16" weight="bold" />
        </button>
      </div>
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

    <!-- Grade normal -->
    <div v-else-if="viewMode === 'grid'" class="movie-grid">
      <MovieCard
        v-for="(movie, i) in store.watched"
        :key="movie.id"
        :movie="movie"
        :all-users="allUsers"
        :index="i"
        @open="emit('open-modal', $event)"
      />
    </div>

    <!-- Tabela -->
    <div v-else class="mg-table">
      <div class="mg-table-row mg-table-header">
        <span class="mg-col-title">Título</span>
        <span class="mg-col-rating">Avaliação</span>
        <span class="mg-col-who">Assistido por</span>
      </div>
      <div
        v-for="movie in store.watched"
        :key="movie.id"
        class="mg-table-row"
        :class="{ selected: selectedId === movie.id }"
        @click="handleTableClick(movie)"
      >
        <div class="mg-col-title">
          <span class="mg-row-name">{{ movie.title }}</span>
        </div>
        <span class="mg-col-rating">
          <template v-if="myRating(movie)">
            <PhStar v-for="n in 5" :key="n" :size="12" weight="fill"
              :style="{ color: n <= myRating(movie) ? 'var(--star)' : 'var(--beige-border)' }" />
          </template>
          <span v-else class="mg-no-rating">—</span>
        </span>
        <div class="mg-col-who">
          <span v-if="movie.reviews?.length" class="mg-who-names">
            {{ movie.reviews.map(r => userFirstName(r.user_id)).join(', ') }}
          </span>
          <span v-else class="mg-no-rating">—</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useMoviesStore } from '../stores/movies'
import { useAuthStore } from '../stores/auth'
import MovieCard from './MovieCard.vue'
import { PhEye, PhSquaresFour, PhList, PhStar } from '@phosphor-icons/vue'

const props = defineProps({ allUsers: Array })
const emit = defineEmits(['open-modal'])
const store = useMoviesStore()
const auth = useAuthStore()
const viewMode = ref('grid')
const selectedId = ref(null)
const isMobile = () => window.innerWidth <= 768

function handleTableClick(movie) {
  if (isMobile()) {
    if (selectedId.value === movie.id) {
      emit('open-modal', movie)
      selectedId.value = null
    } else {
      selectedId.value = movie.id
    }
  } else {
    emit('open-modal', movie)
  }
}

onMounted(() => store.fetchWatched())

function myRating(movie) {
  const review = movie.reviews?.find(r => r.user_id === auth.user?.id)
  return review?.rating || 0
}

function userFirstName(userId) {
  const u = props.allUsers?.find(u => u.id === userId)
  if (!u) return '?'
  return u.first_name || u.email?.split('@')[0] || '?'
}
</script>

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

/* ── Tabela ── */
.mg-table {
  padding: 0;
  display: flex;
  flex-direction: column;
}
.mg-table-row {
  display: grid;
  grid-template-columns: 28% 1fr 1fr;
  align-items: center;
  gap: 1.25rem;
  padding: 0.85rem 1.75rem;
  border-bottom: 1px solid var(--beige-border);
  border-radius: 0;
  cursor: pointer;
  transition: background 0.15s;
}
.mg-table-row:hover { background: var(--beige); }
.mg-table-row.selected { background: var(--beige); border-left: 3px solid var(--blue); }
.mg-table-header {
  cursor: default;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  border-bottom: 2px solid var(--beige-border);
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted2);
  border-radius: 0;
}
.mg-table-header:hover { background: transparent; }

.mg-col-title {
  display: flex;
  align-items: center;
  min-width: 0;
}
.mg-row-name {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1.1rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--black);
}
.mg-col-rating {
  display: flex;
  align-items: center;
  gap: 3px;
}
.mg-no-rating { color: var(--muted2); font-size: 0.85rem; }

.mg-col-who {
  display: flex;
  align-items: center;
  min-width: 0;
}

.mg-who-names {
  font-size: 0.85rem;
  color: var(--muted);
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

@media (max-width: 768px) {
  .mg-empty { padding-bottom: 40%; font-size: 0.85rem; }
  .mg-empty svg { width: 48px; height: 48px; }
  .mg-table { padding: 0; }
  .mg-table-row { grid-template-columns: 30% 1fr 1fr; gap: 0.75rem; padding: 0.75rem 1rem; }
  .mg-who-names { font-size: 0.78rem; }
}
</style>
