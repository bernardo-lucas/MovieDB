<template>
  <div class="mg-wrap">
    <div class="section-head">
      <span class="title-icon ic-eye" style="background:var(--blue)"><PhEye :size="17" weight="fill" /></span>
      <h2>Assistidos</h2>
      <span class="pill">{{ filtered.length }} {{ filtered.length === 1 ? 'título' : 'títulos' }}</span>
      <div class="media-filter">
        <button :class="{ active: mediaFilter === 'all' || mediaFilter === 'movie' }" @click="toggleType('movie')" title="Filmes">
          <PhFilmSlate :size="16" weight="fill" />
        </button>
        <button :class="{ active: mediaFilter === 'all' || mediaFilter === 'tv' }" @click="toggleType('tv')" title="Séries">
          <PhTelevision :size="16" weight="fill" />
        </button>
      </div>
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
    <div v-else-if="filtered.length === 0" class="mg-empty">
      <svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="2" y="2" width="20" height="20" rx="2.5"/>
        <path d="M10 8l6 4-6 4V8z"/>
      </svg>
      <p>{{ store.watched.length ? 'Nada com esse filtro' : 'Nenhum filme assistido ainda' }}</p>
    </div>

    <!-- Grade normal -->
    <div v-else-if="viewMode === 'grid'" class="movie-grid">
      <MovieCard
        v-for="(movie, i) in filtered"
        :key="movie.id"
        :movie="movie"
        :all-users="allUsers"
        :index="i"
        @open="emit('open-modal', $event)"
      />
    </div>

    <!-- Tabela -->
    <div v-else class="mg-table" :class="`mode-${familyMode}`">
      <div class="mg-table-row mg-table-header">
        <span class="mg-col-title">Título</span>
        <span class="mg-col-year">Ano</span>
        <span class="mg-col-director">Diretor</span>
        <span class="mg-col-stars mg-col-stars-mine">Minha nota</span>
        <span class="mg-col-text mg-col-text-mine">Minha resenha</span>
        <template v-if="familyMode === 'duo'">
          <span class="mg-col-stars mg-col-stars-other">Nota {{ otherName }}</span>
          <span class="mg-col-text mg-col-text-other">Resenha {{ otherName }}</span>
        </template>
        <span v-else-if="familyMode === 'group'" class="mg-col-who">Assistido por</span>
        <span class="mg-col-who-mobile">Assistido por</span>
      </div>

      <div
        v-for="row in rows"
        :key="row.movie.id"
        class="mg-table-row"
        :class="{ selected: selectedId === row.movie.id }"
        @click="handleTableClick(row.movie)"
      >
        <div class="mg-col-title">
          <span class="mg-row-name">{{ row.movie.title }}</span>
        </div>
        <span class="mg-col-year">{{ row.movie.year || '—' }}</span>
        <span class="mg-col-director">{{ row.movie.director || '—' }}</span>

        <!-- Minha avaliação: estrelas + texto -->
        <div class="mg-col-stars mg-col-stars-mine">
          <div v-if="row.mine" class="mg-stars">
            <PhStar v-for="n in 5" :key="n" :size="12" weight="fill"
              :style="{ color: n <= (row.mine.rating || 0) ? 'var(--star)' : 'var(--beige-border)' }" />
          </div>
          <span v-else class="mg-no-rating">—</span>
        </div>
        <div class="mg-col-text mg-col-text-mine">
          <p v-if="row.mine?.comment" class="mg-review-desc">{{ row.mine.comment }}</p>
          <span v-else class="mg-no-rating">—</span>
        </div>

        <!-- Família com 2 pessoas: estrelas + texto da outra -->
        <template v-if="familyMode === 'duo'">
          <div class="mg-col-stars mg-col-stars-other">
            <div v-if="row.other" class="mg-stars">
              <PhStar v-for="n in 5" :key="n" :size="12" weight="fill"
                :style="{ color: n <= (row.other.rating || 0) ? 'var(--star)' : 'var(--beige-border)' }" />
            </div>
            <span v-else class="mg-no-rating">—</span>
          </div>
          <div class="mg-col-text mg-col-text-other">
            <p v-if="row.other?.comment" class="mg-review-desc">{{ row.other.comment }}</p>
            <span v-else class="mg-no-rating">—</span>
          </div>
        </template>

        <!-- Família com 3+: assistido por com popover ao hover (1s) -->
        <div v-else-if="familyMode === 'group'" class="mg-col-who" @click.stop>
          <template v-if="row.movie.reviews?.length">
            <span
              v-for="(r, idx) in row.movie.reviews"
              :key="r.user_id"
              class="mg-who-chip"
              @mouseenter="startHover(row.movie.id, r.user_id)"
              @mouseleave="cancelHover"
            >
              <span class="mg-who-name">{{ userFirstName(r.user_id) }}</span><span v-if="idx < row.movie.reviews.length - 1" class="mg-who-sep">, </span>
              <div v-if="hoverKey === `${row.movie.id}:${r.user_id}`" class="mg-review-popover" @click.stop>
                <div class="mg-stars">
                  <PhStar v-for="n in 5" :key="n" :size="13" weight="fill"
                    :style="{ color: n <= (r.rating || 0) ? 'var(--star)' : 'var(--beige-border)' }" />
                </div>
                <p v-if="r.comment" class="mg-pop-desc">{{ r.comment }}</p>
                <p v-else class="mg-pop-empty">Sem descrição.</p>
              </div>
            </span>
          </template>
          <span v-else class="mg-no-rating">—</span>
        </div>

        <!-- Mobile: assistido por compacto -->
        <span class="mg-col-who-mobile">
          {{ row.movie.reviews?.length ? row.movie.reviews.map(r => userFirstName(r.user_id)).join(', ') : '—' }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useMoviesStore } from '../stores/movies'
import { useAuthStore } from '../stores/auth'
import MovieCard from './MovieCard.vue'
import { PhEye, PhSquaresFour, PhList, PhStar, PhFilmSlate, PhTelevision } from '@phosphor-icons/vue'

const props = defineProps({ allUsers: Array })
const emit = defineEmits(['open-modal'])
const store = useMoviesStore()
const auth = useAuthStore()
const viewMode = ref('grid')
const selectedId = ref(null)
const isMobile = () => window.innerWidth <= 768

// ── Filtro de mídia (filmes / séries) ──
const mediaFilter = ref('all') // 'all' | 'movie' | 'tv'
function toggleType(t) {
  mediaFilter.value = mediaFilter.value === t ? 'all' : t
}
const filtered = computed(() => {
  if (mediaFilter.value === 'all') return store.watched
  return store.watched.filter(m => (m.media_type || 'movie') === mediaFilter.value)
})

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

function userFirstName(userId) {
  const u = props.allUsers?.find(u => u.id === userId)
  if (!u) return '?'
  return u.first_name || u.email?.split('@')[0] || '?'
}

// ── Família: define o layout da tabela ──
const familyMembers = computed(() => {
  const fid = auth.profile?.family_id
  const all = props.allUsers || []
  if (!fid) return all
  const members = all.filter(u => u.family_id === fid)
  return members.length ? members : all
})
const familyMode = computed(() => {
  const n = familyMembers.value.length
  return n === 2 ? 'duo' : n > 2 ? 'group' : 'solo'
})
const otherMember = computed(() =>
  familyMembers.value.find(u => u.id !== auth.user?.id) || null
)
const otherName = computed(() => {
  const o = otherMember.value
  return o ? (o.first_name || o.email?.split('@')[0] || 'Outro') : 'Outro'
})

function reviewOf(movie, userId) {
  return movie.reviews?.find(r => r.user_id === userId) || null
}
const rows = computed(() => filtered.value.map(movie => ({
  movie,
  mine: reviewOf(movie, auth.user?.id),
  other: otherMember.value ? reviewOf(movie, otherMember.value.id) : null,
})))

// ── Popover de hover (modo group) ──
const hoverKey = ref(null)
let hoverTimer = null
function startHover(movieId, userId) {
  clearTimeout(hoverTimer)
  const key = `${movieId}:${userId}`
  hoverTimer = setTimeout(() => { hoverKey.value = key }, 1000)
}
function cancelHover() {
  clearTimeout(hoverTimer)
  hoverKey.value = null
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
  align-items: center;
  gap: 1.25rem;
  padding: 0.85rem 1.75rem;
  border-bottom: 1px solid var(--beige-border);
  border-radius: 0;
  cursor: pointer;
  transition: background 0.15s;
}
/* Colunas por modo de família (desktop) */
.mg-table.mode-solo  .mg-table-row { grid-template-columns: minmax(0,1.5fr) 56px minmax(0,1.1fr) 92px minmax(0,2fr); }
.mg-table.mode-duo   .mg-table-row { grid-template-columns: minmax(0,1.1fr) 48px minmax(0,0.9fr) 80px minmax(0,1.25fr) 80px minmax(0,1.25fr); }
.mg-table.mode-group .mg-table-row { grid-template-columns: minmax(0,1.3fr) 52px minmax(0,1fr) 88px minmax(0,1.6fr) minmax(0,1.2fr); }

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

.mg-col-title { display: flex; align-items: center; min-width: 0; }
.mg-row-name {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1.1rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--black);
}

.mg-col-year, .mg-col-director {
  font-size: 0.85rem;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mg-table-header .mg-col-year,
.mg-table-header .mg-col-director { color: var(--muted2); }

.mg-col-stars { display: flex; align-items: center; min-width: 0; }
.mg-col-text { display: flex; flex-direction: column; justify-content: center; min-width: 0; }
.mg-stars { display: flex; gap: 2px; }
.mg-review-desc {
  font-size: 0.78rem;
  color: var(--muted);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.mg-no-rating { color: var(--muted2); font-size: 0.85rem; }

/* Assistido por (modo group) */
.mg-col-who { display: flex; align-items: center; flex-wrap: wrap; min-width: 0; }
.mg-who-chip { position: relative; font-size: 0.85rem; color: var(--muted); font-weight: 500; }
.mg-who-name { cursor: help; border-bottom: 1px dotted var(--muted2); }
.mg-who-chip:hover .mg-who-name { color: var(--black); }
.mg-who-sep { color: var(--muted2); }

.mg-review-popover {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 0;
  width: 230px;
  background: var(--beige-card);
  border: 1.5px solid var(--beige-border);
  border-radius: 8px;
  box-shadow: 0 8px 28px rgba(0,0,0,0.14);
  padding: 0.65rem 0.75rem;
  z-index: 100;
  cursor: default;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
.mg-pop-desc { font-size: 0.8rem; color: var(--black2); line-height: 1.5; }
.mg-pop-empty { font-size: 0.8rem; color: var(--muted2); font-style: italic; }

/* Coluna "assistido por" compacta — só mobile */
.mg-col-who-mobile { display: none; }

@media (max-width: 768px) {
  .mg-empty { padding-bottom: 40%; font-size: 0.85rem; }
  .mg-empty svg { width: 48px; height: 48px; }
  .mg-table { padding: 0; }
  /* Layout compacto: Título | minha avaliação | assistido por */
  .mg-table.mode-solo .mg-table-row,
  .mg-table.mode-duo .mg-table-row,
  .mg-table.mode-group .mg-table-row {
    grid-template-columns: 34% 1fr 1fr;
    gap: 0.75rem;
    padding: 0.75rem 1rem;
  }
  .mg-col-year,
  .mg-col-director,
  .mg-col-text,
  .mg-col-stars-other,
  .mg-table .mg-col-who { display: none; }
  .mg-col-who-mobile {
    display: block;
    font-size: 0.78rem;
    color: var(--muted);
    font-weight: 500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
</style>
