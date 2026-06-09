<template>
  <Teleport to="body">
    <div class="overlay-backdrop" @click.self="emit('close')">
      <div class="overlay-panel movie-modal">
        <button class="overlay-close" @click="emit('close')">✕</button>

        <div v-if="loading" class="state-msg">Carregando detalhes…</div>

        <template v-else-if="details">
          <div class="mm-top">
            <img
              v-if="details.poster_path"
              :src="`https://image.tmdb.org/t/p/w342${details.poster_path}`"
              :alt="details.title"
              class="mm-poster"
            />
            <div v-else class="mm-no-poster">🎬</div>

            <div class="mm-meta">
              <h2 class="mm-title">{{ details.title }}</h2>
              <div class="mm-tags">
                <span class="mm-tag" v-if="details.release_date">
                  {{ details.release_date.slice(0, 4) }}
                </span>
                <span
                  v-for="g in (details.genres || []).slice(0, 3)"
                  :key="g.id"
                  class="mm-tag"
                >{{ g.name }}</span>
              </div>
              <p v-if="director" class="mm-director">
                Diretor: <strong>{{ director }}</strong>
              </p>
              <p class="mm-overview">{{ details.overview }}</p>
            </div>
          </div>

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
        </template>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getMovieDetails } from '../lib/tmdb'
import { useAuthStore } from '../stores/auth'
import { useMoviesStore } from '../stores/movies'
import { PhStar } from '@phosphor-icons/vue'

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

const director = computed(() => {
  const crew = details.value?.credits?.crew || []
  return crew.find(c => c.job === 'Director')?.name || null
})

const myReview = computed(() =>
  (props.movie?.reviews || []).find(r => r.user_id === auth.user?.id)
)
const isOnWatchlist = computed(() =>
  moviesStore.watchlist.some(w => w.tmdb_id === props.movie?.tmdb_id)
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
    details.value = await getMovieDetails(props.movie.tmdb_id)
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
    })
  } catch (e) {
    saveError.value = e.message
  } finally {
    saving.value = false
  }
}
</script>
