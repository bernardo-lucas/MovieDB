<template>
  <div class="login-page">
    <div class="login-card">
      <h1 class="login-brand">MOVIE<span :style="`color:${accent}`">DB</span></h1>
      <p class="login-tagline">Unique Film Tracker</p>

      <form @submit.prevent="submit">
        <div class="login-field">
          <label>Email</label>
          <input v-model="email" type="email" placeholder="você@email.com" required />
        </div>
        <div class="login-field">
          <label>Senha</label>
          <input v-model="password" type="password" placeholder="••••••••" required />
        </div>

        <div v-if="error" class="login-err">{{ error }}</div>

        <button
          type="submit"
          class="btn btn-black"
          style="width:100%;padding:0.75rem;font-size:0.95rem;border-radius:10px;margin-top:0.25rem;"
          :disabled="loading"
        >
          {{ loading ? 'Entrando…' : 'Entrar ↗' }}
        </button>
      </form>

      <!-- decorative colored blocks -->
      <div style="display:flex;gap:0.5rem;margin-top:1.75rem;justify-content:center;">
        <div v-for="c in ['var(--blue)','var(--yellow)','var(--orange)','var(--green)']" :key="c"
          :style="`width:9px;height:9px;border-radius:2px;background:${c};flex-shrink:0`" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useAuthStore } from '../stores/auth'
import { randomBrandColor } from '../lib/brandColor'

const auth   = useAuthStore()
const accent = randomBrandColor()
const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

async function submit() {
  error.value = ''
  loading.value = true
  try {
    await auth.login(email.value, password.value)
  } catch (e) {
    error.value = e.message || 'Credenciais inválidas'
  } finally {
    loading.value = false
  }
}
</script>
