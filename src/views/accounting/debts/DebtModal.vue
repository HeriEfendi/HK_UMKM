<template>
  <ion-modal :is-open="isOpen" @didDismiss="$emit('update:isOpen', false)" class="debt-form-modal">
    <AppModalHeader
      :title="debtId ? 'Edit Catatan' : (form.type === 'receivable' ? 'Tambah Piutang / Kasbon' : 'Tambah Utang Baru')"
      @close="$emit('update:isOpen', false)"
    />

    <ion-content class="app-content-wrap bg-light ion-padding">
      <div class="mobile-card p-4 shadow-sm mb-3">
        <AppOptionGroup
          v-model="form.type"
          label="Tipe Catatan"
          size="sm"
          :options="[
            { label: '📥 Piutang (Kasbon Pelanggan)', value: 'receivable', activeVariant: 'success' },
            { label: '📤 Utang Saya (Kewajiban)', value: 'payable' }
          ]"
          :hint="form.type === 'receivable' ? 'Catatan pelanggan yang kasbon / berutang ke usaha Anda.' : 'Kewajiban utang yang harus Anda bayar ke pihak lain.'"
        />

        <div class="form-stack">
          <AppInput
            v-model="form.lender"
            :label="form.type === 'receivable' ? 'Nama Pelanggan / Peminjam' : 'Pemberi Utang / Lembaga'"
            :placeholder="form.type === 'receivable' ? 'Contoh: Bpk. Budi, Bu Siti' : 'Contoh: Bank BCA, Supplier, Teman'"
            required
            no-margin
          />

          <AppInput
            v-if="form.type === 'receivable'"
            v-model="form.phone"
            label="No. WhatsApp Pelanggan (Opsional)"
            type="tel"
            placeholder="Contoh: 081234567890 (untuk kirim pengingat)"
            no-margin
          />

          <NumberInput
            v-model="form.amount"
            :label="form.type === 'receivable' ? 'Total Kasbon / Piutang (Rp)' : 'Jumlah Total Utang (Rp)'"
            placeholder="0"
            required
            no-margin
          />

          <AppToggle
            v-model="form.hasDueDate"
            label="Tentukan Tanggal Jatuh Tempo?"
            subtitle="Batas waktu pelunasan yang disepakati"
            card
            no-margin
          >
            <AppInput
              v-if="form.hasDueDate"
              v-model="form.dueDate"
              label="Tanggal Batas Jatuh Tempo"
              type="date"
              no-margin
            />
            <div v-else class="text-xs text-muted fst-italic">
              * Bebas / Tanpa batas jatuh tempo tertentu.
            </div>
          </AppToggle>

          <!-- Skema Pembayaran: Sekaligus vs Dicicil -->
          <div class="app-toggle-card p-3">
            <AppOptionGroup
              v-model="form.paymentType"
              label="Skema / Rencana Pembayaran"
              size="sm"
              :no-margin="form.paymentType !== 'installment'"
              :options="[
                { label: 'Bayar Sekaligus', value: 'full' },
                { label: 'Dicicil / Terjadwal', value: 'installment' }
              ]"
            />

            <div v-if="form.paymentType === 'installment'" class="d-flex flex-column gap-3 pt-2 border-top">
              <AppSelect
                v-model="form.installmentFrequency"
                label="Frekuensi Jadwal Pembayaran"
                no-margin
                :options="[
                  { label: 'Setiap Bulan (Bulanan)', value: 'monthly' },
                  { label: 'Setiap Minggu (Mingguan)', value: 'weekly' },
                  { label: '3 Bulan Sekali (Per Kuartal)', value: 'quarterly' },
                  { label: 'Fleksibel / Sesuai Kesepakatan', value: 'custom' }
                ]"
              />

              <AppInput
                v-if="form.installmentFrequency === 'monthly'"
                v-model.number="form.payDayOfMonth"
                label="Jadwal Bayar Setiap Tanggal"
                type="number"
                :min="1"
                :max="31"
                prefix="Setiap Tanggal"
                suffix="Tiap Bulan"
                placeholder="Contoh: 5"
                no-margin
              />

              <NumberInput
                v-model="form.installmentAmount"
                label="Estimasi Nominal per Cicilan (Opsional)"
                placeholder="Contoh: 500.000"
                no-margin
              />
            </div>
          </div>

          <AppSelect
            v-model="form.status"
            label="Status Pelunasan"
            no-margin
            :options="[
              { label: 'Belum Lunas', value: 'Belum Lunas' },
              { label: 'Lunas Penuh', value: 'Lunas' }
            ]"
          />

          <AppTextarea
            v-model="form.notes"
            :label="form.type === 'receivable' ? 'Rincian Barang / Catatan Kasbon' : 'Catatan / Keterangan (Opsional)'"
            :rows="2"
            :placeholder="form.type === 'receivable' ? 'Contoh: Ambil beras 5kg dan telur 1kg' : 'Contoh: Rekening tujuan transfer BCA 1234567, dll'"
            no-margin
          />
        </div>
      </div>
    </ion-content>

    <AppModalFooter
      layout="single"
      :submit-text="`Simpan ${debtId ? 'Perubahan' : (form.type === 'receivable' ? 'Piutang' : 'Utang')}`"
      :loading="submitting"
      :disabled="!form.lender?.trim() || !form.amount || Number(form.amount) <= 0 || submitting"
      @submit="save"
    />
  </ion-modal>
</template>

<script>
import { ref, reactive, watch } from 'vue'
import { IonModal, IonContent } from '@ionic/vue'
import { debtsRepo } from '../../../db/repositories'
import { showAppToast } from '../../../composables/useAppDialog'

export default {
  name: 'DebtModal',
  components: {
    IonModal,
    IonContent
  },
  props: {
    isOpen: Boolean,
    debtId: Number,
    initialType: {
      type: String,
      default: 'payable'
    }
  },
  emits: ['update:isOpen', 'saved'],
  setup(props, { emit }) {
    const submitting = ref(false)
    const getLocalDateStr = (d = new Date()) => {
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    }

    const form = reactive({
      type: 'payable',
      lender: '',
      phone: '',
      amount: null,
      hasDueDate: true,
      dueDate: getLocalDateStr(),
      paymentType: 'full',
      installmentFrequency: 'monthly',
      payDayOfMonth: 5,
      installmentAmount: null,
      status: 'Belum Lunas',
      notes: ''
    })

    const load = async () => {
      if (props.debtId) {
        const data = await debtsRepo.getById(props.debtId)
        if (data) {
          form.type = data.type || 'payable'
          form.lender = data.lender || ''
          form.phone = data.phone || ''
          form.amount = data.amount || 0
          form.hasDueDate = Boolean(data.dueDate)
          form.dueDate = data.dueDate ? String(data.dueDate).slice(0, 10) : getLocalDateStr()
          form.paymentType = data.paymentType || (data.installmentFrequency ? 'installment' : 'full')
          form.installmentFrequency = data.installmentFrequency || 'monthly'
          form.payDayOfMonth = data.payDayOfMonth || 5
          form.installmentAmount = data.installmentAmount || null
          form.status = data.status || 'Belum Lunas'
          form.notes = data.notes || ''
        }
      } else {
        form.type = props.initialType || 'payable'
        form.lender = ''
        form.phone = ''
        form.amount = null
        form.hasDueDate = false
        form.dueDate = getLocalDateStr()
        form.paymentType = 'full'
        form.installmentFrequency = 'monthly'
        form.payDayOfMonth = 5
        form.installmentAmount = null
        form.status = 'Belum Lunas'
        form.notes = ''
      }
    }

    watch(() => props.isOpen, (val) => {
      if (val) load()
    })

    const save = async () => {
      if (submitting.value) return
      if (!form.lender?.trim() || !form.amount || Number(form.amount) <= 0) {
        showAppToast('Nama pihak dan nominal wajib diisi!', 'warning')
        return
      }
      submitting.value = true
      try {
        const payload = {
          type: form.type || 'payable',
          lender: form.lender.trim(),
          phone: form.phone ? form.phone.trim() : '',
          amount: Number(form.amount),
          dueDate: form.hasDueDate && form.dueDate ? form.dueDate : null,
          paymentType: form.paymentType,
          installmentFrequency: form.paymentType === 'installment' ? form.installmentFrequency : null,
          payDayOfMonth: form.paymentType === 'installment' ? Number(form.payDayOfMonth || 5) : null,
          installmentAmount: form.paymentType === 'installment' && form.installmentAmount ? Number(form.installmentAmount) : null,
          status: form.status,
          notes: form.notes ? form.notes.trim() : ''
        }

        if (props.debtId) {
          const currentData = await debtsRepo.getById(props.debtId)
          await debtsRepo.update(props.debtId, {
            ...currentData,
            ...payload
          })
          showAppToast('Data catatan berhasil diperbarui!', 'success')
        } else {
          await debtsRepo.add({
            ...payload,
            installments: [],
            paidAmount: form.status === 'Lunas' ? Number(form.amount) : 0
          })
          showAppToast(payload.type === 'receivable' ? 'Piutang kasbon berhasil dicatat!' : 'Utang berhasil dicatat!', 'success')
        }

        emit('saved')
        emit('update:isOpen', false)
      } finally {
        submitting.value = false
      }
    }

    return { form, submitting, save }
  }
}
</script>

<style scoped>
.debt-form-modal {
  --max-width: 540px;
}
</style>
