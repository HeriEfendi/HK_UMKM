<template>
  <ion-page class="app-page">
    <AppPageHeader
      title="Utang & Piutang"
      subtitle="Pantau kewajiban utang usaha dan piutang kasbon pelanggan dalam satu tempat terpadu."
    >
      <template #actions>
        <AppButton variant="primary" size="md" :icon="addOutline" @click="openModal()">
          Tambah Catatan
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
          <ion-segment-button value="analisa">
            <ion-label>Analisa & Grafik</ion-label>
          </ion-segment-button>
        </ion-segment>
      </div>
    </AppPageHeader>

    <ion-content class="app-content-wrap">
      <!-- Loading State -->
      <div v-if="loading" class="text-center py-5">
        <ion-spinner />
        <p class="text-muted mt-2">Memuat data utang...</p>
      </div>

      <div v-else>
        <!-- ==================== TAB 1: DASHBOARD ==================== -->
        <div v-show="activeTab === 'dashboard'">
          <!-- Summary Cards Grid -->
          <div class="row g-2 mb-3">
            <div class="col-6 col-md-3">
              <MetricCard
                title="Total Utang"
                :value="formatPrice(summary.total)"
                :subtitle="`${debts.length} catatan utang`"
                color="dark"
                border-color="secondary"
                :icon="walletOutline"
              />
            </div>

            <div class="col-6 col-md-3">
              <MetricCard
                title="Sisa Belum Lunas"
                :value="formatPrice(summary.remaining)"
                :subtitle="`${summary.unpaidCount} utang aktif`"
                color="warning"
                border-color="warning"
                :icon="alertCircleOutline"
              />
            </div>

            <div class="col-6 col-md-3">
              <MetricCard
                title="Telah Terbayar"
                :value="formatPrice(summary.paid)"
                :subtitle="`${summary.paidCount} utang lunas penuh`"
                color="success"
                border-color="success"
                :icon="checkmarkCircleOutline"
              />
            </div>

            <div class="col-6 col-md-3">
              <MetricCard
                title="Jatuh Tempo (≤7h)"
                :value="formatPrice(summary.dueSoonAmount)"
                :subtitle="`${summary.dueSoonCount} perlu perhatian`"
                color="danger"
                border-color="danger"
                :icon="timeOutline"
              />
            </div>
          </div>

          <!-- Alert Banner for Overdue -->
          <div v-if="overdueDebtsCount > 0" class="mb-3 alert alert-danger d-flex align-items-center justify-content-between rounded-3 shadow-sm border-0">
            <div class="d-flex align-items-center gap-2">
              <ion-icon :icon="alertCircleOutline" class="fs-4" />
              <div>
                <strong class="d-block text-sm">Peringatan Jatuh Tempo!</strong>
                <span class="text-xs">Ada {{ overdueDebtsCount }} utang yang telah melewati tanggal jatuh tempo dan belum lunas.</span>
              </div>
            </div>
            <AppButton
              variant="ghost-danger"
              size="sm"
              class="fw-bold ms-2 text-nowrap bg-white"
              @click="activeTab = 'riwayat'; statusFilter = 'overdue';"
            >
              Lihat Utang
            </AppButton>
          </div>

          <!-- Progress / Settlement Bar -->
          <div class="mobile-card p-3 mb-3 shadow-sm">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="text-xs fw-bold text-muted text-uppercase">Tingkat Pelunasan Akumulatif</span>
              <span class="badge" :class="paidPercentage >= 100 ? 'bg-success' : 'bg-primary'">
                {{ paidPercentage }}% Terbayar
              </span>
            </div>
            <div class="progress" style="height: 12px; border-radius: 6px;">
              <div 
                class="progress-bar bg-success progress-bar-striped progress-bar-animated" 
                role="progressbar" 
                :style="{ width: paidPercentage + '%' }" 
                aria-valuemin="0" 
                aria-valuemax="100"
              ></div>
            </div>
            <div class="d-flex justify-content-between text-xs text-muted mt-2">
              <span>Dibayar: <strong>{{ formatPrice(summary.paid) }}</strong></span>
              <span>Sisa Kewajiban: <strong class="text-danger">{{ formatPrice(summary.remaining) }}</strong></span>
            </div>
          </div>

          <!-- Active Installment Schedules Widget -->
          <div v-if="scheduledDebts.length > 0" class="mobile-card p-3 mb-3 shadow-sm">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <h6 class="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                <ion-icon :icon="calendarOutline" class="text-primary" />
                Jadwal Cicilan Aktif
              </h6>
              <span class="badge bg-light-primary text-primary text-xs">{{ scheduledDebts.length }} Jadwal</span>
            </div>
            <div class="d-flex flex-column gap-2 mt-2">
              <div
                v-for="item in scheduledDebts.slice(0, 4)"
                :key="item.id"
                class="p-2 px-3 bg-light rounded-3 border d-flex justify-content-between align-items-center"
              >
                <div>
                  <div class="fw-bold text-dark text-sm">{{ item.lender }}</div>
                  <div class="text-xs text-muted">
                    <span class="badge bg-info text-white me-1">{{ getScheduleLabel(item) }}</span>
                    <span v-if="item.installmentAmount">Est: {{ formatPrice(item.installmentAmount) }} • </span>
                    Sisa: <span class="text-danger fw-semibold">{{ formatPrice(getRemainingAmount(item)) }}</span>
                  </div>
                </div>
                <AppButton
                  variant="outline-primary"
                  size="sm"
                  :icon="cashOutline"
                  @click="openPaymentModal(item)"
                >
                  Bayar
                </AppButton>
              </div>
            </div>
          </div>

          <!-- Charts Section -->
          <div class="row g-2 mb-3">
            <!-- Bar Chart: 5 Utang Terbesar -->
            <div class="col-12 col-md-7">
              <ion-card class="mobile-card m-0 h-100">
                <ion-card-content class="container-padded">
                  <div class="d-flex justify-content-between align-items-center mb-2 gap-2">
                    <h6 class="fw-bold text-dark mb-0">5 Terbesar (Sisa Pokok)</h6>
                    <AppSelect
                      v-model="topDebtsTypeFilter"
                      size="xs"
                      select-class="w-auto bg-light text-muted border fw-bold"
                      no-margin
                      :options="[
                        { label: 'Semua', value: 'all' },
                        { label: 'Utang Saya', value: 'payable' },
                        { label: 'Piutang', value: 'receivable' }
                      ]"
                    />
                  </div>
                  <div style="min-height: 240px;" class="d-flex flex-column justify-content-center">
                    <v-chart 
                      v-if="activeTab === 'dashboard' && hasTopDebtsData"
                      :option="topDebtsChartOption" 
                      autoresize
                      style="height: 240px; width: 100%;"
                    />
                    <div v-else class="text-center py-4 text-muted text-sm">Belum ada data aktif untuk ditampilkan.</div>
                  </div>
                </ion-card-content>
              </ion-card>
            </div>

            <!-- Donut Chart: Status Breakdown -->
            <div class="col-12 col-md-5">
              <ion-card class="mobile-card m-0 h-100">
                <ion-card-content class="container-padded">
                  <div class="d-flex justify-content-between align-items-center mb-2 gap-2">
                    <h6 class="fw-bold text-dark mb-0">Status Pelunasan</h6>
                    <AppSelect
                      v-model="statusChartTypeFilter"
                      size="xs"
                      select-class="w-auto bg-light text-muted border fw-bold"
                      no-margin
                      :options="[
                        { label: 'Semua', value: 'all' },
                        { label: 'Utang Saya', value: 'payable' },
                        { label: 'Piutang', value: 'receivable' }
                      ]"
                    />
                  </div>
                  <div style="min-height: 240px;" class="d-flex flex-column justify-content-center">
                    <v-chart 
                      v-if="activeTab === 'dashboard' && hasStatusDonutData"
                      :option="statusDonutOption" 
                      autoresize
                      style="height: 240px; width: 100%;"
                    />
                    <div v-else class="text-center py-4 text-muted text-sm">Belum ada data status.</div>
                  </div>
                </ion-card-content>
              </ion-card>
            </div>
          </div>
        </div>

        <!-- ==================== TAB 2: RIWAYAT & DETAIL ==================== -->
        <div v-show="activeTab === 'riwayat'">
          <!-- Type Filter Chips (Semua / Piutang / Utang) -->
          <div class="mb-3">
            <AppFilterChips
              v-model="typeFilter"
              size="sm"
              no-margin
              :options="[
                { label: 'Semua', value: 'all', count: debts.length },
                { label: 'Piutang Kasbon', emoji: '📥', value: 'receivable', count: debts.filter(d => d.type === 'receivable').length, variant: 'success' },
                { label: 'Utang Saya', emoji: '📤', value: 'payable', count: debts.filter(d => (d.type || 'payable') === 'payable').length }
              ]"
            />
          </div>

          <!-- Filter & Search Controls -->
          <div class="mobile-card p-3 mb-3 shadow-sm">
            <div class="row g-2 align-items-center">
              <div class="col-12 col-md-5">
                <SearchInput 
                  v-model="searchQuery" 
                  placeholder="Cari nama pemberi utang / catatan..." 
                  size="sm" 
                />
              </div>

              <div class="col-6 col-md-4">
                <AppSelect v-model="statusFilter" size="sm" no-margin>
                  <option value="all">Semua Status ({{ debts.length }})</option>
                  <option value="unpaid">Belum Lunas ({{ summary.unpaidCount }})</option>
                  <option value="installment">Sedang Dicicil ({{ summary.installmentCount }})</option>
                  <option value="paid">Sudah Lunas ({{ summary.paidCount }})</option>
                  <option value="overdue">Terlewat Jatuh Tempo ({{ overdueDebtsCount }})</option>
                  <option value="scheduled">Memiliki Jadwal Cicilan ({{ scheduledDebts.length }})</option>
                </AppSelect>
              </div>

              <div class="col-6 col-md-3">
                <AppSelect
                  v-model="sortBy"
                  size="sm"
                  no-margin
                  :options="[
                    { label: 'Jatuh Tempo (Terdekat)', value: 'dueDateAsc' },
                    { label: 'Sisa Utang (Terbesar)', value: 'amountDesc' },
                    { label: 'Terbaru', value: 'newest' }
                  ]"
                />
              </div>
            </div>
          </div>

          <!-- Debt Items List -->
          <div v-if="filteredDebts.length > 0" class="row g-2">
            <div v-for="debt in displayedDebts" :key="debt.id" class="col-12 col-sm-6 col-lg-4">
              <div 
                class="mobile-card-sm h-100 p-3 d-flex flex-column justify-content-between border-start border-4 shadow-sm"
                :class="getCardBorderClass(debt)"
              >
                <div>
                  <!-- Card Header: Status & Due Info -->
                  <div class="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-1">
                    <div class="d-flex align-items-center gap-1">
                      <span class="badge text-xs" :class="debt.type === 'receivable' ? 'bg-success text-white' : 'bg-primary text-white'">
                        {{ debt.type === 'receivable' ? '📥 Piutang' : '📤 Utang' }}
                      </span>
                      <span class="badge text-xs" :class="getStatusBadgeClass(debt)">
                        {{ getStatusText(debt) }}
                      </span>
                    </div>

                    <span class="text-xs fw-semibold" :class="getDueDateColorClass(debt)">
                      <ion-icon :icon="calendarOutline" class="me-1 align-text-bottom" />
                      {{ debt.dueDate ? formatDate(debt.dueDate) : 'Tanpa Jatuh Tempo' }}
                    </span>
                  </div>

                  <!-- Lender & Amount -->
                  <div class="mb-2">
                    <h6 class="fw-bold text-dark m-0 text-truncate" :title="debt.lender">{{ debt.lender }}</h6>
                    
                    <div class="d-flex justify-content-between align-items-baseline mt-1">
                      <div>
                        <small class="text-muted text-xs d-block">Sisa Tagihan:</small>
                        <span class="fs-5 fw-black" :class="isDebtPaid(debt) ? 'text-success' : 'text-danger'">
                          {{ formatPrice(getRemainingAmount(debt)) }}
                        </span>
                      </div>
                      <div class="text-end">
                        <small class="text-muted text-xs d-block">Total Pokok:</small>
                        <span class="text-xs fw-bold text-secondary">{{ formatPrice(debt.amount) }}</span>
                      </div>
                    </div>
                  </div>

                  <!-- Payment Progress Bar -->
                  <div class="mb-2">
                    <div class="d-flex justify-content-between text-xs text-muted mb-1">
                      <span>Terbayar: {{ formatPrice(getPaidAmount(debt)) }}</span>
                      <span class="fw-bold">{{ getProgressPercent(debt) }}%</span>
                    </div>
                    <div class="progress" style="height: 6px; border-radius: 3px;">
                      <div
                        class="progress-bar bg-success"
                        role="progressbar"
                        :style="{ width: getProgressPercent(debt) + '%' }"
                      ></div>
                    </div>
                  </div>

                  <!-- Schedule & Countdown Badges -->
                  <div class="d-flex flex-wrap gap-1 mb-2">
                    <!-- Schedule Tag -->
                    <span v-if="getScheduleLabel(debt)" class="badge bg-light-info text-info border text-xs fw-normal">
                      <ion-icon :icon="calendarOutline" class="me-1" />
                      {{ getScheduleLabel(debt) }}
                    </span>

                    <!-- Countdown Tag if due date exists -->
                    <span v-if="!isDebtPaid(debt) && debt.dueDate" class="badge bg-light text-dark border text-xs fw-normal">
                      {{ getDueDateCountdown(debt.dueDate) }}
                    </span>

                    <!-- Notes preview if any -->
                    <span v-if="debt.notes" class="badge bg-light text-secondary border text-xs fw-normal text-truncate" style="max-width: 100%;">
                      {{ debt.notes }}
                    </span>
                  </div>
                </div>

                <!-- Footer Actions -->
                <div class="pt-2 border-top mt-2">
                  <div class="d-flex align-items-center justify-content-between gap-1">
                    <!-- Primary Payment Button -->
                    <AppButton
                      :variant="isDebtPaid(debt) ? 'outline-secondary' : (debt.type === 'receivable' ? 'success' : 'primary')"
                      size="sm"
                      :icon="cashOutline"
                      class="flex-grow-1 text-xs"
                      @click="openPaymentModal(debt)"
                    >
                      {{ isDebtPaid(debt) ? 'Riwayat' : (debt.type === 'receivable' ? 'Terima Pelunasan' : 'Bayar / Cicil') }}
                    </AppButton>

                    <!-- WhatsApp Reminder for Receivables -->
                    <AppButton
                      v-if="debt.type === 'receivable' && !isDebtPaid(debt)"
                      variant="outline-success"
                      size="sm"
                      icon-only
                      :icon="logoWhatsapp"
                      title="Kirim pengingat via WhatsApp"
                      @click="remindViaWhatsApp(debt)"
                    />

                    <!-- Quick Full Pay Toggle -->
                    <AppButton
                      :variant="isDebtPaid(debt) ? 'outline-warning' : 'outline-success'"
                      size="sm"
                      icon-only
                      :icon="isDebtPaid(debt) ? closeCircleOutline : checkmarkDoneOutline"
                      :title="isDebtPaid(debt) ? 'Batal Lunas' : 'Tandai Langsung Lunas'"
                      @click="togglePaidStatus(debt)"
                    />

                    <!-- Edit & Delete -->
                    <AppButton variant="ghost-primary" size="sm" icon-only :icon="pencilOutline" title="Edit Utang" @click="openModal(debt.id)" />
                    <AppButton variant="ghost-danger" size="sm" icon-only :icon="trashOutline" title="Hapus Utang" @click="onDelete(debt.id)" />
                  </div>
                </div>
              </div>
            </div>

            <LoadMoreFooter
              v-if="activeTab === 'riwayat'"
              :has-more="hasMoreDebts"
              :displayed-count="displayedDebts.length"
              :total-count="filteredDebts.length"
              item-name="data utang"
              @load-more="loadMoreDebts"
            />
          </div>

          <!-- Empty State -->
          <EmptyState
            v-else
            :icon="walletOutline"
            title="Tidak Ada Data Utang"
            :message="searchQuery ? 'Tidak ada data utang yang cocok dengan filter atau kata kunci.' : 'Klik tombol di bawah untuk mencatat kewajiban utang baru.'"
            action-text="Tambah Utang"
            action-variant="primary"
            @action="openModal()"
          />
        </div>

        <!-- ==================== TAB 3: ANALISA & GRAFIK ==================== -->
        <div v-show="activeTab === 'analisa'">
          <div class="row g-2 mb-3">
            <!-- Timeline/Trend Chart -->
            <div class="col-12 col-lg-8">
              <ion-card class="mobile-card m-0 h-100 shadow-sm">
                <ion-card-content class="container-padded">
                  <div class="d-flex justify-content-between align-items-center mb-3">
                    <div>
                      <h6 class="fw-bold text-dark mb-0">Trend Jadwal Jatuh Tempo Utang</h6>
                      <small class="text-muted text-xs">Distribusi akumulasi utang berdasarkan bulan jatuh tempo</small>
                    </div>
                  </div>
                  <v-chart 
                    v-if="activeTab === 'analisa' && hasDueTrendData"
                    :option="dueTrendChartOption" 
                    autoresize
                    style="height: 260px; width: 100%;"
                  />
                  <div v-else class="text-center py-4 text-muted text-sm">Belum ada data trend jatuh tempo.</div>
                </ion-card-content>
              </ion-card>
            </div>

            <!-- Recommendations & Health Card -->
            <div class="col-12 col-lg-4">
              <ion-card class="mobile-card m-0 h-100 shadow-sm">
                <ion-card-content class="container-padded">
                  <h6 class="fw-bold text-dark mb-3">Analisis Kesehatan Utang</h6>
                  
                  <div class="mb-3">
                    <div class="d-flex justify-content-between text-xs mb-1">
                      <span class="text-muted">Total Pokok Utang</span>
                      <span class="fw-bold text-dark">{{ formatPrice(summary.total) }}</span>
                    </div>
                    <div class="d-flex justify-content-between text-xs mb-1">
                      <span class="text-muted">Telah Dilunasi / Dicicil</span>
                      <span class="fw-bold text-success">{{ formatPrice(summary.paid) }}</span>
                    </div>
                    <div class="d-flex justify-content-between text-xs mb-1">
                      <span class="text-muted">Sisa Tunggakan Aktif</span>
                      <span class="fw-bold text-danger">{{ formatPrice(summary.remaining) }}</span>
                    </div>
                  </div>

                  <hr class="my-3" />

                  <h6 class="fw-bold text-dark text-xs text-uppercase mb-2">Panduan Pengelolaan</h6>
                  <ul class="ps-3 text-xs text-muted mb-0 d-flex flex-column gap-2">
                    <li>Prioritaskan pelunasan utang yang <strong>terlewat batas jatuh tempo</strong> untuk menghindari denda atau beban tambahan.</li>
                    <li>Gunakan fitur <strong>Jadwal Cicilan</strong> (Bulanan / 3 Bulan / 6 Bulan / 1 Tahun) untuk mengatur pengeluaran rutin secara disiplin.</li>
                    <li>Gunakan tombol <strong>Bayar / Cicil</strong> untuk mencatat pembayaran bertahap atau langsung melunasi seluruh sisa tagihan.</li>
                  </ul>
                </ion-card-content>
              </ion-card>
            </div>
          </div>
        </div>
      </div>
    </ion-content>

    <!-- Modal Form Utang (Tambah / Edit) -->
    <DebtModal v-model:is-open="isModalOpen" :debt-id="selectedDebtId" @saved="fetchAll" />

    <!-- Modal Pembayaran & Cicilan -->
    <DebtPaymentModal
      v-model:is-open="isPaymentModalOpen"
      :debt="selectedDebtForPayment"
      @saved="fetchAll"
    />
  </ion-page>
</template>

<script>
import { ref, onMounted, computed, defineAsyncComponent, watch, nextTick } from 'vue'
import { 
  IonPage, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, 
  IonIcon, IonButtons, IonSegment, IonSegmentButton, IonLabel, 
  IonGrid, IonRow, IonCol, IonCard, IonCardContent, IonSpinner, 
  IonInfiniteScroll, IonInfiniteScrollContent
} from '@ionic/vue'
import { 
  addOutline, trashOutline, createOutline, pencilOutline, 
  checkmarkCircleOutline, timeOutline, alertCircleOutline, walletOutline, 
  calendarOutline, checkmarkDoneOutline, closeCircleOutline, cashOutline, logoWhatsapp
} from 'ionicons/icons'
import { debtsRepo, savingTransactionsRepo } from '../../../db/repositories'
import { showAppToast, showConfirm } from '../../../composables/useAppDialog'
import { businessProfile } from '../../../db/businessProfile'
import DebtModal from './DebtModal.vue'
import DebtPaymentModal from './DebtPaymentModal.vue'
import { CHART_PALETTE, formatIDR, formatCompactNumber, getModernTooltip, getDonutTooltip, createAreaGradient } from '../../../utils/chartThemes'

export default {
  name: 'AccountingDebtsListView',
  components: { 
    IonPage, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, 
    IonIcon, IonButtons, IonSegment, IonSegmentButton, IonLabel, 
    IonGrid, IonRow, IonCol, IonCard, IonCardContent, IonSpinner, 
    DebtModal, DebtPaymentModal,
    IonInfiniteScroll, IonInfiniteScrollContent
  },
  setup() {
    const activeTab = ref('dashboard')
    const topDebtsTypeFilter = ref('all')
    const statusChartTypeFilter = ref('all')
    const loading = ref(false)
    const debts = ref([])
    
    watch(activeTab, (tab) => {
      if (tab === 'dashboard' || tab === 'analisa') {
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

    // Modals
    const isModalOpen = ref(false)
    const selectedDebtId = ref(null)
    const isPaymentModalOpen = ref(false)
    const selectedDebtForPayment = ref(null)

    // Filters & Search
    const searchQuery = ref('')
    const statusFilter = ref('all')
    const typeFilter = ref('all')
    const sortBy = ref('dueDateAsc')

    const fetchAll = async () => {
      loading.value = true
      try {
        const data = await debtsRepo.getAll()
        debts.value = data || []
        
        // If payment modal is open, refresh selectedDebtForPayment with updated item
        if (selectedDebtForPayment.value) {
          const updated = debts.value.find(d => d.id === selectedDebtForPayment.value.id)
          if (updated) selectedDebtForPayment.value = updated
        }
        nextTick(() => {
          setTimeout(() => {
            window.dispatchEvent(new Event('resize'))
          }, 100)
        })
      } catch (err) {
        console.error('Error fetching debts:', err)
      } finally {
        loading.value = false
      }
    }

    const openModal = (id = null) => {
      selectedDebtId.value = id
      isModalOpen.value = true
    }

    const openPaymentModal = (debt) => {
      selectedDebtForPayment.value = debt
      isPaymentModalOpen.value = true
    }

    const onDelete = async (id) => {
      const ok = await showConfirm({
        title: 'Konfirmasi Hapus',
        message: 'Yakin ingin menghapus data utang ini beserta riwayat pembayarannya?',
        confirmText: 'Hapus',
        variant: 'danger'
      })
      if (!ok) return
      const target = await debtsRepo.getById(id)
      if (target && Array.isArray(target.installments)) {
        for (const inst of target.installments) {
          if (inst?.savingTxId) {
            await savingTransactionsRepo.delete(inst.savingTxId)
          }
        }
      }
      await debtsRepo.delete(id)
      await fetchAll()
      showAppToast('Catatan utang/piutang dihapus.', 'warning')
    }

    // Calculations
    const getPaidAmount = (debt) => {
      if (!debt) return 0
      if (Array.isArray(debt.installments) && debt.installments.length > 0) {
        return debt.installments.reduce((sum, item) => sum + Number(item.amount || 0), 0)
      }
      if (debt.status === 'Lunas' || debt.status === 'Paid') {
        return Number(debt.amount || 0)
      }
      return Number(debt.paidAmount || 0)
    }

    const getRemainingAmount = (debt) => {
      if (!debt) return 0
      const total = Number(debt.amount || 0)
      const paid = getPaidAmount(debt)
      const rem = total - paid
      return rem > 0 ? rem : 0
    }

    const getProgressPercent = (debt) => {
      if (!debt || Number(debt.amount || 0) <= 0) return 0
      const pct = Math.round((getPaidAmount(debt) / Number(debt.amount)) * 100)
      return pct > 100 ? 100 : pct
    }

    const isDebtPaid = (debt) => {
      if (!debt) return false
      return getRemainingAmount(debt) <= 0 || debt.status === 'Lunas' || debt.status === 'Paid'
    }

    const isPartiallyPaid = (debt) => {
      if (!debt) return false
      return !isDebtPaid(debt) && getPaidAmount(debt) > 0
    }

    const getLocalDateStr = (d = new Date()) => {
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    }

    const togglePaidStatus = async (debt) => {
      const currentlyPaid = isDebtPaid(debt)
      let updatedDebt = { ...debt }

      if (currentlyPaid) {
        // Mark unpaid and clean up any linked cash/saving transactions
        for (const inst of (debt.installments || [])) {
          if (inst.savingTxId) {
            await savingTransactionsRepo.delete(inst.savingTxId)
          }
        }
        updatedDebt.status = 'Belum Lunas'
        updatedDebt.paidAmount = 0
        updatedDebt.installments = []
      } else {
        // Mark full paid
        const total = Number(debt.amount || 0)
        updatedDebt.status = 'Lunas'
        updatedDebt.paidAmount = total
        const newInstallment = {
          id: Date.now(),
          amount: getRemainingAmount(debt),
          date: getLocalDateStr(),
          notes: 'Pelunasan Cepat'
        }
        updatedDebt.installments = [...(debt.installments || []), newInstallment]
      }

      await debtsRepo.update(debt.id, updatedDebt)
      showAppToast(currentlyPaid ? 'Status dikembalikan ke Belum Lunas.' : 'Tagihan ditandai Lunas ✓', currentlyPaid ? 'warning' : 'success')
      await fetchAll()
    }

    const formatPrice = (price) => {
      return new Intl.NumberFormat('id-ID', { 
        style: 'currency', 
        currency: 'IDR', 
        maximumFractionDigits: 0 
      }).format(Number(price || 0))
    }

    const formatDate = (d) => {
      if (!d) return '-'
      const date = new Date(d)
      if (isNaN(date.getTime())) return d
      return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
    }

      const parseLocalDate = (dateStr) => {
        if (!dateStr) return null
        const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr).trim())
        if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
        const parsed = new Date(dateStr)
        return isNaN(parsed.getTime()) ? null : parsed
      }

      const getDueDateDiffDays = (dueDateStr) => {
      if (!dueDateStr) return 999
      const due = parseLocalDate(dueDateStr)
      if (!due) return 999
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      due.setHours(0, 0, 0, 0)
      const diffMs = due.getTime() - today.getTime()
      return Math.round(diffMs / (1000 * 60 * 60 * 24))
    }

    const getDueDateCountdown = (dueDateStr) => {
      if (!dueDateStr) return '-'
      const diff = getDueDateDiffDays(dueDateStr)
      if (diff === 999) return '-'
      if (diff < 0) return `Terlewat ${Math.abs(diff)} hari`
      if (diff === 0) return 'Jatuh tempo hari ini!'
      return `${diff} hari lagi`
    }

    const getScheduleLabel = (debt) => {
      if (!debt || debt.paymentType !== 'installment') return null
      const freq = debt.installmentFrequency
      const day = debt.payDayOfMonth || 5
      if (freq === 'monthly') return `Tgl ${day} tiap bulan`
      if (freq === 'quarterly') return `Tiap 3 bln (tgl ${day})`
      if (freq === 'biannual') return `Tiap 6 bln (tgl ${day})`
      if (freq === 'annual') return `Tiap 1 thn (tgl ${day})`
      if (freq === 'custom') return 'Cicilan Fleksibel'
      return 'Cicilan Terjadwal'
    }

    const getStatusText = (debt) => {
      if (isDebtPaid(debt)) return 'Lunas'
      if (isPartiallyPaid(debt)) return `Dicicil (${getProgressPercent(debt)}%)`
      return 'Belum Lunas'
    }

    const getCardBorderClass = (debt) => {
      if (isDebtPaid(debt)) return 'border-success'
      if (debt.dueDate) {
        const diff = getDueDateDiffDays(debt.dueDate)
        if (diff < 0) return 'border-danger'
        if (diff <= 7) return 'border-warning'
      }
      if (isPartiallyPaid(debt)) return 'border-info'
      return 'border-primary'
    }

    const getStatusBadgeClass = (debt) => {
      if (isDebtPaid(debt)) return 'bg-success text-white'
      if (debt.dueDate && getDueDateDiffDays(debt.dueDate) < 0) return 'bg-danger text-white'
      if (isPartiallyPaid(debt)) return 'bg-info text-white'
      return 'bg-warning text-dark'
    }

    const getDueDateColorClass = (debt) => {
      if (isDebtPaid(debt)) return 'text-muted'
      if (!debt.dueDate) return 'text-muted'
      const diff = getDueDateDiffDays(debt.dueDate)
      if (diff < 0) return 'text-danger fw-bold'
      if (diff <= 7) return 'text-warning fw-bold'
      return 'text-muted'
    }

    // Summary calculations
    const summary = computed(() => {
      let total = 0
      let paid = 0
      let remaining = 0
      let paidCount = 0
      let unpaidCount = 0
      let installmentCount = 0
      let dueSoonAmount = 0
      let dueSoonCount = 0

      debts.value.forEach(d => {
        const amt = Number(d.amount || 0)
        const pAmt = getPaidAmount(d)
        const rAmt = getRemainingAmount(d)
        
        total += amt
        paid += pAmt
        remaining += rAmt

        if (isDebtPaid(d)) {
          paidCount++
        } else {
          unpaidCount++
          if (isPartiallyPaid(d)) installmentCount++
          if (d.dueDate) {
            const diff = getDueDateDiffDays(d.dueDate)
            if (diff >= 0 && diff <= 7) {
              dueSoonAmount += rAmt
              dueSoonCount++
            }
          }
        }
      })

      return {
        total, paid, remaining, paidCount, unpaidCount, installmentCount, dueSoonAmount, dueSoonCount
      }
    })

    const overdueDebtsCount = computed(() => {
      return debts.value.filter(d => !isDebtPaid(d) && d.dueDate && getDueDateDiffDays(d.dueDate) < 0).length
    })

    const paidPercentage = computed(() => {
      if (!summary.value.total) return 0
      return Math.min(100, Math.round((summary.value.paid / summary.value.total) * 100))
    })

    const scheduledDebts = computed(() => {
      return debts.value.filter(d => !isDebtPaid(d) && d.paymentType === 'installment')
    })

    // Filtered & Sorted Debts
    const filteredDebts = computed(() => {
      const q = searchQuery.value.toLowerCase().trim()
      let list = debts.value.filter(d => {
        if (q) {
          const matchLender = (d.lender || '').toLowerCase().includes(q)
          const matchNotes = (d.notes || '').toLowerCase().includes(q)
          if (!matchLender && !matchNotes) return false
        }
        if (typeFilter.value !== 'all') {
          const itemType = d.type || 'payable'
          if (itemType !== typeFilter.value) return false
        }
        if (statusFilter.value === 'unpaid') return !isDebtPaid(d)
        if (statusFilter.value === 'installment') return isPartiallyPaid(d)
        if (statusFilter.value === 'paid') return isDebtPaid(d)
        if (statusFilter.value === 'overdue') return !isDebtPaid(d) && d.dueDate && getDueDateDiffDays(d.dueDate) < 0
        if (statusFilter.value === 'scheduled') return d.paymentType === 'installment'
        return true
      })

      return list.sort((a, b) => {
        if (sortBy.value === 'dueDateAsc') {
          // Put items with due date first, items without due date last
          if (!a.dueDate && b.dueDate) return 1
          if (a.dueDate && !b.dueDate) return -1
          if (!a.dueDate && !b.dueDate) return 0
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
        }
        if (sortBy.value === 'amountDesc') {
          return getRemainingAmount(b) - getRemainingAmount(a)
        }
        // newest default
        return (b.id || 0) - (a.id || 0)
      })
    })

    // Lazy load state for debts list
    const debtLimit = ref(20)
    const displayedDebts = computed(() => {
      return filteredDebts.value.slice(0, debtLimit.value)
    })
    const hasMoreDebts = computed(() => {
      return displayedDebts.value.length < filteredDebts.value.length
    })
    const loadMoreDebts = (ev) => {
      debtLimit.value += 20
      if (ev && ev.target) ev.target.complete()
    }

    watch([searchQuery, statusFilter, typeFilter, sortBy], () => {
      debtLimit.value = 20
    })

    // Chart 1: Top 5 Highest Remaining Debts (Bar)
    const topDebtsChartSeries = computed(() => {
      const top5 = [...debts.value]
        .filter(d => !isDebtPaid(d))
        .sort((a, b) => getRemainingAmount(b) - getRemainingAmount(a))
        .slice(0, 5)

      return [{
        name: 'Sisa Utang',
        data: top5.map(d => getRemainingAmount(d))
      }]
    })

    // Chart 1: Top 5 Debts
    const topDebtsFiltered = computed(() => {
      return debts.value.filter(d => {
        if (isDebtPaid(d) || getRemainingAmount(d) <= 0) return false
        if (topDebtsTypeFilter.value === 'all') return true
        return (d.type || 'payable') === topDebtsTypeFilter.value
      })
    })

    const topDebtsChartOption = computed(() => {
      const top5 = [...topDebtsFiltered.value]
        .sort((a, b) => getRemainingAmount(a) - getRemainingAmount(b))
        .slice(-5)

      return {
        color: ['#3b82f6'],
        tooltip: getModernTooltip((params) => {
          const item = Array.isArray(params) ? params[0] : params
          return `<div style="font-weight:600;margin-bottom:4px;">${item?.name || ''}</div>
          <div style="color:#60a5fa;font-weight:bold;">${formatPrice(item?.value || 0)}</div>`
        }),
        grid: { top: '6%', left: '3%', right: '8%', bottom: '6%', containLabel: true },
        xAxis: {
          type: 'value',
          splitLine: { lineStyle: { type: 'dashed', color: '#f1f5f9' } },
          axisLabel: { color: '#64748b', fontSize: 10, formatter: (val) => formatCompactNumber(val) }
        },
        yAxis: {
          type: 'category',
          data: top5.map(d => d.lender || 'Tanpa Nama'),
          axisLine: { lineStyle: { color: '#e2e8f0' } },
          axisTick: { show: false },
          axisLabel: { color: '#64748b', fontSize: 11, fontWeight: 500 }
        },
        series: [{
          name: 'Sisa Utang',
          type: 'bar',
          barMaxWidth: 16,
          itemStyle: { borderRadius: [0, 4, 4, 0], color: '#3b82f6' },
          data: top5.map(d => getRemainingAmount(d))
        }]
      }
    })

    const hasTopDebtsData = computed(() => {
      return topDebtsFiltered.value.length > 0
    })

    // Chart 2: Status Donut
    const statusChartDebts = computed(() => {
      if (statusChartTypeFilter.value === 'all') return debts.value
      return debts.value.filter(d => (d.type || 'payable') === statusChartTypeFilter.value)
    })

    const statusDonutOption = computed(() => {
      let unpaidCount = 0
      let installmentCount = 0
      let paidCount = 0
      let overdueCount = 0
      statusChartDebts.value.forEach(d => {
        if (isDebtPaid(d)) {
          paidCount += 1
        } else if (d.dueDate && getDueDateDiffDays(d.dueDate) < 0) {
          overdueCount += 1
        } else if (isPartiallyPaid(d)) {
          installmentCount += 1
        } else {
          unpaidCount += 1
        }
      })

      const data = [
        { name: 'Belum Dicicil', value: unpaidCount },
        { name: 'Sedang Dicicil', value: installmentCount },
        { name: 'Sudah Lunas', value: paidCount },
        { name: 'Terlewat', value: overdueCount }
      ].filter(item => item.value > 0)

      return {
        color: ['#f59e0b', '#3b82f6', '#10b981', '#ef4444'],
        tooltip: getDonutTooltip('Utang'),
        legend: {
          bottom: 0,
          left: 'center',
          icon: 'circle',
          itemWidth: 8,
          itemHeight: 8,
          textStyle: { color: '#64748b', fontSize: 11 }
        },
        series: [{
          name: 'Status Utang',
          type: 'pie',
          radius: ['45%', '72%'],
          center: ['50%', '42%'],
          avoidLabelOverlap: true,
          itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
          label: { show: false },
          emphasis: {
            scale: true,
            label: { show: true, fontSize: 12, fontWeight: 'bold', formatter: '{b}\n{c} ({d}%)' }
          },
          data
        }]
      }
    })

    const hasStatusDonutData = computed(() => {
      return statusChartDebts.value.length > 0
    })

    // Chart 3: Due Date Trend (Area)
    const dueTrendChartOption = computed(() => {
      const monthMap = {}
      debts.value.forEach(d => {
        if (!d.dueDate) return
        const date = new Date(d.dueDate)
        if (isNaN(date.getTime())) return
        const key = date.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' })
        monthMap[key] = (monthMap[key] || 0) + getRemainingAmount(d)
      })

      const categories = Object.keys(monthMap)
      const data = categories.map(k => monthMap[k])

      return {
        color: ['#6366f1'],
        tooltip: getModernTooltip((params) => {
          const item = Array.isArray(params) ? params[0] : params
          return `<div style="font-weight:600;margin-bottom:4px;">${item?.name || ''}</div>
          <div style="color:#a5b4fc;font-weight:bold;">${formatPrice(item?.value || 0)}</div>`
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
          name: 'Target Pelunasan',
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

    const hasDueTrendData = computed(() => {
      return Object.values(dueTrendChartOption.value.series[0]?.data || []).some(v => v > 0)
    })

    const remindViaWhatsApp = (debt) => {
      const store = businessProfile.value
      const rem = getRemainingAmount(debt)
      const dueDateStr = debt.dueDate ? formatDate(debt.dueDate) : 'secepatnya'
      let msg = `Halo ${debt.lender},\n\nIni pengingat dari *${store.storeName}* terkait catatan kasbon sebesar *${formatPrice(rem)}* (jatuh tempo: ${dueDateStr}).\n`
      if (debt.notes) msg += `Rincian: ${debt.notes}\n`
      msg += `\nMohon konfirmasi atau pelunasan dapat diserahkan ke toko kami. Terima kasih banyak! 🙏`

      let cleanPhone = (debt.phone || '').replace(/\D/g, '')
      if (cleanPhone.startsWith('0')) cleanPhone = '62' + cleanPhone.slice(1)

      const url = cleanPhone
        ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`
        : `https://wa.me/?text=${encodeURIComponent(msg)}`
      window.open(url, '_blank')
    }

    onMounted(fetchAll)

    return {
      activeTab, loading, debts, isModalOpen, selectedDebtId,
      isPaymentModalOpen, selectedDebtForPayment,
      searchQuery, statusFilter, typeFilter, sortBy, filteredDebts,
      displayedDebts, hasMoreDebts, loadMoreDebts,
      summary, overdueDebtsCount, paidPercentage, scheduledDebts,
      topDebtsChartOption, hasTopDebtsData, topDebtsTypeFilter,
      statusDonutOption, hasStatusDonutData, statusChartTypeFilter,
      dueTrendChartOption, hasDueTrendData,
      fetchAll, openModal, openPaymentModal, onDelete, togglePaidStatus,
      isDebtPaid, isPartiallyPaid, getPaidAmount, getRemainingAmount, getProgressPercent,
      getCardBorderClass, getStatusBadgeClass, getStatusText, getDueDateColorClass,
      getDueDateCountdown, getScheduleLabel, remindViaWhatsApp,
      formatPrice, formatDate,
      addOutline, trashOutline, createOutline, pencilOutline,
      walletOutline, alertCircleOutline, checkmarkCircleOutline, timeOutline,
      calendarOutline, checkmarkDoneOutline, closeCircleOutline, cashOutline, logoWhatsapp
    }
  }
}
</script>

<style scoped>
.bg-light-primary {
  background-color: rgba(59, 130, 246, 0.08);
}
.bg-light-info {
  background-color: rgba(6, 182, 212, 0.08);
}
</style>
