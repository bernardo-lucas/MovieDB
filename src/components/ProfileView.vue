<template>
  <div class="pv-wrap">
    <!-- ── Hero ── -->
    <div class="pv-hero">
      <div class="pv-bg" :style="bgStyle"></div>
      <div class="pv-hero-inner">
        <div class="pv-avatar">
          <img v-if="p?.avatar_url" :src="p.avatar_url" :alt="fullName" />
          <span v-else>{{ initial }}</span>
        </div>
        <div class="pv-identity">
          <h2 class="pv-name">{{ fullName }}</h2>
          <p class="pv-meta">
            <span v-if="p?.email">{{ p.email }}</span>
            <span v-if="familyName" class="pv-family">· {{ familyName }}</span>
          </p>
        </div>
        <button v-if="isOwn" class="pv-edit" @click="editOpen = true">
          <PhPencilSimple :size="14" weight="bold" /> Editar perfil
        </button>
        <span v-else class="pv-readonly">Perfil de {{ p?.first_name || 'membro' }}</span>
      </div>
    </div>

    <!-- ── Top 5 Filmes ── -->
    <section class="pv-section">
      <div class="pv-section-head">
        <span class="title-icon" style="background:var(--red)"><PhFilmSlate :size="15" weight="fill" /></span>
        <h3>Top 5 Filmes</h3>
        <button v-if="isOwn" class="pv-section-edit" @click="openFavorites('movie')">
          <PhPencilSimple :size="13" weight="bold" />
        </button>
      </div>
      <div class="pv-top5">
        <div
          v-for="item in store.topMovies"
          :key="item.id"
          class="pv-poster"
          @click="openMovie(item)"
        >
          <img v-if="item.poster_url" :src="item.poster_url" :alt="item.title" />
          <div v-else class="pv-poster-noimg">🎬</div>
          <span class="pv-poster-title">{{ item.title }}</span>
        </div>
        <button v-if="isOwn && store.topMovies.length < 5" class="pv-poster pv-poster-add" @click="openFavorites('movie')">
          <PhPlus :size="22" weight="bold" />
        </button>
        <p v-if="!store.topMovies.length && !isOwn" class="pv-empty">Nenhum favorito ainda.</p>
      </div>
    </section>

    <!-- ── Top 5 Séries ── -->
    <section class="pv-section">
      <div class="pv-section-head">
        <span class="title-icon" style="background:var(--blue)"><PhTelevision :size="15" weight="fill" /></span>
        <h3>Top 5 Séries</h3>
        <button v-if="isOwn" class="pv-section-edit" @click="openFavorites('tv')">
          <PhPencilSimple :size="13" weight="bold" />
        </button>
      </div>
      <div class="pv-top5">
        <div
          v-for="item in store.topSeries"
          :key="item.id"
          class="pv-poster"
          @click="openMovie(item)"
        >
          <img v-if="item.poster_url" :src="item.poster_url" :alt="item.title" />
          <div v-else class="pv-poster-noimg">📺</div>
          <span class="pv-poster-title">{{ item.title }}</span>
        </div>
        <button v-if="isOwn && store.topSeries.length < 5" class="pv-poster pv-poster-add" @click="openFavorites('tv')">
          <PhPlus :size="22" weight="bold" />
        </button>
        <p v-if="!store.topSeries.length && !isOwn" class="pv-empty">Nenhum favorito ainda.</p>
      </div>
    </section>

    <!-- ── Últimas análises ── -->
    <section class="pv-section">
      <div class="pv-section-head">
        <span class="title-icon" style="background:var(--yellow)"><PhStar :size="15" weight="fill" /></span>
        <h3>Últimas análises</h3>
      </div>
      <div v-if="store.recentReviews.length" class="pv-reviews">
        <div v-for="r in store.recentReviews" :key="r.id" class="pv-review" @click="openMovie(r)">
          <img v-if="r.poster_url" :src="r.poster_url" :alt="r.title" class="pv-review-thumb" />
          <div v-else class="pv-review-thumb pv-poster-noimg">🎬</div>
          <div class="pv-review-body">
            <div class="pv-review-top">
              <span class="pv-review-title">{{ r.title }}</span>
              <span class="pv-review-date">{{ formatDate(r.watched_at) }}</span>
            </div>
            <div class="pv-stars">
              <PhStar v-for="n in 5" :key="n" :size="13" weight="fill"
                :style="{ color: n <= (r.rating || 0) ? 'var(--star)' : 'var(--beige-border)' }" />
            </div>
            <p v-if="r.comment" class="pv-review-comment">{{ r.comment }}</p>
          </div>
        </div>
      </div>
      <p v-else class="pv-empty">Nenhuma análise ainda.</p>
    </section>

    <!-- ── Últimos desejos ── -->
    <section class="pv-section">
      <div class="pv-section-head">
        <span class="title-icon" style="background:var(--green)"><PhHeart :size="15" weight="fill" /></span>
        <h3>Últimos desejos</h3>
      </div>
      <div v-if="store.recentWishlist.length" class="pv-top5">
        <div v-for="item in store.recentWishlist" :key="item.id" class="pv-poster" @click="openMovie(item)">
          <img v-if="item.poster_url" :src="item.poster_url" :alt="item.title" />
          <div v-else class="pv-poster-noimg">🎬</div>
          <span class="pv-poster-title">{{ item.title }}</span>
        </div>
      </div>
      <p v-else class="pv-empty">Nenhum desejo ainda.</p>
    </section>

    <ProfileEditModal v-if="editOpen" @close="editOpen = false" @saved="reload" />
    <ProfileFavoritesModal
      v-if="favModal"
      :media-type="favModal"
      :user-id="userId"
      :current="favModal === 'tv' ? store.topSeries : store.topMovies"
      @close="favModal = null"
      @changed="reload"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useProfileStore } from '../stores/profile'
import { supabase } from '../lib/supabase'
import ProfileEditModal from './ProfileEditModal.vue'
import ProfileFavoritesModal from './ProfileFavoritesModal.vue'
import { PhPencilSimple, PhFilmSlate, PhTelevision, PhStar, PhHeart, PhPlus } from '@phosphor-icons/vue'

const props = defineProps({
  userId:   { type: String, required: true },
  allUsers: { type: Array, default: () => [] },
})
const emit = defineEmits(['open-modal'])

const auth  = useAuthStore()
const store = useProfileStore()

const editOpen   = ref(false)
const favModal   = ref(null) // 'movie' | 'tv' | null
const familyName = ref('')

const isOwn = computed(() => props.userId === auth.user?.id)
// Para o próprio perfil usa auth.profile (reflete edição na hora); senão a meta buscada.
const p = computed(() => (isOwn.value ? auth.profile : store.meta))

const fullName = computed(() => {
  const x = p.value
  if (!x) return 'Usuário'
  if (x.first_name) return `${x.first_name}${x.last_name ? ' ' + x.last_name : ''}`
  return x.email?.split('@')[0] || 'Usuário'
})
const initial = computed(() => (p.value?.first_name?.[0] || p.value?.email?.[0] || '?').toUpperCase())
const bgStyle = computed(() =>
  p.value?.background_url
    ? `background-image:url(${p.value.background_url})`
    : 'background:linear-gradient(120deg, var(--beige-border), var(--beige))'
)

function formatDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function openMovie(m) { emit('open-modal', { ...m, reviews: m.reviews || [] }) }
function openFavorites(type) { favModal.value = type }

async function load() {
  await store.fetchProfileData(props.userId)
  const fid = p.value?.family_id
  if (fid) {
    const { data } = await supabase.from('families').select('name').eq('id', fid).maybeSingle()
    familyName.value = data?.name || ''
  } else {
    familyName.value = ''
  }
}
function reload() { load() }

onMounted(load)
watch(() => props.userId, load)
</script>

<style scoped>
.pv-wrap { flex: 1; overflow-y: auto; padding-bottom: 2.5rem; }

/* ── Hero ── */
.pv-hero { position: relative; }
.pv-bg {
  height: 180px;
  background: var(--beige-border) center/cover no-repeat;
}
.pv-bg::after {
  content: ''; position: absolute; inset: 0; height: 180px;
  background: linear-gradient(to bottom, rgba(0,0,0,0) 40%, rgba(0,0,0,0.18));
}
.pv-hero-inner {
  display: flex; align-items: flex-end; gap: 1.1rem;
  padding: 0 1.75rem; margin-top: -44px; position: relative;
}
.pv-avatar {
  width: 96px; height: 96px; border-radius: 50%; flex-shrink: 0;
  background: var(--beige-card); border: 4px solid var(--beige-card);
  box-shadow: 0 4px 18px rgba(0,0,0,0.18); overflow: hidden;
  display: flex; align-items: center; justify-content: center;
  font-family: 'Bebas Neue', sans-serif; font-size: 2.6rem; color: var(--muted2);
}
.pv-avatar img { width: 100%; height: 100%; object-fit: cover; }
.pv-identity { flex: 1; min-width: 0; padding-bottom: 0.35rem; }
.pv-name { font-size: 2.2rem; line-height: 1; color: var(--black); margin: 0; }
.pv-meta { font-size: 0.82rem; color: var(--muted); margin-top: 0.25rem; }
.pv-family { color: var(--muted2); }
.pv-edit {
  display: inline-flex; align-items: center; gap: 0.35rem;
  background: var(--surface-raised); border: 1.5px solid var(--beige-border);
  border-radius: 8px; padding: 0.45rem 0.8rem; font-size: 0.78rem; font-weight: 700;
  color: var(--black); cursor: pointer; font-family: 'DM Sans', sans-serif;
  flex-shrink: 0; margin-bottom: 0.35rem; transition: border-color 0.15s;
}
.pv-edit:hover { border-color: var(--black); opacity: 1; transform: none; }
.pv-readonly { font-size: 0.72rem; color: var(--muted2); flex-shrink: 0; margin-bottom: 0.5rem; }

/* ── Seções ── */
.pv-section { padding: 1.6rem 1.75rem 0; }
.pv-section-head { display: flex; align-items: center; gap: 0.6rem; margin-bottom: 0.9rem; }
.pv-section-head h3 { font-family: 'Bebas Neue', sans-serif; font-size: 1.5rem; color: var(--black); letter-spacing: 0.03em; }
.title-icon { width: 26px; height: 26px; border-radius: 7px; }
.pv-section-edit {
  all: unset; display: flex; align-items: center; justify-content: center;
  width: 26px; height: 26px; border-radius: 6px; color: var(--muted2); cursor: pointer;
  transition: background 0.12s, color 0.12s;
}
.pv-section-edit:hover { background: var(--beige-border); color: var(--black); }

/* ── Pôsteres (Top 5 / desejos) ── */
.pv-top5 { display: flex; gap: 0.85rem; flex-wrap: wrap; }
.pv-poster {
  width: 110px; flex-shrink: 0; cursor: pointer; display: flex; flex-direction: column; gap: 0.35rem;
}
.pv-poster img, .pv-poster-noimg {
  width: 110px; height: 165px; border-radius: 8px; object-fit: cover; display: block;
  border: 1.5px solid var(--beige-border); transition: transform 0.15s, box-shadow 0.15s;
}
.pv-poster-noimg { display: flex; align-items: center; justify-content: center; background: var(--beige); font-size: 1.6rem; }
.pv-poster:hover img { transform: translateY(-3px); box-shadow: 0 8px 20px rgba(0,0,0,0.14); }
.pv-poster-title { font-size: 0.74rem; color: var(--muted); line-height: 1.25; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

.pv-poster-add {
  all: unset; box-sizing: border-box; width: 110px; height: 165px; cursor: pointer;
  border: 1.5px dashed var(--beige-border); border-radius: 8px; color: var(--muted2);
  display: flex; align-items: center; justify-content: center; transition: border-color 0.15s, color 0.15s;
}
.pv-poster-add:hover { border-color: var(--black); color: var(--black); }

/* ── Análises ── */
.pv-reviews { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 0.75rem; }
.pv-review {
  display: flex; gap: 0.75rem; cursor: pointer; padding: 0.6rem;
  background: var(--surface-raised); border: 1.5px solid var(--beige-border); border-radius: 10px;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.pv-review:hover { border-color: var(--muted2); box-shadow: 0 4px 16px rgba(0,0,0,0.07); }
.pv-review-thumb { width: 46px; height: 69px; border-radius: 5px; object-fit: cover; flex-shrink: 0; }
.pv-review-body { flex: 1; min-width: 0; }
.pv-review-top { display: flex; align-items: baseline; justify-content: space-between; gap: 0.5rem; }
.pv-review-title { font-size: 0.88rem; font-weight: 600; color: var(--black); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pv-review-date { font-size: 0.7rem; color: var(--muted2); flex-shrink: 0; }
.pv-stars { display: flex; gap: 2px; margin: 0.3rem 0; }
.pv-review-comment { font-size: 0.78rem; color: var(--muted); line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

.pv-empty { font-size: 0.82rem; color: var(--muted2); }

@media (max-width: 768px) {
  .pv-hero-inner { padding: 0 1rem; gap: 0.85rem; }
  .pv-avatar { width: 76px; height: 76px; font-size: 2rem; }
  .pv-name { font-size: 1.7rem; }
  .pv-section { padding: 1.3rem 1rem 0; }
  .pv-top5 { flex-wrap: nowrap; overflow-x: auto; padding-bottom: 0.4rem; }
  .pv-poster, .pv-poster img, .pv-poster-noimg, .pv-poster-add { width: 92px; }
  .pv-poster img, .pv-poster-noimg, .pv-poster-add { height: 138px; }
  .pv-reviews { grid-template-columns: 1fr; }
}
</style>
