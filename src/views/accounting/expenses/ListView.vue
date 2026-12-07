<template>
  <ion-page class="app-page">
    <AppPageHeader
      title="Pengeluaran"
      subtitle="Pantau dan kelola anggaran belanja serta biaya operasional bisnis Anda."
    >
      <template #actions>
        <AppButton variant="primary" size="md" :icon="addOutline" @click="createExpense">
          Tambah
        </AppButton>
      </template>

      <div class="px-3 pb-3">
        <ion-segment v-model="activeTab" class="custom-segment">
          <ion-segment-button value="dashboard">
            <ion-label>Dashboard</ion-label>
          </ion-segment-button>
          <ion-segment-button value="riwayat">
            <ion-label>Riwayat & Detail</ion-label>
          </ion-segment-button>
        </ion-segment>
      </div>
    </AppPageHeader>

    <ion-content class="app-content-wrap">
      <!-- DASHBOARD TAB -->
      <div v-show="activeTab === 'dashboard'">
        <div class="row g-2 mb-3">
          <!-- Monthly Budget Card -->
          <div class="col-12 col-lg-6">
            <ion-card class="mobile-card m-0 h-100">
                <ion-card-content>
                  <div class="d-flex justify-content-between align-items-center mb-2">
                    <small class="text-muted text-uppercase fw-bold text-xs">Anggaran Bulanan</small>
                    <AppButton v-if="!editingBudget" variant="link" size="sm" :icon="pencilOutline" class="p-0 fw-bold text-xs" @click="startEditBudget">
                      Atur Limit
                    </AppButton>
                  </div>

                  <!-- Inline Budget Edit Form -->
                  <div v-if="editingBudget" class="mb-2">
                    <div class="d-flex align-items-center gap-2 mb-2">
                      <NumberInput v-model="budgetDraft" placeholder="Contoh: 3.000.000" input-class="form-control app-control form-control-sm flex-grow-1" />
                      <AppButton variant="success" size="sm" @click="saveBudget">Simpan</AppButton>
                      <AppButton variant="light" size="sm" @click="editingBudget = false">Batal</AppButton>
                    </div>
                    <label for="budgetCategories" class="form-label text-muted text-xs mb-1">Kategori yang dihitung</label>
                    <div id="budgetCategories" class="d-flex flex-wrap gap-2 mb-1">
                      <AppCheckbox
                        v-for="cat in allCategories"
                        :key="cat"
                        v-model="budgetCategoriesDraft"
                        :value="cat"
                        :label="cat"
                        :id="`budget-category-${cat}`"
                        label-class="text-xs fw-normal"
                        inline
                        no-margin
                      />
                    </div>
                    <small class="text-muted text-xs">Kosongkan untuk menghitung semua kategori.</small>
                  </div>

                  <div v-else class="d-flex justify-content-between align-items-end">
                    <div>
                      <span class="fs-5 fw-black text-dark">{{ formatPrice(summary.monthly) }}</span>
                      <span class="text-muted text-xs"> terpakai dari {{ formatPrice(budget) }}</span>
                    </div>
                    <span class="badge text-xs" :class="budgetProgress >= 100 ? 'bg-danger' : 'bg-success'">
                      {{ budgetProgress }}%
                    </span>
                  </div>

                  <!-- Progress Bar -->
                  <div class="progress mt-2" style="height: 10px; border-radius: 5px;">
                    <div class="progress-bar" role="progressbar"
                        :style="{ width: budgetProgress + '%' }"
                        :class="budgetProgress >= 100 ? 'bg-danger' : (budgetProgress >= 80 ? 'bg-warning' : 'bg-teal')"
                        aria-valuemin="0" aria-valuemax="100"></div>
                  </div>
                  <small class="text-danger d-block mt-1 fw-bold text-xs" v-if="budgetProgress >= 100">
                    ⚠️ Pengeluaran telah melebihi batas anggaran bulanan!
                  </small>
                </ion-card-content>
              </ion-card>
          </div>

          <!-- Metric Grid -->
          <div class="col-6 col-lg-3">
            <MetricCard title="Hari Ini" :value="formatPrice(summary.daily)" color="teal" />
          </div>

          <div class="col-6 col-lg-3">
            <MetricCard title="Minggu Ini" :value="formatPrice(summary.weekly)" color="indigo" />
          </div>
        </div>

        <!-- Charts Grid -->
        <div class="row g-2 mb-3">
          <div class="col-12 col-sm-6 col-lg-4">
            <ion-card class="mobile-card m-0 h-100">
              <ion-card-content class="container-padded">
                <div class="d-flex justify-content-between align-items-center mb-2 gap-2">
                  <h6 class="fw-bold text-dark mb-0">Pengeluaran Harian</h6>
                  <AppSelect
                    v-model.number="dailyWeekOffset"
                    size="xs"
                    select-class="w-auto bg-light text-muted border fw-bold"
                    no-margin
                    :options="[
                      { label: 'Minggu Ini', value: 0 },
                      { label: 'Minggu Lalu', value: 1 },
                      { label: '2 Minggu Lalu', value: 2 },
                      { label: '3 Minggu Lalu', value: 3 },
                      { label: '4 Minggu Lalu', value: 4 }
                    ]"
                  />
                </div>
                <div style="min-height: 240px;" class="d-flex flex-column justify-content-center">
                  <v-chart v-if="hasDailyData" :option="dailyChartOption" autoresize style="height: 240px; width: 100%;" />
                  <div v-else class="text-center py-4 text-muted">Belum ada data harian.</div>
                </div>
              </ion-card-content>
            </ion-card>
          </div>
          <div class="col-12 col-sm-6 col-lg-4">
            <ion-card class="mobile-card m-0 h-100">
              <ion-card-content class="container-padded">
                <div class="d-flex justify-content-between align-items-center mb-2 gap-2">
                  <h6 class="fw-bold text-dark mb-0">Trend Pengeluaran Mingguan</h6>
                  <AppSelect
                    v-model.number="weeklyPeriodWeeks"
                    size="xs"
                    select-class="w-auto bg-light text-muted border fw-bold"
                    no-margin
                    :options="[
                      { label: '5 Minggu', value: 5 },
                      { label: '8 Minggu', value: 8 },
                      { label: '12 Minggu', value: 12 },
                      { label: '24 Minggu', value: 24 }
                    ]"
                  />
                </div>
                <div style="min-height: 240px;" class="d-flex flex-column justify-content-center">
                  <v-chart v-if="hasWeeklyData" :option="weeklyChartOption" autoresize style="height: 240px; width: 100%;" />
                  <div v-else class="text-center py-4 text-muted">Belum ada data grafik mingguan.</div>
                </div>
              </ion-card-content>
            </ion-card>
          </div>
          <div class="col-12 col-sm-6 col-lg-4">
            <ion-card class="mobile-card m-0 h-100">
              <ion-card-content class="container-padded">
                <div class="d-flex justify-content-between align-items-center mb-2 gap-2">
                  <h6 class="fw-bold text-dark mb-0">Trend Pengeluaran Bulanan</h6>
                  <AppSelect
                    v-model.number="monthlyPeriodMonths"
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
                  <v-chart v-if="hasMonthlyData" :option="monthlyChartOption" autoresize style="height: 240px; width: 100%;" />
                  <div v-else class="text-center py-4 text-muted">Belum ada data bulanan.</div>
                </div>
              </ion-card-content>
            </ion-card>
          </div>
          <div class="col-12 col-sm-6 col-lg-4">
            <ion-card class="mobile-card m-0 h-100">
              <ion-card-content class="container-padded">
                <div class="d-flex justify-content-between align-items-center mb-2 gap-2">
                  <h6 class="fw-bold text-dark mb-0">Porsi Kategori</h6>
                  <AppSelect
                    v-model.number="categoryPeriodMonths"
                    size="xs"
                    select-class="w-auto bg-light text-muted border fw-bold"
                    no-margin
                    :options="[
                      { label: '1 Bulan', value: 1 },
                      { label: '3 Bulan', value: 3 },
                      { label: '6 Bulan', value: 6 },
                      { label: '1 Tahun', value: 12 }
                    ]"
                  />
                </div>
                <div style="min-height: 240px;" class="d-flex flex-column justify-content-center">
                  <v-chart v-if="hasDonutData" :option="donutChartOption" autoresize style="height: 240px; width: 100%;" />
                  <div v-else class="text-center py-5 text-muted">Belum ada pengeluaran dalam {{ categoryPeriodMonths }} bulan terakhir untuk dianalisa.</div>
                </div>
              </ion-card-content>
            </ion-card>
          </div>
        </div>

      </div>

      <!-- RIWAYAT & DETAIL TAB -->
      <div v-show="activeTab === 'riwayat'">
        <!-- Search & Filter Controls -->
        <div class="mobile-card p-3 mb-3">
          <div class="row g-2">
            <div class="col-12 col-md-4">
              <SearchInput 
                v-model="filterSearch" 
                placeholder="Cari keperluan pengeluaran..." 
                size="sm" 
              />
            </div>
            <div class="col-6 col-md-4">
              <AppSelect v-model="filterCategory" size="sm" no-margin>
                <option value="">Semua Kategori</option>
                <option v-for="cat in allCategories" :key="cat" :value="cat">{{ cat }}</option>
              </AppSelect>
            </div>
            <div class="col-6 col-md-4">
              <AppSelect v-model="filterAccount" size="sm" no-margin>
                <option value="">Semua Sumber Dana</option>
                <option :value="-1">Tanpa Potong Saldo</option>
                <option v-for="acc in accounts" :key="acc.id" :value="acc.id">{{ acc.name }}</option>
              </AppSelect>
            </div>
          </div>
        </div>

        <!-- Expenses List Grid -->
        <div v-if="filteredExpenses.length" class="row g-2 mb-2">
          <div v-for="expense in displayedExpenses" :key="expense.id" class="col-12 col-sm-6 col-lg-4">
            <div class="mobile-card-sm h-100 d-flex align-items-center justify-content-between p-2">
              <div class="d-flex flex-column" style="flex: 1; min-width: 0;">
                <div class="d-flex align-items-center gap-1 mb-1 flex-wrap">
                  <span class="badge bg-primary small align-self-start">{{ expense.category || 'Umum' }}</span>
                  <button
                    v-if="expense.hasAttachment"
                    type="button"
                    class="badge bg-success border-0 text-white d-inline-flex align-items-center gap-1 cursor-pointer py-1 px-2"
                    style="font-size: 10px; cursor: pointer;"
                    @click.stop="viewReceipt(expense)"
                    title="Lihat Foto Nota"
                  >
                    <ion-icon :icon="documentAttachOutline" /> Nota
                  </button>
                </div>
                <h6 class="fw-bold text-dark mb-0 text-truncate medium w-100">{{ expense.description }}</h6>
              </div>
              <div class="d-flex flex-column align-items-end text-end me-2" style="flex: 2; min-width: 0;">
                <small class="text-muted medium">{{ formatDate(expense.date) }}</small>
                <span class="text-primary fw-bold medium">{{ formatPrice(expense.amount) }}</span>
              </div>

              <div class="d-flex align-items-center gap-1 flex-shrink-0">
                <AppButton variant="ghost-primary" size="sm" icon-only :icon="createOutline" title="Edit" @click="$router.push(`/expenses/${expense.id}/edit`)" />
                <AppButton variant="ghost-danger" size="sm" icon-only :icon="trashOutline" title="Hapus" @click="onDelete(expense.id)" />
              </div>
            </div>
          </div>

          <LoadMoreFooter
            v-if="activeTab === 'riwayat'"
            :has-more="hasMoreExpenses"
            :displayed-count="displayedExpenses.length"
            :total-count="filteredExpenses.length"
            item-name="pengeluaran"
            @load-more="loadMoreExpenses"
          />
        </div>
        
        <EmptyState
          v-else
          :icon="receiptOutline"
          title="Tidak Ada Pengeluaran"
          message="Tidak ada catatan pengeluaran yang cocok dengan filter atau kata kunci saat ini."
        />
      </div>

      <AppImagePreviewModal
        :is-open="showReceiptModal"
        title="Lampiran Nota"
        alt="Foto Nota"
        :image-url="selectedReceipt?.url || ''"
        :header-title="selectedReceipt?.expenseDescription || ''"
        :amount-text="selectedReceipt ? formatPrice(selectedReceipt.expenseAmount) : ''"
        amount-class="text-primary"
        :meta-text="selectedReceipt ? `${selectedReceipt.fileName || 'Nota'} • ${formatFileSize(selectedReceipt.size)}` : ''"
        @close="closeReceiptModal"
      />
    </ion-content>
  </ion-page>
</template>

<script>
import { ref, computed, defineAsyncComponent, watch, nextTick } from 'vue'
import { onIonViewWillEnter, IonPage, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, IonButtons, IonSegment, IonSegmentButton, IonLabel, IonGrid, IonRow, IonCol, IonCard, IonCardContent, IonModal, IonInfiniteScroll, IonInfiniteScrollContent } from '@ionic/vue';
import { showAlert, showAppToast, showConfirm } from '../../../composables/useAppDialog'
import { addOutline, trashOutline, pencilOutline, createOutline, documentAttachOutline, closeOutline, receiptOutline } from 'ionicons/icons';
import { expensesRepo, savingAccountsRepo, savingTransactionsRepo, expenseAttachmentsRepo } from '../../../db/repositories'
import { db } from '../../../db/schema'
import { useRouter } from 'vue-router'
import { CHART_PALETTE, formatIDR, formatCompactNumber, getModernTooltip, getDonutTooltip, createAreaGradient } from '../../../utils/chartThemes'

export default {
  name: 'AccountingExpensesListView',
  components: { 
    IonPage, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, IonButtons, 
    IonSegment, IonSegmentButton, IonLabel, IonGrid, IonRow, IonCol, IonCard, IonCardContent, IonModal,
    IonInfiniteScroll, IonInfiniteScrollContent 
  },
  setup() {
    const router = useRouter()
    const activeTab = ref('dashboard')
    const expenses = ref([])
    const accounts = ref([])
    const budget = ref(3000000) // Default budget limit: Rp 3.000.000
    const dailyWeekOffset = ref(0)
    const weeklyPeriodWeeks = ref(5)
    const monthlyPeriodMonths = ref(6)
    const categoryPeriodMonths = ref(6)
    const budgetCategories = ref([])
    const editingBudget = ref(false)
    const budgetDraft = ref(null)
    const budgetCategoriesDraft = ref([])

    watch(activeTab, (tab) => {
      if (tab === 'dashboard') {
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

    // Filters
    const filterSearch = ref('')
    const filterCategory = ref('')
    const filterAccount = ref('')

    // Fetch All Data
    const fetchBudget = async () => {
      // Load budget limit
      const budgetRecord = await db.table('ceklok_settings').get('expense_budget')
      if (budgetRecord) {
        budget.value = Number(budgetRecord.value || 3000000)
      }
      const budgetCategoriesRecord = await db.table('ceklok_settings').get('expense_budget_categories')
      budgetCategories.value = Array.isArray(budgetCategoriesRecord?.value) ? budgetCategoriesRecord.value : []
    }

    const selectedReceipt = ref(null)
    const showReceiptModal = ref(false)

    const viewReceipt = async (expense) => {
      try {
        const att = await expenseAttachmentsRepo.getByExpenseId(expense.id)
        if (att && att.blob instanceof Blob) {
          if (selectedReceipt.value?.url) {
            URL.revokeObjectURL(selectedReceipt.value.url)
          }
          selectedReceipt.value = {
            url: URL.createObjectURL(att.blob),
            fileName: att.fileName || 'Nota.webp',
            size: att.blob.size,
            expenseDescription: expense.description,
            expenseAmount: expense.amount
          }
          showReceiptModal.value = true
        } else {
          await showAlert({ title: 'Nota Tidak Ditemukan', message: 'Lampiran nota tidak ditemukan atau belum tersimpan.', variant: 'warning' })
        }
      } catch (err) {
        console.error('Failed to load receipt:', err)
      }
    }

    const closeReceiptModal = () => {
      if (selectedReceipt.value?.url) {
        URL.revokeObjectURL(selectedReceipt.value.url)
      }
      selectedReceipt.value = null
      showReceiptModal.value = false
    }

    const formatFileSize = (bytes) => {
      if (!bytes || bytes <= 0) return '0 B'
      if (bytes < 1024) return bytes + ' B'
      const kb = bytes / 1024
      if (kb < 1024) return kb.toFixed(1) + ' KB'
      return (kb / 1024).toFixed(2) + ' MB'
    }

    const fetchAll = async () => {
      const allExpenses = await expensesRepo.getAll()
      const allAttachments = await expenseAttachmentsRepo.getAll()
      const attachmentExpenseIds = new Set(allAttachments.map(a => a.expenseId))

      expenses.value = allExpenses.map(e => ({
        ...e,
        hasAttachment: Boolean(e.hasAttachment || attachmentExpenseIds.has(e.id))
      }))
      accounts.value = await savingAccountsRepo.getAll()
      await fetchBudget()
      nextTick(() => {
        setTimeout(() => {
          window.dispatchEvent(new Event('resize'))
        }, 100)
      })
    }

    const startEditBudget = () => {
      budgetDraft.value = budget.value
      budgetCategoriesDraft.value = [...budgetCategories.value]
      editingBudget.value = true
    }

    const saveBudget = async () => {
      const val = Number(budgetDraft.value || 0)
      if (!Number.isFinite(val) || val <= 0) {
        showAppToast('Limit anggaran harus lebih dari Rp 0!', 'warning')
        return
      }
      await db.table('ceklok_settings').put({
        key: 'expense_budget',
        value: val,
        updatedAt: new Date().toISOString()
      })
      budget.value = val
      await db.table('ceklok_settings').put({
        key: 'expense_budget_categories',
        value: [...budgetCategoriesDraft.value],
        updatedAt: new Date().toISOString()
      })
      budgetCategories.value = [...budgetCategoriesDraft.value]
      editingBudget.value = false
      showAppToast('Anggaran bulanan berhasil diperbarui!', 'success')
    }

    const onDelete = async (id) => {
      const ok = await showConfirm({
        title: 'Konfirmasi Hapus',
        message: 'Yakin ingin hapus data pengeluaran ini? Pengeluaran yang memotong tabungan akan mengembalikan saldo otomatis.',
        confirmText: 'Hapus',
        variant: 'danger'
      })
      if (!ok) return
      try {
        const item = await expensesRepo.getById(id)
        if (item && item.savingTxId) {
          // Revert saving transaction
          await savingTransactionsRepo.delete(item.savingTxId)
        }
        await expensesRepo.delete(id)
        await expenseAttachmentsRepo.deleteByExpenseId(id)
        await fetchAll()
        showAppToast('Pengeluaran berhasil dihapus.', 'warning')
      } catch (err) {
        console.error('Failed to delete expense:', err)
        showAppToast('Gagal menghapus pengeluaran.', 'danger')
      }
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

    const formatPrice = (price) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(price || 0))
    const formatDate = (d) => d ? new Date(d).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '-'

    const summary = computed(() => {
      const total = (from) => expenses.value.filter(e => parseLocalDate(e.date) >= from).reduce((sum, e) => sum + Number(e.amount || 0), 0)
      const budgetTotal = (from) => expenses.value
        .filter(e => parseLocalDate(e.date) >= from && (!budgetCategories.value.length || budgetCategories.value.includes(e.category || 'Umum')))
        .reduce((sum, e) => sum + Number(e.amount || 0), 0)
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const dayOfWeek = today.getDay() || 7;
      const mondayOfWeek = new Date(today); mondayOfWeek.setDate(today.getDate() - (dayOfWeek - 1));
      return {
        daily: total(new Date(today)),
        weekly: total(new Date(mondayOfWeek)),
        monthly: budgetTotal(new Date(today.getFullYear(), today.getMonth(), 1)),
      }
    })

    const budgetProgress = computed(() => {
      if (budget.value <= 0) return 0
      return Math.min(100, Math.round((summary.value.monthly / budget.value) * 100))
    })

    const allCategories = computed(() => {
      const cats = expenses.value.map(e => e.category || 'Umum')
      return [...new Set(cats)]
    })

    // Filtered list
    const filteredExpenses = computed(() => {
      let result = [...expenses.value]

      if (filterSearch.value.trim()) {
        const q = filterSearch.value.toLowerCase()
        result = result.filter(e => (e.description || '').toLowerCase().includes(q) || (e.category || '').toLowerCase().includes(q))
      }

      if (filterCategory.value) {
        result = result.filter(e => (e.category || 'Umum') === filterCategory.value)
      }

      if (filterAccount.value) {
        const accId = Number(filterAccount.value)
        if (accId === -1) {
          result = result.filter(e => !e.accountId)
        } else {
          result = result.filter(e => e.accountId === accId)
        }
      }

      // Sort newest first
      return result.sort((a, b) => parseLocalDate(b.date) - parseLocalDate(a.date))
    })

    // Lazy load state for expenses list
    const expenseLimit = ref(25)
    const displayedExpenses = computed(() => {
      return filteredExpenses.value.slice(0, expenseLimit.value)
    })
    const hasMoreExpenses = computed(() => {
      return displayedExpenses.value.length < filteredExpenses.value.length
    })
    const loadMoreExpenses = (ev) => {
      expenseLimit.value += 25
      if (ev && ev.target) ev.target.complete()
    }

    watch([filterSearch, filterCategory, filterAccount], () => {
      expenseLimit.value = 25
    })

     // Donut Chart logic: dynamic months
     const periodStart = (months) => {
       const now = new Date()
       return new Date(now.getFullYear(), now.getMonth() - months + 1, 1)
     }

     const categoryTotals = computed(() => {
       const start = periodStart(categoryPeriodMonths.value)
       const currentExpenses = expenses.value.filter(e => parseLocalDate(e.date) >= start)
       const totals = {}
       for (const e of currentExpenses) {
         const cat = e.category || 'Umum'
         totals[cat] = (totals[cat] || 0) + Number(e.amount || 0)
       }
       return totals
     })

    const hasDonutData = computed(() => Object.values(categoryTotals.value).some(d => d > 0))

    const donutChartOption = computed(() => {
      const data = Object.entries(categoryTotals.value)
        .filter(([_, val]) => val > 0)
        .map(([name, value]) => ({ name, value }))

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
          name: 'Porsi Kategori',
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

    // Weekly trend
    const weeklyChartOption = computed(() => {
      const data = [];
      const categories = [];
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const dayOfWeek = today.getDay() || 7;
      const daysFromMonday = dayOfWeek - 1;
      for (let i = weeklyPeriodWeeks.value - 1; i >= 0; i--) {
        const start = new Date(today); start.setDate(today.getDate() - daysFromMonday - (i * 7));
        start.setHours(0, 0, 0, 0);
        const end = new Date(start); end.setDate(start.getDate() + 6);
        end.setHours(23, 59, 59, 999);
        const val = expenses.value.filter(e => {
          const ed = parseLocalDate(e.date);
          return ed >= start && ed <= end;
        }).reduce((s, e) => s + Number(e.amount), 0);
        categories.push(i === 0 ? 'Minggu Ini' : `M-${i}`);
        data.push(val);
      }

      return {
        color: ['#6366f1'],
        tooltip: getModernTooltip((params) => {
          const item = Array.isArray(params) ? params[0] : params
          return `<div style="font-weight:600;margin-bottom:4px;">${item?.name || ''}</div>
          <div style="color:#a5b4fc;font-weight:bold;">${formatIDR(item?.value || 0)}</div>`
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
          name: 'Pengeluaran Mingguan',
          type: 'line',
          smooth: 0.35,
          showSymbol: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: { width: 3, color: '#6366f1' },
          itemStyle: { color: '#6366f1', borderColor: '#ffffff', borderWidth: 2 },
          areaStyle: { color: createAreaGradient('#6366f1') },
          data
        }]
      }
    })

    const hasWeeklyData = computed(() => weeklyChartOption.value.series[0].data.some(d => d > 0))

    // Daily trend
    const dailyChartOption = computed(() => {
      const data = [];
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const dayOfWeek = today.getDay() || 7;
      const monday = new Date(today);
      monday.setDate(today.getDate() - (dayOfWeek - 1) - (dailyWeekOffset.value * 7));
      for (let i = 0; i < 7; i++) {
        const d = new Date(monday); d.setDate(monday.getDate() + i);
        const dateStr = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
        const val = expenses.value.filter(e => e.date && e.date.startsWith(dateStr)).reduce((s, e) => s + Number(e.amount), 0);
        data.push(val);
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
          data: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'],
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
          name: 'Pengeluaran',
          type: 'bar',
          barMaxWidth: 18,
          itemStyle: { borderRadius: [4, 4, 0, 0], color: '#0d9488' },
          data
        }]
      }
    })

    const hasDailyData = computed(() => dailyChartOption.value.series[0].data.some(d => d > 0))

    // Monthly trend
    const monthlyChartOption = computed(() => {
      const data = [];
      const categories = [];
      const now = new Date();
      const totalMonths = monthlyPeriodMonths.value;
      for (let i = totalMonths - 1; i >= 0; i--) {
        const m = new Date(now.getFullYear(), now.getMonth() - i, 1);
        categories.push(
          totalMonths > 12
            ? m.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' })
            : m.toLocaleDateString('id-ID', { month: 'short' })
        );
        const val = expenses.value.filter(e => {
          const ed = parseLocalDate(e.date);
          return ed.getFullYear() === m.getFullYear() && ed.getMonth() === m.getMonth();
        }).reduce((s, e) => s + Number(e.amount), 0);
        data.push(val);
      }

      return {
        color: ['#ea580c'],
        tooltip: getModernTooltip((params) => {
          const item = Array.isArray(params) ? params[0] : params
          return `<div style="font-weight:600;margin-bottom:4px;">${item?.name || ''}</div>
          <div style="color:#fb923c;font-weight:bold;">${formatIDR(item?.value || 0)}</div>`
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
          name: 'Bulanan',
          type: 'line',
          smooth: 0.35,
          showSymbol: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: { width: 3, color: '#ea580c' },
          itemStyle: { color: '#ea580c', borderColor: '#ffffff', borderWidth: 2 },
          areaStyle: { color: createAreaGradient('#ea580c') },
          data
        }]
      }
    })

    const hasMonthlyData = computed(() => monthlyChartOption.value.series[0].data.some(d => d > 0))

    const getAccountName = (accountId) => {
      const acc = accounts.value.find(a => a.id === accountId)
      return acc ? acc.name : 'Akun Tidak Dikenal'
    }

    const createExpense = () => router.push('/expenses/create')

    onIonViewWillEnter(fetchAll)

    return {
      activeTab, expenses, onDelete, formatPrice, formatDate,
      addOutline, trashOutline, createOutline, pencilOutline, summary, createExpense,
      weeklyChartOption, hasWeeklyData, budget, budgetProgress,
      editingBudget, budgetDraft, startEditBudget, saveBudget, budgetCategoriesDraft,
      donutChartOption, hasDonutData, accounts, getAccountName, filterSearch,
      filterCategory, filterAccount, allCategories, filteredExpenses,
      displayedExpenses, hasMoreExpenses, loadMoreExpenses,
      dailyChartOption, hasDailyData, monthlyChartOption, hasMonthlyData,
      dailyWeekOffset, weeklyPeriodWeeks, monthlyPeriodMonths,
      categoryPeriodMonths, selectedReceipt, showReceiptModal, viewReceipt,
      closeReceiptModal, formatFileSize, documentAttachOutline, closeOutline, receiptOutline
    }
  }
}
</script>
