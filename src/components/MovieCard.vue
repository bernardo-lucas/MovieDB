<template>
  <div class="movie-card" @click="emit('open', movie)">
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
        <div class="rating-row">
          <template v-if="myRating">
            <PhStar v-for="n in 5" :key="n" class="star" :class="{ on: n <= myRating }" :size="13" weight="fill" />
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

const props = defineProps({
  movie: Object,
  allUsers: Array,
  index: { type: Number, default: 0 },
})
const emit = defineEmits(['open'])
const auth = useAuthStore()

const myRating = computed(() => {
  const r = (props.movie.reviews || []).find(rv => rv.user_id === auth.user?.id)
  return r?.rating || 0
})
</script>
