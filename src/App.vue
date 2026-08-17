<template>
<AppLogin v-if="!auth.user" />

  <div v-else-if="auth.profileLoading" class="app-loading">
    <span class="app-loading-logo">MOVIE<em :style="`color:${accent}`">DB</em></span>
  </div>

  <AppOnboarding
    v-else-if="needsOnboarding"
    @done="onOnboardingDone"
  />

  <template v-else>
    <div class="app-shell">

      <header class="topbar">
        <div class="tb-logo">
          <span class="tb-logo-text">MOVIE<span :style="`color:${accent}`">DB</span></span> 
        </div>

        <nav class="tb-nav">
          <button class="tb-item" :class="{ active: view === 'explore' }" style="--item-color: var(--red)" @click="view = 'explore'">
            <span class="nav-icon ic-compass" style="background:var(--red)"><PhCompass :size="12" weight="fill" /></span>
            Explorar
          </button>
          <button class="tb-item" :class="{ active: view === 'watched' }" style="--item-color: var(--blue)" @click="view = 'watched'">
            <span class="nav-icon ic-eye" style="background:var(--blue)"><PhEye :size="12" weight="fill" /></span>
            Assistidos
          </button>
          <button class="tb-item" :class="{ active: view === 'wishlist' }" style="--item-color: var(--yellow)" @click="view = 'wishlist'">
            <span class="nav-icon ic-heart" style="background:var(--yellow)"><PhHeart :size="12" weight="fill" /></span>
            Desejos
          </button>
          <button class="tb-item" :class="{ active: view === 'search' }" style="--item-color: var(--green)" @click="view = 'search'">
            <span class="nav-icon ic-search" style="background:var(--green)"><PhMagnifyingGlass :size="12" weight="fill" /></span>
            Buscar
          </button>
        </nav>

        <div class="tb-right">
          <div class="tb-user-menu" ref="userMenuRef">
            <button class="tb-user-btn" @click="dropdownOpen = !dropdownOpen">
              <span class="tb-avatar">
                <img v-if="auth.profile?.avatar_url" :src="auth.profile.avatar_url" alt="" />
                <template v-else>{{ userInitial }}</template>
              </span>
              <span class="tb-username">{{ auth.profile?.first_name || auth.user?.email?.split('@')[0] }}</span>
              <svg class="tb-chevron" :class="{ open: dropdownOpen }" width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M2 4l4 4 4-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>

            <div v-if="dropdownOpen" class="tb-dropdown">
              <div class="tb-dd-header">
                <span class="tb-dd-avatar">
                  <img v-if="auth.profile?.avatar_url" :src="auth.profile.avatar_url" alt="" />
                  <template v-else>{{ userInitial }}</template>
                </span>
                <div>
                  <span class="tb-dd-name">
                    {{ auth.profile?.first_name
                      ? `${auth.profile.first_name}${auth.profile.last_name ? ' ' + auth.profile.last_name : ''}`
                      : auth.user?.email?.split('@')[0] }}
                  </span>
                  <span class="tb-dd-email">{{ auth.user?.email }}</span>
                </div>
              </div>

              <div class="tb-dd-section">
                <span class="tb-dd-section-label">Conta</span>
                <button class="tb-dd-item" @click="openProfile()">
                  <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="5" r="2.5" stroke="currentColor" stroke-width="1.5"/><path d="M2 12c0-2.761 2.239-5 5-5s5 2.239 5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                  Meu perfil
                </button>
                <button class="tb-dd-item" @click="openFamily">
                  <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><path d="M7 1L8.5 5.5H13L9.5 8.5L11 13L7 10L3 13L4.5 8.5L1 5.5H5.5L7 1Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>
                  Família
                </button>
              </div>

              <div class="tb-dd-section">
                <span class="tb-dd-section-label">Preferências</span>
                <button class="tb-dd-item" @click="theme.toggle()">
                  <svg v-if="theme.theme === 'dark'" width="13" height="13" viewBox="0 0 14 14" fill="none"><path d="M12 8.5A5 5 0 015.5 2 5 5 0 1012 8.5z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>
                  <svg v-else width="13" height="13" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="2.5" stroke="currentColor" stroke-width="1.5"/><path d="M7 1v1.5M7 11.5V13M13 7h-1.5M2.5 7H1M11.243 2.757l-1.06 1.06M3.817 10.182l-1.06 1.061M11.243 11.243l-1.06-1.06M3.817 3.817l-1.06-1.06" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                  Aparência
                  <span class="tb-dd-mode">{{ theme.theme === 'dark' ? 'Escuro' : 'Claro' }}</span>
                </button>
                <button class="tb-dd-item" disabled>
                  <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><path d="M7 2a5 5 0 100 10A5 5 0 007 2z" stroke="currentColor" stroke-width="1.5"/><path d="M7 2c-1.5 0-2.5 2.239-2.5 5s1 5 2.5 5M7 2c1.5 0 2.5 2.239 2.5 5S8.5 12 7 12M2 7h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                  Idioma
                  <span class="tb-dd-soon">em breve</span>
                </button>
              </div>

              <div class="tb-dd-section tb-dd-section-last">
                <button class="tb-dd-item tb-dd-logout" @click="auth.logout()">
                  <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><path d="M5 2H2.5A1.5 1.5 0 001 3.5v7A1.5 1.5 0 002.5 12H5M9 10l3-3-3-3M12 7H5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                  Sair da conta
                </button>
              </div>
            </div>
          </div>

          <button class="tb-hamburger" :class="{ open: drawerOpen }" @click="drawerOpen = !drawerOpen">
            <span></span><span></span><span></span>
          </button>
        </div>
      </header>

      <!-- Mobile drawer -->
      <Teleport to="body">
        <div v-if="drawerOpen" class="drawer-backdrop" @click="drawerOpen = false"></div>
        <div class="drawer" :class="{ open: drawerOpen }">
          <nav class="drawer-nav">
            <button class="drawer-item" :class="{ active: view === 'explore' }" style="--nav-color: var(--red)" @click="navigate('explore')">
              <span class="nav-icon ic-compass" style="background:var(--red)"><PhCompass :size="17" weight="fill" /></span>
              Explorar
            </button>
            <button class="drawer-item" :class="{ active: view === 'watched' }" style="--nav-color: var(--blue)" @click="navigate('watched')">
              <span class="nav-icon ic-eye" style="background:var(--blue)"><PhEye :size="17" weight="fill" /></span>
              Assistidos
            </button>
            <button class="drawer-item" :class="{ active: view === 'wishlist' }" style="--nav-color: var(--yellow)" @click="navigate('wishlist')">
              <span class="nav-icon ic-heart" style="background:var(--yellow)"><PhHeart :size="17" weight="fill" /></span>
              Desejos
            </button>
            <button class="drawer-item" :class="{ active: view === 'search' }" style="--nav-color: var(--green)" @click="navigate('search')">
              <span class="nav-icon ic-search" style="background:var(--green)"><PhMagnifyingGlass :size="17" weight="fill" /></span>
              Buscar
            </button>
          </nav>

          <div class="drawer-footer">

            <!-- Conta accordion -->
            <button class="drawer-accordion" @click="accountOpen = !accountOpen">
              Conta
              <svg class="drawer-chevron" :class="{ open: accountOpen }" width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M2 4l4 4 4-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
            <div v-if="accountOpen" class="drawer-accordion-body">
              <button class="drawer-item drawer-sub-item" @click="openProfileFromDrawer()">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="5" r="2.5" stroke="currentColor" stroke-width="1.5"/><path d="M2 12c0-2.761 2.239-5 5-5s5 2.239 5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                Meu perfil
              </button>
              <button class="drawer-item drawer-sub-item" @click="openFamilyFromDrawer">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 1L8.5 5.5H13L9.5 8.5L11 13L7 10L3 13L4.5 8.5L1 5.5H5.5L7 1Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>
                Família
              </button>
            </div>

            <!-- Preferências accordion -->
            <button class="drawer-accordion" @click="prefsOpen = !prefsOpen">
              Preferências
              <svg class="drawer-chevron" :class="{ open: prefsOpen }" width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M2 4l4 4 4-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
            <div v-if="prefsOpen" class="drawer-accordion-body">
              <button class="drawer-item drawer-sub-item" @click="theme.toggle()">
                <svg v-if="theme.theme === 'dark'" width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M12 8.5A5 5 0 015.5 2 5 5 0 1012 8.5z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>
                <svg v-else width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="2.5" stroke="currentColor" stroke-width="1.5"/><path d="M7 1v1.5M7 11.5V13M13 7h-1.5M2.5 7H1M11.243 2.757l-1.06 1.06M3.817 10.182l-1.06 1.061M11.243 11.243l-1.06-1.06M3.817 3.817l-1.06-1.06" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                Aparência
                <span class="drawer-mode">{{ theme.theme === 'dark' ? 'Escuro' : 'Claro' }}</span>
              </button>
              <button class="drawer-item drawer-sub-item" disabled>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 2a5 5 0 100 10A5 5 0 007 2z" stroke="currentColor" stroke-width="1.5"/><path d="M7 2c-1.5 0-2.5 2.239-2.5 5s1 5 2.5 5M7 2c1.5 0 2.5 2.239 2.5 5S8.5 12 7 12M2 7h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                Idioma
                <span class="drawer-soon">em breve</span>
              </button>
            </div>

            <div class="drawer-divider"></div>
            <button class="drawer-item drawer-logout" @click="auth.logout()">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M5 2H2.5A1.5 1.5 0 001 3.5v7A1.5 1.5 0 002.5 12H5M9 10l3-3-3-3M12 7H5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
              Sair da conta
            </button>
          </div>
        </div>
      </Teleport>

      <div class="content-pane">
        <div class="content-inner">
          <MovieGrid
            v-if="view === 'watched'"
            :all-users="allUsers"
            @open-modal="openModal"
          />
          <WatchlistView
            v-else-if="view === 'wishlist'"
            :all-users="allUsers"
          />
          <ExploreView
            v-else-if="view === 'explore'"
            :all-users="allUsers"
          />
          <SearchView
            v-else-if="view === 'search'"
            :all-users="allUsers"
          />
          <ProfileView
            v-else-if="view === 'profile'"
            :key="profileUserId"
            :user-id="profileUserId"
            :all-users="allUsers"
            @open-modal="openModal"
          />
        </div>
      </div>
    </div>

    <MovieModal
      v-if="activeMovie"
      :movie="activeMovie"
      :all-users="allUsers"
      @close="activeMovie = null"
      @saved="activeMovie = null"
    />

    <FamilyModal
      v-if="familyModalOpen"
      :all-users="allUsers"
      @close="familyModalOpen = false"
      @changed="onFamilyChanged"
      @view-profile="openProfile"
    />
  </template>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useAuthStore } from './stores/auth'
import { useMoviesStore } from './stores/movies'
import { useThemeStore } from './stores/theme'
import { supabase } from './lib/supabase'
import AppLogin from './components/AppLogin.vue'
import AppOnboarding from './components/AppOnboarding.vue'
import { randomBrandColor } from './lib/brandColor'
import MovieGrid from './components/MovieGrid.vue'
import MovieModal from './components/MovieModal.vue'
import WatchlistView from './components/WatchlistView.vue'
import ExploreView from './components/ExploreView.vue'
import SearchView from './components/SearchView.vue'
import ProfileView from './components/ProfileView.vue'
import FamilyModal from './components/FamilyModal.vue'
import { PhCompass, PhEye, PhHeart, PhMagnifyingGlass } from '@phosphor-icons/vue'

const auth        = useAuthStore()
const moviesStore = useMoviesStore()
const theme       = useThemeStore()
const accent      = randomBrandColor()
const view        = ref('explore')

const needsOnboarding = ref(false)
watch(() => auth.profileLoading, (loading) => {
  if (!loading) needsOnboarding.value = !auth.profile?.onboarding_done
}, { immediate: true })

const activeMovie     = ref(null)
const allUsers        = ref([])
const profileUserId   = ref(null)
const dropdownOpen    = ref(false)
const userMenuRef     = ref(null)
const familyModalOpen = ref(false)
const drawerOpen      = ref(false)
const accountOpen     = ref(false)
const prefsOpen       = ref(false)

const userInitial = computed(() =>
  (auth.profile?.first_name?.[0] || auth.user?.email?.[0] || '?').toUpperCase()
)

function onOnboardingDone() {
  needsOnboarding.value = false
}

function onClickOutside(e) {
  if (userMenuRef.value && !userMenuRef.value.contains(e.target)) {
    dropdownOpen.value = false
  }
}

function navigate(v) {
  view.value = v
  drawerOpen.value = false
  accountOpen.value = false
  prefsOpen.value = false
}

function openProfile(userId = auth.user?.id) {
  profileUserId.value = userId
  view.value = 'profile'
  dropdownOpen.value = false
  drawerOpen.value = false
  accountOpen.value = false
  familyModalOpen.value = false
}

function openProfileFromDrawer() {
  openProfile()
}

onMounted(async () => {
  document.addEventListener('click', onClickOutside)
  const { data } = await supabase.from('profiles').select('id, email, first_name, last_name, family_id, avatar_url')
  if (data && data.length) {
    allUsers.value = data
  } else if (auth.user) {
    allUsers.value = [{ id: auth.user.id, email: auth.user.email }]
  }
  moviesStore.setFamilyMembers(allUsers.value.map(u => u.id))
  // Preenche diretor/sinopse dos filmes antigos que estão sem (uma vez, em segundo plano)
  moviesStore.backfillMeta()
})
onBeforeUnmount(() => document.removeEventListener('click', onClickOutside))

function openModal(movie) {
  activeMovie.value = movie
}

function openFamily() {
  dropdownOpen.value = false
  familyModalOpen.value = true
}

function openFamilyFromDrawer() {
  drawerOpen.value = false
  familyModalOpen.value = true
}

async function onFamilyChanged() {
  const { data } = await supabase.from('profiles').select('id, email, first_name, last_name, family_id, avatar_url')
  if (data && data.length) allUsers.value = data
  else if (auth.user) allUsers.value = [{ id: auth.user.id, email: auth.user.email }]
  moviesStore.setFamilyMembers(allUsers.value.map(u => u.id))
  await Promise.all([moviesStore.fetchWatched(), moviesStore.fetchWatchlist()])
}
</script>
