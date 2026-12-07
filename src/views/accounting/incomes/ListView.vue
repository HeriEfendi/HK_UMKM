<template>
  <ion-page class="app-page">
    <AppPageHeader
      title="Pendapatan"
      subtitle="Pantau dan kelola sumber pendapatan pribadi Anda dengan mudah."
    >
      <template #actions>
        <AppButton variant="primary" size="md" :icon="addOutline" @click="openModal()">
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
          <ion-segment-button value="labarugi">
            <ion-label>Laba Rugi</ion-label>
          </ion-segment-button>
        </ion-segment>
      </div>
    </AppPageHeader>

    <ion-content class="app-content-wrap">
      <!-- DASHBOARD TAB -->
      <div v-show="activeTab === 'dashboard'">
        <div class="row g-2 mb-3">
          <div class="col-6 col-md-4">
            <MetricCard title="Hari Ini" :value="formatPrice(summary.daily)" color="teal" />
          </div>
          <div class="col-6 col-md-4">
            <MetricCard title="Minggu Ini" :value="formatPrice(summary.weekly)" color="indigo" />
          </div>
          <div class="col-12 col-md-4">
            <MetricCard title="Bulan Ini" :value="formatPrice(summary.monthly)" color="success" />
          </div>
        </div>

        <div class="row g-2 mb-3">
          <div class="col-12 col-sm-6 col-lg-4">
            <ion-card class="mobile-card m-0 h-100">
              <ion-card-content class="container-padded">
                <div class="d-flex justify-content-between align-items-center mb-2 gap-2">
                  <h6 class="fw-bold text-dark mb-0">Grafik Mingguan</h6>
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
                  <div v-else class="text-center py-4 text-muted">Belum ada data mingguan.</div>
                </div>
              </ion-card-content>
            </ion-card>
          </div>
          <div class="col-12 col-sm-6 col-lg-4">
            <ion-card class="mobile-card m-0 h-100">
              <ion-card-content class="container-padded">
                <div class="d-flex justify-content-between align-items-center mb-2 gap-2">
                  <h6 class="fw-bold text-dark mb-0">Grafik Bulanan</h6>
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
                  <div v-else class="text-center py-5 text-muted">Belum ada pendapatan dalam {{ categoryPeriodMonths }} bulan terakhir untuk dianalisa.</div>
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
            <div class="col-12 col-md-6">
              <SearchInput 
                v-model="filterSearch" 
                placeholder="Cari pendapatan..." 
                size="sm" 
              />
            </div>
            <div class="col-12 col-md-6">
              <AppSelect v-model="filterCategory" size="sm" no-margin>
                <option value="">Semua Kategori</option>
                <option v-for="cat in allCategories" :key="cat" :value="cat">{{ cat }}</option>
              </AppSelect>
            </div>
          </div>
        </div>

        <div v-if="filteredIncomes.length" class="row g-2 mb-2">
          <div v-for="income in displayedIncomes" :key="income.id" class="col-12 col-sm-6 col-lg-4">
            <div class="mobile-card-sm h-100 d-flex align-items-center justify-content-between p-2">
              <div class="d-flex flex-column" style="flex: 1; min-width: 0;">
                <h6 class="fw-bold text-dark mb-0 text-truncate medium w-100">{{ income.description || income.name || '-' }}</h6>
              </div>
              <div class="d-flex flex-column align-items-end text-end me-2" style="flex: 2; min-width: 0;">
                <small class="text-muted medium">{{ formatDate(income.date) }}</small>
                <span class="text-success fw-bold medium">{{ formatPrice(income.amount) }}</span>
              </div>

              <div class="d-flex align-items-center gap-1 flex-shrink-0">
                <AppButton variant="ghost-primary" size="sm" icon-only :icon="createOutline" title="Edit" @click="openModal(income.id)" />
                <AppButton variant="ghost-danger" size="sm" icon-only :icon="trashOutline" title="Hapus" @click="onDelete(income.id)" />
              </div>
            </div>
          </div>

          <LoadMoreFooter
            v-if="activeTab === 'riwayat'"
            :has-more="hasMoreIncomes"
            :displayed-count="displayedIncomes.length"
            :total-count="filteredIncomes.length"
            item-name="pendapatan"
            @load-more="loadMoreIncomes"
          />
        </div>
        
        <EmptyState
          v-else
          :icon="walletOutline"
          title="Tidak Ada Pendapatan"
          message="Tidak ada catatan pendapatan yang cocok dengan filter saat ini."
        />
      </div>

      <!-- LABA RUGI TAB -->
      <div v-show="activeTab === 'labarugi'">
        <!-- Periode selector -->
        <div class="mb-3">
          <AppFilterChips
            v-model="plPeriod"
            size="sm"
            no-margin
            :options="[
              { label: 'Bulan Ini', value: 'this_month' },
              { label: 'Bulan Lalu', value: 'last_month' },
              { label: 'Tahun Ini', value: 'this_year' },
              { label: 'Semua Waktu', value: 'all' }
            ]"
          />
        </div>

        <!-- Net Profit Hero Card -->
        <div class="mobile-card p-4 mb-3 border-0 shadow-lg text-white position-relative overflow-hidden" :style="{ background: plData.netProfit >= 0 ? 'linear-gradient(135deg, #059669 0%, #10b981 100%)' : 'linear-gradient(135deg, #dc2626 0%, #ef4444 100%)' }">
          <small class="text-white-50 d-block text-uppercase fw-bold">LABA / RUGI BERSIH (NET PROFIT)</small>
          <div class="fs-2 fw-black mt-1">{{ formatPrice(plData.netProfit) }}</div>
          <div class="d-flex justify-content-between align-items-center mt-3 pt-2 border-top border-white border-opacity-25 text-xs text-white-50">
            <span>Status: <strong class="text-white">{{ plData.netProfit >= 0 ? 'Surplus / Untung' : 'Defisit / Rugi' }}</strong></span>
            <span>Margin Bersih: <strong class="text-white">{{ plData.netMargin }}%</strong></span>
          </div>
        </div>

        <!-- Profit & Loss Statement Table -->
        <div class="mobile-card p-3 mb-4">
          <h6 class="fw-bold text-dark mb-3">Laporan Laba Rugi Terpadu</h6>

          <div class="table-responsive">
            <table class="table table-sm app-table align-middle mb-0">
              <tbody>
                <!-- Pendapatan -->
                <tr class="table-light">
                  <th colspan="2" class="text-dark fw-bold">1. PENDAPATAN USAHA (REVENUE)</th>
                </tr>
                <tr>
                  <td class="ps-3 text-muted">Penjualan Kasir POS ({{ plData.periodSalesCount }} Transaksi)</td>
                  <td class="text-end fw-semibold text-dark">{{ formatPrice(plData.totalSalesPOS) }}</td>
                </tr>
                <tr>
                  <td class="ps-3 text-muted">Pendapatan Lain-lain</td>
                  <td class="text-end fw-semibold text-dark">{{ formatPrice(plData.totalIncomes) }}</td>
                </tr>
                <tr class="border-bottom">
                  <td class="ps-3 fw-bold text-primary">TOTAL PENDAPATAN KOTOR</td>
                  <td class="text-end fw-bold text-primary">{{ formatPrice(plData.totalRevenue) }}</td>
                </tr>

                <!-- HPP -->
                <tr class="table-light">
                  <th colspan="2" class="text-dark fw-bold">2. HARGA POKOK PENJUALAN (HPP)</th>
                </tr>
                <tr>
                  <td class="ps-3 text-muted">Beban Modal Barang Terjual Kasir</td>
                  <td class="text-end fw-semibold text-danger">-{{ formatPrice(plData.totalHPP) }}</td>
                </tr>
                <tr class="border-bottom">
                  <td class="ps-3 fw-bold text-dark">LABA KOTOR (GROSS PROFIT)</td>
                  <td class="text-end fw-bold text-success">{{ formatPrice(plData.grossProfit) }}</td>
                </tr>

                <!-- Pengeluaran Operasional -->
                <tr class="table-light">
                  <th colspan="2" class="text-dark fw-bold">3. BEBAN OPERASIONAL (EXPENSES)</th>
                </tr>
                <tr v-for="(amt, cat) in plData.expenseByCategory" :key="cat">
                  <td class="ps-3 text-muted">Biaya {{ cat }}</td>
                  <td class="text-end text-danger">-{{ formatPrice(amt) }}</td>
                </tr>
                <tr v-if="Object.keys(plData.expenseByCategory).length === 0">
                  <td class="ps-3 text-muted fst-italic">Belum ada catatan biaya operasional</td>
                  <td class="text-end text-muted">Rp 0</td>
                </tr>
                <tr class="border-bottom">
                  <td class="ps-3 fw-bold text-danger">TOTAL BEBAN OPERASIONAL</td>
                  <td class="text-end fw-bold text-danger">-{{ formatPrice(plData.totalExpenses) }}</td>
                </tr>

                <!-- Hasil Akhir -->
                <tr class="table-primary fw-black">
                  <td class="fs-6 text-dark">LABA / RUGI BERSIH AKHIR</td>
                  <td class="text-end fs-6" :class="plData.netProfit >= 0 ? 'text-success' : 'text-danger'">
                    {{ formatPrice(plData.netProfit) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ion-content>
    
    <IncomeModal v-model:is-open="isModalOpen" :income-id="selectedIncomeId" @saved="fetchAll" />
  </ion-page>
</template>

<script>
import { ref, computed, defineAsyncComponent, watch, nextTick } from 'vue'
import { onIonViewWillEnter, IonPage, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, IonButtons, IonSegment, IonSegmentButton, IonLabel, IonGrid, IonRow, IonCol, IonCard, IonCardContent, IonInfiniteScroll, IonInfiniteScrollContent } from '@ionic/vue';
import { addOutline, trashOutline, createOutline, walletOutline } from 'ionicons/icons';
import { incomesRepo, salesRepo, expensesRepo, savingTransactionsRepo } from '../../../db/repositories'
import { showAppToast, showConfirm } from '../../../composables/useAppDialog'
import IncomeModal from './IncomeModal.vue'
import { CHART_PALETTE, formatIDR, formatCompactNumber, getModernTooltip, getDonutTooltip, createAreaGradient } from '../../../utils/chartThemes'

export default {
  name: 'AccountingIncomesListView',
  components: { 
    IonPage, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, IonButtons, 
    IonSegment, IonSegmentButton, IonLabel, IonGrid, IonRow, IonCol, IonCard, IonCardContent, 
    IncomeModal, IonInfiniteScroll, IonInfiniteScrollContent 
  },
  setup() {
    const activeTab = ref('dashboard')
    const incomes = ref([])
    const sales = ref([])
    const expenses = ref([])
    const isModalOpen = ref(false)
    const selectedIncomeId = ref(null)
    const filterSearch = ref('')
    const filterCategory = ref('')
    const plPeriod = ref('this_month')
    const weeklyPeriodWeeks = ref(5)
    const monthlyPeriodMonths = ref(6)
    const categoryPeriodMonths = ref(1)

    watch(activeTab, (tab) => {
      if (tab === 'dashboard' || tab === 'labarugi') {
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

    const fetchAll = async () => {
      incomes.value = await incomesRepo.getAll()
      sales.value = await salesRepo.getAll()
      expenses.value = await expensesRepo.getAll()
      nextTick(() => {
        setTimeout(() => {
          window.dispatchEvent(new Event('resize'))
        }, 100)
      })
    }
    
    const openModal = (id = null) => {
      selectedIncomeId.value = id
      isModalOpen.value = true
    }

    const onDelete = async (id) => {
      const ok = await showConfirm({
        title: 'Konfirmasi Hapus',
        message: 'Yakin ingin hapus data pendapatan ini? Jika terhubung ke rekening tabungan, saldo akan disesuaikan otomatis.',
        confirmText: 'Hapus',
        variant: 'danger'
      })
      if (!ok) return
      const item = await incomesRepo.getById(id)
      if (item && item.savingTxId) {
        await savingTransactionsRepo.delete(item.savingTxId)
      }
      await incomesRepo.delete(id)
      await fetchAll()
      showAppToast('Pendapatan berhasil dihapus.', 'warning')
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
    const formatDate = (d) => d ? parseLocalDate(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'
    
    const summary = computed(() => {
      const total = (from) => incomes.value.filter(e => parseLocalDate(e.date) >= from).reduce((sum, e) => sum + Number(e.amount || 0), 0)
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const dayOfWeek = today.getDay() || 7;
      const mondayOfWeek = new Date(today); mondayOfWeek.setDate(today.getDate() - (dayOfWeek - 1));
      return {
        daily: total(new Date(today)),
        weekly: total(new Date(mondayOfWeek)),
        monthly: total(new Date(today.getFullYear(), today.getMonth(), 1)),
      }
    })
    
    const allCategories = computed(() => {
      const cats = incomes.value.map(e => e.category || 'Umum')
      return [...new Set(cats)]
    })

    const filteredIncomes = computed(() => {
      let result = [...incomes.value]
      if (filterSearch.value.trim()) {
        const q = filterSearch.value.toLowerCase()
        result = result.filter(e =>
          (e.description || '').toLowerCase().includes(q) ||
          (e.name || '').toLowerCase().includes(q) ||
          (e.category || '').toLowerCase().includes(q)
        )
      }
      if (filterCategory.value) {
        result = result.filter(e => (e.category || 'Umum') === filterCategory.value)
      }
      return result.sort((a, b) => parseLocalDate(b.date) - parseLocalDate(a.date))
    })

    // Lazy load state for incomes list
    const incomeLimit = ref(25)
    const displayedIncomes = computed(() => {
      return filteredIncomes.value.slice(0, incomeLimit.value)
    })
    const hasMoreIncomes = computed(() => {
      return displayedIncomes.value.length < filteredIncomes.value.length
    })
    const loadMoreIncomes = (ev) => {
      incomeLimit.value += 25
      if (ev && ev.target) ev.target.complete()
    }

    watch([filterSearch, filterCategory], () => {
      incomeLimit.value = 25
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
        const val = incomes.value.filter(e => {
          const ed = parseLocalDate(e.date);
          return ed >= start && ed <= end;
        }).reduce((s, e) => s + Number(e.amount), 0);
        categories.push(i === 0 ? 'Minggu Ini' : `M-${i}`);
        data.push(val);
      }

      return {
        color: ['#10b981'],
        tooltip: getModernTooltip((params) => {
          const item = Array.isArray(params) ? params[0] : params
          return `<div style="font-weight:600;margin-bottom:4px;">${item?.name || ''}</div>
          <div style="color:#34d399;font-weight:bold;">${formatIDR(item?.value || 0)}</div>`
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
          name: 'Pendapatan Mingguan',
          type: 'line',
          smooth: 0.35,
          showSymbol: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: { width: 3, color: '#10b981' },
          itemStyle: { color: '#10b981', borderColor: '#ffffff', borderWidth: 2 },
          areaStyle: { color: createAreaGradient('#10b981') },
          data
        }]
      }
    })

    const hasWeeklyData = computed(() => weeklyChartOption.value.series[0].data.some(d => d > 0))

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
        const val = incomes.value.filter(e => {
          const ed = parseLocalDate(e.date);
          return ed.getFullYear() === m.getFullYear() && ed.getMonth() === m.getMonth();
        }).reduce((s, e) => s + Number(e.amount), 0);
        data.push(val);
      }

      return {
        color: ['#3b82f6'],
        tooltip: getModernTooltip((params) => {
          const item = Array.isArray(params) ? params[0] : params
          return `<div style="font-weight:600;margin-bottom:4px;">${item?.name || ''}</div>
          <div style="color:#60a5fa;font-weight:bold;">${formatIDR(item?.value || 0)}</div>`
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
          lineStyle: { width: 3, color: '#3b82f6' },
          itemStyle: { color: '#3b82f6', borderColor: '#ffffff', borderWidth: 2 },
          areaStyle: { color: createAreaGradient('#3b82f6') },
          data
        }]
      }
    })

    const hasMonthlyData = computed(() => monthlyChartOption.value.series[0].data.some(d => d > 0))

    // Donut Chart
    const categoryTotals = computed(() => {
      const now = new Date()
      const start = new Date(now.getFullYear(), now.getMonth() - categoryPeriodMonths.value + 1, 1)
      const periodIncomes = incomes.value.filter(e => parseLocalDate(e.date) >= start)
      const totals = {}
      for (const e of periodIncomes) {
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
          name: 'Porsi Pendapatan',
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

    // Profit & Loss calculation
    const plData = computed(() => {
      const now = new Date()
      const isDateInPeriod = (dateStr) => {
        if (!dateStr) return false
        const d = parseLocalDate(dateStr)
        if (plPeriod.value === 'this_month') {
          return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
        }
        if (plPeriod.value === 'last_month') {
          const lastMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1
          const year = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear()
          return d.getFullYear() === year && d.getMonth() === lastMonth
        }
        if (plPeriod.value === 'this_year') {
          return d.getFullYear() === now.getFullYear()
        }
        return true
      }

      // 1. Sales POS
      const periodSales = sales.value.filter(s => isDateInPeriod(s.createdAt))
      const totalSalesPOS = periodSales.reduce((sum, s) => sum + Number(s.totalAmount || 0), 0)
      const totalHPP = periodSales.reduce((sum, s) => {
        if (s.totalCost) return sum + Number(s.totalCost)
        if (Array.isArray(s.items)) {
          return sum + s.items.reduce((iSum, it) => iSum + ((Number(it.costPrice) || 0) * Number(it.quantity || 1)), 0)
        }
        return sum
      }, 0)

      // 2. Incomes
      const periodIncomes = incomes.value.filter(i => isDateInPeriod(i.date))
      const totalIncomes = periodIncomes.reduce((sum, i) => sum + Number(i.amount || 0), 0)

      const totalRevenue = totalSalesPOS + totalIncomes
      const grossProfit = totalRevenue - totalHPP

      // 3. Expenses
      const periodExpenses = expenses.value.filter(e => isDateInPeriod(e.date || e.createdAt))
      const totalExpenses = periodExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0)

      const netProfit = grossProfit - totalExpenses
      const netMargin = totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 0

      const expenseByCategory = {}
      periodExpenses.forEach(e => {
        const cat = e.category || 'Operasional'
        expenseByCategory[cat] = (expenseByCategory[cat] || 0) + Number(e.amount || 0)
      })

      return {
        totalSalesPOS,
        totalIncomes,
        totalRevenue,
        totalHPP,
        grossProfit,
        totalExpenses,
        netProfit,
        netMargin,
        periodSalesCount: periodSales.length,
        expenseByCategory
      }
    })

    onIonViewWillEnter(fetchAll)
    return {
      activeTab, incomes, sales, expenses, onDelete, formatPrice, formatDate,
      addOutline, trashOutline, createOutline, summary, openModal, isModalOpen,
      selectedIncomeId, fetchAll, filterSearch, filterCategory, allCategories,
      filteredIncomes,
      displayedIncomes, hasMoreIncomes, loadMoreIncomes, monthlyChartOption, hasMonthlyData, donutChartOption,
      hasDonutData, weeklyChartOption, hasWeeklyData, plPeriod, plData, walletOutline,
      weeklyPeriodWeeks, monthlyPeriodMonths, categoryPeriodMonths
    }
  }
}
</script>


