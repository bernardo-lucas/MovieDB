<template>
  <div class="movie-card" @click="emit('open', movie)">
    <div class="card-accent" :style="`background:${accentColor}`" />
    <img
      v-if="movie.poster_url"
      :src="movie.poster_url"
      :alt="movie.title"
      class="card-poster"
      loading="lazy"
    />
    <div v-else class="card-no-poster">🎬</div>
    <div class="card-body">
      <div class="card-year">{{ movie.year || '—' }}</div>
      <div class="card-title">{{ movie.title }}</div>
      <div class="card-ratings">
        <div v-for="r in reviewsDisplay" :key="r.label" class="rating-row">
          <span class="rating-name">{{ r.label }}</span>
          <template v-if="r.rating">
            <PhStar v-for="n in 5" :key="n" class="star" :class="{ on: n <= r.rating }" :size="13" weight="fill" />
          </template>
          <span v-else class="no-rating">—</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '../stores/auth'
import { PhStar } from '@phosphor-icons/vue'

// Lê as variáveis CSS em runtime para ficar em sincronia com o :root
function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}
const COLORS = computed(() => [
  cssVar('--blue'), cssVar('--yellow'), cssVar('--orange'),
  cssVar('--green'), cssVar('--purple'), cssVar('--red'),
])

const props = defineProps({
  movie: Object,
  allUsers: Array,
  index: { type: Number, default: 0 },
})
const emit = defineEmits(['open'])
const auth = useAuthStore()

const accentColor = computed(() => COLORS.value[props.index % COLORS.value.length])

const reviewsDisplay = computed(() => {
  const reviews = props.movie.reviews || []
  const users = props.allUsers || []
  if (!users.length) return []
  return users.map(u => {
    const r = reviews.find(rv => rv.user_id === u.id)
    return {
      label: (u.first_name || u.email?.split('@')[0] || 'User').slice(0, 8),
      rating: r?.rating,
    }
  })
})
</script>
