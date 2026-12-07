<template>
  <ion-page>
    <AppPageHeader
      title="Ceklok"
      subtitle="Catat waktu hadir dan pulang, serta pantau status presensi harian."
    >
      <template #actions>
        <AppButton variant="light" size="md" icon-only :icon="settingsOutline" title="Pengaturan Presensi" @click="openSettingsModal" />
      </template>

      <!-- Tabs Segment -->
      <div class="px-3 pb-3 pt-1">
        <ion-segment v-model="activeTab" class="custom-segment">
          <ion-segment-button value="presensi">
            <ion-label>Presensi</ion-label>
          </ion-segment-button>
          <ion-segment-button value="dashboard">
            <ion-label>Dashboard</ion-label>
          </ion-segment-button>
          <ion-segment-button value="riwayat">
            <ion-label>Riwayat</ion-label>
          </ion-segment-button>
        </ion-segment>
      </div>
    </AppPageHeader>

    <ion-content class="app-content-wrap">
      <!-- TAB 1: PRESENSI (Clock In/Out) -->
      <div v-show="activeTab === 'presensi'">
        <div class="row g-2">
          <!-- Column 1: Live Status -->
          <div class="col-12 col-md-4">
            <div class="mobile-card container-padded m-0 text-center py-4 h-100">
              <div class="current-time">{{ currentTimeStr }}</div>
              <div class="current-date">{{ currentDateStr }}</div>
              <div class="status-indicator mt-2" :class="activeLog ? 'active' : 'inactive'">
                <span class="dot"></span>
                {{ activeLog ? `Sedang Kerja (${activeLog.type})` : 'Belum Mulai Kerja' }}
              </div>
            </div>
          </div>

          <!-- Column 2: Actions & Durations -->
          <div class="col-12 col-md-4">
            <div class="container-padded text-center py-2 h-100 d-flex flex-column justify-content-center">
              <button 
                class="ceklok-btn mx-auto" 
                :class="activeLog ? 'stop' : 'start'"
                @click="handleClockToggle"
              >
                <ion-icon :icon="activeLog ? stopOutline : playOutline" class="ceklok-btn-icon" />
                <span class="ceklok-btn-text">{{ activeLog ? 'Selesai Kerja' : 'Mulai Kerja' }}</span>
              </button>
              
              <div v-if="activeLog" class="duration-counter mt-4">
                <div class="row align-items-center text-center">
                  <div class="col-6 border-end">
                    <small class="text-muted d-block">Durasi</small>
                    <span class="fw-bold fs-5 text-indigo">{{ liveDurationStr }}</span>
                  </div>
                  <div class="col-6">
                    <small class="text-muted d-block">Masuk</small>
                    <span class="fw-bold fs-5 text-teal">{{ formatTime(activeLog.clockIn) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Column 3: Details & Breaks -->
          <div class="col-12 col-md-4">
            <div class="mobile-card container-padded m-0 h-100">
              <h5 class="fw-bold mb-3 text-dark">Detail Pekerjaan</h5>
              
              <AppOptionGroup
                v-model="localType"
                label="Tipe Presensi"
                :disabled="!!activeLog"
                :options="[
                  { label: 'WFO', value: 'WFO', activeVariant: 'teal' },
                  { label: 'WFH', value: 'WFH', activeVariant: 'teal' },
                  { label: 'Dinas', value: 'Dinas', activeVariant: 'teal' }
                ]"
              />

              <AppTextarea
                v-model="localNotes"
                label="Catatan"
                :rows="2"
                placeholder="Tulis aktivitas..."
                no-margin
                @change="saveActiveNotes"
              />

              <div v-if="activeLog" class="mt-4 pt-3 border-top">
                <label class="app-field-label d-flex justify-content-between align-items-center">
                  <span>Waktu Istirahat</span>
                  <ion-badge color="warning" v-if="activeBreak">{{ activeBreak.name }}</ion-badge>
                </label>
                <AppButton
                  :variant="activeBreak ? 'danger' : 'warning'"
                  block
                  :icon="activeBreak ? stopOutline : cafeOutline"
                  @click="activeBreak ? endBreak() : startBreak()"
                >
                  {{ activeBreak ? 'Selesai Istirahat' : 'Mulai Istirahat' }}
                </AppButton>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 2: DASHBOARD (Stats & Charts) -->
      <div v-show="activeTab === 'dashboard'">
        <!-- KPI Row -->
        <div class="row g-2 mb-3">
          <div class="col-6 col-md-3">
            <MetricCard
              title="Jam Kerja (Minggu Ini)"
              color="indigo"
              border-color="indigo"
              subtitle="Target: 40 Jam / Minggu"
            >
              <div class="fs-4 fw-black text-indigo mt-1">
                {{ formatDurationHours(totalWeekHours, '.') }}
                <span class="fs-6 fw-normal">Jam</span>
              </div>
              <div class="progress mt-2" style="height: 6px;">
                <div class="progress-bar bg-indigo" role="progressbar" :style="{ width: Math.min(100, (totalWeekHours / 40) * 100) + '%' }"></div>
              </div>
            </MetricCard>
          </div>
          <div class="col-6 col-md-3">
            <MetricCard
              title="Jam Kerja (Periode)"
              color="teal"
              border-color="teal"
              subtitle="Target: 160 Jam / Periode"
            >
              <div class="fs-4 fw-black text-teal mt-1">
                {{ formatDurationHours(totalMonthHours, '.') }}
                <span class="fs-6 fw-normal">Jam</span>
              </div>
              <div class="progress mt-2" style="height: 6px;">
                <div class="progress-bar bg-teal" role="progressbar" :style="{ width: Math.min(100, (totalMonthHours / 160) * 100) + '%' }"></div>
              </div>
            </MetricCard>
          </div>
          <div class="col-6 col-md-3">
            <MetricCard
              title="Hari Kerja"
              color="amber"
              border-color="amber"
              subtitle="Periode aktif"
            >
              <div class="fs-4 fw-black text-amber mt-1">
                {{ daysWorkedThisMonth }} <span class="fs-6 fw-normal">Hari</span>
              </div>
            </MetricCard>
          </div>
          <div class="col-6 col-md-3">
            <MetricCard
              title="Rata-rata Harian"
              color="primary"
              border-color="primary"
              subtitle="Hari aktif"
            >
              <div class="fs-4 fw-black text-primary mt-1">
                {{ formatDurationHours(avgDailyHours, '.') }}
                <span class="fs-6 fw-normal">Jam</span>
              </div>
            </MetricCard>
          </div>
        </div>

        <div class="row g-2 mb-3">
          <div class="col-12 col-sm-6">
            <ion-card class="mobile-card m-0 h-100">
              <ion-card-content class="container-padded">
                <div class="d-flex justify-content-between align-items-center mb-1 gap-2">
                  <h6 class="fw-bold text-dark mb-0">Grafik Harian</h6>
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
                <small class="text-muted text-xs d-block mb-2">{{ weeklyPeriodRange }}</small>
                <div style="min-height: 240px;" class="d-flex flex-column justify-content-center">
                  <v-chart v-if="activeTab === 'dashboard' && hasWeeklyData" :option="weeklyChartOption" autoresize style="height: 240px; width: 100%;" />
                  <div v-else class="text-center py-4 text-muted">Belum ada data pada minggu ini.</div>
                </div>
              </ion-card-content>
            </ion-card>
          </div>

          <div class="col-12 col-sm-6">
            <ion-card class="mobile-card m-0 h-100">
              <ion-card-content class="container-padded">
                <div class="d-flex justify-content-between align-items-center mb-1 gap-2">
                  <h6 class="fw-bold text-dark mb-0">Grafik Mingguan</h6>
                  <AppSelect
                    v-model.number="monthlyOffset"
                    size="xs"
                    select-class="w-auto bg-light text-muted border fw-bold"
                    no-margin
                    :options="[
                      { label: 'Bulan Ini', value: 0 },
                      { label: 'Bulan Lalu', value: 1 },
                      { label: '2 Bulan Lalu', value: 2 },
                      { label: '3 Bulan Lalu', value: 3 },
                      { label: '4 Bulan Lalu', value: 4 },
                      { label: '5 Bulan Lalu', value: 5 }
                    ]"
                  />
                </div>
                <small class="text-muted text-xs d-block mb-2">{{ monthlyPeriodRange }}</small>
                <div style="min-height: 240px;" class="d-flex flex-column justify-content-center">
                  <v-chart v-if="activeTab === 'dashboard' && hasMonthlyData" :option="monthlyChartOption" autoresize style="height: 240px; width: 100%;" />
                  <div v-else class="text-center py-4 text-muted">Belum ada data pada bulan ini.</div>
                </div>
              </ion-card-content>
            </ion-card>
          </div>
        </div>
      </div>

      <!-- TAB 3: RIWAYAT (History List) -->
      <div v-show="activeTab === 'riwayat'">
        <!-- Filter and Export Actions -->
        <div class="d-flex justify-content-between align-items-center mb-3 gap-2 flex-wrap">
          <AppButton variant="primary" size="md" :icon="addOutline" @click="openCorrectionModal">
            Koreksi Absen
          </AppButton>
          <AppButton variant="success" size="md" :icon="downloadOutline" @click="exportExcel">
            Export Excel
          </AppButton>
        </div>

        <div class="mobile-card p-3 mb-3">
          <div class="row g-2">
            <div class="col-12 col-md-7">
              <SearchInput
                v-model="historySearch"
                placeholder="Cari tanggal atau catatan presensi..."
                size="sm"
              />
            </div>
            <div class="col-12 col-md-5">
              <AppSelect
                v-model="historyTypeFilter"
                size="sm"
                no-margin
                :options="[
                  { label: 'Semua Tipe Presensi', value: '' },
                  { label: 'WFO', value: 'WFO' },
                  { label: 'WFH', value: 'WFH' },
                  { label: 'Dinas', value: 'Dinas' }
                ]"
              />
            </div>
          </div>
        </div>

        <!-- History List -->
        <EmptyState
          v-if="filteredLogs.length === 0"
          :icon="calendarOutline"
          title="Belum Ada Riwayat"
          message="Tidak ada riwayat presensi kerja yang sesuai filter saat ini."
        />

        <div v-else>
          <div 
            v-for="log in displayedLogs" 
            :key="log.id" 
            class="mobile-card container-padded mb-3 border-start border-4"
            :class="log.clockOut ? 'border-teal' : 'border-warning'"
          >
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <span class="badge mb-2 me-1" :class="log.clockOut ? 'bg-success' : 'bg-warning'">
                  {{ log.clockOut ? 'Selesai' : 'Sedang Kerja' }}
                </span>
                <span class="badge bg-secondary mb-2">{{ log.type }}</span>
                <h6 class="fw-bold text-dark mb-1">{{ formatDateStr(log.date) }}</h6>
              </div>
              <div class="d-flex gap-1">
                <AppButton variant="ghost-primary" size="sm" icon-only :icon="createOutline" title="Edit" @click="editLog(log)" />
                <AppButton variant="ghost-danger" size="sm" icon-only :icon="trashOutline" title="Hapus" @click="confirmDelete(log.id)" />
              </div>
            </div>

            <div class="row mt-2 text-muted small">
              <div class="col-4">
                <strong>Masuk</strong><br>
                {{ formatTime(log.clockIn) }}
              </div>
              <div class="col-4">
                <strong>Keluar</strong><br>
                {{ log.clockOut ? formatTime(log.clockOut) : '--:--' }}
              </div>
              <div class="col-4">
                <strong>Jam Kerja</strong><br>
                <span class="fw-bold text-dark">{{ formatDurationHours(log.totalWorkHours, ':') }} Jam</span>
              </div>
            </div>

            <!-- Breaks list -->
            <div v-if="log.breaks && log.breaks.length > 0" class="mt-2 pt-2 border-top">
              <div class="text-muted" style="font-size: 0.75rem;">
                <strong>Istirahat:</strong> 
                <span v-for="(b, idx) in log.breaks" :key="idx" class="ms-1 badge bg-light text-dark border">
                  {{ b.name }} ({{ b.durationMinutes }}m)
                </span>
              </div>
            </div>

            <!-- Notes -->
            <div v-if="log.notes" class="mt-2 p-2 bg-light rounded text-muted" style="font-size: 0.8rem; font-style: italic;">
              "{{ log.notes }}"
            </div>
          </div>

          <LoadMoreFooter
            v-if="activeTab === 'riwayat'"
            :has-more="hasMoreLogs"
            :displayed-count="displayedLogs.length"
            :total-count="filteredLogs.length"
            item-name="riwayat presensi"
            @load-more="loadMoreLogs"
          />
        </div>
      </div>
    </ion-content>

    <!-- SETTINGS MODAL -->
    <ion-modal ref="settingsModal" :is-open="settingsModalVisible" @didDismiss="settingsModalVisible = false">
      <AppModalHeader title="Pengaturan Presensi" @close="settingsModalVisible = false" />

      <ion-content class="ion-padding bg-light">
        <div class="mobile-card p-3 mb-4">
          <h6 class="fw-bold text-dark mb-3">Siklus & Periode Cut Off</h6>
          
          <AppSelect
            v-model="settings.cutoffType"
            label="Tipe Periode"
            :options="[
              { label: 'Mingguan', value: 'weekly' },
              { label: 'Bulanan', value: 'monthly' }
            ]"
          />

          <AppSelect
            v-if="settings.cutoffType === 'weekly'"
            v-model.number="settings.cutoffDay"
            label="Awal Hari Mingguan"
            hint="Hari ini menjadi patokan awal grafik mingguan."
            no-margin
            :options="[
              { label: 'Senin', value: 1 },
              { label: 'Selasa', value: 2 },
              { label: 'Rabu', value: 3 },
              { label: 'Kamis', value: 4 },
              { label: 'Jumat', value: 5 },
              { label: 'Sabtu', value: 6 },
              { label: 'Minggu', value: 0 }
            ]"
          />

          <AppInput
            v-else
            v-model.number="settings.cutoffDate"
            label="Tanggal Cut Off Bulanan"
            type="number"
            :min="1"
            :max="28"
            hint="Tanggal penutupan absen tiap bulan (Misal: 25)."
            no-margin
          />
        </div>

        <!-- Work Schedule Card -->
        <div class="mobile-card p-3 mb-4">
          <h6 class="fw-bold text-dark mb-1">Jam Kerja & Toleransi</h6>
          <p class="text-muted mb-3 text-xs">Patokan jam masuk/pulang dan batas toleransi. Absen yang dimulai melebihi batas awal/akhir akan di-snap/stop otomatis.</p>

          <div class="row g-2 mb-3">
            <div class="col-6">
              <AppInput v-model="settings.workStart" label="Jam Masuk" type="time" no-margin />
            </div>
            <div class="col-6">
              <AppInput v-model="settings.workEnd" label="Jam Pulang" type="time" no-margin />
            </div>
          </div>

          <div class="mb-2">
            <label class="app-field-label d-flex justify-content-between">
              <span>Toleransi (menit)</span>
              <strong class="text-teal">{{ settings.toleranceMinutes }} menit</strong>
            </label>
            <input
              type="range"
              v-model.number="settings.toleranceMinutes"
              class="form-range app-range"
              min="0" max="60" step="5"
            />
            <div class="d-flex justify-content-between text-xs text-muted">
              <span>0m</span><span>15m</span><span>30m</span><span>45m</span><span>60m</span>
            </div>
          </div>

          <div class="alert-info-box mt-2">
            <div class="d-flex gap-2">
              <span>⏰</span>
              <div class="text-xs text-primary">
                <strong>Masuk lebih awal:</strong> Jika mulai kerja sebelum {{ effectiveStartStr }}, jam masuk tercatat sebagai {{ effectiveStartStr }}.<br>
                <strong>Pulang terlambat:</strong> Jika melewati {{ effectiveEndStr }}, shift otomatis berhenti.
              </div>
            </div>
          </div>
        </div>

        <div class="mobile-card p-3 mb-4">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h6 class="fw-bold text-dark mb-0">Preset Jam Istirahat</h6>
            <AppButton variant="primary" size="sm" :icon="addOutline" @click="addNewBreakPreset">
              Tambah
            </AppButton>
          </div>

          <div v-if="settings.breaks.length === 0" class="text-center py-3 text-muted">
            Belum ada preset jam istirahat.
          </div>

          <div v-else>
            <div 
              v-for="(bc, index) in settings.breaks" 
              :key="bc.id" 
              class="border rounded p-3 mb-2 bg-white"
            >
              <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
                <AppInput v-model="bc.name" size="sm" placeholder="Nama Istirahat" input-class="fw-bold" class="flex-grow-1" no-margin />
                <AppButton variant="ghost-danger" size="sm" icon-only :icon="trashOutline" title="Hapus Preset" @click="removeBreakPreset(index)" />
              </div>
              
              <div class="row g-2 align-items-end">
                <div class="col-4">
                  <AppInput v-model="bc.start" label="Mulai" type="time" size="sm" no-margin @change="calculatePresetDuration(bc)" />
                </div>
                <div class="col-4">
                  <AppInput v-model="bc.end" label="Selesai" type="time" size="sm" no-margin @change="calculatePresetDuration(bc)" />
                </div>
                <div class="col-4 text-center pb-2">
                  <small class="text-muted d-block text-xs">Durasi (m)</small>
                  <span class="fw-semibold">{{ bc.duration }}m</span>
                </div>
              </div>

              <AppCheckbox
                v-model="bc.autoDeduct"
                :id="'autoDeduct-' + bc.id"
                label="Kurangi otomatis jika shift melewati jam ini"
                label-class="text-xs fw-normal"
                class="mt-2"
                no-margin
              />
            </div>
          </div>
        </div>
      </ion-content>

      <AppModalFooter
        layout="single"
        submit-text="Simpan Pengaturan"
        @submit="saveSettings"
      />
    </ion-modal>

    <!-- MANUAL / EDIT CORRECTION MODAL -->
    <ion-modal ref="correctionModal" :is-open="correctionModalVisible" @didDismiss="correctionModalVisible = false">
      <AppModalHeader
        :title="correctionForm.id ? 'Edit Log Presensi' : 'Koreksi Log Presensi'"
        @close="correctionModalVisible = false"
      />

      <ion-content class="ion-padding bg-light">
        <div class="mobile-card container-padded mb-3">
          <AppInput v-model="correctionForm.date" label="Tanggal" type="date" />

          <AppSelect
            v-model="correctionForm.type"
            label="Tipe Kerja"
            :options="['WFO', 'WFH', 'Dinas']"
          />

          <div class="row g-2 mb-3">
            <div class="col-6">
              <AppInput v-model="correctionForm.inTime" label="Jam Masuk" type="time" no-margin />
            </div>
            <div class="col-6">
              <AppInput v-model="correctionForm.outTime" label="Jam Keluar" type="time" no-margin />
            </div>
          </div>

          <AppTextarea
            v-model="correctionForm.notes"
            label="Catatan Kegiatan"
            :rows="3"
            placeholder="Tulis apa yang dikerjakan..."
            no-margin
          />
        </div>

        <div class="mobile-card container-padded">
          <h6 class="fw-bold text-dark mb-3">Manual Breaks (Optional)</h6>
          <div v-for="(b, idx) in correctionForm.breaks" :key="idx" class="border rounded p-2 mb-2 bg-light">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <strong>Break #{{ idx + 1 }}</strong>
              <AppButton variant="ghost-danger" size="xs" @click="removeCorrectionBreak(idx)">Hapus</AppButton>
            </div>
            <div class="row g-2">
              <div class="col-4">
                <AppInput v-model="b.name" label="Nama" size="sm" no-margin />
              </div>
              <div class="col-4">
                <AppInput v-model="b.start" label="Start" type="time" size="sm" no-margin />
              </div>
              <div class="col-4">
                <AppInput v-model="b.end" label="End" type="time" size="sm" no-margin />
              </div>
            </div>
          </div>
          <AppButton variant="light" size="md" block class="mt-2" @click="addCorrectionBreak">
            + Tambah Istirahat Manual
          </AppButton>
        </div>

      </ion-content>
      <AppModalFooter
        submit-text="Simpan Koreksi"
        cancel-text="Batal"
        @cancel="correctionModalVisible = false"
        @submit="saveCorrection"
      />
    </ion-modal>
  </ion-page>
</template>

<script>
import { ref, onMounted, onUnmounted, computed, defineAsyncComponent, watch, nextTick } from 'vue';
import { onIonViewWillEnter } from '@ionic/vue';
import { 
  IonPage, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonButton,
  IonContent, IonSegment, IonSegmentButton, IonLabel, IonIcon, IonBadge, 
  IonModal, IonFooter, IonGrid, IonRow, IonCol, IonCard, IonCardContent,
  IonInfiniteScroll, IonInfiniteScrollContent
} from '@ionic/vue';
import { showAppToast, showConfirm } from '../../composables/useAppDialog';
import { 
  settingsOutline, playOutline, stopOutline, cafeOutline, calendarOutline, 
  createOutline, trashOutline, downloadOutline, addOutline 
} from 'ionicons/icons';
import { CeklokRepository } from '@/db/ceklokRepository';
import * as XLSX from 'xlsx';
import { exportWorkbookToExcel } from '@/utils/excelExport';
import { getModernTooltip, createAreaGradient } from '@/utils/chartThemes';

export default {
  name: 'CeklokView',
  components: {
    IonPage, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonButton,
    IonContent, IonSegment, IonSegmentButton, IonLabel, IonIcon, IonBadge, 
    IonModal, IonFooter, IonGrid, IonRow, IonCol, IonCard, IonCardContent,
    IonInfiniteScroll, IonInfiniteScrollContent
  },
  setup() {
    // Nav & States
    const activeTab = ref('presensi');
    const dailyWeekOffset = ref(0);
    const monthlyOffset = ref(0);
    const logs = ref([]);
    const historySearch = ref('');
    const historyTypeFilter = ref('');
    const filteredLogs = computed(() => {
      const q = historySearch.value.toLowerCase().trim();
      return logs.value.filter(log => {
        if (historyTypeFilter.value && log.type !== historyTypeFilter.value) return false;
        if (!q) return true;
        const dateLabel = formatDateStr(log.date).toLowerCase();
        const notes = (log.notes || '').toLowerCase();
        const type = (log.type || '').toLowerCase();
        return (log.date || '').includes(q) || dateLabel.includes(q) || notes.includes(q) || type.includes(q);
      });
    });
    const logLimit = ref(25);
    const displayedLogs = computed(() => {
      return filteredLogs.value.slice(0, logLimit.value);
    });
    const hasMoreLogs = computed(() => {
      return displayedLogs.value.length < filteredLogs.value.length;
    });
    const loadMoreLogs = (ev) => {
      logLimit.value += 25;
      if (ev && ev.target) ev.target.complete();
    };
    watch([historySearch, historyTypeFilter], () => {
      logLimit.value = 25;
    });
    const activeLog = ref(null);
    const activeBreak = ref(null);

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
    });

    const getLocalDateString = (d = new Date()) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };
    
    // Live Clocks & Timers
    const currentTimeStr = ref('');
    const currentDateStr = ref('');
    const liveDurationStr = ref('00:00:00');
    let clockInterval = null;
    let timerInterval = null;

    // Presensi Form States
    const localType = ref('WFO');
    const localNotes = ref('');

    // Settings States
    const settingsModalVisible = ref(false);
    const settings = ref({
      cutoffType: 'weekly',
      cutoffDay: 1,
      cutoffDate: 25,
      breaks: [],
      workStart: '08:00',
      workEnd: '17:00',
      toleranceMinutes: 15
    });

    // Correction Modal States
    const correctionModalVisible = ref(false);
    const correctionForm = ref({
      id: null,
      date: '',
      type: 'WFO',
      inTime: '08:00',
      outTime: '17:00',
      notes: '',
      breaks: []
    });

    const effectiveStartStr = computed(() => {
      if (!settings.value.workStart) return '08:00';
      const [h, m] = settings.value.workStart.split(':').map(Number);
      const tolerance = settings.value.toleranceMinutes || 0;
      const totalMinutes = (((h * 60 + m) - tolerance) % 1440 + 1440) % 1440;
      const finalH = Math.floor(totalMinutes / 60) % 24;
      const finalM = totalMinutes % 60;
      return `${String(finalH).padStart(2, '0')}:${String(finalM).padStart(2, '0')}`;
    });

    const effectiveEndStr = computed(() => {
      if (!settings.value.workEnd) return '17:00';
      const [h, m] = settings.value.workEnd.split(':').map(Number);
      const tolerance = settings.value.toleranceMinutes || 0;
      const totalMinutes = (((h * 60 + m) + tolerance) % 1440 + 1440) % 1440;
      const finalH = Math.floor(totalMinutes / 60) % 24;
      const finalM = totalMinutes % 60;
      return `${String(finalH).padStart(2, '0')}:${String(finalM).padStart(2, '0')}`;
    });

    const deleteId = ref(null);

    // Live Date/Time clock logic
    const updateLiveClock = () => {
      const now = new Date();
      currentTimeStr.value = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      currentDateStr.value = now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    };

    // Shared clock-out logic (used by both manual toggle and auto-stop)
    const performClockOut = async (clockOutDate, isAutoStop = false) => {
      if (!activeLog.value) return;

      // Close any ongoing break first
      const ongoingBreakIdx = activeLog.value.breaks.findIndex(b => !b.end);
      if (ongoingBreakIdx !== -1) {
        const bStart = new Date(activeLog.value.breaks[ongoingBreakIdx].start);
        const bEnd = clockOutDate;
        const dur = Math.round((bEnd.getTime() - bStart.getTime()) / 60000);
        activeLog.value.breaks[ongoingBreakIdx].end = bEnd.toISOString();
        activeLog.value.breaks[ongoingBreakIdx].durationMinutes = Math.max(1, dur);
      }
      activeBreak.value = null;

      // Apply auto-deduct breaks
      const freshSettings = await CeklokRepository.getSettings();
      const clockInTime = new Date(activeLog.value.clockIn);
      const dateStr = activeLog.value.date || getLocalDateString(clockInTime);

      freshSettings.breaks.forEach(bc => {
        if (!bc.autoDeduct) return;
        const breakStart = new Date(`${dateStr}T${bc.start}:00`);
        const breakEnd = new Date(`${dateStr}T${bc.end}:00`);
        if (clockInTime <= breakStart && clockOutDate >= breakEnd) {
          const exists = activeLog.value.breaks.some(b => b.name === bc.name || b.name === bc.name + ' (Auto)');
          if (!exists) {
            activeLog.value.breaks.push({
              name: bc.name + ' (Auto)',
              start: breakStart.toISOString(),
              end: breakEnd.toISOString(),
              durationMinutes: bc.duration
            });
          }
        }
      });

      // Compute total working hours
      const clockInMs = new Date(activeLog.value.clockIn).getTime();
      const clockOutMs = clockOutDate.getTime();
      let diffMs = Math.max(0, clockOutMs - clockInMs);
      let totalBreakMinutes = 0;
      activeLog.value.breaks.forEach(b => { totalBreakMinutes += b.durationMinutes; });
      diffMs = Math.max(0, diffMs - (totalBreakMinutes * 60000));

      await CeklokRepository.updateLog(activeLog.value.id, {
        clockOut: clockOutDate.toISOString(),
        breaks: activeLog.value.breaks,
        notes: isAutoStop ? (activeLog.value.notes + (activeLog.value.notes ? '\n' : '') + '[Auto-stop oleh sistem]') : localNotes.value,
        totalWorkHours: diffMs / 3600000
      });

      activeLog.value = null;
      localNotes.value = '';
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
      liveDurationStr.value = '00:00:00';
      await loadState();
    };

    // Live active shift timer — also checks for auto-stop when workEnd + tolerance is crossed
    const updateActiveTimer = async () => {
      if (!activeLog.value) {
        liveDurationStr.value = '00:00:00';
        return;
      }
      const now = new Date();
      const inTime = new Date(activeLog.value.clockIn).getTime();
      let diffMs = now.getTime() - inTime;

      // Subtract active breaks durations (both finished and current ongoing breaks)
      let breakMs = 0;
      activeLog.value.breaks.forEach(b => {
        const startMs = new Date(b.start).getTime();
        const endMs = b.end ? new Date(b.end).getTime() : now.getTime();
        breakMs += (endMs - startMs);
      });

      diffMs = Math.max(0, diffMs - breakMs);

      const hours = Math.floor(diffMs / 3600000);
      const minutes = Math.floor((diffMs % 3600000) / 60000);
      const seconds = Math.floor((diffMs % 60000) / 1000);

      liveDurationStr.value = [
        String(hours).padStart(2, '0'),
        String(minutes).padStart(2, '0'),
        String(seconds).padStart(2, '0')
      ].join(':');

      // ── AUTO-STOP: trigger only when clocked in before cutoff and now >= workEnd + tolerance ──
      const cfg = settings.value;
      if (cfg.workEnd && activeLog.value && !activeLog.value.clockOut) {
        const dateStr = activeLog.value.date || getLocalDateString(new Date(activeLog.value.clockIn));
        const workEndMs = new Date(`${dateStr}T${cfg.workEnd}:00`).getTime();
        const cutoffMs = workEndMs + (cfg.toleranceMinutes || 0) * 60000;
        if (inTime < cutoffMs && now.getTime() >= cutoffMs) {
          // Clamp clock-out to the exact cutoff moment
          await performClockOut(new Date(cutoffMs), true);
          showAppToast('Shift kerja otomatis dihentikan sesuai batas jam pulang.', 'info', 2500);
        }
      }
    };

    // Load active logs and presets
    const loadState = async () => {
      logs.value = await CeklokRepository.getAllLogs();
      activeLog.value = await CeklokRepository.getActiveLog();
      const config = await CeklokRepository.getSettings();
      settings.value = JSON.parse(JSON.stringify(config)); // deep copy

      if (activeLog.value) {
        localType.value = activeLog.value.type;
        localNotes.value = activeLog.value.notes;
        
        // Find if there is an active ongoing break
        const ongoingBreak = activeLog.value.breaks.find(b => !b.end);
        if (ongoingBreak) {
          activeBreak.value = ongoingBreak;
        } else {
          activeBreak.value = null;
        }

        // Restart timer interval if not already running
        if (!timerInterval) {
          timerInterval = setInterval(updateActiveTimer, 1000);
        }
      } else {
        // Reset timer
        if (timerInterval) {
          clearInterval(timerInterval);
          timerInterval = null;
        }
        liveDurationStr.value = '00:00:00';
      }
    };

    // Handle Clock In / Clock Out Toggle
    const handleClockToggle = async () => {
      if (!activeLog.value) {
        // ── CLOCK IN ──
        const now = new Date();
        const dateStr = getLocalDateString(now);
        const cfg = settings.value;

        // Early-start snap: if arriving earlier than workStart - tolerance, clamp clockIn
        let clockInTime = now;
        if (cfg.workStart) {
          const [wh, wm] = cfg.workStart.split(':').map(Number);
          const workStartMs = new Date(`${dateStr}T${cfg.workStart}:00`).getTime();
          const earliestAllowedMs = workStartMs - (cfg.toleranceMinutes || 0) * 60000;
          if (now.getTime() < earliestAllowedMs) {
            // Arriving way too early → clamp to workStart - tolerance
            clockInTime = new Date(earliestAllowedMs);
          }
        }
        
        const newLog = {
          date: dateStr,
          clockIn: clockInTime.toISOString(),
          clockOut: null,
          breaks: [],
          notes: localNotes.value,
          type: localType.value,
          totalWorkHours: 0
        };

        activeLog.value = await CeklokRepository.addLog(newLog);
        localNotes.value = '';
        timerInterval = setInterval(updateActiveTimer, 1000);
        await loadState();
        showAppToast(`Presensi ${localType.value} dimulai!`, 'success', 2000);
      } else {
        // ── CLOCK OUT ──
        await performClockOut(new Date(), false);
        showAppToast('Presensi kerja selesai dicatat!', 'success', 2000);
      }
    };

    // Auto-save notes in ongoing shift when focus lost
    const saveActiveNotes = async () => {
      if (activeLog.value) {
        await CeklokRepository.updateLog(activeLog.value.id, {
          notes: localNotes.value
        });
      }
    };

    // Breaks Logic
    const startBreak = async () => {
      if (!activeLog.value) return;
      const now = new Date();
      
      // We'll search settings preset or name it default "Istirahat"
      let breakName = 'Istirahat';
      const currentHour = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      
      // Match current time with preset break times
      const matched = settings.value.breaks.find(b => {
        return currentHour >= b.start && currentHour <= b.end;
      });
      if (matched) breakName = matched.name;

      const newBreak = {
        name: breakName,
        start: now.toISOString(),
        end: null,
        durationMinutes: 0
      };

      activeLog.value.breaks.push(newBreak);
      await CeklokRepository.updateLog(activeLog.value.id, {
        breaks: activeLog.value.breaks
      });
      activeBreak.value = newBreak;
    };

    const endBreak = async () => {
      if (!activeLog.value || !activeBreak.value) return;
      const now = new Date();
      
      // Find ongoing break
      const idx = activeLog.value.breaks.findIndex(b => !b.end);
      if (idx !== -1) {
        const start = new Date(activeLog.value.breaks[idx].start);
        const durationMin = Math.round((now.getTime() - start.getTime()) / 60000);
        
        activeLog.value.breaks[idx].end = now.toISOString();
        activeLog.value.breaks[idx].durationMinutes = Math.max(1, durationMin);

        await CeklokRepository.updateLog(activeLog.value.id, {
          breaks: activeLog.value.breaks
        });
      }
      activeBreak.value = null;
    };

    // Settings Actions
    const openSettingsModal = () => {
      settingsModalVisible.value = true;
    };

    const addNewBreakPreset = () => {
      const id = Date.now();
      settings.value.breaks.push({
        id,
        name: 'Istirahat Baru',
        start: '12:00',
        end: '13:00',
        duration: 60,
        autoDeduct: true
      });
    };

    const removeBreakPreset = (index) => {
      settings.value.breaks.splice(index, 1);
    };

    const calculatePresetDuration = (bc) => {
      if (!bc.start || !bc.end) return;
      const [sh, sm] = bc.start.split(':').map(Number);
      const [eh, em] = bc.end.split(':').map(Number);
      let diff = (eh * 60 + em) - (sh * 60 + sm);
      if (diff < 0) diff += 24 * 60; // wrap around midnight
      bc.duration = diff;
    };

    const saveSettings = async () => {
      if (settings.value.cutoffType === 'monthly') {
        settings.value.cutoffDay = null;
      }
      await CeklokRepository.saveSettings(settings.value);
      settingsModalVisible.value = false;
      await loadState();
      showAppToast('Pengaturan presensi disimpan!', 'success', 2000);
    };

    // History Actions
    const openCorrectionModal = () => {
      correctionForm.value = {
        id: null,
        date: getLocalDateString(new Date()),
        type: 'WFO',
        inTime: '08:00',
        outTime: '17:00',
        notes: '',
        breaks: []
      };
      correctionModalVisible.value = true;
    };

    const addCorrectionBreak = () => {
      correctionForm.value.breaks.push({
        name: 'Istirahat',
        start: '12:00',
        end: '13:00'
      });
    };

    const removeCorrectionBreak = (idx) => {
      correctionForm.value.breaks.splice(idx, 1);
    };

    const editLog = (log) => {
      const inDate = new Date(log.clockIn);
      const outDate = log.clockOut ? new Date(log.clockOut) : new Date();
      
      const inTime = String(inDate.getHours()).padStart(2, '0') + ':' + String(inDate.getMinutes()).padStart(2, '0');
      const outTime = log.clockOut ? (String(outDate.getHours()).padStart(2, '0') + ':' + String(outDate.getMinutes()).padStart(2, '0')) : '';

      correctionForm.value = {
        id: log.id,
        date: log.date,
        type: log.type,
        inTime,
        outTime,
        notes: log.notes,
        breaks: log.breaks.map(b => {
          const sDate = new Date(b.start);
          const eDate = b.end ? new Date(b.end) : null;
          return {
            name: b.name,
            start: String(sDate.getHours()).padStart(2, '0') + ':' + String(sDate.getMinutes()).padStart(2, '0'),
            end: eDate ? (String(eDate.getHours()).padStart(2, '0') + ':' + String(eDate.getMinutes()).padStart(2, '0')) : ''
          };
        })
      };
      correctionModalVisible.value = true;
    };

    const saveCorrection = async () => {
      const f = correctionForm.value;
      if (!f.date || !f.inTime) {
        showAppToast('Tanggal dan Jam Masuk wajib diisi!', 'warning', 2200);
        return;
      }

      const dateStr = f.date;
      const clockInDate = new Date(`${dateStr}T${f.inTime}:00`);
      const clockOutDate = f.outTime ? new Date(`${dateStr}T${f.outTime}:00`) : null;
      if (clockOutDate && clockOutDate.getTime() < clockInDate.getTime()) {
        showAppToast('Jam keluar tidak boleh lebih awal dari jam masuk!', 'warning', 2500);
        return;
      }
      const clockIn = clockInDate.toISOString();
      const clockOut = clockOutDate ? clockOutDate.toISOString() : null;

      // Construct breaks array with durations
      const processedBreaks = f.breaks.map(b => {
        const bStart = new Date(`${dateStr}T${b.start}:00`);
        const bEnd = b.end ? new Date(`${dateStr}T${b.end}:00`) : null;
        let dur = 0;
        if (bEnd) {
          dur = Math.round((bEnd.getTime() - bStart.getTime()) / 60000);
        }
        return {
          name: b.name,
          start: bStart.toISOString(),
          end: bEnd ? bEnd.toISOString() : null,
          durationMinutes: Math.max(0, dur)
        };
      });

      // Calculate working hours
      let totalWorkHours = 0;
      if (clockOut) {
        const diffMs = new Date(clockOut).getTime() - new Date(clockIn).getTime();
        const diffMin = Math.round(diffMs / 60000);
        let totalBreakMin = 0;
        processedBreaks.forEach(b => { totalBreakMin += b.durationMinutes; });
        totalWorkHours = Math.max(0, diffMin - totalBreakMin) / 60;
      }

      const logPayload = {
        date: dateStr,
        clockIn,
        clockOut,
        breaks: processedBreaks,
        notes: f.notes,
        type: f.type,
        totalWorkHours
      };

      if (f.id) {
        await CeklokRepository.updateLog(f.id, logPayload);
      } else {
        await CeklokRepository.addLog(logPayload);
      }

      correctionModalVisible.value = false;
      await loadState();
      showAppToast('Koreksi presensi berhasil disimpan!', 'success', 2000);
    };

    const confirmDelete = async (id) => {
      const ok = await showConfirm({
        title: 'Konfirmasi Hapus',
        message: 'Apakah Anda yakin ingin menghapus data presensi ini? Tindakan ini tidak bisa dibatalkan.',
        confirmText: 'Hapus',
        variant: 'danger'
      });
      if (!ok) return;
      await CeklokRepository.deleteLog(id);
      await loadState();
      showAppToast('Data presensi dihapus.', 'warning', 2000);
    };

    // Excel Export
    const exportExcel = async () => {
      if (logs.value.length === 0) {
        showAppToast('Belum ada data presensi untuk diekspor!', 'warning', 2000);
        return;
      }
      
      const data = logs.value.map(log => {
        let breakDesc = '';
        log.breaks.forEach(b => {
          breakDesc += `${b.name} (${b.durationMinutes}m); `;
        });
        return {
          Tanggal: log.date,
          Tipe: log.type,
          'Jam Masuk': new Date(log.clockIn).toLocaleTimeString('id-ID'),
          'Jam Keluar': log.clockOut ? new Date(log.clockOut).toLocaleTimeString('id-ID') : 'Belum selesai',
          'Daftar Istirahat': breakDesc,
          'Total Jam Kerja': formatDurationHours(log.totalWorkHours, ':'),
          Catatan: log.notes
        };
      });

      const worksheet = XLSX.utils.json_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Riwayat Ceklok");
      
      // Auto-fit column widths
      const maxLens = {};
      data.forEach(row => {
        Object.keys(row).forEach(key => {
          const valStr = String(row[key]);
          maxLens[key] = Math.max(maxLens[key] || 10, valStr.length, key.length);
        });
      });
      worksheet['!cols'] = Object.keys(maxLens).map(key => ({ wch: maxLens[key] + 2 }));

      await exportWorkbookToExcel(workbook, `Rekap_Presensi_Kerja_${getLocalDateString()}.xlsx`);
      showAppToast('File Excel rekap presensi berhasil diunduh!', 'success', 2500);
    };

    const formatDurationHours = (val, sep = ':') => {
      const totalMinutes = Math.max(0, Math.round((Number(val) || 0) * 60));
      const h = Math.floor(totalMinutes / 60);
      const m = totalMinutes % 60;
      return `${h}${sep}${String(m).padStart(2, '0')}`;
    };

    // Formatting Helpers
    const formatTime = (isoString) => {
      if (!isoString) return '--:--';
      const d = new Date(isoString);
      return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    };

    const formatDateStr = (dateStr) => {
      if (!dateStr) return '';
      const d = new Date(dateStr);
      return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
    };

    // Stats calculations for Dashboard
    const totalWeekHours = computed(() => {
      const now = new Date();
      let cutoffDay = settings.value.cutoffDay;
      
      // Sinkronisasi dengan mode bulanan jika cutoffDay null
      if (cutoffDay === null || cutoffDay === undefined) {
         let startOfPeriod = new Date(now.getFullYear(), now.getMonth(), settings.value.cutoffDate + 1);
         if (now.getDate() <= settings.value.cutoffDate) startOfPeriod.setMonth(startOfPeriod.getMonth() - 1);
         cutoffDay = startOfPeriod.getDay();
      }

      const weekStart = getStartOfWeeklyPeriod(now, cutoffDay);
      let weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);

      let finalStart = new Date(weekStart);
      let finalEnd = new Date(weekEnd);

      if (settings.value.cutoffType === 'monthly') {
        const { start: periodStart, end: periodEnd } = getMonthlyPeriodDates(now, settings.value);
        const periodEndLimit = new Date(periodEnd);
        periodEndLimit.setDate(periodEndLimit.getDate() - 1);

        if (finalStart < periodStart) {
          finalStart = new Date(periodStart);
        }
        if (finalEnd > periodEndLimit) {
          finalEnd = new Date(periodEndLimit);
        }
      }

      finalStart.setHours(0, 0, 0, 0);
      finalEnd.setHours(23, 59, 59, 999);

      return logs.value
        .filter(log => {
          const d = new Date(log.clockIn);
          return d >= finalStart && d <= finalEnd;
        })
        .reduce((sum, log) => sum + (log.totalWorkHours || 0), 0);
    });

    const totalMonthHours = computed(() => {
      const now = new Date();
      const { start, end } = getMonthlyPeriodDates(now, settings.value);
      return logs.value
        .filter(log => {
          const d = new Date(log.clockIn);
          return d >= start && d < end;
        })
        .reduce((sum, log) => sum + (log.totalWorkHours || 0), 0);
    });

    const daysWorkedThisMonth = computed(() => {
      const now = new Date();

      const { start, end } = getMonthlyPeriodDates(now, settings.value);
      return logs.value.filter(log => {
        const d = new Date(log.clockIn);
        return d >= start && d < end;
      }).length;
    });

    const avgDailyHours = computed(() => {
      const completedSessions = logs.value.filter(log => {
        const { start, end } = getMonthlyPeriodDates(new Date(), settings.value);
        const d = new Date(log.clockIn);
        return log.clockOut && d >= start && d < end;
    });

    const totalHours = completedSessions.reduce((sum, log) => sum + log.totalWorkHours, 0);
    const uniqueDays = new Set(completedSessions.map(log => log.date)).size;

    if (uniqueDays === 0) return 0;
    return totalHours / uniqueDays;
    });

    // Helper functions for cutoff periods
    const getStartOfWeeklyPeriod = (date, cutoffDay) => {
      const result = new Date(date);
      const day = result.getDay();
      const distance = (day - cutoffDay + 7) % 7;
      result.setDate(result.getDate() - distance);
      result.setHours(0, 0, 0, 0);
      return result;
    };

    const getStartOfMonthlyPeriod = (date, cutoffDate) => {
      const result = new Date(date);
      const dayOfMonth = result.getDate();
      if (dayOfMonth > cutoffDate) {
        result.setDate(cutoffDate + 1);
      } else {
        result.setMonth(result.getMonth() - 1);
        result.setDate(cutoffDate + 1);
      }
      result.setHours(0, 0, 0, 0);
      return result;
    };


    const getMonthlyPeriodDates = (date, settings) => {
      let start, end;
      if (settings.cutoffType === 'weekly') {
        start = getStartOfWeeklyPeriod(new Date(date.getFullYear(), date.getMonth(), 1), settings.cutoffDay);
        end = new Date(start);
        end.setDate(end.getDate() + 35);
      } else {
        start = getStartOfMonthlyPeriod(date, settings.cutoffDate);
        end = new Date(start);
        end.setMonth(end.getMonth() + 1);
      }
      return { start, end };
    };
    const weeklyPeriodRange = computed(() => {
      const now = new Date();
      now.setDate(now.getDate() - (dailyWeekOffset.value * 7));
      let cutoffDay = settings.value.cutoffDay;
      
      if (cutoffDay === null || cutoffDay === undefined) {
        let startOfPeriod = new Date(now.getFullYear(), now.getMonth(), settings.value.cutoffDate + 1);
        if (now.getDate() <= settings.value.cutoffDate) {
          startOfPeriod.setMonth(startOfPeriod.getMonth() - 1);
        }
        cutoffDay = startOfPeriod.getDay();
      }

      const weekStart = getStartOfWeeklyPeriod(now, cutoffDay);
      let weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);

      let finalStart = new Date(weekStart);
      let finalEnd = new Date(weekEnd);

      if (settings.value.cutoffType === 'monthly') {
        const { start: periodStart, end: periodEnd } = getMonthlyPeriodDates(now, settings.value);
        const periodEndLimit = new Date(periodEnd);
        periodEndLimit.setDate(periodEndLimit.getDate() - 1);

        if (finalStart < periodStart) {
          finalStart = new Date(periodStart);
        }
        if (finalEnd > periodEndLimit) {
          finalEnd = new Date(periodEndLimit);
        }
      }

      finalStart.setHours(0, 0, 0, 0);
      finalEnd.setHours(23, 59, 59, 999);

      if (finalStart.getDate() === finalEnd.getDate() && finalStart.getMonth() === finalEnd.getMonth() && finalStart.getFullYear() === finalEnd.getFullYear()) {
        return `${finalStart.getDate()} ${finalStart.toLocaleString('id-ID', { month: 'short' })}`;
      }

      return `${finalStart.getDate()} ${finalStart.toLocaleString('id-ID', { month: 'short' })} - ${finalEnd.getDate()} ${finalEnd.toLocaleString('id-ID', { month: 'short' })}`;
    });

    const monthlyPeriodRange = computed(() => {
      const now = new Date();
      now.setMonth(now.getMonth() - monthlyOffset.value);
      const { start, end } = getMonthlyPeriodDates(now, settings.value);
      const lastDay = new Date(end);
      lastDay.setDate(lastDay.getDate() - 1);
      return `${start.getDate()} ${start.toLocaleString('id-ID', { month: 'short' })} - ${lastDay.getDate()} ${lastDay.toLocaleString('id-ID', { month: 'short' })}`;
    });

    // Charts Config & Series
    const weeklyChartSeries = computed(() => {
      const now = new Date();
      now.setDate(now.getDate() - (dailyWeekOffset.value * 7));
      let cutoffDay = settings.value.cutoffDay;
      if (cutoffDay === null || cutoffDay === undefined) {
         let startOfPeriod = new Date(now.getFullYear(), now.getMonth(), settings.value.cutoffDate + 1);
         if (now.getDate() <= settings.value.cutoffDate) startOfPeriod.setMonth(startOfPeriod.getMonth() - 1);
         cutoffDay = startOfPeriod.getDay();
      }
      const weekStart = getStartOfWeeklyPeriod(now, cutoffDay);
      let weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);

      let finalStart = new Date(weekStart);
      let finalEnd = new Date(weekEnd);

      if (settings.value.cutoffType === 'monthly') {
        const { start: periodStart, end: periodEnd } = getMonthlyPeriodDates(now, settings.value);
        const periodEndLimit = new Date(periodEnd);
        periodEndLimit.setDate(periodEndLimit.getDate() - 1);

        if (finalStart < periodStart) {
          finalStart = new Date(periodStart);
        }
        if (finalEnd > periodEndLimit) {
          finalEnd = new Date(periodEndLimit);
        }
      }

      finalStart.setHours(0, 0, 0, 0);
      finalEnd.setHours(23, 59, 59, 999);

      const baseLabels = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
      const labels = [];
      const data = [];

      const temp = new Date(finalStart);
      while (temp <= finalEnd) {
        labels.push(baseLabels[temp.getDay()]);
        const dateStr = `${temp.getFullYear()}-${String(temp.getMonth() + 1).padStart(2, '0')}-${String(temp.getDate()).padStart(2, '0')}`;
        const hours = logs.value
          .filter(log => log.date === dateStr)
          .reduce((sum, log) => sum + log.totalWorkHours, 0);
        data.push(Number.isFinite(hours) ? Number(hours.toFixed(2)) : 0);
        temp.setDate(temp.getDate() + 1);
      }
      return { series: [{ name: 'Jam Kerja', data: data }], labels: labels };
    });

    const formatHours = (val) => {
      const h = Math.floor(val);
      const m = Math.round((val % 1) * 60);
      return `${h}j ${m > 0 ? m + 'm' : ''}`.trim() || '0 jam';
    };

    const hasWeeklyData = computed(() => {
      return weeklyChartOption.value.series[0]?.data.some(v => v > 0);
    });

    const weeklyChartOption = computed(() => {
      return {
        color: ['#6366f1'],
        tooltip: getModernTooltip((params) => {
          const item = Array.isArray(params) ? params[0] : params;
          return `<div style="font-weight:600;margin-bottom:4px;">${item?.name || ''}</div>
          <div style="color:#a5b4fc;font-weight:bold;">${formatHours(item?.value || 0)}</div>`;
        }),
        grid: { top: '15%', left: '2%', right: '4%', bottom: '8%', containLabel: true },
        xAxis: {
          type: 'category',
          data: weeklyChartSeries.value.labels,
          axisLine: { lineStyle: { color: '#e2e8f0' } },
          axisTick: { show: false },
          axisLabel: { color: '#64748b', fontSize: 11, fontWeight: 500 }
        },
        yAxis: {
          type: 'value',
          boundaryGap: [0, '15%'],
          splitLine: { lineStyle: { type: 'dashed', color: '#f1f5f9' } },
          axisLabel: { color: '#64748b', fontSize: 10 }
        },
        series: [{
          name: 'Jam Kerja',
          type: 'bar',
          barMaxWidth: 18,
          itemStyle: { borderRadius: [4, 4, 0, 0], color: '#6366f1' },
          label: {
            show: true,
            position: 'top',
            fontSize: 10,
            fontWeight: 600,
            color: '#000000',
            formatter: (params) => {
              const val = params?.value;
              if (!val || val <= 0) return '';
              return formatHours(val);
            }
          },
          data: weeklyChartSeries.value.series[0].data
        }]
      };
    });

    const hasMonthlyData = computed(() => {
      return monthlyChartOption.value.series[0]?.data.some(v => v > 0);
    });

    const monthlyChartOption = computed(() => {
      const now = new Date();
      now.setMonth(now.getMonth() - monthlyOffset.value);
      const { start: periodStart, end: periodEnd } = getMonthlyPeriodDates(now, settings.value);

      const logsInPeriod = logs.value.filter(log => {
        const d = new Date(log.clockIn);
        return d >= periodStart && d < periodEnd;
      });

      const data = [0, 0, 0, 0, 0];
      logsInPeriod.forEach(log => {
        const logDate = new Date(log.clockIn);
        const weekIdx = Math.min(4, Math.floor((logDate.getTime() - periodStart.getTime()) / (86400000 * 7)));
        if (weekIdx >= 0) {
          data[weekIdx] += (log.totalWorkHours || 0);
        }
      });

      const lastDay = new Date(periodEnd);
      lastDay.setDate(lastDay.getDate() - 1);

      const categories = Array.from({ length: 5 }, (_, i) => {
        const weekStart = new Date(periodStart.getFullYear(), periodStart.getMonth(), periodStart.getDate() + (i * 7));
        let weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        if (i === 4 || weekEnd > lastDay) {
          weekEnd = new Date(lastDay);
        }
        if (weekStart > lastDay) {
          return `${lastDay.getDate()}`;
        }
        return `${weekStart.getDate()} - ${weekEnd.getDate()}`;
      });

      return {
        color: ['#0d9488'],
        tooltip: getModernTooltip((params) => {
          const item = Array.isArray(params) ? params[0] : params;
          return `<div style="font-weight:600;margin-bottom:4px;">${item?.name || ''}</div>
          <div style="color:#2dd4bf;font-weight:bold;">${formatHours(item?.value || 0)}</div>`;
        }),
        grid: { top: '15%', left: '2%', right: '4%', bottom: '8%', containLabel: true },
        xAxis: {
          type: 'category',
          data: categories,
          axisLine: { lineStyle: { color: '#e2e8f0' } },
          axisTick: { show: false },
          axisLabel: { color: '#64748b', fontSize: 11, fontWeight: 500 }
        },
        yAxis: {
          type: 'value',
          boundaryGap: [0, '15%'],
          splitLine: { lineStyle: { type: 'dashed', color: '#f1f5f9' } },
          axisLabel: { color: '#64748b', fontSize: 10 }
        },
        series: [{
          name: 'Total Jam',
          type: 'line',
          smooth: 0.35,
          showSymbol: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: { width: 3, color: '#0d9488' },
          itemStyle: { color: '#0d9488', borderColor: '#ffffff', borderWidth: 2 },
          areaStyle: { color: createAreaGradient('#0d9488') },
          label: {
            show: true,
            position: 'top',
            fontSize: 10,
            fontWeight: 600,
            color: '#0f766e',
            formatter: (params) => {
              const val = params?.value;
              if (!val || val <= 0) return '';
              return formatHours(val);
            }
          },
          data: data.map(v => Number.isFinite(v) ? Number(v.toFixed(2)) : 0)
        }]
      };
    });

    // Lifecycle
    onMounted(() => {
      updateLiveClock();
      clockInterval = setInterval(updateLiveClock, 1000);
    });

    onIonViewWillEnter(async () => {
      await loadState();
    });

    onUnmounted(() => {
      if (clockInterval) clearInterval(clockInterval);
      if (timerInterval) clearInterval(timerInterval);
    });



    return {
      activeTab,
      logs,
      historySearch,
      historyTypeFilter,
      filteredLogs,
      displayedLogs,
      hasMoreLogs,
      loadMoreLogs,
      activeLog,
      activeBreak,
      currentTimeStr,
      currentDateStr,
      liveDurationStr,
      localType,
      localNotes,
      settingsModalVisible,
      settings,
      correctionModalVisible,
      correctionForm,
      handleClockToggle,
      saveActiveNotes,
      startBreak,
      endBreak,
      openSettingsModal,
      addNewBreakPreset,
      removeBreakPreset,
      calculatePresetDuration,
      saveSettings,
      openCorrectionModal,
      addCorrectionBreak,
      removeCorrectionBreak,
      editLog,
      saveCorrection,
      confirmDelete,
      exportExcel,
      formatTime,
      formatDateStr,
      formatDurationHours,
      totalWeekHours,
      totalMonthHours,
      daysWorkedThisMonth,
      avgDailyHours,
      weeklyChartOption,
      hasWeeklyData,
      monthlyChartOption,
      hasMonthlyData,
      weeklyPeriodRange,
      monthlyPeriodRange,
      dailyWeekOffset,
      monthlyOffset,
      settingsOutline, playOutline, stopOutline, cafeOutline, calendarOutline, 
      createOutline, trashOutline, downloadOutline, addOutline,
      effectiveStartStr,
      effectiveEndStr
    };
  }
}
</script>
