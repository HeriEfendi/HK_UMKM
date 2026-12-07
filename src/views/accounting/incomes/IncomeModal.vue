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
          />

          <AppSelect
            v-model="form.accountId"
            label="Masuk ke Akun / Rekening (Opsional)"
            :options="accountOptions"
            :hint="form.accountId ? 'Memilih rekening akan otomatis menambah saldo tabungan terkait.' : ''"
            no-margin
          />
        </div>
      </div>
    </ion-content>

    <AppModalFooter
      layout="single"
      :submit-text="`Simpan ${incomeId ? 'Perubahan' : 'Pendapatan'}`"
      :loading="submitting"
      :disabled="!form.description?.trim() || Number(form.amount || 0) <= 0 || submitting"
      @submit="save"
    />
  </ion-modal>
</template>

<script>
import { ref, computed, watch, reactive } from 'vue'
import { IonModal, IonContent } from '@ionic/vue'
import { incomesRepo, savingAccountsRepo, savingTransactionsRepo } from '../../../db/repositories'
import { showAppToast } from '../../../composables/useAppDialog'

export default {
  name: 'IncomeModal',
  components: { IonModal, IonContent },
  props: {
    isOpen: Boolean,
    incomeId: Number
  },
  emits: ['update:isOpen', 'saved'],
  setup(props, { emit }) {
    const submitting = ref(false)
    const accounts = ref([])
    const accountBalances = ref({})

    const getLocalDateStr = (d = new Date()) => {
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    }

    const formatPrice = (price) =>
      new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(price || 0))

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
      date: getLocalDateStr(),
      category: 'Penjualan Toko / POS',
      accountId: null,
      savingTxId: null
    })

    const accountOptions = computed(() => [
      { label: '-- Tidak Dicatat ke Tabungan --', value: null },
      ...accounts.value.map((acc) => ({
        label: `${acc.name} (${formatPrice(accountBalances.value[acc.id] || 0)})`,
        value: acc.id
      }))
    ])

    const load = async () => {
      const [accList, txList] = await Promise.all([
        savingAccountsRepo.getAll().catch(() => []),
        savingTransactionsRepo.getAll().catch(() => [])
      ])
      const balances = {}
      accList.forEach((a) => { balances[a.id] = 0 })
      txList.forEach((tx) => {
        if (balances[tx.accountId] === undefined) balances[tx.accountId] = 0
        if (tx.type === 'DEPOSIT') balances[tx.accountId] += Number(tx.amount || 0)
        else if (tx.type === 'WITHDRAWAL') balances[tx.accountId] -= Number(tx.amount || 0)
      })
      accounts.value = accList
      accountBalances.value = balances

      if (props.incomeId) {
        const data = await incomesRepo.getById(props.incomeId)
        if (data) {
          form.description = data.description || ''
          form.amount = data.amount || 0
          form.date = (data.date || getLocalDateStr()).slice(0, 10)
          form.category = data.category || 'Penjualan Toko / POS'
          form.accountId = data.accountId || null
          form.savingTxId = data.savingTxId || null
        }
      } else {
        form.description = ''
        form.amount = null
        form.date = getLocalDateStr()
        form.category = 'Penjualan Toko / POS'
        form.accountId = null
        form.savingTxId = null
      }
    }

    watch(() => props.isOpen, (val) => {
      if (val) load()
    })

    const save = async () => {
      if (submitting.value) return
      const desc = String(form.description || '').trim()
      const amt = Number(form.amount || 0)
      if (!desc || !Number.isFinite(amt) || amt <= 0) {
        showAppToast('Deskripsi dan jumlah pendapatan wajib diisi!', 'warning')
        return
      }
      submitting.value = true
      try {
        const payload = {
          description: desc,
          amount: amt,
          date: form.date || getLocalDateStr(),
          category: String(form.category || '').trim() || 'Lain-lain',
          accountId: form.accountId ? Number(form.accountId) : null,
          savingTxId: form.savingTxId || null
        }

        if (props.incomeId) {
          if (payload.savingTxId) {
            if (payload.accountId) {
              const updated = await savingTransactionsRepo.update(payload.savingTxId, {
                accountId: payload.accountId,
                amount: payload.amount,
                date: payload.date,
                description: `Pendapatan: ${payload.description}`
              })
              if (!updated) {
                const tx = await savingTransactionsRepo.add({
                  accountId: payload.accountId,
                  type: 'DEPOSIT',
                  amount: payload.amount,
                  date: payload.date,
                  category: 'Pendapatan',
                  description: `Pendapatan: ${payload.description}`
                })
                payload.savingTxId = tx.id
              }
            } else {
              await savingTransactionsRepo.delete(payload.savingTxId)
              payload.savingTxId = null
            }
          } else if (payload.accountId) {
            const tx = await savingTransactionsRepo.add({
              accountId: payload.accountId,
              type: 'DEPOSIT',
              amount: payload.amount,
              date: payload.date,
              category: 'Pendapatan',
              description: `Pendapatan: ${payload.description}`
            })
            payload.savingTxId = tx.id
          }
          await incomesRepo.update(props.incomeId, payload)
        } else {
          if (payload.accountId) {
            const tx = await savingTransactionsRepo.add({
              accountId: payload.accountId,
              type: 'DEPOSIT',
              amount: payload.amount,
              date: payload.date,
              category: 'Pendapatan',
              description: `Pendapatan: ${payload.description}`
            })
            payload.savingTxId = tx.id
          }
          await incomesRepo.add(payload)
        }
        showAppToast(props.incomeId ? 'Pendapatan berhasil diperbarui!' : 'Pendapatan berhasil dicatat!', 'success')
        emit('saved')
        emit('update:isOpen', false)
      } finally {
        submitting.value = false
      }
    }

    return { form, categories, accountOptions, submitting, save }
  }
}
</script>
