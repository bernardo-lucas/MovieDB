<template>
  <div class="mc">

    <!-- Header: label/slot à esquerda, setas à direita -->
    <div class="mc-header">
      <slot name="title">
        <div class="mc-label" v-if="label">
          <span class="mc-label-dot" :style="labelColor ? `background:${labelColor}` : ''"></span>
          {{ label }}
        </div>
        <div v-else class="mc-spacer" />
      </slot>

      <div class="mc-controls">
        <button class="mc-arrow" :disabled="page === 0" @click="page--" aria-label="Anterior">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M9 11.5L4.5 7L9 2.5" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
        <span class="mc-page-label">{{ page + 1 }} / {{ totalPages }}</span>
        <button class="mc-arrow" :disabled="page >= maxPage" @click="page++" aria-label="Próximo">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M5 2.5L9.5 7L5 11.5" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>
    </div>

    <!-- Grid de posters -->
    <div class="mc-track" :style="`--cols:${itemsPerPage}`">
      <div
        v-for="m in visibleMovies"
        :key="m.id ?? m.tmdb_id"
        class="mc-card"
        :class="{ seen: statusMap[m.id ?? m.tmdb_id] === 'watched', listed: statusMap[m.id ?? m.tmdb_id] === 'listed' }"
      >
        <div class="mc-poster">
          <!-- Imagem -->
          <img
            v-if="m.poster_path || m.poster_url"
            :src="m.poster_path
              ? `https://image.tmdb.org/t/p/w185${m.poster_path}`
              : m.poster_url"
            :alt="m.title"
            loading="lazy"
          />
          <div v-else class="mc-no-poster">🎬</div>

          <!-- Nota TMDB -->
          <span v-if="m.vote_average" class="mc-score" :class="scoreClass(m.vote_average)">
            {{ m.vote_average.toFixed(1) }}
          </span>

          <!-- Gradiente + título/ano na base -->
          <div class="mc-info-overlay">
            <p class="mc-title">{{ m.title }}</p>
            <p class="mc-year">{{ m.release_date?.slice(0,4) ?? m.year }}</p>
          </div>

          <!-- Ações no hover -->
          <div class="mc-actions">
            <button
              class="mc-btn mc-btn-info"
              @click.stop="emit('open-info', m)"
            >Mais informações</button>
            <button
              class="mc-btn"
              :class="{ 'mc-btn-active': statusMap[m.id ?? m.tmdb_id] === 'listed' }"
              :disabled="statusMap[m.id ?? m.tmdb_id] === 'watched'"
              @click.stop="emit('toggle-list', m)"
            >{{ statusMap[m.id ?? m.tmdb_id] === 'listed' ? '✓ Desejos' : '+ Desejos' }}</button>
            <button
              class="mc-btn"
              :class="statusMap[m.id ?? m.tmdb_id] === 'watched' ? 'mc-btn-remove' : 'mc-btn-primary'"
              @click.stop="emit('toggle-watched', m)"
            >{{ statusMap[m.id ?? m.tmdb_id] === 'watched' ? '✕ Remover' : 'Já assisti' }}</button>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useMoviesStore } from '../stores/movies'

const props = defineProps({
  movies:     { type: Array,  default: () => [] },
  label:      { type: String, default: '' },
  labelColor: { type: String, default: '' },
})

const emit = defineEmits(['toggle-list', 'toggle-watched', 'open-info'])

const store = useMoviesStore()
const page  = ref(0)

function isMobileWidth() {
  return window.innerWidth <= 768
}
function getItemsPerPage() {
  return window.innerWidth >= 900 ? 8 : 4
}
const isMobile     = ref(isMobileWidth())
const itemsPerPage = ref(getItemsPerPage())

function onResize() {
  isMobile.value = isMobileWidth()
  const next = getItemsPerPage()
  if (next !== itemsPerPage.value) {
    itemsPerPage.value = next
    page.value = 0
  }
}
onMounted(() => window.addEventListener('resize', onResize))
onBeforeUnmount(() => window.removeEventListener('resize', onResize))

const maxPage    = computed(() => Math.max(0, Math.ceil(props.movies.length / itemsPerPage.value) - 1))
const totalPages = computed(() => maxPage.value + 1)

const visibleMovies = computed(() => {
  if (isMobile.value) return props.movies
  const start = page.value * itemsPerPage.value
  return props.movies.slice(start, start + itemsPerPage.value)
})

const statusMap = computed(() => {
  const map = {}
  for (const m of store.watchlist) map[m.tmdb_id] = 'listed'
  for (const m of store.watched)   map[m.tmdb_id] = 'watched'
  return map
})

function scoreClass(s) {
  if (!s) return ''
  if (s >= 7.5) return 'score-green'
  if (s >= 6)   return 'score-yellow'
  return 'score-red'
}
</script>

<style scoped>
.mc { display: flex; flex-direction: column; gap: 0.75rem; }

/* ── Header ── */
.mc-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
}

.mc-label {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--muted);
}
.mc-label-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 2px;
  background: var(--muted);
  flex-shrink: 0;
}
.mc-spacer { flex: 1; }

.mc-controls {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.mc-page-label {
  font-size: 0.68rem;
  font-weight: 600;
  color: var(--muted);
  min-width: 2.5rem;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.mc-arrow {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 1.5px solid var(--beige-border);
  background: #fff;
  color: var(--black);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.mc-arrow:hover:not(:disabled) {
  background: var(--black);
  border-color: var(--black);
  color: #fff;
  opacity: 1;
  transform: none;
}
.mc-arrow:disabled { opacity: 0.22; cursor: not-allowed; transform: none; }

/* ── Grid ── */
.mc-track {
  display: grid;
  grid-template-columns: repeat(var(--cols, 8), 1fr);
  gap: 10px;
}

/* ── Card ── */
.mc-card { min-width: 0; }

.mc-poster {
  position: relative;
  width: 100%;
  aspect-ratio: 2/3;
  border-radius: 9px;
  overflow: hidden;
  background: var(--beige);
  border: 1.5px solid var(--beige-border);
  cursor: pointer;
  transition: border-color 0.2s, box-shadow 0.2s;
}
.mc-card:hover .mc-poster  { box-shadow: 0 8px 24px rgba(0,0,0,0.16); }
.mc-card.seen   .mc-poster { border-color: var(--green); }
.mc-card.listed .mc-poster { border-color: var(--yellow); }

.mc-poster img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.3s;
}
.mc-card:hover .mc-poster img { transform: scale(1.05); }

.mc-no-poster {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2rem;
}

/* Nota */
.mc-score {
  position: absolute;
  top: 0.4rem;
  right: 0.4rem;
  font-size: 0.65rem;
  font-weight: 800;
  padding: 0.1rem 0.32rem;
  border-radius: 4px;
  background: rgba(255,255,255,0.88);
  font-family: 'DM Sans', sans-serif;
}
.score-green  { color: #16a34a; }
.score-yellow { color: #a16207; }
.score-red    { color: #dc2626; }

/* Gradiente + título/ano — sempre visível na base */
.mc-info-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 1.5rem 0.55rem 0.5rem;
  background: linear-gradient(to top, rgba(10,10,10,0.82) 0%, transparent 100%);
  transition: opacity 0.2s;
}
.mc-card:hover .mc-info-overlay { opacity: 0; }

.mc-title {
  font-size: 0.72rem;
  font-weight: 700;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.2;
}
.mc-year {
  font-size: 0.62rem;
  color: rgba(255,255,255,0.65);
  margin-top: 0.1rem;
  font-weight: 500;
}

/* Ações — aparecem no hover, substituem o overlay de info */
.mc-actions {
  position: absolute;
  inset: 0;
  background: rgba(10,10,10,0.7);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  padding: 0.6rem;
  opacity: 0;
  transition: opacity 0.2s;
  backdrop-filter: blur(3px);
}
.mc-card:hover .mc-actions { opacity: 1; }

.mc-btn {
  width: 100%;
  padding: 0.35rem 0.4rem;
  font-size: 0.65rem;
  font-weight: 700;
  border-radius: 6px;
  background: rgba(255,255,255,0.13);
  color: #fff;
  border: 1.5px solid rgba(255,255,255,0.28);
  font-family: 'DM Sans', sans-serif;
  cursor: pointer;
  transition: background 0.15s;
}
.mc-btn:hover:not(:disabled) { background: rgba(255,255,255,0.25); opacity: 1; transform: none; }
.mc-btn:disabled { opacity: 0.25; cursor: not-allowed; }
.mc-btn-primary { background: #fff; color: var(--black); border-color: #fff; }
.mc-btn-primary:hover:not(:disabled) { background: #eee; }
.mc-btn-active { background: rgba(255,255,255,0.15); color: #fff; }
.mc-btn-active:hover:not(:disabled) { background: rgba(255,255,255,0.08); }
.mc-btn-remove { background: transparent; color: #fff; border-color: rgba(255,255,255,0.5); }
.mc-btn-remove:hover { background: var(--red); border-color: var(--red); }
.mc-btn-info { font-size: 0.6rem; opacity: 0.75; }
.mc-btn-info:hover { opacity: 1; }

@media (max-width: 768px) {
  .mc-controls { display: none; }

  .mc-track {
    display: flex;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    -webkit-overflow-scrolling: touch;
    gap: 10px;
    padding-bottom: 6px;
    /* esconde scrollbar mas mantém funcional */
    scrollbar-width: none;
  }
  .mc-track::-webkit-scrollbar { display: none; }

  .mc-card {
    flex: 0 0 38vw;
    scroll-snap-align: start;
  }
}
</style>
