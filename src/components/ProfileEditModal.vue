<template>
  <Teleport to="body">
    <div class="overlay-backdrop" @click.self="emit('close')">
      <div class="overlay-panel pe-modal">
        <button class="overlay-close" @click="emit('close')">✕</button>

        <div class="pe-header">
          <span class="title-sq" style="background:var(--blue)"></span>
          <h2>Editar perfil</h2>
        </div>

        <!-- ── Avatar ── -->
        <div class="pe-block">
          <div class="pe-block-head">
            <span class="pe-label">Avatar <em>(pode ser GIF)</em></span>
            <div class="pe-tabs">
              <button :class="{ active: avatarTab === 'upload' }" @click="avatarTab = 'upload'">Enviar</button>
              <button :class="{ active: avatarTab === 'url' }" @click="avatarTab = 'url'">URL</button>
            </div>
          </div>
          <div class="pe-row">
            <div class="pe-avatar-preview">
              <img v-if="avatarUrl" :src="avatarUrl" alt="avatar" />
              <span v-else>{{ initial }}</span>
            </div>
            <div class="pe-input-area">
              <template v-if="avatarTab === 'upload'">
                <input ref="avatarFile" type="file" accept="image/*,image/gif" hidden @change="onFile($event, 'avatar')" />
                <button class="pe-upload-btn" :disabled="avatarBusy" @click="avatarFile?.click()">
                  {{ avatarBusy ? 'Enviando…' : 'Escolher arquivo' }}
                </button>
                <button v-if="avatarUrl" class="pe-clear" @click="avatarUrl = ''">Remover</button>
              </template>
              <template v-else>
                <input v-model="avatarUrl" type="text" placeholder="https://…/avatar.gif" />
              </template>
            </div>
          </div>
        </div>

        <!-- ── Background ── -->
        <div class="pe-block">
          <div class="pe-block-head">
            <span class="pe-label">Background</span>
            <div class="pe-tabs">
              <button :class="{ active: bgTab === 'tmdb' }" @click="bgTab = 'tmdb'">Filme/Série</button>
              <button :class="{ active: bgTab === 'upload' }" @click="bgTab = 'upload'">Enviar</button>
              <button :class="{ active: bgTab === 'url' }" @click="bgTab = 'url'">URL</button>
            </div>
          </div>
          <div class="pe-bg-preview" :style="backgroundUrl ? `background-image:url(${backgroundUrl})` : ''">
            <span v-if="!backgroundUrl" class="pe-bg-empty">Sem imagem</span>
          </div>

          <!-- Upload -->
          <div v-if="bgTab === 'upload'" class="pe-input-area">
            <input ref="bgFile" type="file" accept="image/*,image/gif" hidden @change="onFile($event, 'background')" />
            <button class="pe-upload-btn" :disabled="bgBusy" @click="bgFile?.click()">
              {{ bgBusy ? 'Enviando…' : 'Escolher arquivo' }}
            </button>
            <button v-if="backgroundUrl" class="pe-clear" @click="backgroundUrl = ''">Remover</button>
          </div>

          <!-- URL -->
          <div v-else-if="bgTab === 'url'" class="pe-input-area">
            <input v-model="backgroundUrl" type="text" placeholder="https://…/background.jpg" />
          </div>

          <!-- Backdrop de filme/série -->
          <div v-else class="pe-tmdb">
            <template v-if="!bgTitle">
              <input v-model="bgQuery" type="text" placeholder="Buscar filme ou série…" @input="onBgSearch" />
              <div v-if="bgSearching" class="pe-hint">Buscando…</div>
              <div v-else-if="bgResults.length" class="pe-tmdb-results">
                <button v-for="r in bgResults" :key="`${r.id}:${r.media_type}`" class="pe-tmdb-result" @click="pickTitle(r)">
                  <img v-if="posterOf(r)" :src="posterOf(r)" :alt="titleOf(r)" />
                  <div v-else class="pe-tmdb-poster-noimg">🎬</div>
                  <span class="pe-tmdb-name">{{ titleOf(r) }} <em>{{ yearOf(r) }}</em></span>
                </button>
              </div>
            </template>
            <template v-else>
              <button class="pe-back" @click="clearTitle">‹ {{ bgTitle.name }}</button>
              <div v-if="backdropsLoading" class="pe-hint">Carregando cenas…</div>
              <div v-else-if="backdrops.length" class="pe-backdrops">
                <button
                  v-for="b in backdrops"
                  :key="b.file_path"
                  class="pe-backdrop"
                  :class="{ active: backgroundUrl.includes(b.file_path) }"
                  @click="pickBackdrop(b)"
                >
                  <img :src="`https://image.tmdb.org/t/p/w300${b.file_path}`" alt="cena" loading="lazy" />
                </button>
              </div>
              <p v-else class="pe-hint">Nenhuma cena disponível para este título.</p>
            </template>
          </div>
        </div>

        <div v-if="err" class="login-err">{{ err }}</div>

        <button class="btn btn-black pe-save" :disabled="saving" @click="save">
          {{ saving ? 'Salvando…' : 'Salvar' }}
        </button>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useAuthStore } from '../stores/auth'
import { uploadProfileMedia } from '../lib/profileMedia'
import { searchMulti, getBackdrops } from '../lib/tmdb'

const emit = defineEmits(['close', 'saved'])
const auth = useAuthStore()

const avatarUrl     = ref(auth.profile?.avatar_url || '')
const backgroundUrl = ref(auth.profile?.background_url || '')
const avatarTab     = ref('upload')
const bgTab         = ref('tmdb')
const avatarFile    = ref(null)
const bgFile        = ref(null)
const avatarBusy    = ref(false)
const bgBusy        = ref(false)
const saving        = ref(false)
const err           = ref('')

// ── Busca de filme/série → backdrops (capa) ──
const bgQuery         = ref('')
const bgResults       = ref([])
const bgSearching     = ref(false)
const bgTitle         = ref(null)   // título escolhido { id, name, media_type }
const backdrops       = ref([])
const backdropsLoading = ref(false)
let bgTimer = null

const titleOf  = r => r.title || r.name || ''
const yearOf   = r => { const d = r.release_date || r.first_air_date || ''; return d ? d.slice(0, 4) : '' }
const posterOf = r => r.poster_path ? `https://image.tmdb.org/t/p/w92${r.poster_path}` : null

function onBgSearch() {
  clearTimeout(bgTimer)
  if (!bgQuery.value.trim()) { bgResults.value = []; return }
  bgTimer = setTimeout(async () => {
    bgSearching.value = true
    bgResults.value = (await searchMulti(bgQuery.value)).slice(0, 8)
    bgSearching.value = false
  }, 400)
}

async function pickTitle(r) {
  bgTitle.value = { id: r.id, name: titleOf(r), media_type: r.media_type || 'movie' }
  backdropsLoading.value = true
  backdrops.value = []
  try {
    backdrops.value = await getBackdrops(r.id, bgTitle.value.media_type)
  } finally {
    backdropsLoading.value = false
  }
}

function clearTitle() {
  bgTitle.value = null
  backdrops.value = []
}

function pickBackdrop(b) {
  backgroundUrl.value = `https://image.tmdb.org/t/p/w1280${b.file_path}`
}

const initial = computed(() =>
  (auth.profile?.first_name?.[0] || auth.user?.email?.[0] || '?').toUpperCase()
)

async function onFile(e, kind) {
  const file = e.target.files?.[0]
  if (!file) return
  err.value = ''
  const busy = kind === 'avatar' ? avatarBusy : bgBusy
  busy.value = true
  try {
    const url = await uploadProfileMedia(file, kind, auth.user.id)
    if (kind === 'avatar') avatarUrl.value = url
    else backgroundUrl.value = url
  } catch (e2) {
    err.value = e2.message
  } finally {
    busy.value = false
    e.target.value = '' // permite reenviar o mesmo arquivo
  }
}

async function save() {
  saving.value = true
  err.value = ''
  try {
    await auth.updateProfile({
      avatar_url:     avatarUrl.value.trim() || null,
      background_url: backgroundUrl.value.trim() || null,
    })
    emit('saved')
    emit('close')
  } catch (e2) {
    err.value = e2.message
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.pe-modal { max-width: 460px; padding: 1.75rem; max-height: 88vh; overflow-y: auto; }
.pe-header {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 1.25rem;
  padding-right: 2.5rem;
}
.pe-header h2 { font-size: 1.5rem; margin: 0; }

.pe-block { margin-bottom: 1.5rem; }
.pe-block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.6rem;
}
.pe-label { font-size: 0.8rem; font-weight: 700; color: var(--black); }
.pe-label em { font-style: normal; color: var(--muted2); font-weight: 500; font-size: 0.72rem; }

.pe-tabs { display: flex; gap: 2px; background: var(--beige); border: 1.5px solid var(--beige-border); border-radius: 7px; padding: 2px; }
.pe-tabs button {
  border: none; background: transparent; color: var(--muted);
  font-size: 0.7rem; font-weight: 700; padding: 0.2rem 0.6rem; border-radius: 5px;
  cursor: pointer; font-family: 'DM Sans', sans-serif;
}
.pe-tabs button.active { background: var(--surface-raised); color: var(--black); box-shadow: 0 1px 3px rgba(0,0,0,0.08); }

.pe-row { display: flex; align-items: center; gap: 1rem; }
.pe-avatar-preview {
  width: 64px; height: 64px; border-radius: 50%; flex-shrink: 0;
  background: var(--beige); border: 1.5px solid var(--beige-border);
  display: flex; align-items: center; justify-content: center; overflow: hidden;
  font-family: 'Bebas Neue', sans-serif; font-size: 1.6rem; color: var(--muted2);
}
.pe-avatar-preview img { width: 100%; height: 100%; object-fit: cover; }

.pe-input-area { flex: 1; display: flex; align-items: center; gap: 0.5rem; min-width: 0; }
.pe-input-area input[type="text"] { flex: 1; }

.pe-bg-preview {
  width: 100%; height: 110px; border-radius: 10px; margin-bottom: 0.6rem;
  background: var(--beige) center/cover no-repeat;
  border: 1.5px solid var(--beige-border);
  display: flex; align-items: center; justify-content: center;
}
.pe-bg-empty { font-size: 0.78rem; color: var(--muted2); }

.pe-upload-btn {
  background: var(--surface-raised); border: 1.5px solid var(--beige-border);
  border-radius: 8px; padding: 0.5rem 0.9rem; font-size: 0.78rem; font-weight: 700;
  color: var(--black); cursor: pointer; font-family: 'DM Sans', sans-serif; transition: border-color 0.15s;
}
.pe-upload-btn:hover:not(:disabled) { border-color: var(--black); opacity: 1; transform: none; }
.pe-clear { background: none; border: none; color: var(--muted); font-size: 0.74rem; cursor: pointer; text-decoration: underline; font-family: 'DM Sans', sans-serif; }
.pe-clear:hover { color: var(--red); opacity: 1; transform: none; }

.pe-save { width: 100%; padding: 0.75rem; font-size: 0.95rem; border-radius: 10px; margin-top: 0.25rem; }

/* ── Busca de filme/série + backdrops ── */
.pe-tmdb { display: flex; flex-direction: column; gap: 0.5rem; }
.pe-hint { font-size: 0.78rem; color: var(--muted); padding: 0.2rem; }
.pe-tmdb-results { display: flex; flex-direction: column; gap: 0.2rem; max-height: 200px; overflow-y: auto; }
.pe-tmdb-result {
  all: unset; box-sizing: border-box; display: flex; align-items: center; gap: 0.6rem;
  padding: 0.3rem 0.4rem; border-radius: 7px; cursor: pointer; width: 100%; transition: background 0.12s;
}
.pe-tmdb-result:hover { background: var(--beige); }
.pe-tmdb-result img, .pe-tmdb-poster-noimg { width: 28px; height: 42px; border-radius: 4px; object-fit: cover; flex-shrink: 0; }
.pe-tmdb-poster-noimg { display: flex; align-items: center; justify-content: center; background: var(--beige-border); }
.pe-tmdb-name { font-size: 0.82rem; font-weight: 600; color: var(--black); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pe-tmdb-name em { font-style: normal; color: var(--muted2); font-weight: 500; }

.pe-back {
  all: unset; cursor: pointer; font-size: 0.78rem; font-weight: 700; color: var(--muted);
  font-family: 'DM Sans', sans-serif; padding: 0.1rem 0;
}
.pe-back:hover { color: var(--black); }
.pe-backdrops { display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem; max-height: 260px; overflow-y: auto; }
.pe-backdrop {
  all: unset; cursor: pointer; border-radius: 7px; overflow: hidden; aspect-ratio: 16 / 9;
  border: 2px solid transparent; transition: border-color 0.12s, transform 0.12s;
}
.pe-backdrop img { width: 100%; height: 100%; object-fit: cover; display: block; }
.pe-backdrop:hover { transform: translateY(-1px); }
.pe-backdrop.active { border-color: var(--blue); }
</style>
