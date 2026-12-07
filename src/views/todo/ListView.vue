<template>
  <ion-page class="app-page">
    <AppPageHeader
      title="To Do Team"
      subtitle="Kelola tugas tim, pantau deadline, prioritas, dan status secara real-time."
    >
      <template #actions>
        <AppButton variant="primary" size="md" :icon="addOutline" @click="openModal()">
          Tambah
        </AppButton>
      </template>

      <!-- Main Tab Segment -->
      <div class="px-3 pt-1 pb-3">
        <ion-segment v-model="activeTab" class="custom-segment">
          <ion-segment-button value="dashboard">
            <ion-label>Dashboard</ion-label>
          </ion-segment-button>
          <ion-segment-button value="tasks">
            <ion-label>Daftar Tugas</ion-label>
          </ion-segment-button>
        </ion-segment>
      </div>
    </AppPageHeader>

    <ion-content fullscreen class="app-content-wrap">
      <!-- DASHBOARD TAB CONTENT -->
      <div v-show="activeTab === 'dashboard'">
        <!-- Metrics Grid -->
        <div class="mb-3">
          <div class="row row-cols-2 row-cols-sm-3 row-cols-md-5 g-2">
            <div class="col">
              <MetricCard title="Total Task" :value="metrics.total" subtitle="Jumlah semua task" color="indigo" />
            </div>
            <div class="col">
              <MetricCard title="Overdue" :value="metrics.overdue" subtitle="Deadline terlewat" color="danger" />
            </div>
            <div class="col">
              <MetricCard title="Due Hari Ini" :value="metrics.dueToday" subtitle="Tugas mendesak" color="warning" />
            </div>
            <div class="col">
              <MetricCard title="Done" :value="metrics.done" subtitle="Tugas selesai" color="success" />
            </div>
            <div class="col">
              <MetricCard title="Avg Points" :value="metrics.avgPoints" subtitle="Story points rata-rata" color="teal" />
            </div>
          </div>
        </div>

        <!-- Charts Grid -->
        <div class="row g-2 mb-3">
          <div class="col-12 col-lg-6">
            <ion-card class="mobile-card m-0 h-100">
              <ion-card-content class="container-padded">
                <div class="d-flex justify-content-between align-items-center mb-3 gap-2">
                  <h6 class="fw-bold text-dark mb-0">Distribusi Status</h6>
                  <AppSelect
                    v-model="statusChartPriorityFilter"
                    size="xs"
                    select-class="w-auto bg-light text-muted border fw-bold"
                    no-margin
                    :options="[
                      { label: 'Semua Prioritas', value: 'ALL' },
                      { label: 'Highest', value: 'Highest' },
                      { label: 'High', value: 'High' },
                      { label: 'Medium', value: 'Medium' },
                      { label: 'Low', value: 'Low' }
                    ]"
                  />
                </div>
                <div style="min-height: 250px;" class="d-flex flex-column justify-content-center">
                  <v-chart v-if="hasStatusData" :option="statusDonutOption" autoresize style="height: 250px; width: 100%;" />
                  <div v-else class="text-center py-4 text-muted">Tidak ada data task.</div>
                </div>
              </ion-card-content>
            </ion-card>
          </div>

          <div class="col-12 col-lg-6">
            <ion-card class="mobile-card m-0 h-100">
              <ion-card-content class="container-padded">
                <div class="d-flex justify-content-between align-items-center mb-2 gap-2">
                  <h6 class="fw-bold text-dark mb-0">Prioritas Task</h6>
                  <AppSelect
                    v-model="priorityChartStatusFilter"
                    size="xs"
                    select-class="w-auto bg-light text-muted border fw-bold"
                    no-margin
                    :options="[
                      { label: 'Semua Status', value: 'ALL' },
                      { label: 'TO DO', value: 'TO DO' },
                      { label: 'IN PROGRESS', value: 'IN PROGRESS' },
                      { label: 'DONE', value: 'DONE' }
                    ]"
                  />
                </div>
                <div style="min-height: 250px;" class="d-flex flex-column justify-content-center">
                  <v-chart v-if="hasPriorityData" :option="priorityChartOption" autoresize style="height: 250px; width: 100%;" />
                  <div v-else class="text-center py-4 text-muted">Tidak ada data prioritas.</div>
                </div>
              </ion-card-content>
            </ion-card>
          </div>
        </div>
      </div>

      <!-- TASKS LIST TAB CONTENT -->
      <div v-show="activeTab === 'tasks'">
        <!-- Search & Filter Bar -->
        <div class="d-flex flex-column flex-lg-row align-items-lg-center justify-content-lg-between gap-2 mb-3">
          <!-- Search input -->
          <div class="w-100 search-container">
            <SearchInput 
              v-model="searchQuery" 
              placeholder="Cari task, assignee, label..." 
              size="sm" 
            />
          </div>

          <!-- Filter chips -->
          <AppFilterChips
            v-model="activeFilter"
            no-margin
            :options="statusFilterOptions.map(opt => ({
              label: opt.label,
              value: opt.value,
              count: filterCount(opt.value)
            }))"
          >
            <template #append>
              <AppButton variant="outline" size="sm" pill @click="refreshTasks">Refresh</AppButton>
              <AppButton variant="success" size="sm" pill @click="exportExcel">Export</AppButton>
            </template>
          </AppFilterChips>
        </div>
        <div v-if="loading" class="loading-state">
          <ion-spinner />
          <p>Memuat task...</p>
        </div>

        <EmptyState
          v-else-if="filteredTasks.length === 0"
          :icon="calendarOutline"
          title="Belum Ada Task"
          message="Tidak ada task yang sesuai dengan filter saat ini."
          action-text="Tambah Task"
          action-variant="primary"
          @action="openModal()"
        />

        <!-- Task Grid (Matching Buku Kas Index.vue Equal Height) -->
        <div v-else>
          <div class="row g-2">
            <div v-for="task in displayedTasks" :key="task.id" class="col-12 col-sm-6 col-lg-4">
              <ion-card class="mobile-card m-0 h-100 d-flex flex-column">
                <ion-card-header class="mobile-card-header">
                  <div class="mobile-card-top">
                    <div class="d-flex align-items-center gap-2">
                      <div class="status-indicator-btn" @click.stop="cycleStatus(task)" style="display: flex; align-items: center; cursor: pointer;">
                        <ion-icon :icon="getStatusIcon(task.status)" :class="['status-icon', getStatusClass(task.status)]" />
                      </div>
                      <span :class="['pill-badge', getStatusClass(task.status)]">{{ task.status }}</span>
                      <span :class="['pill-badge', getPriorityClass(task.priority)]">{{ task.priority || 'Medium' }}</span>
                    </div>
                    <div class="d-flex gap-1">
                      <AppButton variant="ghost-primary" size="sm" icon-only :icon="pencilOutline" title="Edit" @click.stop="openModal(task)" />
                      <AppButton variant="ghost-danger" size="sm" icon-only :icon="trashOutline" title="Hapus" @click.stop="confirmDelete(task.id)" />
                    </div>
                  </div>
                  <ion-card-title class="mobile-card-title mt-2" :class="{'text-decoration-line-through': task.status === 'DONE'}">
                    {{ task.title }}
                  </ion-card-title>
                  <ion-card-subtitle class="mobile-card-subtitle mt-1">{{ task.label || 'Tanpa label' }}</ion-card-subtitle>
                </ion-card-header>

                <ion-card-content class="pt-0 d-flex flex-column justify-content-between flex-grow-1">
                  <div>
                    <div class="row gx-2 gy-2 mt-1">
                      <div class="col-6">
                        <div class="metric-label">Assignee</div>
                        <div class="metric-value">{{ task.assignee?.name || 'Unassigned' }}</div>
                      </div>
                      <div class="col-6">
                        <div class="metric-label">Reporter</div>
                        <div class="metric-value">{{ task.reporter?.name || 'Unknown' }}</div>
                      </div>
                      <div class="col-6">
                        <div class="metric-label">Due Date</div>
                        <div class="metric-value">{{ formatDate(task.due_date) }}</div>
                      </div>
                      <div class="col-6">
                        <div class="metric-label">Story Points</div>
                        <div class="metric-value">{{ task.story_points || 0 }}</div>
                      </div>
                    </div>

                    <!-- Description -->
                    <div v-if="task.description" class="task-description mt-3 text-muted" style="font-size: 0.88rem; font-style: italic;">
                      "{{ task.description }}"
                    </div>
                  </div>
                </ion-card-content>
              </ion-card>
            </div>
          </div>

          <LoadMoreFooter
            v-if="activeTab === 'tasks'"
            :has-more="hasMoreTasks"
            :displayed-count="displayedTasks.length"
            :total-count="filteredTasks.length"
            item-name="tugas"
            @load-more="loadMoreTasks"
          />
        </div>
      </div>
    </ion-content>

    <!-- FORM MODAL -->
    <ion-modal :is-open="modalVisible" @didDismiss="modalVisible = false">
      <AppModalHeader :title="isEdit ? 'Edit Todo Team' : 'Buat Todo Team'" @close="modalVisible = false" />
      <ion-content class="ion-padding">
        <FormView ref="formRef" :task="form" @save="saveTask" @cancel="modalVisible = false" />
      </ion-content>
      <AppModalFooter
        submit-text="Simpan Perubahan"
        cancel-text="Batal"
        @cancel="modalVisible = false"
        @submit="submitForm"
      />
    </ion-modal>

    <!-- Confirmation Delete Alert -->
    <ion-alert
      :is-open="deleteId !== null"
      header="Konfirmasi Hapus"
      message="Apakah Anda yakin ingin menghapus tugas tim ini?"
      :buttons="[
        { text: 'Batal', role: 'cancel', handler: () => deleteId = null },
        { text: 'Hapus', role: 'destructive', handler: performDelete }
      ]"
      @didDismiss="deleteId = null"
    />

    <!-- Revert Confirmation Alert -->
    <ion-alert
      :is-open="confirmRevertTask !== null"
      header="Kembalikan Status"
      message="Apakah Anda yakin ingin mengembalikan tugas ini ke status TO DO?"
      :buttons="[
        { text: 'Batal', role: 'cancel', handler: () => confirmRevertTask = null },
        { text: 'Ya, Kembalikan', handler: performRevert }
      ]"
      @didDismiss="confirmRevertTask = null"
    />

    <!-- Global AppToast Notification -->
    <AppToast 
      :is-open="snackbar.show" 
      :message="snackbar.text" 
      :color="snackbar.color as any" 
      @dismiss="snackbar.show = false" 
    />
  </ion-page>
</template>

<script lang="ts">
import { ref, computed, onMounted, reactive, defineAsyncComponent, watch, nextTick } from 'vue'
import { IonPage, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonCardSubtitle, IonModal, IonButtons, IonCheckbox, IonSpinner, IonBadge, IonSelect, IonSelectOption, IonGrid, IonRow, IonCol, IonSegment, IonSegmentButton, IonLabel, IonAlert, IonFooter, onIonViewWillEnter, IonInfiniteScroll, IonInfiniteScrollContent } from '@ionic/vue';
import { addOutline, trashOutline, closeOutline, searchOutline, calendarOutline, pencilOutline, ellipseOutline, timeOutline, checkmarkCircle } from 'ionicons/icons';
import { TeamTodoRepository } from '../../db/teamTodoRepository'
import { UsersRepository } from '../../db/usersRepository'
import FormView from './FormView.vue'
import AppToast from '@/components/AppToast.vue';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import * as XLSX from 'xlsx';
import { getModernTooltip, getDonutTooltip } from '@/utils/chartThemes';

export default {
  name: 'TodoListView',
  components: { 
    IonPage, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, 
    IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonCardSubtitle, IonModal, 
    IonButtons, IonCheckbox, IonSpinner, IonBadge, IonSelect, IonSelectOption, 
    IonGrid, IonRow, IonCol, FormView, IonSegment, IonSegmentButton, IonLabel, 
    IonAlert, IonFooter, AppToast, IonInfiniteScroll, IonInfiniteScrollContent 
  },
  setup() {
    const tasks = ref<any[]>([])
    const loading = ref(false)
    const activeFilter = ref('ALL')
    const modalVisible = ref(false)
    const isEdit = ref(false)
    const users = ref<any[]>([])
    const searchQuery = ref('')
    const deleteId = ref<number | null>(null)
    const confirmRevertTask = ref<any>(null)
    const formRef = ref<any>(null)
    const activeTab = ref('dashboard')
    const statusChartPriorityFilter = ref('ALL')
    const priorityChartStatusFilter = ref('ALL')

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

    const snackbar = ref({ show: false, text: '', color: 'success' })
    const showToast = (text: string, color = 'success') => {
      snackbar.value = { show: true, text, color }
    }

    const loadUsers = async () => { users.value = await UsersRepository.getAll() }
    loadUsers()

    const form = reactive({
      id: null,
      title: '',
      assignee_id: null,
      reporter_id: null,
      story_points: 1,
      priority: 'Medium',
      status: 'TO DO',
      due_date: '',
      label: '',
      description: '',
    })

    const openModal = (task: any = null) => {
      isEdit.value = !!task
      if (task) Object.assign(form, task)
      else Object.assign(form, { id: null, title: '', assignee_id: null, reporter_id: null, story_points: 1, priority: 'Medium', status: 'TO DO', due_date: '', label: '', description: '' })
      modalVisible.value = true
    }

    const saveTask = async (taskData: any) => {
      if (!taskData.title.trim()) {
        showToast('Judul task wajib diisi!', 'error')
        return
      }
      try {
        if (isEdit.value && form.id !== null) {
          await TeamTodoRepository.update(form.id, taskData)
          showToast('Task tim berhasil diperbarui', 'success')
        } else {
          await TeamTodoRepository.add(taskData)
          showToast('Task tim berhasil ditambahkan', 'success')
        }
        modalVisible.value = false
        await fetchTasks()
      } catch (error) {
        showToast('Gagal menyimpan task tim', 'error')
      }
    }

    const submitForm = () => {
      if (formRef.value) {
        formRef.value.submit()
      }
    }

    const statusFilterOptions = [
      { label: 'Semua', value: 'ALL' },
      { label: 'To Do', value: 'TO DO' },
      { label: 'In Progress', value: 'IN PROGRESS' },
      { label: 'Done', value: 'DONE' },
      { label: 'Overdue', value: 'OVERDUE' },
    ]

    const filterCount = (status: string) => {
      const today = new Date().toISOString().split('T')[0]
      if (status === 'ALL') return tasks.value.length
      if (status === 'OVERDUE') return tasks.value.filter((t: any) => t.due_date && t.status !== 'DONE' && t.due_date < today).length
      return tasks.value.filter((t: any) => t.status === status).length
    }

    const filteredTasks = computed(() => {
      const filter = activeFilter.value
      const query = searchQuery.value.trim().toLowerCase()
      const today = new Date().toISOString().split('T')[0]

      return tasks.value
        .filter((task: any) => {
          if (filter === 'OVERDUE') {
            if (!task.due_date || task.status === 'DONE') return false
            return task.due_date < today
          }
          if (filter !== 'ALL' && task.status !== filter) return false

          if (!query) return true
          return [task.title, task.description, task.label, task.assignee?.name, task.reporter?.name]
            .filter(Boolean)
            .some((value: any) => String(value).toLowerCase().includes(query))
        })
        .sort((a: any, b: any) => {
          if (a.due_date && b.due_date) return a.due_date.localeCompare(b.due_date)
          if (a.due_date) return -1
          if (b.due_date) return 1
          return 0
        })
    })

    const taskLimit = ref(24)
    const displayedTasks = computed(() => {
      return filteredTasks.value.slice(0, taskLimit.value)
    })
    const hasMoreTasks = computed(() => {
      return displayedTasks.value.length < filteredTasks.value.length
    })
    const loadMoreTasks = (ev?: any) => {
      taskLimit.value += 24
      if (ev && ev.target) ev.target.complete()
    }
    watch([searchQuery, activeFilter], () => {
      taskLimit.value = 24
    })

    const fetchTasks = async () => {
      loading.value = true
      try {
        tasks.value = await TeamTodoRepository.getAll()
        nextTick(() => {
          setTimeout(() => {
            window.dispatchEvent(new Event('resize'))
          }, 100)
        })
      } finally {
        loading.value = false
      }
    }

    const updateStatus = async (task: any) => {
      try {
        await TeamTodoRepository.updateStatus(task.id, task.status)
        showToast('Status task tim diperbarui', 'success')
        await fetchTasks()
      } catch (error) {
        showToast('Gagal memperbarui status', 'error')
      }
    }

    const getStatusIcon = (status: string) => {
      if (status === 'DONE') return checkmarkCircle
      if (status === 'IN PROGRESS') return timeOutline
      return ellipseOutline
    }

    const cycleStatus = async (task: any) => {
      if (task.status === 'TO DO') {
        task.status = 'IN PROGRESS'
        await updateStatus(task)
      } else if (task.status === 'IN PROGRESS') {
        task.status = 'DONE'
        await updateStatus(task)
      } else if (task.status === 'DONE') {
        confirmRevertTask.value = task
      }
    }

    const performRevert = async () => {
      if (!confirmRevertTask.value) return
      const task = confirmRevertTask.value
      task.status = 'TO DO'
      await updateStatus(task)
      confirmRevertTask.value = null
    }

    const confirmDelete = (id: number) => {
      deleteId.value = id
    }

    const performDelete = async () => {
      if (deleteId.value === null) return
      try {
        await TeamTodoRepository.delete(deleteId.value)
        showToast('Task tim berhasil dihapus', 'success')
        deleteId.value = null
        await fetchTasks()
      } catch (error) {
        showToast('Gagal menghapus task tim', 'error')
      }
    }

    const getStatusClass = (status: string) => {
      const map: Record<string, string> = {
        'TO DO': 'todo',
        'IN PROGRESS': 'progress',
        'DONE': 'done'
      }
      return map[status] || ''
    }

    const getPriorityClass = (priority: string) => {
      const map: Record<string, string> = {
        'Highest': 'highest',
        'High': 'high',
        'Medium': 'medium',
        'Low': 'low'
      }
      return map[priority] || 'medium'
    }

    const metrics = computed(() => {
      const today = new Date().toISOString().split('T')[0]
      const overdue = tasks.value.filter(task => task.due_date && task.due_date < today && task.status !== 'DONE').length
      const dueToday = tasks.value.filter(task => task.due_date === today && task.status !== 'DONE').length
      const done = tasks.value.filter(task => task.status === 'DONE').length
      const totalPoints = tasks.value.reduce((sum, task) => sum + Number(task.story_points || 0), 0)
      const avgPoints = tasks.value.length ? Math.round(totalPoints / tasks.value.length) : 0
      return { total: tasks.value.length, overdue, dueToday, done, avgPoints }
    })

    const statusChartTasks = computed(() => {
      if (statusChartPriorityFilter.value === 'ALL') return tasks.value
      return tasks.value.filter(task => (task.priority || 'Medium') === statusChartPriorityFilter.value)
    })

    const hasStatusData = computed(() => statusChartTasks.value.length > 0)

    const statusDonutOption = computed(() => {
      const groups: Record<string, number> = { 'TO DO': 0, 'IN PROGRESS': 0, DONE: 0, OVERDUE: 0 }
      const today = new Date().toISOString().split('T')[0]
      statusChartTasks.value.forEach(task => {
        if (task.due_date && task.due_date < today && task.status !== 'DONE') {
          groups.OVERDUE += 1
        } else {
          groups[task.status] = (groups[task.status] || 0) + 1
        }
      })

      const data = [
        { name: 'TO DO', value: groups['TO DO'] },
        { name: 'IN PROGRESS', value: groups['IN PROGRESS'] },
        { name: 'DONE', value: groups.DONE },
        { name: 'OVERDUE', value: groups.OVERDUE }
      ].filter(item => item.value > 0)

      return {
        color: ['#3b82f6', '#f59e0b', '#10b981', '#ef4444'],
        tooltip: getDonutTooltip('Task'),
        legend: {
          bottom: 0,
          left: 'center',
          icon: 'circle',
          itemWidth: 8,
          itemHeight: 8,
          textStyle: { color: '#64748b', fontSize: 11 }
        },
        series: [{
          name: 'Status Task',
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

    const priorityChartTasks = computed(() => {
      if (priorityChartStatusFilter.value === 'ALL') return tasks.value
      return tasks.value.filter(task => task.status === priorityChartStatusFilter.value)
    })

    const hasPriorityData = computed(() => priorityChartTasks.value.length > 0)

    const priorityChartOption = computed(() => {
      const counts: Record<string, number> = { Highest: 0, High: 0, Medium: 0, Low: 0 }
      priorityChartTasks.value.forEach(task => { counts[task.priority || 'Medium'] = (counts[task.priority || 'Medium'] || 0) + 1 })

      return {
        color: ['#6366f1'],
        tooltip: getModernTooltip((params: any) => {
          const item = Array.isArray(params) ? params[0] : params
          return `<div style="font-weight:600;margin-bottom:4px;">Prioritas: ${item?.name || ''}</div>
          <div style="color:#a5b4fc;font-weight:bold;">${item?.value || 0} Task</div>`
        }),
        grid: { top: '12%', left: '2%', right: '4%', bottom: '8%', containLabel: true },
        xAxis: {
          type: 'category',
          data: ['Highest', 'High', 'Medium', 'Low'],
          axisLine: { lineStyle: { color: '#e2e8f0' } },
          axisTick: { show: false },
          axisLabel: { color: '#64748b', fontSize: 11, fontWeight: 500 }
        },
        yAxis: {
          type: 'value',
          minInterval: 1,
          splitLine: { lineStyle: { type: 'dashed', color: '#f1f5f9' } },
          axisLabel: { color: '#64748b', fontSize: 10 }
        },
        series: [{
          name: 'Prioritas',
          type: 'bar',
          barMaxWidth: 24,
          itemStyle: { borderRadius: [4, 4, 0, 0], color: '#6366f1' },
          data: [counts.Highest, counts.High, counts.Medium, counts.Low]
        }]
      }
    })

    const refreshTasks = async () => {
      await fetchTasks()
      showToast('Daftar task diperbarui', 'success')
    }

    const formatDate = (value: string) => value ? new Date(value).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'

    const saveWorkbook = async (wb: any, fileName: string) => {
      if (Capacitor.isNativePlatform()) {
        const base64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
        const path = `temp_${fileName}`;
        await Filesystem.writeFile({
          path,
          data: base64,
          directory: Directory.Cache,
        });
        const { uri } = await Filesystem.getUri({
          path,
          directory: Directory.Cache,
        });
        await Share.share({
          title: 'Download Excel',
          files: [uri],
          dialogTitle: 'Simpan file',
        });
        return;
      }
      XLSX.writeFile(wb, fileName)
    }

    const exportExcel = async () => {
      try {
        if (!tasks.value.length) {
          showToast('Tidak ada task untuk diekspor.', 'error')
          return
        }
        const rows = tasks.value.map(task => ({
          ID: task.id,
          Judul: task.title,
          Status: task.status,
          'Due Date': formatDate(task.due_date),
          Prioritas: task.priority,
          Assignee: task.assignee?.name || 'Unassigned',
          Reporter: task.reporter?.name || 'Unknown',
          'Story Points': task.story_points,
          Label: task.label || '',
          Deskripsi: task.description || ''
        }))
        const worksheet = XLSX.utils.json_to_sheet(rows)
        const workbook = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(workbook, worksheet, 'TodoTeam')
        const filename = `Laporan_Todo_Team_${new Date().toISOString().split('T')[0]}.xlsx`
        await saveWorkbook(workbook, filename)
        showToast('Ekspor tugas berhasil.', 'success')
      } catch (error) {
        console.error('Export error:', error)
        showToast('Gagal mengekspor tugas.', 'error')
      }
    }

    onMounted(fetchTasks)
    onIonViewWillEnter(fetchTasks)

    return {
      activeTab,
      tasks,
      loading,
      activeFilter,
      filteredTasks,
      displayedTasks,
      hasMoreTasks,
      loadMoreTasks,
      statusFilterOptions,
      filterCount,
      openModal,
      saveTask,
      updateStatus,
      confirmDelete,
      deleteId,
      performDelete,
      getStatusClass,
      getPriorityClass,
      isEdit,
      modalVisible,
      form,
      addOutline,
      trashOutline,
      closeOutline,
      searchOutline,
      calendarOutline,
      pencilOutline,
      ellipseOutline,
      timeOutline,
      checkmarkCircle,
      confirmRevertTask,
      getStatusIcon,
      cycleStatus,
      performRevert,
      metrics,
      statusDonutOption,
      hasStatusData,
      priorityChartOption,
      hasPriorityData,
      statusChartPriorityFilter,
      priorityChartStatusFilter,
      refreshTasks,
      formatDate,
      exportExcel,
      searchQuery,
      formRef,
      submitForm,
      snackbar
    }
  }
}
</script>

<style scoped>
.search-input-wrap { position: relative; }
.metric-label { font-size: 0.75rem; color: #6b7280; margin-bottom: 0.25rem; }
.metric-value { font-size: 0.92rem; font-weight: 700; color: #111827; }
.empty-state { min-height: 220px; display: flex; align-items: center; justify-content: center; flex-direction: column; }
.btn-action.outline { border: 1px solid #ced4da; background-color: white; color: #212529; }

.status-icon {
  font-size: 1.4rem;
  transition: transform 0.2s ease, color 0.2s ease;
}
.status-icon:hover {
  transform: scale(1.15);
}
.status-icon.todo {
  color: #64748b;
}
.status-icon.progress {
  color: #f59e0b;
}
.status-icon.done {
  color: #10b981;
}
</style>
