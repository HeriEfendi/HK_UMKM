<template>
  <ion-modal :is-open="isOpen" @didDismiss="$emit('update:isOpen', false)">
    <AppModalHeader
      :title="isEdit ? 'Edit Kontak' : 'Tambah Kontak'"
      @close="$emit('update:isOpen', false)"
    />

    <ion-content class="app-content-wrap">
      <div v-if="loading" class="loading-state text-center py-5">
        <ion-spinner />
      </div>
      <ion-card v-else class="mobile-card m-0">
        <ion-card-content class="form-stack">
          <AppInput
            v-model="user.name"
            label="Nama Kontak"
            placeholder="Nama pelanggan / supplier"
            required
            no-margin
          />
          <AppInput
            v-model="user.phone"
            label="Nomor WhatsApp / Telepon"
            type="tel"
            placeholder="08123456789"
            no-margin
          />
          <AppInput
            v-model="user.email"
            label="Email"
            type="email"
            placeholder="kontak@example.com"
            no-margin
          />
          <AppSelect
            v-model="user.role"
            label="Tipe Kontak"
            no-margin
            :options="[
              { label: 'Pelanggan', value: 'Pelanggan' },
              { label: 'Supplier / Pemasok', value: 'Supplier' },
              { label: 'Mitra Usaha', value: 'Mitra' },
              { label: 'Lainnya', value: 'Lainnya' }
            ]"
          />
        </ion-card-content>
      </ion-card>
    </ion-content>

    <AppModalFooter
      layout="single"
      submit-text="Simpan Kontak"
      :loading="saving"
      :disabled="saving || !user.name"
      @submit="saveUser"
    />
  </ion-modal>
</template>

<script>
import { ref, watch } from 'vue'
import { IonModal, IonContent, IonSpinner, IonCard, IonCardContent } from '@ionic/vue'
import { UsersRepository } from '@/db/usersRepository'
import { showAppToast } from '@/composables/useAppDialog'

export default {
  name: 'UsersEditModal',
  components: { IonModal, IonContent, IonSpinner, IonCard, IonCardContent },
  props: ['isOpen', 'userId'],
  emits: ['update:isOpen', 'saved'],
  setup(props, { emit }) {
    const isEdit = ref(!!props.userId)
    const user = ref({ name: '', phone: '', email: '', role: 'Pelanggan' })
    const loading = ref(false)
    const saving = ref(false)

    const fetchUser = async () => {
      if (!props.userId) {
        user.value = { name: '', phone: '', email: '', role: 'Pelanggan' }
        return
      }
      loading.value = true
      try {
        const found = await UsersRepository.getById(parseInt(props.userId))
        user.value = {
          name: '',
          phone: '',
          email: '',
          role: 'Pelanggan',
          ...found
        }
      } finally {
        loading.value = false
      }
    }

    watch(() => props.isOpen, (val) => {
      if (val) {
        isEdit.value = !!props.userId
        fetchUser()
      }
    })

    const saveUser = async () => {
      const name = String(user.value.name || '').trim()
      if (!name) {
        showAppToast('Nama kontak wajib diisi!', 'warning')
        return
      }
      saving.value = true
      try {
        const payload = {
          ...user.value,
          name,
          phone: String(user.value.phone || '').trim(),
          email: String(user.value.email || '').trim()
        }
        if (isEdit.value) {
          await UsersRepository.update(parseInt(props.userId), payload)
        } else {
          await UsersRepository.add(payload)
        }
        showAppToast(isEdit.value ? 'Kontak diperbarui!' : 'Kontak baru disimpan!', 'success')
        emit('saved')
        emit('update:isOpen', false)
      } finally {
        saving.value = false
      }
    }

    return { user, loading, saving, saveUser, isEdit }
  }
}
</script>
