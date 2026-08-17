<template>
  <div class="login-page">
    <div class="login-card">

      <h1 class="login-brand">MOVIE<span :style="`color:${accent}`">DB</span></h1>
      <p class="login-tagline">{{ step === 1 ? 'Conte-nos seu nome' : 'Sua família de filmes' }}</p>

      <!-- ── Step 1: Nome ── -->
      <template v-if="step === 1">
        <div class="login-field">
          <label>Nome</label>
          <input ref="nameInput" v-model="firstName" type="text" placeholder="" @keydown.enter="toStep2" />
        </div>
        <div class="login-field">
          <label>Sobrenome</label>
          <input v-model="lastName" type="text" placeholder="" @keydown.enter="toStep2" />
        </div>

        <div v-if="err" class="login-err">{{ err }}</div>

        <button
          class="btn btn-black"
          style="width:100%;padding:0.75rem;font-size:0.95rem;border-radius:10px;margin-top:0.25rem;"
          :disabled="loading"
          @click="toStep2"
        >
          {{ loading ? 'Salvando…' : 'Continuar →' }}
        </button>
      </template>

      <!-- ── Step 2: Família ── -->
      <template v-else-if="step === 2">

        <!-- Escolha -->
        <div v-if="!familyMode" class="ob-family-opts">
          <button class="ob-opt-btn" @click="familyMode = 'create'">
            <span class="ob-opt-sq" style="background:var(--blue)">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M7 1v12M1 7h12" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </span>
            <div class="ob-opt-text">
              <strong>Criar família</strong>
              <span>Crie um grupo e convide membros via código</span>
            </div>
            <svg class="ob-opt-arrow" width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M4 7h6M7 4l3 3-3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>

          <button class="ob-opt-btn" @click="familyMode = 'join'">
            <span class="ob-opt-sq" style="background:var(--green)">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M1 7h8M6 4l3 3-3 3" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M10 2h2a1 1 0 011 1v8a1 1 0 01-1 1h-2" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
            </span>
            <div class="ob-opt-text">
              <strong>Entrar com código</strong>
              <span>Insira o código recebido para participar</span>
            </div>
            <svg class="ob-opt-arrow" width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M4 7h6M7 4l3 3-3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>

          <button class="ob-skip" @click="finish()">Pular por agora</button>
        </div>

        <!-- Criar família -->
        <template v-else-if="familyMode === 'create' && !createdCode">
          <button class="ob-back" @click="familyMode = null">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M8 2L4 6l4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
            Voltar
          </button>
          <div class="login-field">
            <label>Nome da família</label>
            <input ref="familyNameInput" v-model="familyName" type="text" placeholder="Ex: Silva Family, Casal Gamer…" @keydown.enter="doCreateFamily" />
          </div>
          <div v-if="err" class="login-err">{{ err }}</div>
          <button class="btn btn-black" style="width:100%;padding:0.75rem;font-size:0.95rem;border-radius:10px;" :disabled="loading" @click="doCreateFamily">
            {{ loading ? 'Criando…' : 'Criar família →' }}
          </button>
        </template>

        <!-- Código gerado -->
        <template v-else-if="familyMode === 'create' && createdCode">
          <div class="ob-success">
            <div class="ob-success-icon">
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                <path d="M4 11l5 5 9-9" stroke="var(--green)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </div>
            <p class="ob-success-title">Família criada!</p>
            <p class="ob-success-sub">Compartilhe o código abaixo para convidar pessoas</p>
          </div>
          <div class="ob-invite-box">
            <p class="ob-invite-label">Código de convite</p>
            <div class="ob-invite-code">{{ createdCode }}</div>
            <button class="ob-copy-btn" @click="copyCode">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><rect x="4" y="4" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M1 8V2a1 1 0 011-1h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
              {{ copied ? 'Copiado!' : 'Copiar código' }}
            </button>
          </div>
          <button class="btn btn-black" style="width:100%;padding:0.75rem;font-size:0.95rem;border-radius:10px;" @click="finish()">
            Entrar no app →
          </button>
        </template>

        <!-- Entrar na família -->
        <template v-else-if="familyMode === 'join'">
          <button class="ob-back" @click="familyMode = null">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M8 2L4 6l4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
            Voltar
          </button>
          <div class="login-field">
            <label>Código de convite</label>
            <input
              ref="joinCodeInput"
              v-model="joinCode"
              type="text"
              placeholder="A1B2C3D4"
              class="ob-code-input"
              @keydown.enter="doJoinFamily"
            />
          </div>
          <div v-if="err" class="login-err">{{ err }}</div>
          <button class="btn btn-black" style="width:100%;padding:0.75rem;font-size:0.95rem;border-radius:10px;" :disabled="loading" @click="doJoinFamily">
            {{ loading ? 'Entrando…' : 'Entrar →' }}
          </button>
        </template>

      </template>

      <!-- decorative colored blocks -->
      <div style="display:flex;gap:0.5rem;margin-top:1.75rem;justify-content:center;">
        <div v-for="c in ['var(--blue)','var(--yellow)','var(--orange)','var(--green)']" :key="c"
          :style="`width:9px;height:9px;border-radius:2px;background:${c};flex-shrink:0`" />
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { useAuthStore } from '../stores/auth'
import { randomBrandColor } from '../lib/brandColor'

const emit   = defineEmits(['done'])
const auth   = useAuthStore()
const accent = randomBrandColor()

const nameInput       = ref(null)
const familyNameInput = ref(null)
const joinCodeInput   = ref(null)
const step            = ref(1)
const copied          = ref(false)

onMounted(() => nextTick(() => nameInput.value?.focus()))
const firstName   = ref('')
const lastName    = ref('')
const familyMode  = ref(null)
const familyName  = ref('')
const joinCode    = ref('')
const createdCode = ref('')
const loading     = ref(false)
const err         = ref('')

async function toStep2() {
  if (!firstName.value.trim()) { err.value = 'Digite seu nome.'; return }
  loading.value = true
  err.value = ''
  try {
    await auth.updateProfile({
      first_name: firstName.value.trim(),
      last_name:  lastName.value.trim() || null,
    })
    step.value = 2
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

async function doCreateFamily() {
  if (!familyName.value.trim()) { err.value = 'Dê um nome para a família.'; return }
  loading.value = true
  err.value = ''
  try {
    await auth.createFamily(familyName.value.trim())
    createdCode.value = auth.profile?.family_id
      ? await fetchCode(auth.profile.family_id)
      : ''
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

async function fetchCode(familyId) {
  const { supabase } = await import('../lib/supabase')
  const { data } = await supabase
    .from('families').select('invite_code').eq('id', familyId).maybeSingle()
  return data?.invite_code || ''
}

async function doJoinFamily() {
  if (!joinCode.value.trim()) { err.value = 'Digite o código.'; return }
  loading.value = true
  err.value = ''
  try {
    await auth.joinFamily(joinCode.value)
    await finish()
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

function copyCode() {
  navigator.clipboard.writeText(createdCode.value)
  copied.value = true
  setTimeout(() => copied.value = false, 2000)
}

async function finish() {
  await auth.updateProfile({ onboarding_done: true })
  emit('done')
}
</script>

<style scoped>
/* ── Opções de família ── */
.ob-family-opts {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.ob-opt-btn {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  padding: 1rem;
  background: var(--surface-raised);
  border: 1.5px solid var(--beige-border);
  border-radius: 12px;
  cursor: pointer;
  text-align: left;
  font-family: 'DM Sans', sans-serif;
  width: 100%;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.ob-opt-btn:hover {
  border-color: var(--black);
  box-shadow: 0 4px 20px rgba(0,0,0,0.07);
  opacity: 1;
  transform: none;
}

.ob-opt-sq {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.ob-opt-text { flex: 1; min-width: 0; }
.ob-opt-text strong { font-size: 0.875rem; color: var(--black); display: block; font-weight: 700; }
.ob-opt-text span   { font-size: 0.73rem; color: var(--muted); margin-top: 0.1rem; display: block; }

.ob-opt-arrow { color: var(--muted2); flex-shrink: 0; }
.ob-opt-btn:hover .ob-opt-arrow { color: var(--black); }

/* ── Voltar ── */
.ob-back {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  background: none;
  border: none;
  font-size: 0.75rem;
  color: var(--muted);
  cursor: pointer;
  padding: 0;
  font-family: 'DM Sans', sans-serif;
  font-weight: 600;
  margin-bottom: 0.25rem;
}
.ob-back:hover { color: var(--black); opacity: 1; transform: none; }

/* ── Sucesso ── */
.ob-success {
  text-align: center;
  padding: 0.25rem 0 0.5rem;
}
.ob-success-icon {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(14,160,90,0.1);
  border: 1.5px solid rgba(14,160,90,0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 0.75rem;
}
.ob-success-title {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1.5rem;
  color: var(--black);
  letter-spacing: 0.03em;
}
.ob-success-sub {
  font-size: 0.78rem;
  color: var(--muted);
  margin-top: 0.2rem;
}

/* ── Código de convite ── */
.ob-invite-box {
  background: var(--beige);
  border: 1.5px solid var(--beige-border);
  border-radius: 12px;
  padding: 1.1rem 1rem 0.85rem;
  text-align: center;
}
.ob-invite-label {
  font-size: 0.62rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--muted);
  margin-bottom: 0.4rem;
}
.ob-invite-code {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2.6rem;
  letter-spacing: 0.35em;
  color: var(--black);
  line-height: 1;
  margin-bottom: 0.75rem;
}
.ob-copy-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--muted);
  background: var(--surface-raised);
  border: 1.5px solid var(--beige-border);
  border-radius: 7px;
  padding: 0.3rem 0.7rem;
  cursor: pointer;
  font-family: 'DM Sans', sans-serif;
  transition: all 0.15s;
}
.ob-copy-btn:hover { border-color: var(--black); color: var(--black); opacity: 1; transform: none; }

/* ── Input código (uppercase centrado) ── */
.ob-code-input {
  text-transform: uppercase;
  letter-spacing: 0.2em;
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1.4rem;
  text-align: center;
}

/* ── Pular ── */
.ob-skip {
  background: none;
  border: none;
  font-size: 0.73rem;
  color: var(--muted2);
  cursor: pointer;
  padding: 0;
  margin-top: 0.75rem;
  font-family: 'DM Sans', sans-serif;
  font-weight: 500;
  text-align: center;
  width: 100%;
  display: block;
}
.ob-skip:hover { color: var(--muted); opacity: 1; transform: none; }
</style>
