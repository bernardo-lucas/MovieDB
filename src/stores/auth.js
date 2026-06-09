import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase } from '../lib/supabase'

export const useAuthStore = defineStore('auth', () => {
  const user           = ref(null)
  const profile        = ref(null)
  const profileLoading = ref(true)  // true até o primeiro fetch completar

  async function fetchProfile() {
    if (!user.value) { profileLoading.value = false; return }
    profileLoading.value = true
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.value.id)
      .maybeSingle()
    profile.value = data
    profileLoading.value = false
  }

  async function init() {
    const { data: { session } } = await supabase.auth.getSession()
    user.value = session?.user ?? null
    if (user.value) await fetchProfile()

    supabase.auth.onAuthStateChange((_event, session) => {
      user.value = session?.user ?? null
      if (user.value) fetchProfile()
      else { profile.value = null; profileLoading.value = false }
    })
  }

  async function login(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    user.value = data.user
    await fetchProfile()
  }

  async function logout() {
    await supabase.auth.signOut()
    user.value = null
    profile.value = null
  }

  async function updateProfile(data) {
    const { error } = await supabase
      .from('profiles')
      .update(data)
      .eq('id', user.value.id)
    if (error) throw error
    // Atualiza local sem re-setar profileLoading (evita destruir componentes ativos)
    profile.value = { ...profile.value, ...data }
  }

  async function createFamily(name) {
    const { data, error } = await supabase
      .from('families')
      .insert({ name, created_by: user.value.id })
      .select('id')
      .single()
    if (error) throw error
    await updateProfile({ family_id: data.id })
    return data.id
  }

  async function joinFamily(inviteCode) {
    const { data, error } = await supabase
      .from('families')
      .select('id, name')
      .eq('invite_code', inviteCode.trim().toUpperCase())
      .maybeSingle()
    if (error) throw error
    if (!data) throw new Error('Código inválido ou família não encontrada.')
    await updateProfile({ family_id: data.id })
    return data
  }

  function displayName(u) {
    if (!u) return 'Usuário'
    if (u.first_name) return u.first_name
    return u.email?.split('@')[0] || 'Usuário'
  }

  return {
    user, profile, profileLoading,
    init, login, logout,
    fetchProfile, updateProfile,
    createFamily, joinFamily,
    displayName,
  }
})
