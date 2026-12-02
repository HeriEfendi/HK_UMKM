<template>
  <ion-modal :is-open="isOpen" @didDismiss="$emit('update:isOpen', false)">
    <AppModalHeader
      :title="incomeId ? 'Edit Pendapatan' : 'Tambah Pendapatan'"
      @close="$emit('update:isOpen', false)"
    />

    <ion-content class="app-content-wrap bg-light ion-padding">
      <div class="mobile-card p-4">
        <div class="form-stack">
          <AppInput
            v-model="form.description"
            label="Deskripsi"
            placeholder="Contoh: Gaji, Penjualan"
            required
          />

          <NumberInput
            v-model="form.amount"
            label="Jumlah (Rp)"
            placeholder="0"
            required
          />

          <AppInput
            v-model="form.date"
            label="Tanggal"
            type="date"
            required
          />

          <AppSelect
            v-model="form.category"
            label="Kategori Pemasukan (M-05)"
            :options="categories"
            allow-custom
            custom-label="Tulis Nama Kategori Kustom"
            custom-placeholder="Contoh: Sponsor Event, Royalti"
            no-margin
          />
        </div>
      </div>
    </ion-content>

    <AppModalFooter
      layout="single"
      :submit-text="`Simpan ${incomeId ? 'Perubahan' : 'Pendapatan'}`"
      :disabled="!form.description || form.amount <= 0"
      @submit="save"
    />
  </ion-modal>
</template>

<script>
import { watch, reactive } from 'vue'
import { IonModal, IonContent } from '@ionic/vue'
import { incomesRepo } from '../../../db/repositories'

export default {
  name: 'IncomeModal',
  components: { IonModal, IonContent },
  props: {
    isOpen: Boolean,
    incomeId: Number
  },
  emits: ['update:isOpen', 'saved'],
  setup(props, { emit }) {
    const categories = [
      'Penjualan Toko / POS',
      'Pesanan / Pre-Order / Catering',
      'Jasa & Layanan',
      'Komisi / Titip Jual (Konsinyasi)',
      'Modal Pemilik / Investasi',
      'Gaji / Upah',
      'Hadiah / Bonus',
      'Lain-lain'
    ]

    const form = reactive({
      description: '',
      amount: null,
      date: new Date().toISOString().slice(0, 10),
      category: 'Penjualan Toko / POS'
    })

    const load = async () => {
      if (props.incomeId) {
        const data = await incomesRepo.getById(props.incomeId)
        if (data) {
          form.description = data.description || ''
          form.amount = data.amount || 0
          form.date = (data.date || new Date().toISOString()).slice(0, 10)
          form.category = data.category || 'Penjualan Toko / POS'
        }
      } else {
        form.description = ''
        form.amount = null
        form.date = new Date().toISOString().slice(0, 10)
        form.category = 'Penjualan Toko / POS'
      }
    }

    watch(() => props.isOpen, (val) => {
      if (val) load()
    })

    const save = async () => {
      const payload = {
        ...form,
        category: String(form.category || '').trim() || 'Lain-lain',
        amount: Number(form.amount)
      }
      if (props.incomeId) {
        await incomesRepo.update(props.incomeId, payload)
      } else {
        await incomesRepo.add(payload)
      }
      emit('saved')
      emit('update:isOpen', false)
    }

    return { form, categories, save }
  }
}
</script>
