<template>
  <ion-modal :is-open="isOpen" @didDismiss="closeModal">
    <AppModalHeader title="Pembayaran POS" @close="closeModal" />

    <ion-content class="ion-padding bg-light">
      <!-- Total Bill Banner -->
      <div class="mobile-card p-3 mb-3">
        <div class="text-center py-2">
          <small class="text-muted text-uppercase fw-bold text-xs d-block">Total Tagihan</small>
          <div class="fs-2 fw-black text-indigo">{{ formatPrice(grandTotal) }}</div>
          <small v-if="itemCount > 0" class="text-muted text-xs">{{ itemCount }} item di keranjang</small>
        </div>
      </div>

      <!-- Payment Method Selector -->
      <div class="mobile-card p-3 mb-3">
        <AppOptionGroup
          v-model="paymentMethod"
          label="Metode Pembayaran"
          layout="grid"
          :columns="2"
          :options="[
            { label: 'Tunai', emoji: '💵', value: 'cash', activeVariant: 'teal' },
            { label: 'QRIS', emoji: '📱', value: 'qris', activeVariant: 'teal' },
            { label: 'Transfer', emoji: '🏦', value: 'transfer', activeVariant: 'teal' },
            { label: 'Debit/Kartu', emoji: '💳', value: 'card', activeVariant: 'teal' },
            { label: 'Kasbon / Tempo', emoji: '📝', value: 'credit', activeVariant: 'indigo' }
          ]"
          @change="onMethodChange"
        />

        <!-- CASH PAYMENT -->
        <div v-if="paymentMethod === 'cash'">
          <NumberInput
            v-model="amountPaid"
            label="Uang Diterima (Tunai)"
            input-class="form-control app-control fs-6 fw-bold text-dark"
          />

          <div class="mb-3">
            <div class="d-flex flex-wrap gap-1">
              <AppButton variant="primary" size="xs" @click="amountPaid = grandTotal">Uang Pas</AppButton>
              <AppButton variant="warning" size="xs" @click="roundUpCash">Bulatkan</AppButton>
              <AppButton variant="outline" size="xs" @click="addQuickCash(10000)">+10k</AppButton>
              <AppButton variant="outline" size="xs" @click="addQuickCash(20000)">+20k</AppButton>
              <AppButton variant="outline" size="xs" @click="addQuickCash(50000)">+50k</AppButton>
              <AppButton variant="outline" size="xs" @click="amountPaid = 50000">50k</AppButton>
              <AppButton variant="outline" size="xs" @click="amountPaid = 100000">100k</AppButton>
              <AppButton variant="outline" size="xs" @click="amountPaid = 200000">200k</AppButton>
            </div>
          </div>

          <div
            class="d-flex justify-content-between align-items-center p-3 rounded-3 mb-3 border"
            :class="changeAmount >= 0 ? 'bg-success bg-opacity-10 border-success border-opacity-25' : 'bg-danger bg-opacity-10 border-danger border-opacity-25'"
          >
            <span class="fw-semibold text-dark">Kembalian:</span>
            <span class="fs-6 fw-black" :class="changeAmount >= 0 ? 'text-success' : 'text-danger'">
              {{ changeAmount >= 0 ? formatPrice(changeAmount) : 'Kurang ' + formatPrice(Math.abs(changeAmount)) }}
            </span>
          </div>
        </div>

        <!-- NON-CASH (QRIS / TRANSFER / CARD) -->
        <div v-else-if="paymentMethod !== 'credit'">
          <div class="alert-info-box mb-3">
            <div class="d-flex align-items-start gap-2">
              <span>{{ paymentMethod === 'qris' ? '📱' : (paymentMethod === 'transfer' ? '🏦' : '💳') }}</span>
              <div class="text-xs text-primary">
                <strong>{{ nonCashTitle }}:</strong> Nominal pembayaran otomatis disamakan dengan tagihan ({{ formatPrice(grandTotal) }}).
                <div v-if="selectedAccountObj" class="mt-1 fw-semibold text-dark">
                  Tujuan: {{ selectedAccountObj.name }}
                  <span v-if="selectedAccountObj.accountNumber">({{ selectedAccountObj.accountNumber }})</span>
                </div>
              </div>
            </div>
          </div>

          <AppInput
            v-model="paymentReference"
            :label="referenceLabel"
            :placeholder="referencePlaceholder"
            size="sm"
          />
        </div>

        <!-- CREDIT / KASBON -->
        <div v-else>
          <div class="alert-info-box mb-3">
            <div class="d-flex align-items-start gap-2">
              <span>📝</span>
              <div class="text-xs text-primary">
                <strong>Kasbon / Piutang Pelanggan:</strong> Sisa tagihan yang belum dibayar otomatis tercatat di menu <strong>Utang &amp; Piutang</strong>.
              </div>
            </div>
          </div>

          <NumberInput
            v-model="amountPaid"
            label="Uang Muka / DP (Opsional)"
            placeholder="0"
            hint="Isi 0 jika belum ada pembayaran DP."
          />

          <div class="d-flex justify-content-between align-items-center p-2 px-3 rounded-3 bg-light border mb-3">
            <span class="text-xs fw-semibold text-muted">Sisa Piutang Dicatat:</span>
            <span class="fw-black text-indigo">{{ formatPrice(remainingDebt) }}</span>
          </div>

          <AppInput
            v-model="dueDate"
            label="Tanggal Jatuh Tempo"
            type="date"
            size="sm"
          />
        </div>

        <!-- Real Destination Account (Tabungan / Kas / Bank / E-Wallet) -->
        <div v-if="paymentMethod !== 'credit' || Number(amountPaid || 0) > 0">
          <AppSelect
            v-model="targetAccountId"
            label="Simpan Dana Masuk ke Akun"
            :options="accountSelectOptions"
            :hint="accounts.length === 0 ? 'Belum ada akun di menu Tabungan. Buat akun agar saldo otomatis bertambah.' : 'Saldo akun di menu Tabungan akan bertambah otomatis.'"
            no-margin
          />
        </div>
      </div>

      <!-- Customer Selection (Real Contacts) -->
      <div class="mobile-card p-3 mb-3">
        <AppSelect
          v-model="selectedCustomerKey"
          :label="paymentMethod === 'credit' ? 'Pelanggan (Wajib untuk Kasbon)' : 'Pelanggan (Opsional)'"
          :required="paymentMethod === 'credit'"
          :options="customerOptions"
          @change="onCustomerSelect"
        />

        <div v-if="selectedCustomerKey === '__manual__' || (paymentMethod === 'credit' && !selectedCustomerKey)" class="row g-2">
          <div class="col-12 col-sm-6">
            <AppInput
              v-model="customerName"
              label="Nama Pelanggan"
              placeholder="Contoh: Pak Budi"
              :required="paymentMethod === 'credit'"
              size="sm"
              no-margin
            />
          </div>
          <div class="col-12 col-sm-6">
            <AppInput
              v-model="customerPhone"
              label="No. WhatsApp / HP"
              type="tel"
              placeholder="0812..."
              size="sm"
              no-margin
            />
          </div>
        </div>
        <div v-else-if="selectedCustomerKey" class="d-flex justify-content-between align-items-center text-xs text-muted px-1">
          <span>Pelanggan: <strong class="text-dark">{{ customerName }}</strong></span>
          <span v-if="customerPhone">{{ customerPhone }}</span>
        </div>
      </div>
    </ion-content>

    <AppModalFooter
      layout="single"
      submit-text="Selesaikan Transaksi"
      :loading="submitting"
      :disabled="!canSubmit"
      @submit="handleConfirm"
    />
  </ion-modal>
</template>

<script>
import { ref, computed, watch } from 'vue'
import { IonModal, IonContent } from '@ionic/vue'
import { savingAccountsRepo, savingTransactionsRepo } from '../../../db/repositories'
import { UsersRepository } from '../../../db/usersRepository'
import { showAppToast } from '../../../composables/useAppDialog'

const PREFERRED_ACCOUNTS_KEY = 'pos_preferred_accounts_v1'

function loadPreferredAccounts() {
  try {
    return JSON.parse(localStorage.getItem(PREFERRED_ACCOUNTS_KEY) || '{}')
  } catch {
    return {}
  }
}

function savePreferredAccount(method, accountId) {
  try {
    const current = loadPreferredAccounts()
    current[method] = accountId || ''
    localStorage.setItem(PREFERRED_ACCOUNTS_KEY, JSON.stringify(current))
  } catch {
    // ignore storage errors
  }
}

export default {
  name: 'CheckoutModal',
  components: { IonModal, IonContent },
  props: {
    isOpen: { type: Boolean, required: true },
    grandTotal: { type: Number, default: 0 },
    itemCount: { type: Number, default: 0 },
    submitting: { type: Boolean, default: false }
  },
  emits: ['update:isOpen', 'confirm'],
  setup(props, { emit }) {
    const paymentMethod = ref('cash')
    const amountPaid = ref(0)
    const targetAccountId = ref('')
    const paymentReference = ref('')
    const dueDate = ref('')

    const accounts = ref([])
    const accountBalances = ref({})
    const customers = ref([])
    const selectedCustomerKey = ref('')
    const customerName = ref('')
    const customerPhone = ref('')

    const formatPrice = (price) =>
      new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(price || 0))

    const defaultDueDate = () => {
      const d = new Date()
      d.setDate(d.getDate() + 7)
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    }

    const pickDefaultAccountForMethod = (method) => {
      if (!accounts.value.length) return ''
      const prefs = loadPreferredAccounts()
      const savedId = prefs[method]
      if (savedId && accounts.value.some((a) => String(a.id) === String(savedId))) {
        return Number(savedId)
      }
      let match = null
      if (method === 'cash') {
        match = accounts.value.find((a) => a.category === 'Tunai')
      } else if (method === 'qris') {
        match = accounts.value.find((a) => a.category === 'E-Wallet') || accounts.value.find((a) => a.category === 'Rekening Bank')
      } else if (method === 'transfer' || method === 'card') {
        match = accounts.value.find((a) => a.category === 'Rekening Bank')
      } else {
        match = accounts.value.find((a) => a.category === 'Tunai') || accounts.value[0]
      }
      return (match || accounts.value[0]).id
    }

    const loadReferenceData = async () => {
      const [accList, txList, userList] = await Promise.all([
        savingAccountsRepo.getAll().catch(() => []),
        savingTransactionsRepo.getAll().catch(() => []),
        UsersRepository.getAll().catch(() => [])
      ])

      const balances = {}
      accList.forEach((a) => {
        balances[a.id] = 0
      })
      txList.forEach((tx) => {
        if (balances[tx.accountId] === undefined) balances[tx.accountId] = 0
        if (tx.type === 'DEPOSIT') balances[tx.accountId] += Number(tx.amount || 0)
        else if (tx.type === 'WITHDRAWAL') balances[tx.accountId] -= Number(tx.amount || 0)
      })

      accounts.value = accList
      accountBalances.value = balances
      customers.value = userList
    }

    watch(
      () => props.isOpen,
      async (open) => {
        if (!open) return
        paymentMethod.value = 'cash'
        amountPaid.value = props.grandTotal
        paymentReference.value = ''
        dueDate.value = defaultDueDate()
        selectedCustomerKey.value = ''
        customerName.value = ''
        customerPhone.value = ''
        await loadReferenceData()
        targetAccountId.value = pickDefaultAccountForMethod('cash')
      }
    )

    const onMethodChange = (method) => {
      paymentReference.value = ''
      if (method === 'credit') {
        amountPaid.value = 0
        if (!dueDate.value) dueDate.value = defaultDueDate()
      } else {
        amountPaid.value = props.grandTotal
      }
      targetAccountId.value = pickDefaultAccountForMethod(method)
    }

    const accountSelectOptions = computed(() => {
      const opts = [{ label: 'Tidak dicatat ke Tabungan', value: '' }]
      accounts.value.forEach((acc) => {
        const bal = accountBalances.value[acc.id] || 0
        opts.push({
          label: `${acc.name} (${acc.category}) — ${formatPrice(bal)}`,
          value: acc.id
        })
      })
      return opts
    })

    const selectedAccountObj = computed(() => {
      if (!targetAccountId.value) return null
      return accounts.value.find((a) => String(a.id) === String(targetAccountId.value)) || null
    })

    const customerOptions = computed(() => {
      const opts = [
        { label: 'Pelanggan Umum', value: '' },
        { label: '+ Ketik Pelanggan Baru / Manual...', value: '__manual__' }
      ]
      customers.value.forEach((u) => {
        opts.push({
          label: u.phone ? `${u.name} (${u.phone})` : u.name,
          value: String(u.id)
        })
      })
      return opts
    })

    const onCustomerSelect = (val) => {
      if (!val) {
        customerName.value = ''
        customerPhone.value = ''
        return
      }
      if (val === '__manual__') {
        customerName.value = ''
        customerPhone.value = ''
        return
      }
      const user = customers.value.find((u) => String(u.id) === String(val))
      if (user) {
        customerName.value = user.name || ''
        customerPhone.value = user.phone || ''
      }
    }

    const changeAmount = computed(() => Number(amountPaid.value || 0) - Number(props.grandTotal || 0))
    const remainingDebt = computed(() => Math.max(0, Number(props.grandTotal || 0) - Math.max(0, Number(amountPaid.value || 0))))

    const nonCashTitle = computed(() => {
      if (paymentMethod.value === 'qris') return 'Pembayaran QRIS'
      if (paymentMethod.value === 'transfer') return 'Transfer Bank'
      return 'Debit / Kartu EDC'
    })

    const referenceLabel = computed(() => {
      if (paymentMethod.value === 'qris') return 'ID Transaksi / RRN QRIS (Opsional)'
      if (paymentMethod.value === 'transfer') return 'No. Referensi / Pengirim (Opsional)'
      return 'No. Approval EDC / 4 Digit Kartu (Opsional)'
    })

    const referencePlaceholder = computed(() => {
      if (paymentMethod.value === 'qris') return 'Contoh: QR-902184'
      if (paymentMethod.value === 'transfer') return 'Contoh: TRF-BCA / A.n. Budi'
      return 'Contoh: APPR-4421'
    })

    const canSubmit = computed(() => {
      if (props.submitting) return false
      if (paymentMethod.value === 'credit') {
        return Boolean(customerName.value.trim()) && Number(amountPaid.value || 0) <= Number(props.grandTotal || 0)
      }
      return Number(amountPaid.value || 0) >= Number(props.grandTotal || 0)
    })

    const addQuickCash = (amt) => {
      amountPaid.value = Number(amountPaid.value || 0) + amt
    }

    const roundUpCash = () => {
      if (props.grandTotal <= 0) return
      const step = props.grandTotal >= 100000 ? 50000 : 10000
      amountPaid.value = Math.ceil(props.grandTotal / step) * step
    }

    const closeModal = () => {
      if (!props.submitting) {
        emit('update:isOpen', false)
      }
    }

    const handleConfirm = () => {
      if (paymentMethod.value === 'credit' && !customerName.value.trim()) {
        showAppToast('Isi nama pelanggan untuk transaksi Kasbon / Tempo!', 'warning')
        return
      }
      if (paymentMethod.value === 'credit' && Number(amountPaid.value || 0) > Number(props.grandTotal || 0)) {
        showAppToast('DP tidak boleh melebihi total tagihan!', 'warning')
        return
      }
      if (paymentMethod.value !== 'credit' && Number(amountPaid.value || 0) < Number(props.grandTotal || 0)) {
        showAppToast('Nominal pembayaran masih kurang!', 'danger')
        return
      }

      savePreferredAccount(paymentMethod.value, targetAccountId.value)

      emit('confirm', {
        paymentMethod: paymentMethod.value,
        amountPaid: Number(amountPaid.value || 0),
        targetAccountId: targetAccountId.value ? Number(targetAccountId.value) : null,
        targetAccountName: selectedAccountObj.value ? selectedAccountObj.value.name : '',
        paymentReference: paymentReference.value.trim(),
        customerId: selectedCustomerKey.value && selectedCustomerKey.value !== '__manual__' ? Number(selectedCustomerKey.value) : null,
        customerName: customerName.value.trim(),
        customerPhone: customerPhone.value.trim(),
        dueDate: paymentMethod.value === 'credit' ? dueDate.value : null
      })
    }

    return {
      paymentMethod,
      amountPaid,
      targetAccountId,
      paymentReference,
      dueDate,
      accounts,
      selectedAccountObj,
      accountSelectOptions,
      selectedCustomerKey,
      customerName,
      customerPhone,
      customerOptions,
      changeAmount,
      remainingDebt,
      nonCashTitle,
      referenceLabel,
      referencePlaceholder,
      canSubmit,
      formatPrice,
      onMethodChange,
      onCustomerSelect,
      addQuickCash,
      roundUpCash,
      closeModal,
      handleConfirm
    }
  }
}
</script>
