<template>
  <Teleport to="body">
    <div class="overlay-backdrop" @click.self="emit('close')">
      <div class="overlay-panel movie-modal">
        <button class="overlay-close" @click="emit('close')">✕</button>

        <div v-if="loading" class="state-msg">Carregando detalhes…</div>

        <template v-else-if="details">
          <div v-if="currentPoster" class="mm-poster-bg" :style="`background-image: url('${currentPoster}')`"></div>
          <div class="mm-top">
            <div class="mm-poster-wrap" @click="isMobile && (posterFullscreen = true)">
              <img
                v-if="currentPoster"
                :src="currentPoster"
                :alt="details.title"
                class="mm-poster"
              />
              <div v-else class="mm-no-poster">🎬</div>
              <button class="mm-poster-edit-btn" @click.stop="openPosterPicker" title="Trocar poster">
                <PhPencilSimple :size="13" weight="bold" />
              </button>
            </div>

            <!-- Fullscreen poster (mobile) -->
            <Teleport to="body">
              <div v-if="posterFullscreen" class="mm-poster-fullscreen">
                <button class="mm-fs-close" @click="posterFullscreen = false">
                  <PhX :size="18" weight="bold" />
                </button>
                <img v-if="currentPoster" :src="currentPoster" :alt="details.title" />
                <div v-else class="mm-fs-no-poster">🎬</div>
                <button class="mm-fs-edit" @click="posterFullscreen = false; openPosterPicker()">
                  <PhPencilSimple :size="15" weight="bold" />
                  Trocar poster
                </button>
              </div>
            </Teleport>

            <!-- Poster picker -->
            <Teleport to="body">
              <div v-if="posterPickerOpen" class="mm-poster-picker-backdrop" @click.self="posterPickerOpen = false">
                <div class="mm-poster-picker">
                  <div class="mm-poster-picker-header">
                    <div>
                      <p class="mm-picker-title">Trocar poster</p>
                      <p class="mm-picker-sub">{{ details.title }}</p>
                    </div>
                    <button class="mm-picker-close" @click="posterPickerOpen = false">✕</button>
                  </div>
                  <div v-if="loadingPosters" class="mm-poster-picker-loading">Carregando…</div>
                  <div v-else class="mm-poster-grid">
                    <div
                      v-for="p in availablePosters"
                      :key="p.file_path"
                      class="mm-poster-option"
                      :class="{ selected: currentPoster === `https://image.tmdb.org/t/p/w500${p.file_path}` }"
                      @click="selectPoster(p.file_path)"
                    >
                      <img :src="`https://image.tmdb.org/t/p/w185${p.file_path}`" />
                      <div v-if="currentPoster === `https://image.tmdb.org/t/p/w500${p.file_path}`" class="mm-poster-check">
                        <PhCheck :size="14" weight="bold" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Teleport>

            <div class="mm-meta">
              <h2 class="mm-title">{{ details.title }}</h2>
              <p class="mm-subtitle">
                <span v-if="details.release_date">{{ details.release_date.slice(0, 4) }}</span>
                <span v-if="details.release_date && director" class="mm-subtitle-sep">·</span>
                <span v-if="director">{{ director }}</span>
              </p>
              <div class="mm-tags">
                <span class="mm-tag">{{ mediaType === 'tv' ? 'Série' : 'Filme' }}</span>
                <span v-if="movie?.is_anime" class="mm-tag">Anime</span>
                <span
                  v-for="g in (details.genres || []).slice(0, 3)"
                  :key="g.id"
                  class="mm-tag"
                >{{ g.name }}</span>
              </div>
              <p class="mm-overview">{{ details.overview }}</p>
            </div>
          </div>

          <div class="mm-body">
          <div style="display:flex;gap:0;margin:0 1.75rem 1.25rem;">
            <div v-for="c in ['var(--blue)','var(--yellow)','var(--orange)','var(--green)','var(--purple)']" :key="c"
              :style="`flex:1;height:3px;background:${c}`" />
          </div>

          <!-- Reviews -->
          <div class="mm-reviews">
            <div class="mm-review-box">
              <div class="mm-review-header">
                <h3>Minha avaliação</h3>
                <button
                  v-if="myReview"
                  class="mm-remove-review"
                  :disabled="saving"
                  @click="removeReview"
                >Remover avaliação</button>
              </div>
              <div class="stars-input" @mouseleave="hoverRating = 0">
                <span
                  v-for="n in 5"
                  :key="n"
                  class="si"
                  :class="{ on: n <= (hoverRating || myRating) }"
                  @mouseenter="hoverRating = n"
                  @click="myRating = n"
                ><PhStar :size="26" weight="fill" /></span>
              </div>
              <textarea
                v-model="myComment"
                placeholder="Escreva sua resenha (opcional)…"
                rows="3"
              />
              <div class="mm-actions">
                <button
                  class="btn btn-black"
                  style="flex:1;border-radius:8px;padding:0.6rem;"
                  :disabled="saving || myRating === 0"
                  @click="submitReview"
                >{{ saving ? 'Salvando…' : 'Salvar avaliação ↗' }}</button>
                <button
                  class="btn mm-wishlist-btn"
                  :disabled="saving || isOnWatchlist"
                  @click="addToWishlist"
                >{{ isOnWatchlist ? '✓ Desejos' : '+ Desejos' }}</button>
              </div>
              <p v-if="saveError" class="mm-err">{{ saveError }}</p>
            </div>

            <div class="mm-review-box">
              <h3>{{ otherLabel }}</h3>
              <template v-if="otherReview">
                <div class="stars-display">
                  <span
                    v-for="n in 5"
                    :key="n"
                    class="sd"
                    :class="{ on: n <= otherReview.rating }"
                  ><PhStar :size="26" weight="fill" /></span>
                </div>
                <p class="mm-comment">{{ otherReview.comment || 'Sem comentário.' }}</p>
              </template>
              <p v-else class="mm-no-review">Ainda não avaliou.</p>
            </div>
          </div>
          </div><!-- mm-body -->
        </template>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getMovieDetails, getMoviePosters, getTvDetails, getTvPosters } from '../lib/tmdb'
import { useAuthStore } from '../stores/auth'
import { useMoviesStore } from '../stores/movies'
import { PhStar, PhPencilSimple, PhCheck, PhX } from '@phosphor-icons/vue'

const props = defineProps({
  movie: Object,
  allUsers: Array,
})
const emit = defineEmits(['close', 'saved'])

const auth = useAuthStore()
const moviesStore = useMoviesStore()

const details = ref(null)
const loading = ref(true)
const myRating = ref(0)
const hoverRating = ref(0)
const myComment = ref('')
const saving = ref(false)
const saveError = ref('')

const mediaType = props.movie?.media_type === 'tv' ? 'tv' : 'movie'

const currentPoster = ref(props.movie?.poster_url || null)
const posterFullscreen = ref(false)
const isMobile = window.innerWidth <= 768
const posterPickerOpen = ref(false)
const availablePosters = ref([])
const loadingPosters = ref(false)

async function openPosterPicker() {
  posterPickerOpen.value = true
  if (availablePosters.value.length) return
  loadingPosters.value = true
  availablePosters.value = await (mediaType === 'tv' ? getTvPosters : getMoviePosters)(props.movie.tmdb_id)
  loadingPosters.value = false
}

async function selectPoster(filePath) {
  const url = `https://image.tmdb.org/t/p/w500${filePath}`
  currentPoster.value = url
  posterPickerOpen.value = false
  if (props.movie.id) {
    try {
      await moviesStore.updatePoster(props.movie.id, url)
    } catch (e) {
      console.error('[updatePoster] erro ao salvar:', e)
      alert('Erro ao salvar o poster: ' + (e?.message || JSON.stringify(e)))
    }
  } else {
    console.warn('[updatePoster] filme sem id no banco — poster não persistido', props.movie)
  }
}

const director = computed(() => {
  const crew = details.value?.credits?.crew || []
  const d = crew.find(c => c.job === 'Director')?.name
  if (d) return d
  // Séries não têm diretor único — usa o(s) criador(es)
  const creators = (details.value?.created_by || []).map(c => c.name)
  return creators.length ? creators.join(', ') : null
})

const myReview = computed(() =>
  (props.movie?.reviews || []).find(r => r.user_id === auth.user?.id)
)
const isOnWatchlist = computed(() =>
  moviesStore.watchlist.some(w => w.tmdb_id === props.movie?.tmdb_id && w.media_type === mediaType)
)
const otherReview = computed(() =>
  (props.movie?.reviews || []).find(r => r.user_id !== auth.user?.id)
)
const otherLabel = computed(() => {
  const other = (props.allUsers || []).find(u => u.id !== auth.user?.id)
  return other?.first_name || other?.email?.split('@')[0] || 'Outro usuário'
})

onMounted(async () => {
  if (myReview.value) {
    myRating.value = myReview.value.rating
    myComment.value = myReview.value.comment || ''
  }
  moviesStore.fetchWatchlist()
  try {
    const raw = mediaType === 'tv'
      ? await getTvDetails(props.movie.tmdb_id)
      : await getMovieDetails(props.movie.tmdb_id)
    if (raw) {
      raw.title = raw.title || raw.name
      raw.release_date = raw.release_date || raw.first_air_date
    }
    details.value = raw
    // Backfill do diretor: persiste no banco se o filme já está salvo e ainda não tem
    if (props.movie.id && !props.movie.director && director.value) {
      moviesStore.saveDirector(props.movie.id, director.value).catch(() => {})
    }
  } finally {
    loading.value = false
  }
})

async function submitReview() {
  if (!props.movie.id) return
  saving.value = true
  saveError.value = ''
  try {
    await moviesStore.saveReview(props.movie.id, myRating.value, myComment.value)
    emit('saved')
  } catch (e) {
    saveError.value = e.message
  } finally {
    saving.value = false
  }
}

async function removeReview() {
  if (!props.movie.id) return
  saving.value = true
  saveError.value = ''
  try {
    await moviesStore.deleteReview(props.movie.id)
    myRating.value = 0
    myComment.value = ''
    emit('saved')
  } catch (e) {
    saveError.value = e.message
  } finally {
    saving.value = false
  }
}

async function addToWishlist() {
  saving.value = true
  saveError.value = ''
  try {
    await moviesStore.addToWatchlist({
      tmdb_id: props.movie.tmdb_id,
      title: props.movie.title,
      poster_url: props.movie.poster_url,
      year: props.movie.year,
      media_type: props.movie.media_type,
      is_anime: props.movie.is_anime,
    })
  } catch (e) {
    saveError.value = e.message
  } finally {
    saving.value = false
  }
}
</script>
