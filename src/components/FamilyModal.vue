<template>
  <Teleport to="body">
    <div class="overlay-backdrop" @click.self="emit('close')">
      <div class="overlay-panel family-modal">
        <button class="overlay-close" @click="emit('close')">✕</button>

        <div class="fm-header">
          <span class="title-sq" style="background:var(--yellow)"></span>
          <h2>Família</h2>
        </div>

        <template v-if="hasFamily">
          <div class="fm-in-family">
            <p class="fm-family-name">{{ familyName }}</p>
            <div class="fm-invite-box">
              <p class="fm-invite-label">Código de convite</p>
              <div class="fm-invite-code">{{ inviteCode }}</div>
              <button class="fm-copy-btn" @click="copyCode">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><rect x="4" y="4" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M1 8V2a1 1 0 011-1h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                {{ copied ? 'Copiado!' : 'Copiar código' }}
              </button>
            </div>
            <div v-if="members.length" class="fm-members">
              <p class="fm-members-label">Membros</p>
              <button v-for="m in members" :key="m.id" class="fm-member" @click="emit('view-profile', m.id)">
                <span class="fm-member-av">
                  <img v-if="m.avatar_url" :src="m.avatar_url" alt="" />
                  <template v-else>{{ (m.first_name?.[0] || m.email?.[0] || '?').toUpperCase() }}</template>
                </span>
                <span class="fm-member-name">
                  {{ m.first_name || m.email?.split('@')[0] }}{{ m.last_name ? ' ' + m.last_name : '' }}
                  <em v-if="m.id === auth.user?.id">(você)</em>
                </span>
                <svg class="fm-opt-arrow" width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M4 7h6M7 4l3 3-3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </button>
            </div>
            <button class="fm-leave" @click="leaveFamily">{{ leaving ? 'Saindo…' : 'Sair da família' }}</button>
          </div>
        </template>

        <template v-else-if="!mode">
          <div class="fm-opts">
            <button class="fm-opt-btn" @click="mode = 'create'">
              <span class="fm-opt-sq" style="background:var(--blue)">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M7 1v12M1 7h12" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </span>
              <div class="fm-opt-text">
                <strong>Criar família</strong>
                <span>Crie um grupo e convide membros via código</span>
              </div>
              <svg class="fm-opt-arrow" width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M4 7h6M7 4l3 3-3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>

            <button class="fm-opt-btn" @click="mode = 'join'">
              <span class="fm-opt-sq" style="background:var(--green)">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M1 7h8M6 4l3 3-3 3" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                  <path d="M10 2h2a1 1 0 011 1v8a1 1 0 01-1 1h-2" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>
                </svg>
              </span>
              <div class="fm-opt-text">
                <strong>Entrar com código</strong>
                <span>Insira o código recebido para participar</span>
              </div>
              <svg class="fm-opt-arrow" width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M4 7h6M7 4l3 3-3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
          </div>
        </template>

        <template v-else-if="mode === 'create' && !createdCode">
          <button class="fm-back" @click="mode = null">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M8 2L4 6l4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
            Voltar
          </button>
          <div class="login-field">
            <label>Nome da família</label>
            <input ref="nameInput" v-model="familyNameInput" type="text" placeholder="Ex: Silva Family…" @keydown.enter="doCreate" />
          </div>
          <div v-if="err" class="login-err">{{ err }}</div>
          <button class="btn btn-black" style="width:100%;padding:0.75rem;border-radius:10px;" :disabled="loading" @click="doCreate">
            {{ loading ? 'Criando…' : 'Criar família →' }}
          </button>
        </template>

        <template v-else-if="mode === 'create' && createdCode">
          <div class="fm-success">
            <div class="fm-success-icon">
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                <path d="M4 11l5 5 9-9" stroke="var(--green)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </div>
            <p class="fm-success-title">Família criada!</p>
            <p class="fm-success-sub">Compartilhe o código para convidar pessoas</p>
          </div>
          <div class="fm-invite-box">
            <p class="fm-invite-label">Código de convite</p>
            <div class="fm-invite-code">{{ createdCode }}</div>
            <button class="fm-copy-btn" @click="copyCode">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><rect x="4" y="4" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M1 8V2a1 1 0 011-1h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
              {{ copied ? 'Copiado!' : 'Copiar código' }}
            </button>
          </div>
          <button class="btn btn-black" style="width:100%;padding:0.75rem;border-radius:10px;margin-top:0.75rem;" @click="emit('close')">
            Fechar
          </button>
        </template>

        <template v-else-if="mode === 'join'">
          <button class="fm-back" @click="mode = null">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M8 2L4 6l4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
            Voltar
          </button>
          <div class="login-field">
            <label>Código de convite</label>
            <input v-model="joinCode" type="text" placeholder="A1B2C3D4" class="fm-code-input" @keydown.enter="doJoin" />
          </div>
          <div v-if="err" class="login-err">{{ err }}</div>
          <button class="btn btn-black" style="width:100%;padding:0.75rem;border-radius:10px;" :disabled="loading" @click="doJoin">
            {{ loading ? 'Entrando…' : 'Entrar →' }}
          </button>
        </template>

      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth'
import { supabase } from '../lib/supabase'

const props = defineProps({ allUsers: { type: Array, default: () => [] } })
const emit = defineEmits(['close', 'changed', 'view-profile'])
const auth = useAuthStore()

const members = computed(() => {
  const fid = auth.profile?.family_id
  if (!fid) return []
  return (props.allUsers || []).filter(u => u.family_id === fid)
})

const mode            = ref(null)
const familyNameInput = ref('')
const joinCode        = ref('')
const createdCode     = ref('')
const inviteCode      = ref('')
const familyName      = ref('')
const copied          = ref(false)
const loading         = ref(false)
const leaving         = ref(false)
const err             = ref('')

const hasFamily = ref(!!auth.profile?.family_id)

onMounted(async () => {
  if (hasFamily.value) {
    const { data } = await supabase
      .from('families')
      .select('name, invite_code')
      .eq('id', auth.profile.family_id)
      .maybeSingle()
    if (data) {
      familyName.value = data.name
      inviteCode.value = data.invite_code
    }
  }
})

async function doCreate() {
  if (!familyNameInput.value.trim()) { err.value = 'Dê um nome para a família.'; return }
  loading.value = true
  err.value = ''
  try {
    const familyId = await auth.createFamily(familyNameInput.value.trim())
    const { data } = await supabase.from('families').select('invite_code').eq('id', familyId).maybeSingle()
    createdCode.value = data?.invite_code || ''
    hasFamily.value = true
    emit('changed')
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

async function doJoin() {
  if (!joinCode.value.trim()) { err.value = 'Digite o código.'; return }
  loading.value = true
  err.value = ''
  try {
    await auth.joinFamily(joinCode.value)
    emit('changed')
    window.location.reload()
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

async function leaveFamily() {
  leaving.value = true
  try {
    await auth.updateProfile({ family_id: null })
    hasFamily.value = false
    emit('changed')
  } catch (e) {
    err.value = e.message
  } finally {
    leaving.value = false
  }
}

function copyCode() {
  navigator.clipboard.writeText(inviteCode.value || createdCode.value)
  copied.value = true
  setTimeout(() => copied.value = false, 2000)
}
</script>

<style scoped>
.family-modal {
  max-width: 420px;
  padding: 1.75rem;
}

.fm-header {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 1.5rem;
  padding-right: 2.5rem;
}
.fm-header h2 { font-size: 1.5rem; margin: 0; }

/* ── Opções ── */
.fm-opts { display: flex; flex-direction: column; gap: 0.5rem; }

.fm-opt-btn {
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
.fm-opt-btn:hover {
  border-color: var(--black);
  box-shadow: 0 4px 20px rgba(0,0,0,0.07);
  opacity: 1;
  transform: none;
}
.fm-opt-sq {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.fm-opt-text { flex: 1; min-width: 0; }
.fm-opt-text strong { font-size: 0.875rem; color: var(--black); display: block; font-weight: 700; }
.fm-opt-text span { font-size: 0.73rem; color: var(--muted); margin-top: 0.1rem; display: block; }
.fm-opt-arrow { color: var(--muted2); flex-shrink: 0; }
.fm-opt-btn:hover .fm-opt-arrow { color: var(--black); }

/* ── Voltar ── */
.fm-back {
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
  margin-bottom: 0.75rem;
}
.fm-back:hover { color: var(--black); opacity: 1; transform: none; }

/* ── Sucesso ── */
.fm-success {
  text-align: center;
  padding: 0.25rem 0 0.75rem;
}
.fm-success-icon {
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
.fm-success-title {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1.5rem;
  color: var(--black);
  letter-spacing: 0.03em;
}
.fm-success-sub { font-size: 0.78rem; color: var(--muted); margin-top: 0.2rem; }

/* ── Família existente ── */
.fm-in-family { display: flex; flex-direction: column; gap: 1rem; }
.fm-family-name {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1.4rem;
  color: var(--black);
  letter-spacing: 0.04em;
}

/* ── Membros ── */
.fm-members { display: flex; flex-direction: column; gap: 0.3rem; }
.fm-members-label {
  font-size: 0.62rem; font-weight: 700; text-transform: uppercase;
  letter-spacing: 0.12em; color: var(--muted); margin-bottom: 0.15rem;
}
.fm-member {
  display: flex; align-items: center; gap: 0.65rem; width: 100%;
  background: var(--surface-raised); border: 1.5px solid var(--beige-border);
  border-radius: 10px; padding: 0.5rem 0.7rem; cursor: pointer;
  font-family: 'DM Sans', sans-serif; text-align: left; transition: border-color 0.15s;
}
.fm-member:hover { border-color: var(--black); opacity: 1; transform: none; }
.fm-member-av {
  width: 30px; height: 30px; border-radius: 50%; flex-shrink: 0; overflow: hidden;
  background: var(--fill-strong); color: #fff; font-size: 0.72rem; font-weight: 700;
  display: flex; align-items: center; justify-content: center;
}
.fm-member-av img { width: 100%; height: 100%; object-fit: cover; }
.fm-member-name { flex: 1; min-width: 0; font-size: 0.84rem; font-weight: 600; color: var(--black); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fm-member-name em { font-style: normal; color: var(--muted2); font-weight: 500; font-size: 0.74rem; }

/* ── Código ── */
.fm-invite-box {
  background: var(--beige);
  border: 1.5px solid var(--beige-border);
  border-radius: 12px;
  padding: 1.1rem 1rem 0.85rem;
  text-align: center;
}
.fm-invite-label {
  font-size: 0.62rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--muted);
  margin-bottom: 0.4rem;
}
.fm-invite-code {
  font-family: 'Bebas Neue', sans-serif;
  font-size: 2.6rem;
  letter-spacing: 0.35em;
  color: var(--black);
  line-height: 1;
  margin-bottom: 0.75rem;
}
.fm-copy-btn {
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
.fm-copy-btn:hover { border-color: var(--black); color: var(--black); opacity: 1; transform: none; }

/* ── Input código ── */
.fm-code-input {
  text-transform: uppercase;
  letter-spacing: 0.2em;
  font-family: 'Bebas Neue', sans-serif;
  font-size: 1.4rem;
  text-align: center;
}

/* ── Sair ── */
.fm-leave {
  background: none;
  border: none;
  font-size: 0.75rem;
  color: var(--muted);
  cursor: pointer;
  padding: 0;
  text-decoration: underline;
  font-family: 'DM Sans', sans-serif;
  text-align: left;
}
.fm-leave:hover { color: var(--red); opacity: 1; transform: none; }
</style>
