<template>
  <ion-page class="app-page">
    <AppPageHeader
      title="Tabungan & Aset"
      subtitle="Kelola akun bank, simpanan, dan mutasi aset keuangan Anda."
    >
      <template #actions>
        <AppButton variant="secondary" size="sm" :icon="swapHorizontalOutline" @click="openTransferModal">
          Transfer
        </AppButton>
        <AppButton variant="primary" size="sm" :icon="addOutline" @click="openTxModal('DEPOSIT')">
          Setor/Tarik
        </AppButton>
      </template>

      <div class="px-3 pb-3">
        <ion-segment v-model="activeTab" class="custom-segment">
          <ion-segment-button value="akun">
            <ion-label>Daftar Akun</ion-label>
          </ion-segment-button>
          <ion-segment-button value="mutasi">
            <ion-label>Mutasi Rekening</ion-label>
          </ion-segment-button>
          <ion-segment-button value="analisa">
            <ion-label>Analisa & Grafik</ion-label>
          </ion-segment-button>
        </ion-segment>
      </div>
    </AppPageHeader>

    <ion-content class="app-content-wrap">
      <!-- Loading State -->
      <div v-if="loading" class="loading-state text-center py-5">
        <ion-spinner />
        <p>Memproses data tabungan...</p>
      </div>

      <div v-else>
        <!-- ==================== TAB 1: ACCOUNTS LIST ==================== -->
        <div v-if="activeTab === 'akun'">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h6 class="fw-bold text-dark m-0">Rekening & Aset Anda</h6>
            <AppButton variant="primary" size="sm" :icon="addOutline" @click="openAccountModal()">
              Tambah Akun
            </AppButton>
          </div>

          <!-- Total Wealth Banner -->
          <div class="mobile-card p-4 mb-3 bg-teal text-white border-0 shadow-lg position-relative overflow-hidden">
            <div style="position: absolute; right: -20px; bottom: -20px; font-size: 6rem; opacity: 0.15;">
              <ion-icon :icon="walletOutline" />
            </div>
            <small class="text-white-50 d-block text-uppercase fw-bold tracking-wider">Total Kekayaan Bersih (Net Worth)</small>
            <div class="fs-4 fw-black mt-1">{{ formatPrice(totalNetWorth) }}</div>
            <div class="mt-2 text-white-50 small d-flex justify-content-between">
              <span>Aktif: {{ accounts.length }} Akun</span>
              <span>Terakhir Update: {{ lastUpdatedDate }}</span>
            </div>
          </div>

          <!-- Accounts Cards Grid -->
          <div class="row g-2 mb-3">
            <div v-for="acc in accountsWithBalance" :key="acc.id" class="col-12 col-sm-6 col-lg-4">
              <div class="mobile-card container-padded m-0 h-100 border-start border-4" :class="getCategoryBorderClass(acc.category)">
                <div class="d-flex justify-content-between align-items-start">
                  <div>
                    <span class="pill-badge mb-1 d-inline-block text-xs" :class="getCategoryBadgeClass(acc.category)">{{ acc.category }}</span>
                    <h5 class="fw-bold text-dark m-0 mt-1">{{ acc.name }}</h5>
                    <small class="text-muted d-block mt-1" v-if="acc.accountNumber">Rek: {{ acc.accountNumber }}</small>
                  </div>
                  <div class="text-end">
                    <div class="fs-6 fw-black text-primary">{{ formatPrice(acc.balance) }}</div>
                  </div>
                </div>

                <div class="d-flex justify-content-between align-items-center mt-3 border-top pt-2">
                  <div class="d-flex gap-1">
                    <AppButton variant="secondary" size="xs" :icon="arrowDownOutline" @click="openTxModal('DEPOSIT', acc.id)">
                      Setor
                    </AppButton>
                    <AppButton variant="light" size="xs" :icon="arrowUpOutline" @click="openTxModal('WITHDRAWAL', acc.id)">
                      Tarik
                    </AppButton>
                  </div>
                  <div class="d-flex gap-1">
                    <AppButton variant="ghost" size="sm" icon-only :icon="pencilOutline" title="Edit Akun" @click="openAccountModal(acc)" />
                    <AppButton variant="ghost-danger" size="sm" icon-only :icon="trashOutline" title="Hapus Akun" @click="onDeleteAccount(acc.id)" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div v-if="accounts.length === 0" class="text-center py-5 text-muted mobile-card p-4">
            <ion-icon :icon="walletOutline" style="font-size: 3rem; color: #cbd5e1;" />
            <h6 class="fw-bold mt-3">Belum Ada Akun Tabungan</h6>
            <p class="text-sm">Mulai dengan menambahkan akun bank, e-wallet, atau aset logam mulia Anda.</p>
          </div>
        </div>

        <!-- ==================== TAB 2: TRANSACTIONS LIST ==================== -->
        <div v-show="activeTab === 'mutasi'">
          <!-- Filters & Search -->
          <div class="mobile-card p-3 mb-3">
            <div class="row g-2">
              <div class="col-12 col-md-4">
                <SearchInput v-model="filterSearch" placeholder="Cari deskripsi mutasi..." size="sm" />
              </div>
              <div class="col-6 col-md-4">
                <AppSelect v-model="filterAccount" size="sm" no-margin>
                  <option value="">Semua Akun</option>
                  <option v-for="acc in accounts" :key="acc.id" :value="acc.id">{{ acc.name }}</option>
                </AppSelect>
              </div>
              <div class="col-6 col-md-4">
                <AppSelect
                  v-model="filterType"
                  size="sm"
                  no-margin
                  :options="[
                    { label: 'Semua Tipe', value: '' },
                    { label: 'Setoran (Masuk)', value: 'DEPOSIT' },
                    { label: 'Penarikan (Keluar)', value: 'WITHDRAWAL' }
                  ]"
                />
              </div>
            </div>
          </div>

          <!-- Transaction Items -->
          <div v-for="tx in displayedTransactions" :key="tx.id" class="mobile-card p-3 mb-3 border-start border-4" :class="tx.type === 'DEPOSIT' ? 'border-success' : 'border-danger'">
            <div class="d-flex justify-content-between align-items-center">
              <div>
                <div class="d-flex align-items-center gap-2">
                  <span class="fw-bold text-dark">{{ getAccountName(tx.accountId) }}</span>
                  <span class="badge text-xs" :class="tx.type === 'DEPOSIT' ? 'bg-success' : 'bg-danger'">
                    {{ tx.type === 'DEPOSIT' ? 'Setor' : 'Tarik' }}
                  </span>
                </div>
                <div class="text-xs text-muted mt-1">{{ tx.category }} &bull; {{ formatDate(tx.date) }}</div>
                <div class="text-sm text-dark mt-2" v-if="tx.description">{{ tx.description }}</div>
              </div>
              <div class="text-end">
                <div class="fw-black fs-6" :class="tx.type === 'DEPOSIT' ? 'text-success' : 'text-danger'">
                  {{ tx.type === 'DEPOSIT' ? '+' : '-' }}{{ formatPrice(tx.amount) }}
                </div>
                <button class="btn btn-link btn-sm text-danger mt-2 p-0" @click="onDeleteTransaction(tx.id)">
                  <ion-icon :icon="trashOutline" /> Hapus
                </button>
              </div>
            </div>
          </div>

          <LoadMoreFooter
            v-if="activeTab === 'mutasi'"
            :has-more="hasMoreTransactions"
            :displayed-count="displayedTransactions.length"
            :total-count="filteredTransactions.length"
            item-name="mutasi transaksi"
            @load-more="loadMoreTransactions"
          />

          <EmptyState
            v-if="filteredTransactions.length === 0"
            :icon="walletOutline"
            title="Tidak Ada Mutasi"
            message="Tidak ada riwayat mutasi transaksi ditemukan dengan filter saat ini."
          />
        </div>

        <!-- ==================== TAB 3: ANALYTICS & REPORTS ==================== -->
        <div v-show="activeTab === 'analisa'">
          <!-- Quick Statistics -->
          <div class="row g-2 mb-3">
            <div class="col-6">
              <MetricCard title="Setoran Bulan Ini" :value="formatPrice(stats.depositsThisMonth)" color="success" />
            </div>
            <div class="col-6">
              <MetricCard title="Penarikan Bulan Ini" :value="formatPrice(stats.withdrawalsThisMonth)" color="danger" />
            </div>
          </div>

          <!-- Trend Area Chart -->
          <div class="mobile-card container-padded mb-3">
            <div class="d-flex justify-content-between align-items-center mb-2 gap-2">
              <h6 class="fw-bold text-dark mb-0">Grafik Perkembangan Aset</h6>
              <AppSelect
                v-model.number="trendPeriodMonths"
                size="xs"
                select-class="w-auto bg-light text-muted border fw-bold"
                no-margin
                :options="[
                  { label: '3 Bulan', value: 3 },
                  { label: '6 Bulan', value: 6 },
                  { label: '1 Tahun', value: 12 },
                  { label: '2 Tahun', value: 24 }
                ]"
              />
            </div>
            <div style="min-height: 240px;" class="d-flex flex-column justify-content-center">
              <v-chart v-if="activeTab === 'analisa' && hasTrendData" :option="trendChartOption" autoresize style="height: 240px; width: 100%;" />
              <div v-else class="text-center py-5 text-muted">Belum ada mutasi dana untuk menampilkan grafik perkembangan.</div>
            </div>
          </div>

          <!-- Distribution Donut Chart -->
          <div class="mobile-card container-padded mb-3">
            <h6 class="fw-bold text-dark mb-2">Distribusi Aset Tabungan</h6>
            <v-chart v-if="activeTab === 'analisa' && hasDistributionData" :option="distributionChartOption" autoresize style="height: 240px; width: 100%;" />
            <div v-else class="text-center py-5 text-muted">Tambahkan saldo di akun Anda untuk melihat distribusi aset.</div>
          </div>
        </div>
      </div>
    </ion-content>

    <!-- ==================== MODALS ==================== -->

    <!-- Modal 1: Manage Account (Add / Edit) -->
    <ion-modal :is-open="showAccountModal" @didDismiss="showAccountModal = false">
      <AppModalHeader
        :title="editingAccount ? 'Edit Akun Tabungan' : 'Tambah Akun Tabungan'"
        @close="showAccountModal = false"
      />
      <ion-content class="app-content-wrap">
        <div class="form-stack">
          <AppInput
            v-model="accountForm.name"
            label="Nama Akun / Bank"
            placeholder="Contoh: BCA Tabungan, E-Wallet Shopee, Emas Antam"
            required
            no-margin
          />
          <AppSelect
            v-model="accountForm.category"
            label="Kategori Aset"
            no-margin
            :options="[
              { label: 'Rekening Bank', value: 'Rekening Bank' },
              { label: 'E-Wallet (OVO/Dana/Gopay)', value: 'E-Wallet' },
              { label: 'Logam Mulia (Emas)', value: 'Logam Mulia' },
              { label: 'Investasi (Reksadana/Saham)', value: 'Investasi' },
              { label: 'Uang Tunai', value: 'Tunai' },
              { label: 'Lainnya', value: 'Lainnya' }
            ]"
          />
          <AppInput
            v-model="accountForm.accountNumber"
            label="Nomor Rekening (Opsional)"
            placeholder="Contoh: 1234567890"
            no-margin
          />
          <NumberInput
            v-if="!editingAccount"
            v-model="accountForm.initialBalance"
            label="Saldo Awal"
            placeholder="0"
            no-margin
          />
        </div>
      </ion-content>
      <AppModalFooter
        submit-text="Simpan"
        :disabled="!accountForm.name"
        @cancel="showAccountModal = false"
        @submit="saveAccount"
      />
    </ion-modal>

    <!-- Modal 2: Transaction (Deposit / Withdrawal) -->
    <ion-modal :is-open="showTxModal" @didDismiss="showTxModal = false">
      <AppModalHeader title="Transaksi Setor / Tarik" @close="showTxModal = false" />
      <ion-content class="app-content-wrap ion-padding">
        <ion-segment v-model="txForm.type" class="custom-segment mb-3">
          <ion-segment-button value="DEPOSIT"><ion-label>Setor Uang (+)</ion-label></ion-segment-button>
          <ion-segment-button value="WITHDRAWAL"><ion-label>Tarik Uang (-)</ion-label></ion-segment-button>
        </ion-segment>

        <div class="form-stack">
          <AppSelect
            v-model="txForm.accountId"
            label="Pilih Akun / Rekening"
            :options="accounts.map(acc => ({ label: acc.name, value: acc.id }))"
            no-margin
          />
          <NumberInput
            v-model="txForm.amount"
            label="Jumlah Uang (Rp)"
            placeholder="0"
            required
            no-margin
          />
          <AppInput
            v-model="txForm.date"
            label="Tanggal"
            type="date"
            no-margin
          />
          <AppSelect
            v-model="txForm.category"
            label="Kategori"
            :options="activeCategories"
            no-margin
          />
          <AppInput
            v-model="txForm.description"
            label="Deskripsi / Catatan (Opsional)"
            placeholder="Keterangan tambahan..."
            no-margin
          />
        </div>
      </ion-content>
      <AppModalFooter
        submit-text="Simpan"
        :disabled="!txForm.accountId || txForm.amount <= 0"
        @cancel="showTxModal = false"
        @submit="saveTransaction"
      />
    </ion-modal>

    <!-- Modal 3: Transfer Between Accounts -->
    <ion-modal :is-open="showTransferModal" @didDismiss="showTransferModal = false">
      <AppModalHeader title="Transfer Antar Rekening" @close="showTransferModal = false" />
      <ion-content class="app-content-wrap">
        <div class="form-stack">
          <AppSelect
            v-model="transferForm.fromAccountId"
            label="Dari Rekening / Akun"
            :options="accounts.map(acc => ({ label: acc.name, value: acc.id }))"
            no-margin
          />
          <AppSelect
            v-model="transferForm.toAccountId"
            label="Ke Rekening / Akun"
            :options="availableDestinationAccounts.map(acc => ({ label: acc.name, value: acc.id }))"
            no-margin
          />
          <NumberInput
            v-model="transferForm.amount"
            label="Jumlah Uang (Rp)"
            placeholder="0"
            required
            no-margin
          />
          <AppInput
            v-model="transferForm.date"
            label="Tanggal"
            type="date"
            no-margin
          />
          <AppInput
            v-model="transferForm.description"
            label="Catatan / Deskripsi (Opsional)"
            placeholder="Keterangan transfer..."
            no-margin
          />
        </div>
      </ion-content>
      <AppModalFooter
        submit-text="Proses Transfer"
        :disabled="!transferForm.fromAccountId || !transferForm.toAccountId || transferForm.amount <= 0"
        @cancel="showTransferModal = false"
        @submit="saveTransfer"
      />
    </ion-modal>
  </ion-page>
</template>

<script>
import { onMounted, ref, computed, defineAsyncComponent, watch, nextTick } from 'vue'
import { savingAccountsRepo, savingTransactionsRepo } from '../../../db/repositories'
import { migrateOldSavings } from '../../../db/savingsMigration'
import { showAppToast, showConfirm } from '../../../composables/useAppDialog'
import { onIonViewWillEnter } from '@ionic/vue'
import {
  IonPage, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, IonButtons,
  IonSegment, IonSegmentButton, IonLabel, IonSpinner, IonModal,
  IonInfiniteScroll, IonInfiniteScrollContent
} from '@ionic/vue';
import {
  addOutline, trashOutline, pencilOutline, swapHorizontalOutline, arrowUpOutline,
  arrowDownOutline, walletOutline, closeOutline
} from 'ionicons/icons';
import { CHART_PALETTE, formatIDR, formatCompactNumber, getModernTooltip, getDonutTooltip, createAreaGradient } from '../../../utils/chartThemes'

export default {
  name: 'AccountingSavingsListView',
  components: {
    IonPage, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, IonButtons,
    IonSegment, IonSegmentButton, IonLabel, IonSpinner, IonModal,
    IonInfiniteScroll, IonInfiniteScrollContent
  },
  setup() {
    // State UI
    const activeTab = ref('akun')
    const loading = ref(false)
    const showAccountModal = ref(false)
    const showTxModal = ref(false)
    const showTransferModal = ref(false)

    watch(activeTab, (tab) => {
      if (tab === 'analisa') {
        nextTick(() => {
          setTimeout(() => {
            window.dispatchEvent(new Event('resize'))
          }, 50)
          setTimeout(() => {
            window.dispatchEvent(new Event('resize'))
          }, 250)
        })
      }
    })

    // Data lists
    const accounts = ref([])
    const transactions = ref([])

    // Forms
    const editingAccount = ref(null)
    const accountForm = ref({ name: '', category: 'Rekening Bank', accountNumber: '', initialBalance: 0 })
    const txForm = ref({ type: 'DEPOSIT', accountId: null, amount: 0, date: '', category: 'Menabung', description: '' })
    const transferForm = ref({ fromAccountId: null, toAccountId: null, amount: 0, date: '', description: '' })

    // Filters
    const filterSearch = ref('')
    const filterAccount = ref('')
    const filterType = ref('')
    const trendPeriodMonths = ref(6)

    // Fetch DB Data
    const loadData = async () => {
      loading.value = true
      try {
        // Run migration first (convert old savings to accounts and transactions model)
        await migrateOldSavings()
        accounts.value = await savingAccountsRepo.getAll()
        transactions.value = await savingTransactionsRepo.getAll()
        nextTick(() => {
          setTimeout(() => {
            window.dispatchEvent(new Event('resize'))
          }, 100)
        })
      } catch (err) {
        console.error('Failed to load savings data:', err)
      } finally {
        loading.value = false
      }
    }

    onIonViewWillEnter(loadData)

    // Helper functions for categories
    const getCategoryBadgeClass = (category) => {
      switch (category) {
        case 'Rekening Bank': return 'primary'
        case 'E-Wallet': return 'teal'
        case 'Logam Mulia': return 'warning'
        case 'Investasi': return 'purple'
        case 'Tunai': return 'success'
        default: return 'secondary'
      }
    }

    const getCategoryBorderClass = (category) => {
      switch (category) {
        case 'Rekening Bank': return 'border-teal'
        case 'E-Wallet': return 'border-indigo'
        case 'Logam Mulia': return 'border-warning'
        case 'Investasi': return 'border-purple'
        case 'Tunai': return 'border-success'
        default: return 'border-secondary'
      }
    }

    // Helper formatting functions
    const formatPrice = (price) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(price || 0))
    const formatDate = (d) => d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'

    const lastUpdatedDate = computed(() => {
      if (transactions.value.length === 0) return '-'
      const dates = transactions.value.map(t => new Date(t.date || t.createdAt))
      const latest = new Date(Math.max(...dates))
      return latest.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
    })

    // Balance Calculations
    const accountsWithBalance = computed(() => {
      return accounts.value.map(acc => {
        const balance = transactions.value
          .filter(t => t.accountId === acc.id)
          .reduce((sum, t) => {
            if (t.type === 'DEPOSIT') return sum + Number(t.amount || 0)
            if (t.type === 'WITHDRAWAL') return sum - Number(t.amount || 0)
            return sum
          }, 0)
        return { ...acc, balance }
      })
    })

    const totalNetWorth = computed(() => {
      return accountsWithBalance.value.reduce((sum, acc) => sum + acc.balance, 0)
    })

    // Categories based on Deposit vs Withdrawal
    const activeCategories = computed(() => {
      if (txForm.value.type === 'DEPOSIT') {
        return ['Setoran Awal', 'Menabung', 'Gaji / Hasil Usaha', 'Bunga Bank', 'Transfer Masuk', 'Lainnya']
      } else {
        return ['Penarikan Kebutuhan', 'Biaya Admin Bank', 'Pengeluaran Bisnis', 'Transfer Keluar', 'Kerugian Investasi', 'Lainnya']
      }
    })

    // Filtered transaction mutasi
    const filteredTransactions = computed(() => {
      let filtered = [...transactions.value]
      if (filterSearch.value.trim()) {
        const q = filterSearch.value.toLowerCase()
        filtered = filtered.filter(t => (t.description || '').toLowerCase().includes(q) || (t.category || '').toLowerCase().includes(q))
      }
      if (filterAccount.value) {
        filtered = filtered.filter(t => t.accountId === Number(filterAccount.value))
      }
      if (filterType.value) {
        filtered = filtered.filter(t => t.type === filterType.value)
      }
      // Sort newest date first
      return filtered.sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt))
    })

    // Lazy load state for savings transactions
    const txLimit = ref(25)
    const displayedTransactions = computed(() => {
      return filteredTransactions.value.slice(0, txLimit.value)
    })
    const hasMoreTransactions = computed(() => {
      return displayedTransactions.value.length < filteredTransactions.value.length
    })
    const loadMoreTransactions = (ev) => {
      txLimit.value += 25
      if (ev && ev.target) ev.target.complete()
    }

    watch([filterSearch, filterAccount, filterType], () => {
      txLimit.value = 25
    })

    const getAccountName = (accountId) => {
      const acc = accounts.value.find(a => a.id === accountId)
      return acc ? acc.name : 'Akun Tidak Dikenal'
    }

    // Modal Control: Accounts
    const openAccountModal = (account = null) => {
      if (account) {
        editingAccount.value = account
        accountForm.value = { ...account, initialBalance: 0 }
      } else {
        editingAccount.value = null
        accountForm.value = { name: '', category: 'Rekening Bank', accountNumber: '', initialBalance: 0 }
      }
      showAccountModal.value = true
    }

    const getLocalDateStr = (d = new Date()) => {
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    }

    const parseLocalDate = (dateStr) => {
      if (!dateStr) return new Date(0)
      const str = String(dateStr).trim()
      const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(str)
      if (match) {
        return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
      }
      const parsed = new Date(str)
      return isNaN(parsed.getTime()) ? new Date(0) : parsed
    }

    const saveAccount = async () => {
      const name = String(accountForm.value.name || '').trim()
      if (!name) {
        showAppToast('Nama akun / rekening wajib diisi!', 'warning')
        return
      }
      try {
        if (editingAccount.value) {
          await savingAccountsRepo.update(editingAccount.value.id, {
            name,
            category: accountForm.value.category,
            accountNumber: String(accountForm.value.accountNumber || '').trim()
          })
          showAppToast('Akun rekening berhasil diperbarui!', 'success')
        } else {
          const newAcc = await savingAccountsRepo.add({
            name,
            category: accountForm.value.category,
            accountNumber: String(accountForm.value.accountNumber || '').trim()
          })

          // Save Initial Balance as transaction if greater than zero
          const initBal = Number(accountForm.value.initialBalance || 0)
          if (initBal > 0) {
            await savingTransactionsRepo.add({
              accountId: newAcc.id,
              type: 'DEPOSIT',
              amount: initBal,
              date: getLocalDateStr(),
              category: 'Setoran Awal',
              description: 'Saldo Awal Rekening'
            })
          }
          showAppToast('Akun tabungan baru berhasil dibuat!', 'success')
        }
        showAccountModal.value = false
        await loadData()
      } catch (err) {
        console.error('Failed to save account:', err)
        showAppToast('Gagal menyimpan akun.', 'danger')
      }
    }

    const onDeleteAccount = async (id) => {
      const confirmDelete = await showConfirm({
        title: 'Hapus Akun',
        message: 'Apakah Anda yakin ingin menghapus akun ini? Seluruh riwayat transaksi di akun ini juga akan ikut terhapus.',
        confirmText: 'Hapus',
        variant: 'danger'
      })
      if (!confirmDelete) return
      try {
        // Delete all transactions of this account
        const txs = transactions.value.filter(t => t.accountId === id)
        for (const t of txs) {
          await savingTransactionsRepo.delete(t.id)
        }
        // Delete account
        await savingAccountsRepo.delete(id)
        await loadData()
        showAppToast('Akun beserta riwayat transaksinya dihapus.', 'warning')
      } catch (err) {
        console.error('Failed to delete account:', err)
        showAppToast('Gagal menghapus akun.', 'danger')
      }
    }

    // Modal Control: Transactions
    const openTxModal = (type = 'DEPOSIT', accountId = null) => {
      txForm.value = {
        type,
        accountId: accountId || (accounts.value[0]?.id || null),
        amount: null,
        date: getLocalDateStr(),
        category: type === 'DEPOSIT' ? 'Menabung' : 'Penarikan Kebutuhan',
        description: ''
      }
      showTxModal.value = true
    }

    const saveTransaction = async () => {
      const amt = Number(txForm.value.amount || 0)
      if (!txForm.value.accountId) {
        showAppToast('Pilih akun rekening terlebih dahulu!', 'warning')
        return
      }
      if (!Number.isFinite(amt) || amt <= 0) {
        showAppToast('Nominal mutasi harus lebih dari Rp 0!', 'warning')
        return
      }
      try {
        await savingTransactionsRepo.add({
          accountId: Number(txForm.value.accountId),
          type: txForm.value.type,
          amount: amt,
          date: txForm.value.date || getLocalDateStr(),
          category: String(txForm.value.category || '').trim() || (txForm.value.type === 'DEPOSIT' ? 'Menabung' : 'Penarikan'),
          description: String(txForm.value.description || '').trim()
        })
        showTxModal.value = false
        await loadData()
        showAppToast(txForm.value.type === 'DEPOSIT' ? 'Setoran berhasil dicatat!' : 'Penarikan berhasil dicatat!', 'success')
      } catch (err) {
        console.error('Failed to save transaction:', err)
        showAppToast('Gagal menyimpan mutasi dana.', 'danger')
      }
    }

    const onDeleteTransaction = async (id) => {
      const confirmDelete = await showConfirm({
        title: 'Hapus Transaksi',
        message: 'Hapus riwayat transaksi ini?',
        confirmText: 'Hapus',
        variant: 'danger'
      })
      if (!confirmDelete) return
      try {
        await savingTransactionsRepo.delete(id)
        await loadData()
        showAppToast('Riwayat transaksi dihapus.', 'warning')
      } catch (err) {
        console.error('Failed to delete transaction:', err)
        showAppToast('Gagal menghapus transaksi.', 'danger')
      }
    }

    // Modal Control: Transfers
    const openTransferModal = () => {
      transferForm.value = {
        fromAccountId: accounts.value[0]?.id || null,
        toAccountId: accounts.value[1]?.id || null,
        amount: null,
        date: getLocalDateStr(),
        description: ''
      }
      showTransferModal.value = true
    }

    const availableDestinationAccounts = computed(() => {
      return accounts.value.filter(a => a.id !== transferForm.value.fromAccountId)
    })

    const saveTransfer = async () => {
      const amount = Number(transferForm.value.amount || 0)
      const fromId = Number(transferForm.value.fromAccountId || 0)
      const toId = Number(transferForm.value.toAccountId || 0)
      if (!fromId || !toId) {
        showAppToast('Pilih rekening sumber dan rekening tujuan!', 'warning')
        return
      }
      if (fromId === toId) {
        showAppToast('Rekening sumber dan tujuan tidak boleh sama!', 'warning')
        return
      }
      if (!Number.isFinite(amount) || amount <= 0) {
        showAppToast('Nominal transfer harus lebih dari Rp 0!', 'warning')
        return
      }
      const date = transferForm.value.date || getLocalDateStr()
      const desc = transferForm.value.description ? ` - ${transferForm.value.description.trim()}` : ''
      try {
        // 1. Withdrawal from source
        await savingTransactionsRepo.add({
          accountId: fromId,
          type: 'WITHDRAWAL',
          amount,
          date,
          category: 'Transfer Keluar',
          description: `Transfer ke ${getAccountName(toId)}${desc}`
        })
        // 2. Deposit into destination
        await savingTransactionsRepo.add({
          accountId: toId,
          type: 'DEPOSIT',
          amount,
          date,
          category: 'Transfer Masuk',
          description: `Transfer dari ${getAccountName(fromId)}${desc}`
        })
        showTransferModal.value = false
        await loadData()
        showAppToast('Transfer antar akun berhasil dicatat!', 'success')
      } catch (err) {
        console.error('Failed to process transfer:', err)
        showAppToast('Gagal memproses transfer.', 'danger')
      }
    }

    // Analytics Calculations
    const stats = computed(() => {
      const now = new Date()
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      const thisMonthTxs = transactions.value.filter(t => parseLocalDate(t.date || t.createdAt) >= startOfMonth)

      const deposits = thisMonthTxs.filter(t => t.type === 'DEPOSIT').reduce((s, t) => s + Number(t.amount || 0), 0)
      const withdrawals = thisMonthTxs.filter(t => t.type === 'WITHDRAWAL').reduce((s, t) => s + Number(t.amount || 0), 0)

      return {
        depositsThisMonth: deposits,
        withdrawalsThisMonth: withdrawals
      }
    })

    // Net Worth Trend Calculation
    const trendChartOption = computed(() => {
      const data = []
      const categories = []
      const now = new Date()
      const totalMonths = trendPeriodMonths.value

      for (let i = totalMonths - 1; i >= 0; i--) {
        const m = new Date(now.getFullYear(), now.getMonth() - i, 1)
        categories.push(
          totalMonths > 12
            ? m.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' })
            : m.toLocaleDateString('id-ID', { month: 'short' })
        )

        const targetMonthDate = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999)
        const balanceUpToMonth = transactions.value
          .filter(t => parseLocalDate(t.date || t.createdAt) <= targetMonthDate)
          .reduce((sum, t) => {
            if (t.type === 'DEPOSIT') return sum + Number(t.amount || 0)
            if (t.type === 'WITHDRAWAL') return sum - Number(t.amount || 0)
            return sum
          }, 0)
        
        data.push(balanceUpToMonth)
      }

      return {
        color: ['#0d9488'],
        tooltip: getModernTooltip((params) => {
          const item = Array.isArray(params) ? params[0] : params
          return `<div style="font-weight:600;margin-bottom:4px;">${item?.name || ''}</div>
          <div style="color:#2dd4bf;font-weight:bold;">${formatIDR(item?.value || 0)}</div>`
        }),
        grid: { top: '12%', left: '2%', right: '4%', bottom: '8%', containLabel: true },
        xAxis: {
          type: 'category',
          data: categories,
          axisLine: { lineStyle: { color: '#e2e8f0' } },
          axisTick: { show: false },
          axisLabel: { color: '#64748b', fontSize: 11, fontWeight: 500 }
        },
        yAxis: {
          type: 'value',
          splitLine: { lineStyle: { type: 'dashed', color: '#f1f5f9' } },
          axisLabel: { color: '#64748b', fontSize: 10, formatter: (val) => formatCompactNumber(val) }
        },
        series: [{
          name: 'Aset Bersih',
          type: 'line',
          smooth: 0.35,
          showSymbol: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: { width: 3, color: '#0d9488' },
          itemStyle: { color: '#0d9488', borderColor: '#ffffff', borderWidth: 2 },
          areaStyle: { color: createAreaGradient('#0d9488') },
          data
        }]
      }
    })

    const hasTrendData = computed(() => trendChartOption.value.series[0].data.some(d => d > 0))

    // Account Asset Distribution
    const distributionChartOption = computed(() => {
      const data = accountsWithBalance.value
        .filter(acc => acc.balance > 0)
        .map(acc => ({ name: acc.name, value: acc.balance }))

      return {
        color: CHART_PALETTE,
        tooltip: getDonutTooltip('Rp'),
        legend: {
          bottom: 0,
          left: 'center',
          icon: 'circle',
          itemWidth: 8,
          itemHeight: 8,
          textStyle: { color: '#64748b', fontSize: 11 }
        },
        series: [{
          name: 'Distribusi Aset',
          type: 'pie',
          radius: ['45%', '72%'],
          center: ['50%', '42%'],
          avoidLabelOverlap: true,
          itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
          label: { show: false },
          emphasis: {
            scale: true,
            label: { show: true, fontSize: 12, fontWeight: 'bold', formatter: '{b}\n{d}%' }
          },
          data
        }]
      }
    })

    const hasDistributionData = computed(() => accountsWithBalance.value.some(acc => acc.balance > 0))

    return {
      activeTab, loading, showAccountModal, showTxModal, showTransferModal,
      accounts, transactions, editingAccount, accountForm, txForm, transferForm,
      filterSearch, filterAccount, filterType, formatPrice, formatDate,
      accountsWithBalance, totalNetWorth, lastUpdatedDate, activeCategories,
      filteredTransactions,
      displayedTransactions, hasMoreTransactions, loadMoreTransactions, getAccountName, openAccountModal, saveAccount,
      onDeleteAccount, openTxModal, saveTransaction, onDeleteTransaction,
      openTransferModal, availableDestinationAccounts, saveTransfer,
      stats, trendChartOption, hasTrendData, distributionChartOption, hasDistributionData,
      trendPeriodMonths,
      getCategoryBadgeClass, getCategoryBorderClass,
      addOutline, trashOutline, pencilOutline, swapHorizontalOutline, arrowUpOutline,
      arrowDownOutline, walletOutline, closeOutline
    }
  }
}
</script>

<style scoped>
.tracking-wider {
  letter-spacing: 0.05em;
}
.text-xs {
  font-size: 0.72rem;
}
.border-indigo {
  border-color: #6366f1 !important;
}
.border-purple {
  border-color: #a855f7 !important;
}
</style>
