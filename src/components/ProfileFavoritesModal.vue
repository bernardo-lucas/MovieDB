<template>
  <Teleport to="body">
    <div class="overlay-backdrop" @click.self="emit('close')">
      <div class="overlay-panel pf-modal">
        <button class="overlay-close" @click="emit('close')">✕</button>

        <div class="pf-header">
          <span class="title-sq" :style="`background:${mediaType === 'tv' ? 'var(--blue)' : 'var(--red)'}`"></span>
          <h2>{{ mediaType === 'tv' ? 'Top 5 Séries' : 'Top 5 Filmes' }}</h2>
        </div>

        <!-- Slots atuais -->
        <div class="pf-slots">
          <div v-for="(item, i) in items" :key="item.id" class="pf-slot">
            <span class="pf-slot-num">{{ i + 1 }}</span>
            <img v-if="item.poster_url" :src="item.poster_url" :alt="item.title" class="pf-slot-thumb" />
            <div v-else class="pf-slot-thumb pf-slot-noimg">🎬</div>
            <div class="pf-slot-info">
              <span class="pf-slot-title">{{ item.title }}</span>
              <span class="pf-slot-year">{{ item.year || '—' }}</span>
            </div>
            <div class="pf-slot-actions">
              <button class="pf-arrow" :disabled="i === 0" @click="moveUp(i)" title="Subir">
                <PhCaretUp :size="13" weight="bold" />
              </button>
              <button class="pf-arrow" :disabled="i === items.length - 1" @click="moveDown(i)" title="Descer">
                <PhCaretDown :size="13" weight="bold" />
              </button>
              <button class="pf-remove" @click="remove(i)" title="Remover">
                <PhX :size="13" weight="bold" />
              </button>
            </div>
          </div>
          <p v-if="!items.length" class="pf-empty">Busque abaixo para escolher seus favoritos.</p>
        </div>

        <!-- Busca -->
        <div v-if="items.length < 5" class="pf-search">
          <input
            ref="inputRef"
            v-model="query"
            type="text"
            :placeholder="mediaType === 'tv' ? 'Buscar série…' : 'Buscar filme…'"
            @input="onInput"
          />
          <div v-if="searching" class="pf-hint">Buscando…</div>
          <div v-else-if="results.length" class="pf-results">
            <button
              v-for="r in results"
              :key="`${r.id}:${r.media_type}`"
              class="pf-result"
              :disabled="adding || isPicked(r)"
              @click="addResult(r)"
            >
              <img v-if="posterOf(r)" :src="posterOf(r)" :alt="titleOf(r)" class="pf-result-thumb" />
              <div v-else class="pf-result-thumb pf-slot-noimg">🎬</div>
              <div class="pf-result-info">
                <span class="pf-slot-title">{{ titleOf(r) }}</span>
                <span class="pf-slot-year">{{ yearOf(r) }}</span>
              </div>
              <span v-if="isPicked(r)" class="pf-picked">✓</span>
            </button>
          </div>
        </div>

        <div v-if="err" class="login-err">{{ err }}</div>

        <button class="btn btn-black pf-save" :disabled="saving" @click="save">
          {{ saving ? 'Salvando…' : 'Salvar' }}
        </button>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { searchMulti, normalizeTmdbResult } from '../lib/tmdb'
import { useMoviesStore } from '../stores/movies'
import { useProfileStore } from '../stores/profile'
import { PhCaretUp, PhCaretDown, PhX } from '@phosphor-icons/vue'

const props = defineProps({
  mediaType: { type: String, required: true }, // 'movie' | 'tv'
  userId:    { type: String, required: true },
  current:   { type: Array, default: () => [] }, // favoritos atuais (ordenados)
})
const emit = defineEmits(['close', 'changed'])

const moviesStore  = useMoviesStore()
const profileStore = useProfileStore()

const items     = ref(props.current.map(m => ({ id: m.id, title: m.title, poster_url: m.poster_url, year: m.year })))
const query     = ref('')
const results   = ref([])
const searching = ref(false)
const adding    = ref(false)
const saving    = ref(false)
const err       = ref('')
const inputRef  = ref(null)
let timer = null

onMounted(() => inputRef.value?.focus())

const titleOf  = r => r.title || r.name || ''
const yearOf   = r => { const d = r.release_date || r.first_air_date || ''; return d ? d.slice(0, 4) : '—' }
const posterOf = r => r.poster_path ? `https://image.tmdb.org/t/p/w185${r.poster_path}` : null
// rastreia tmdb ids já adicionados nesta sessão para marcar ✓
const pickedTmdb = ref(new Set())
const isPicked = r => pickedTmdb.value.has(r.id)

function onInput() {
  clearTimeout(timer)
  if (!query.value.trim()) { results.value = []; return }
  timer = setTimeout(async () => {
    searching.value = true
    const all = await searchMulti(query.value)
    results.value = all.filter(r => (r.media_type || 'movie') === props.mediaType).slice(0, 8)
    searching.value = false
  }, 400)
}

async function addResult(r) {
  if (items.value.length >= 5 || adding.value) return
  adding.value = true
  err.value = ''
  try {
    const norm = normalizeTmdbResult(r)
    const id = await moviesStore.ensureMovie(norm)
    if (!items.value.some(it => it.id === id)) {
      items.value.push({ id, title: norm.title, poster_url: norm.poster_url, year: norm.year })
      pickedTmdb.value.add(r.id)
    }
  } catch (e) {
    err.value = e.message
  } finally {
    adding.value = false
  }
}

function remove(i) { items.value.splice(i, 1) }
function moveUp(i) { if (i > 0) [items.value[i - 1], items.value[i]] = [items.value[i], items.value[i - 1]] }
function moveDown(i) { if (i < items.value.length - 1) [items.value[i + 1], items.value[i]] = [items.value[i], items.value[i + 1]] }

async function save() {
  saving.value = true
  err.value = ''
  try {
    await profileStore.saveFavorites(props.userId, props.mediaType, items.value.map(it => it.id))
    emit('changed')
    emit('close')
  } catch (e) {
    err.value = e.message
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.pf-modal { max-width: 460px; padding: 1.75rem; max-height: 88vh; overflow-y: auto; }
.pf-header {
  display: flex; align-items: center; gap: 0.6rem;
  margin-bottom: 1.25rem; padding-right: 2.5rem;
}
.pf-header h2 { font-size: 1.5rem; margin: 0; }

.pf-slots { display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 1rem; }
.pf-slot {
  display: flex; align-items: center; gap: 0.6rem;
  background: var(--beige); border: 1.5px solid var(--beige-border);
  border-radius: 10px; padding: 0.45rem 0.6rem;
}
.pf-slot-num {
  font-family: 'Bebas Neue', sans-serif; font-size: 1.2rem;
  color: var(--muted2); width: 16px; text-align: center; flex-shrink: 0;
}
.pf-slot-thumb { width: 34px; height: 51px; border-radius: 5px; object-fit: cover; flex-shrink: 0; }
.pf-slot-noimg { display: flex; align-items: center; justify-content: center; background: var(--beige-border); font-size: 1rem; }
.pf-slot-info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.pf-slot-title { font-size: 0.85rem; font-weight: 600; color: var(--black); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pf-slot-year { font-size: 0.72rem; color: var(--muted); }
.pf-slot-actions { display: flex; align-items: center; gap: 2px; flex-shrink: 0; }

.pf-arrow, .pf-remove {
  all: unset; display: flex; align-items: center; justify-content: center;
  width: 24px; height: 24px; border-radius: 5px; color: var(--muted2); cursor: pointer;
  transition: background 0.12s, color 0.12s;
}
.pf-arrow:hover:not(:disabled) { background: var(--beige-border); color: var(--black); }
.pf-arrow:disabled { opacity: 0.25; cursor: default; }
.pf-remove:hover { background: rgba(224,26,43,0.1); color: var(--red); }

.pf-empty { font-size: 0.8rem; color: var(--muted2); padding: 0.5rem 0.2rem; }

.pf-search input { margin-bottom: 0.5rem; }
.pf-hint { font-size: 0.78rem; color: var(--muted); padding: 0.3rem 0.2rem; }
.pf-results { display: flex; flex-direction: column; gap: 0.25rem; max-height: 240px; overflow-y: auto; }
.pf-result {
  all: unset; box-sizing: border-box; display: flex; align-items: center; gap: 0.6rem;
  padding: 0.35rem 0.5rem; border-radius: 8px; cursor: pointer; width: 100%;
  transition: background 0.12s;
}
.pf-result:hover:not(:disabled) { background: var(--beige); }
.pf-result:disabled { opacity: 0.5; cursor: default; }
.pf-result-thumb { width: 30px; height: 45px; border-radius: 4px; object-fit: cover; flex-shrink: 0; }
.pf-result-info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.pf-picked { color: var(--green); font-weight: 700; flex-shrink: 0; }

.pf-save { width: 100%; padding: 0.75rem; font-size: 0.95rem; border-radius: 10px; margin-top: 1rem; }
</style>
