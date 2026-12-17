<template>
  <ion-page class="app-page">
    <AppPageHeader
      title="Catatan"
      subtitle="Catat ide, daftar tugas, sesuaikan font & warna catatan"
    >
      <template #actions>
        <AppButton
          variant="light"
          size="md"
          :icon="isGridView ? listOutline : gridOutline"
          :title="isGridView ? 'Beralih ke Tampilan List' : 'Beralih ke Tampilan Grid'"
          @click.prevent.stop="toggleViewMode"
        >
          <span class="d-none d-sm-inline">{{ isGridView ? 'Grid' : 'List' }}</span>
        </AppButton>
        <AppButton variant="light" size="md" :icon="pricetagOutline" @click="openManageLabelsModal">
          <span class="d-none d-sm-inline">Kelola Label</span>
        </AppButton>
      </template>

      <!-- Search & Filters -->
      <div class="px-3 pt-1 pb-3">
        <div class="row g-2 align-items-center">
          <div class="col-12 col-md-6">
            <SearchInput 
              v-model="searchQuery" 
              placeholder="Cari di catatan..." 
              size="sm" 
            />
          </div>

          <div class="col-12 col-md-6">
            <AppFilterChips
              v-model="activeFilter"
              size="sm"
              no-margin
              :options="[
                { label: 'Semua', emoji: '📁', value: 'all', count: activeNotesCount, variant: 'warning' },
                { label: 'Disematkan', emoji: '📌', value: 'pinned', count: pinnedCount, variant: 'warning' },
                { label: 'Checklist', emoji: '☑️', value: 'checklist', variant: 'warning' },
                ...availableLabels.map(l => ({ label: l.name, emoji: '🏷️', value: 'label:' + l.name, variant: 'warning' })),
                { label: 'Arsip', emoji: '📦', value: 'archived', count: archivedCount, variant: 'warning' },
                { label: 'Sampah', emoji: '🗑️', value: 'trashed', count: trashedCount, variant: 'danger' }
              ]"
            />
          </div>
        </div>
      </div>
    </AppPageHeader>

    <ion-content class="app-content-wrap">
      <!-- Quick Inline Note Input Trigger -->
      <div class="quick-keep-container mb-3">
        <div class="quick-keep-box" @click="openCreateModal('text')">
          <div class="quick-placeholder">
            <ion-icon :icon="createOutline" class="me-2 text-primary" />
            <span>Tulis catatan...</span>
          </div>
          <div class="quick-actions" @click.stop>
            <button class="quick-btn" title="Checklist Baru" @click="openCreateModal('checklist')">
              <ion-icon :icon="checkboxOutline" />
            </button>
            <button class="quick-btn" title="Catatan Teks" @click="openCreateModal('text')">
              <ion-icon :icon="documentTextOutline" />
            </button>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <EmptyState
        v-if="filteredNotes.length === 0"
        :icon="journalOutline"
        title="Belum Ada Catatan"
        :message="searchQuery ? 'Tidak ada catatan yang cocok dengan pencarian.' : 'Klik tombol di bawah untuk membuat catatan baru.'"
        action-text="Buat Catatan Baru"
        action-variant="primary"
        @action="openCreateModal('text')"
      />

      <div v-else class="notes-content-wrapper pb-4">
        <!-- ── PINNED SECTION ───────────────────────────────────────── -->
        <div v-if="activeFilter === 'all' && pinnedNotesList.length > 0" class="notes-section mb-4">
          <div class="section-label mb-2">
            <span>📌 DISEMATKAN ({{ pinnedNotesList.length }})</span>
          </div>
          <div :class="isGridView ? 'notes-grid' : 'notes-list'">
            <div 
              v-for="note in pinnedNotesList" 
              :key="note.id" 
              class="note-card"
              :class="['color-' + (note.color || 'default'), { 'is-checklist': note.type === 'checklist' }]"
              @click="openEditModal(note.id!)"
            >
              <button 
                class="btn-pin-corner active" 
                title="Lepas Sematan" 
                @click.stop="togglePin(note)"
              >
                <ion-icon :icon="pin" />
              </button>

              <div class="note-card-body">
                <h3 
                  v-if="note.title" 
                  class="note-title"
                  :style="{ fontFamily: getCssFont(note.fontFamily), fontSize: getCssSize(note.fontSize) }"
                >
                  {{ note.title }}
                </h3>

                <p 
                  v-if="note.type === 'text' && note.content" 
                  class="note-preview-text"
                  :style="{ fontFamily: getCssFont(note.fontFamily), fontSize: getCssSize(note.fontSize) }"
                >
                  {{ truncateText(note.content, 220) }}
                </p>

                <div v-if="note.type === 'checklist' && note.checklist?.length" class="note-checklist-preview">
                  <div 
                    v-for="(item, idx) in note.checklist.slice(0, 5)" 
                    :key="item.id || idx"
                    class="checklist-preview-item"
                    @click.stop="toggleChecklistItem(note, item)"
                  >
                    <ion-icon :icon="item.completed ? checkmarkDoneCircle : ellipseOutline" :class="item.completed ? 'text-success' : 'text-muted'" />
                    <span :class="{ 'completed-item': item.completed }">{{ item.text }}</span>
                  </div>
                  <div v-if="note.checklist.length > 5" class="checklist-more-count">
                    +{{ note.checklist.length - 5 }} item lainnya
                  </div>
                </div>

                <div v-if="note.labels && note.labels.length" class="note-labels-wrap mt-2">
                  <span v-for="lbl in note.labels" :key="lbl" class="note-label-chip">
                    {{ lbl }}
                  </span>
                </div>
              </div>

              <!-- Card Footer Toolbar -->
              <div class="note-card-footer" @click.stop>
                <span class="note-time">{{ formatTimeAgo(note.updatedAt) }}</span>
                <div class="note-actions">
                  <button class="card-act-btn" title="Edit Catatan" @click="openEditModal(note.id!)">
                    <ion-icon :icon="colorPaletteOutline" />
                  </button>
                  <button class="card-act-btn" title="Salin Teks" @click="copyNoteText(note)">
                    <ion-icon :icon="copyOutline" />
                  </button>
                  <button class="card-act-btn" title="Arsipkan" @click="toggleArchive(note)">
                    <ion-icon :icon="archiveOutline" />
                  </button>
                  <button class="card-act-btn danger" title="Hapus" @click="deleteNote(note)">
                    <ion-icon :icon="trashOutline" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ── OTHERS SECTION ───────────────────────────────────────── -->
        <div class="notes-section">
          <div v-if="activeFilter === 'all' && pinnedNotesList.length > 0" class="section-label mb-2">
            <span>📝 LAINNYA</span>
          </div>
          <div :class="isGridView ? 'notes-grid' : 'notes-list'">
            <div 
              v-for="note in displayedNotes" 
              :key="note.id" 
              class="note-card"
              :class="['color-' + (note.color || 'default'), { 'is-checklist': note.type === 'checklist' }]"
              @click="openEditModal(note.id!)"
            >
              <button 
                class="btn-pin-corner" 
                :class="{ active: note.isPinned }"
                :title="note.isPinned ? 'Lepas Sematan' : 'Sematkan'" 
                @click.stop="togglePin(note)"
              >
                <ion-icon :icon="note.isPinned ? pin : pinOutline" />
              </button>

              <div class="note-card-body">
                <h3 
                  v-if="note.title" 
                  class="note-title"
                  :style="{ fontFamily: getCssFont(note.fontFamily), fontSize: getCssSize(note.fontSize) }"
                >
                  {{ note.title }}
                </h3>

                <p 
                  v-if="note.type === 'text' && note.content" 
                  class="note-preview-text"
                  :style="{ fontFamily: getCssFont(note.fontFamily), fontSize: getCssSize(note.fontSize) }"
                >
                  {{ truncateText(note.content, 220) }}
                </p>

                <div v-if="note.type === 'checklist' && note.checklist?.length" class="note-checklist-preview">
                  <div 
                    v-for="(item, idx) in note.checklist.slice(0, 5)" 
                    :key="item.id || idx"
                    class="checklist-preview-item"
                    @click.stop="toggleChecklistItem(note, item)"
                  >
                    <ion-icon :icon="item.completed ? checkmarkDoneCircle : ellipseOutline" :class="item.completed ? 'text-success' : 'text-muted'" />
                    <span :class="{ 'completed-item': item.completed }">{{ item.text }}</span>
                  </div>
                  <div v-if="note.checklist.length > 5" class="checklist-more-count">
                    +{{ note.checklist.length - 5 }} item lainnya
                  </div>
                </div>

                <div v-if="note.labels && note.labels.length" class="note-labels-wrap mt-2">
                  <span v-for="lbl in note.labels" :key="lbl" class="note-label-chip">
                    {{ lbl }}
                  </span>
                </div>
              </div>

              <!-- Card Footer Toolbar -->
              <div class="note-card-footer" @click.stop>
                <span class="note-time">{{ formatTimeAgo(note.updatedAt) }}</span>
                <div class="note-actions">
                  <button v-if="note.isTrashed" class="card-act-btn success" title="Pulihkan" @click="restoreNote(note)">
                    <ion-icon :icon="refreshOutline" />
                  </button>
                  <button v-else class="card-act-btn" title="Edit Catatan" @click="openEditModal(note.id!)">
                    <ion-icon :icon="colorPaletteOutline" />
                  </button>
                  <button class="card-act-btn" title="Salin Teks" @click="copyNoteText(note)">
                    <ion-icon :icon="copyOutline" />
                  </button>
                  <button v-if="!note.isTrashed" class="card-act-btn" title="Arsipkan" @click="toggleArchive(note)">
                    <ion-icon :icon="note.isArchived ? openOutline : archiveOutline" />
                  </button>
                  <button class="card-act-btn danger" :title="note.isTrashed ? 'Hapus Permanen' : 'Hapus'" @click="deleteNote(note)">
                    <ion-icon :icon="trashOutline" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <LoadMoreFooter
            :has-more="hasMoreNotes"
            :displayed-count="displayedNotes.length"
            :total-count="primaryNotesList.length"
            item-name="catatan"
            @load-more="loadMoreNotes"
          />
        </div>
      </div>
    </ion-content>

    <!-- MANAGE LABELS MODAL -->
    <ion-modal :is-open="manageLabelsVisible" @didDismiss="manageLabelsVisible = false">
      <AppModalHeader title="Kelola Label" @close="manageLabelsVisible = false" />

      <ion-content class="ion-padding bg-light">
        <div class="mobile-card p-3 my-2">
          <div class="mb-4">
            <label class="app-field-label d-block mb-2">Tambah Label Baru</label>
            <div class="d-flex gap-2 align-items-start">
              <AppInput
                v-model="newManageLabelName"
                placeholder="Cth: Proyek A"
                class="flex-grow-1"
                no-margin
                @keydown.enter.prevent="addManageLabel"
              />
              <AppButton variant="primary" size="md" class="text-nowrap" @click="addManageLabel">Tambah</AppButton>
            </div>
          </div>

          <div class="labels-list-manage">
            <label class="form-label text-xs fw-bold text-muted mb-2">DAFTAR LABEL</label>
            <div 
              v-for="lbl in availableLabels" 
              :key="lbl.id"
              class="d-flex align-items-center justify-content-between py-2 border-bottom"
            >
              <div class="d-flex align-items-center gap-2">
                <ion-icon :icon="pricetagOutline" class="text-muted" />
                <span class="fw-semibold">{{ lbl.name }}</span>
              </div>
              <AppButton variant="ghost-danger" size="sm" icon-only :icon="trashOutline" title="Hapus" @click="deleteManageLabel(lbl.id)" />
            </div>
            <div v-if="availableLabels.length === 0" class="text-muted text-sm text-center py-3">
              Belum ada label. Tambahkan label baru di atas.
            </div>
          </div>
        </div>
      </ion-content>
    </ion-modal>

    <!-- Note Form Modal -->
    <NoteFormModal
      :is-open="formModalOpen"
      :note-id="editingNoteId"
      :initial-type="newNoteType"
      :available-labels="availableLabels"
      @dismiss="formModalOpen = false"
      @saved="onFormSaved"
      @deleted="onFormDeleted"
    />
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import {
  IonPage, IonContent, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton,
  IonIcon, IonModal, IonInfiniteScroll, IonInfiniteScrollContent
} from '@ionic/vue'
import {
  journalOutline, gridOutline, listOutline, addOutline, searchOutline, closeCircleOutline,
  createOutline, checkboxOutline, documentTextOutline, pin, pinOutline,
  colorPaletteOutline, pricetagOutline, copyOutline, archiveOutline, trashOutline,
  closeOutline, checkmarkDoneCircle, ellipseOutline, refreshOutline,
  openOutline
} from 'ionicons/icons'

import {
  NoteRepository, FONT_FAMILIES, FONT_SIZES,
  type NoteItem, type NoteLabel, type ChecklistItem
} from '@/db/noteRepository'
import NoteFormModal from '@/views/notes/FormView.vue'
import { showAppToast, showConfirm } from '@/composables/useAppDialog'

const notes = ref<NoteItem[]>([])
const availableLabels = ref<NoteLabel[]>([])
const isGridView = ref(localStorage.getItem('notes_view_mode') !== 'list')
const searchQuery = ref('')
const activeFilter = ref('all')

function toggleViewMode() {
  isGridView.value = !isGridView.value
  localStorage.setItem('notes_view_mode', isGridView.value ? 'grid' : 'list')
}

const manageLabelsVisible = ref(false)
const newManageLabelName = ref('')

const activeNotesCount = computed(() => notes.value.filter(n => !n.isArchived && !n.isTrashed).length)
const pinnedCount = computed(() => notes.value.filter(n => n.isPinned && !n.isArchived && !n.isTrashed).length)
const archivedCount = computed(() => notes.value.filter(n => n.isArchived && !n.isTrashed).length)
const trashedCount = computed(() => notes.value.filter(n => n.isTrashed).length)

const filteredNotes = computed(() => {
  const q = searchQuery.value.toLowerCase().trim()
  return notes.value.filter(note => {
    if (q) {
      const matchTitle = note.title.toLowerCase().includes(q)
      const matchContent = note.content.toLowerCase().includes(q)
      const matchChecklist = note.checklist?.some(c => c.text.toLowerCase().includes(q))
      const matchLabel = note.labels?.some(l => l.toLowerCase().includes(q))
      if (!matchTitle && !matchContent && !matchChecklist && !matchLabel) return false
    }

    if (activeFilter.value === 'all') return !note.isArchived && !note.isTrashed
    if (activeFilter.value === 'pinned') return note.isPinned && !note.isArchived && !note.isTrashed
    if (activeFilter.value === 'checklist') return note.type === 'checklist' && !note.isArchived && !note.isTrashed
    if (activeFilter.value === 'archived') return note.isArchived && !note.isTrashed
    if (activeFilter.value === 'trashed') return note.isTrashed
    if (activeFilter.value.startsWith('label:')) {
      const lbl = activeFilter.value.replace('label:', '')
      return note.labels?.includes(lbl) && !note.isArchived && !note.isTrashed
    }

    return true
  }).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
})

const pinnedNotesList = computed(() => filteredNotes.value.filter(n => n.isPinned))
const otherNotesList = computed(() => filteredNotes.value.filter(n => !n.isPinned))

const notesLimit = ref(24)
const primaryNotesList = computed(() => {
  return activeFilter.value === 'all' && pinnedNotesList.value.length > 0
    ? otherNotesList.value
    : filteredNotes.value
})
const displayedNotes = computed(() => {
  return primaryNotesList.value.slice(0, notesLimit.value)
})
const hasMoreNotes = computed(() => {
  return displayedNotes.value.length < primaryNotesList.value.length
})
const loadMoreNotes = (ev?: any) => {
  notesLimit.value += 24
  if (ev && ev.target) ev.target.complete()
}
watch([searchQuery, activeFilter], () => {
  notesLimit.value = 24
})

function getCssFont(fontId?: string) {
  const item = FONT_FAMILIES.find(f => f.id === fontId)
  return item ? item.cssFont : FONT_FAMILIES[0].cssFont
}

function getCssSize(sizeId?: string) {
  const item = FONT_SIZES.find(s => s.id === sizeId)
  return item ? item.cssSize : '1rem'
}

function truncateText(txt: string, max: number) {
  if (!txt) return ''
  return txt.length > max ? txt.substring(0, max) + '...' : txt
}

function formatTimeAgo(isoStr: string) {
  if (!isoStr) return ''
  const date = new Date(isoStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Baru saja'
  if (diffMins < 60) return `${diffMins}m lalu`
  if (diffHours < 24) return `${diffHours}j lalu`
  if (diffDays === 1) return 'Kemarin'
  if (diffDays < 7) return `${diffDays}h lalu`
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

async function loadData() {
  notes.value = await NoteRepository.getAll()
  availableLabels.value = await NoteRepository.getLabels()
}

// ── Form Modal state ──────────────────────────────────────────────────────
const formModalOpen = ref(false)
const editingNoteId = ref<number | null>(null)
const newNoteType = ref<'text' | 'checklist'>('text')

function openCreateModal(type: 'text' | 'checklist' = 'text') {
  editingNoteId.value = null
  newNoteType.value = type
  formModalOpen.value = true
}

function openEditModal(id: number) {
  editingNoteId.value = id
  newNoteType.value = 'text'
  formModalOpen.value = true
}

async function onFormSaved() {
  await loadData()
}

async function onFormDeleted() {
  await loadData()
}

async function togglePin(note: NoteItem) {
  await NoteRepository.togglePin(note.id!, note.isPinned)
  await loadData()
  showAppToast(note.isPinned ? 'Lepas sematan' : 'Disematkan di atas 📌', 'success')
}

async function toggleArchive(note: NoteItem) {
  await NoteRepository.toggleArchive(note.id!, note.isArchived)
  await loadData()
  showAppToast(note.isArchived ? 'Diuraikan dari Arsip' : 'Catatan diarsipkan 📦', 'success')
}

async function deleteNote(note: NoteItem) {
  if (note.isTrashed) {
    const ok = await showConfirm({
      title: 'Hapus Permanen',
      message: `Catatan "${note.title || 'Tanpa Judul'}" akan dihapus secara permanen dan tidak dapat dipulihkan.`,
      confirmText: 'Hapus Permanen',
      variant: 'danger'
    })
    if (!ok) return
  }
  await NoteRepository.delete(note.id!)
  await loadData()
  showAppToast(
    note.isTrashed ? 'Catatan dihapus permanen' : 'Dipindahkan ke sampah 🗑️',
    'warning'
  )
}

async function restoreNote(note: NoteItem) {
  await NoteRepository.restore(note.id!)
  await loadData()
  showAppToast('Catatan dipulihkan', 'success')
}

async function toggleChecklistItem(note: NoteItem, item: ChecklistItem) {
  item.completed = !item.completed
  const plainChecklist = JSON.parse(JSON.stringify(note.checklist))
  await NoteRepository.update(note.id!, { checklist: plainChecklist })
}

async function copyNoteText(note: NoteItem) {
  let textToCopy = note.title ? `${note.title}\n\n` : ''
  if (note.type === 'checklist') {
    textToCopy += note.checklist?.map(i => `${i.completed ? '☑' : '☐'} ${i.text}`).join('\n') || ''
  } else {
    textToCopy += note.content
  }

  try {
    await navigator.clipboard.writeText(textToCopy)
    showAppToast('Teks catatan disalin ke clipboard 📋', 'success')
  } catch {
    showAppToast('Gagal menyalin ke clipboard.', 'warning')
  }
}

function openManageLabelsModal() {
  manageLabelsVisible.value = true
}

async function addManageLabel() {
  if (!newManageLabelName.value.trim()) return
  await NoteRepository.addLabel(newManageLabelName.value.trim())
  newManageLabelName.value = ''
  availableLabels.value = await NoteRepository.getLabels()
  showAppToast('Label berhasil ditambahkan', 'success')
}

async function deleteManageLabel(id: number) {
  await NoteRepository.deleteLabel(id)
  availableLabels.value = await NoteRepository.getLabels()
  showAppToast('Label dihapus', 'warning')
}

onMounted(loadData)
</script>

<style scoped>
.keep-logo-icon {
  width: 44px;
  height: 44px;
  border-radius: 14px;
  background: linear-gradient(135deg, #f59e0b, #d97706);
  color: white;
  display: grid;
  place-items: center;
  font-size: 1.5rem;
  box-shadow: 0 4px 12px rgba(245, 158, 11, 0.35);
}

.quick-keep-container {
  max-width: 600px;
  margin-left: auto !important;
  margin-right: auto !important;
}

.quick-keep-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 18px;
  border-radius: 24px;
  background: #ffffff;
  border: 1px solid rgba(15, 23, 42, 0.1);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.05);
  cursor: pointer;
  transition: transform 0.15s, box-shadow 0.15s;
}

.quick-keep-box:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
}

.quick-placeholder {
  display: flex;
  align-items: center;
  font-size: 0.95rem;
  color: #64748b;
  font-weight: 500;
}

.quick-actions {
  display: flex;
  gap: 8px;
}

.quick-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: #f1f5f9;
  color: #475569;
  display: grid;
  place-items: center;
  font-size: 1.1rem;
  cursor: pointer;
  transition: background 0.15s;
}

.quick-btn:hover {
  background: #e2e8f0;
  color: #1e293b;
}

.section-label {
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  color: #64748b;
}

.notes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 16px;
}

.notes-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.notes-list .note-card {
  width: 100%;
  max-width: 100%;
  padding: 14px 18px;
}

@media (min-width: 640px) {
  .notes-list .note-card {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .notes-list .note-card-body {
    flex: 1;
    min-width: 0;
  }

  .notes-list .note-card-footer {
    margin-top: 0;
    padding-top: 0;
    border-top: none;
    flex-direction: column;
    align-items: flex-end;
    gap: 8px;
  }
}

.note-card {
  position: relative;
  border-radius: 18px;
  padding: 16px;
  border: 1.5px solid #e2e8f0;
  background-color: #ffffff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
}

.note-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
}

.btn-pin-corner {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.6);
  color: #94a3b8;
  display: grid;
  place-items: center;
  font-size: 1rem;
  cursor: pointer;
  opacity: 0.7;
  transition: all 0.15s;
}

.note-card:hover .btn-pin-corner,
.btn-pin-corner.active {
  opacity: 1;
}

.btn-pin-corner.active {
  color: #eab308;
  background: #fef9c3;
}

.note-title {
  margin: 0 24px 8px 0;
  font-weight: 700;
  line-height: 1.3;
  color: #0f172a;
}

.note-preview-text {
  margin: 0;
  color: #334155;
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.5;
}

.checklist-preview-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.88rem;
  margin-bottom: 4px;
  color: #334155;
}

.completed-item {
  text-decoration: line-through;
  color: #94a3b8;
}

.checklist-more-count {
  font-size: 0.75rem;
  color: #64748b;
  font-weight: 600;
  margin-top: 4px;
}

.note-labels-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.note-label-chip {
  padding: 2px 8px;
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.06);
  color: #475569;
  font-size: 0.72rem;
  font-weight: 600;
}

.note-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 14px;
  padding-top: 8px;
  border-top: 1px dashed rgba(0,0,0,0.08);
}

.note-time {
  font-size: 0.72rem;
  color: #94a3b8;
}

.note-actions {
  display: flex;
  gap: 4px;
  opacity: 0.7;
  transition: opacity 0.15s;
}

.note-card:hover .note-actions {
  opacity: 1;
}

.card-act-btn {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: none;
  background: transparent;
  color: #64748b;
  display: grid;
  place-items: center;
  font-size: 0.95rem;
  cursor: pointer;
}

.card-act-btn:hover {
  background: rgba(0,0,0,0.08);
  color: #0f172a;
}

.card-act-btn.danger:hover {
  color: #ef4444;
  background: #fee2e2;
}

.card-act-btn.success:hover {
  color: #10b981;
  background: #d1fae5;
}

.color-default  { background-color: #ffffff !important; border-color: #cbd5e1 !important; }
.color-coral    { background-color: #faebd7 !important; border-color: #f3d5b5 !important; }
.color-rose     { background-color: #ffe4e6 !important; border-color: #fecdd3 !important; }
.color-peach    { background-color: #ffe4c4 !important; border-color: #f7c59f !important; }
.color-amber    { background-color: #fef3c7 !important; border-color: #fde68a !important; }
.color-yellow   { background-color: #fef08a !important; border-color: #fde047 !important; }
.color-lime     { background-color: #ecfccb !important; border-color: #d9f99d !important; }
.color-emerald  { background-color: #dcfce7 !important; border-color: #bbf7d0 !important; }
.color-mint     { background-color: #d1fae5 !important; border-color: #a7f3d0 !important; }
.color-teal     { background-color: #ccfbf1 !important; border-color: #99f6e4 !important; }
.color-cyan     { background-color: #cffafe !important; border-color: #a5f3fc !important; }
.color-sky      { background-color: #e0f2fe !important; border-color: #bae6fd !important; }
.color-indigo   { background-color: #e0e7ff !important; border-color: #c7d2fe !important; }
.color-lavender { background-color: #ede9fe !important; border-color: #ddd6fe !important; }
.color-purple   { background-color: #f3e8ff !important; border-color: #e9d5ff !important; }
.color-pink     { background-color: #fce7f3 !important; border-color: #fbcfe8 !important; }
.color-sand     { background-color: #f5f5f4 !important; border-color: #e7e5e4 !important; }
.color-gray     { background-color: #f1f5f9 !important; border-color: #e2e8f0 !important; }

[data-theme="dark"] .color-default  { background-color: #1e293b !important; border-color: #334155 !important; color: #f8fafc; }
[data-theme="dark"] .color-coral    { background-color: #451a1a !important; border-color: #782a2a !important; color: #fecdd3; }
[data-theme="dark"] .color-rose     { background-color: #4c1d24 !important; border-color: #881337 !important; color: #ffe4e6; }
[data-theme="dark"] .color-peach    { background-color: #432818 !important; border-color: #7c4424 !important; color: #ffedd5; }
[data-theme="dark"] .color-amber    { background-color: #452c0c !important; border-color: #78350f !important; color: #fef3c7; }
[data-theme="dark"] .color-yellow   { background-color: #423b0c !important; border-color: #716415 !important; color: #fef9c3; }
[data-theme="dark"] .color-lime     { background-color: #283b12 !important; border-color: #3f6212 !important; color: #ecfccb; }
[data-theme="dark"] .color-emerald  { background-color: #143d2b !important; border-color: #166534 !important; color: #dcfce7; }
[data-theme="dark"] .color-mint     { background-color: #0c3b2e !important; border-color: #156952 !important; color: #d1fae5; }
[data-theme="dark"] .color-teal     { background-color: #0f3938 !important; border-color: #1a605f !important; color: #ccfbf1; }
[data-theme="dark"] .color-cyan     { background-color: #0f3742 !important; border-color: #155e75 !important; color: #cffafe; }
[data-theme="dark"] .color-sky      { background-color: #0c2d48 !important; border-color: #174e7c !important; color: #e0f2fe; }
[data-theme="dark"] .color-indigo   { background-color: #232954 !important; border-color: #3730a3 !important; color: #e0e7ff; }
[data-theme="dark"] .color-lavender { background-color: #2e2252 !important; border-color: #5b21b6 !important; color: #ede9fe; }
[data-theme="dark"] .color-purple   { background-color: #3b1c54 !important; border-color: #64318e !important; color: #f3e8ff; }
[data-theme="dark"] .color-pink     { background-color: #4d1933 !important; border-color: #842e5a !important; color: #fce7f3; }
[data-theme="dark"] .color-sand     { background-color: #292524 !important; border-color: #44403c !important; color: #f5f5f4; }
[data-theme="dark"] .color-gray     { background-color: #1f2937 !important; border-color: #374151 !important; color: #f3f4f6; }
</style>
