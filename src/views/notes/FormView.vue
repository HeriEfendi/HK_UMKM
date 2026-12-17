<template>
  <ion-modal :is-open="isOpen" @didDismiss="handleDismiss" :breakpoints="[0, 1]" :initial-breakpoint="1">
    <AppModalHeader
      :title="noteId ? 'Edit Catatan' : 'Catatan Baru'"
      :toolbar-style="noteColorStyle"
      :show-close="false"
    >
      <template #start>
        <button class="btn-icon-head" title="Tutup" @click="handleDismiss">
          <ion-icon :icon="closeOutline" />
        </button>
      </template>

      <template #end>
        <div class="d-flex align-items-center gap-1 me-1">
          <button
            class="btn-icon-head"
            :class="{ active: form.isPinned }"
            :title="form.isPinned ? 'Lepas Sematan' : 'Sematkan'"
            @click="form.isPinned = !form.isPinned"
          >
            <ion-icon :icon="form.isPinned ? pin : pinOutline" />
          </button>

          <button
            class="btn-icon-head"
            :title="form.type === 'text' ? 'Ubah ke Checklist' : 'Ubah ke Teks'"
            @click="toggleType"
          >
            <ion-icon :icon="form.type === 'text' ? checkboxOutline : documentTextOutline" />
          </button>
        </div>
      </template>
    </AppModalHeader>

    <ion-content class="note-editor-content" :style="noteColorStyle">
      <div
        class="form-container p-3 max-w-700 mx-auto"
        :style="{ backgroundColor: noteColorHex, minHeight: '100%' }"
      >
        <!-- Judul Input -->
        <input
          type="text"
          v-model="form.title"
          class="editor-title-input"
          placeholder="Judul catatan..."
          :style="{ fontFamily: getCssFont(form.fontFamily), fontSize: getCssSize(form.fontSize) }"
        />

        <!-- Mode Teks -->
        <div v-if="form.type === 'text'" class="editor-text-body mt-3">
          <div class="format-toolbar mb-2">
            <div class="d-flex align-items-center gap-1 flex-wrap">
              <AppButton variant="light" size="xs" title="Tebal (Bold)" @click="insertTextFormat('**', '**')"><b>B</b></AppButton>
              <AppButton variant="light" size="xs" title="Miring (Italic)" @click="insertTextFormat('*', '*')"><i>I</i></AppButton>
              <AppButton variant="light" size="xs" title="Garis Bawah" @click="insertTextFormat('<u>', '</u>')"><u>U</u></AppButton>
              <AppButton variant="light" size="xs" title="Daftar Bullet" @click="insertTextFormat('• ', '')">• List</AppButton>
            </div>
          </div>

          <textarea
            ref="editorTextarea"
            v-model="form.content"
            class="editor-textarea"
            placeholder="Ketik catatan di sini..."
            rows="10"
            :style="{ fontFamily: getCssFont(form.fontFamily), fontSize: getCssSize(form.fontSize) }"
          ></textarea>
        </div>

        <!-- Mode Checklist -->
        <div v-else class="editor-checklist-body mt-3">
          <div class="checklist-items-list">
            <div
              v-for="(item, idx) in form.checklist"
              :key="item.id || idx"
              class="editor-checklist-row mb-2"
            >
              <button type="button" class="btn-chk-box" @click="item.completed = !item.completed">
                <ion-icon :icon="item.completed ? checkmarkDoneCircle : ellipseOutline" :class="item.completed ? 'text-success' : 'text-muted'" />
              </button>
              <input
                type="text"
                v-model="item.text"
                class="checklist-item-input"
                :class="{ completed: item.completed }"
                placeholder="Item daftar..."
                :style="{ fontFamily: getCssFont(form.fontFamily) }"
                @keydown.enter.prevent="addChecklistItemAfter(idx)"
              />
              <AppButton variant="ghost-danger" size="xs" icon-only :icon="closeOutline" title="Hapus item" @click="removeChecklistItem(idx)" />
            </div>
          </div>

          <AppButton variant="ghost-primary" size="sm" :icon="addOutline" class="mt-2" @click="addChecklistItem">
            Tambah Item Baru
          </AppButton>
        </div>

        <!-- Label Section -->
        <div class="editor-labels-section mt-4">
          <label class="form-label text-xs fw-bold text-muted mb-1 d-block">LABEL CATATAN</label>
          <div class="d-flex flex-wrap gap-1 align-items-center">
            <span v-for="lbl in form.labels" :key="lbl" class="note-label-chip editable">
              {{ lbl }}
              <ion-icon :icon="closeCircleOutline" class="ms-1 cursor-pointer" @click="removeLabel(lbl)" />
            </span>

            <AppDropdown
              v-model="form.labels"
              multiple
              :options="availableLabels.map(l => ({ label: l.name, value: l.name }))"
              button-text="+ Label"
              :icon="pricetagOutline"
              size="xs"
              variant="outline"
              menu-width="250px"
            >
              <template #header>
                <AppInput
                  v-model="newLabelInput"
                  size="sm"
                  placeholder="Buat label baru (Enter)..."
                  no-margin
                  @keydown.enter.prevent="createNewLabel"
                />
              </template>
            </AppDropdown>
          </div>
        </div>

        <!-- Styling Controls -->
        <div class="editor-styling-section mt-4 pt-3 border-top">
          <div class="row g-3">
            <!-- Inline Font Style & Font Size -->
            <div class="col-12">
              <div class="row g-2 align-items-end">
                <div class="col-7 col-sm-8">
                  <AppSelect
                    v-model="form.fontFamily"
                    label="GAYA FONT"
                    size="sm"
                    select-class="dynamic-control font-style-select"
                    no-margin
                    :style="{ fontFamily: getCssFont(form.fontFamily) }"
                  >
                    <option v-for="f in FONT_FAMILIES" :key="f.id" :value="f.id" :style="{ fontFamily: f.cssFont }">
                      {{ f.label }}
                    </option>
                  </AppSelect>
                </div>

                <div class="col-5 col-sm-4">
                  <label class="form-label text-xs fw-bold text-muted mb-1">UKURAN FONT</label>
                  <button
                    type="button"
                    class="btn-size-cycle dynamic-control"
                    @click="cycleFontSize"
                    title="Klik untuk mengubah ukuran font"
                  >
                    <span class="text-truncate">{{ currentFontSizeLabel }}</span>
                    <ion-icon :icon="textOutline" class="ms-1 flex-shrink-0" />
                  </button>
                </div>
              </div>
            </div>

            <!-- Note Colors -->
            <div class="col-12">
              <label class="form-label text-xs fw-bold text-muted mb-1">WARNA CATATAN</label>
              <div class="color-swatches-grid">
                <button
                  v-for="c in NOTE_COLORS"
                  :key="c.name"
                  type="button"
                  class="swatch-btn"
                  :class="{ active: form.color === c.name }"
                  :style="{
                    backgroundColor: isDarkTheme ? c.darkHex : c.hex,
                    borderColor: isDarkTheme ? 'rgba(255,255,255,0.28)' : c.border
                  }"
                  :title="c.label"
                  :aria-label="`Warna ${c.label}`"
                  @click="form.color = c.name"
                >
                  <ion-icon
                    v-if="form.color === c.name"
                    :icon="checkmarkOutline"
                    :style="{ color: isDarkTheme ? '#f8fafc' : '#0f172a' }"
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ion-content>

    <AppModalFooter
      :footer-style="noteColorStyle"
      submit-text="Simpan"
      cancel-text="Batal"
      :loading="submitting"
      :show-delete="Boolean(noteId)"
      @cancel="handleDismiss"
      @delete="handleDelete"
      @submit="handleSave"
    />
  </ion-modal>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import {
  IonModal, IonContent, IonHeader, IonToolbar, IonTitle, IonButtons,
  IonIcon, IonFooter
} from '@ionic/vue'
import {
  closeOutline, pin, pinOutline, checkboxOutline, documentTextOutline,
  checkmarkDoneCircle, ellipseOutline, closeCircleOutline,
  pricetagOutline, checkmarkOutline, addOutline, textOutline
} from 'ionicons/icons'

import {
  NoteRepository, NOTE_COLORS, FONT_FAMILIES, FONT_SIZES,
  type NoteItem, type NoteLabel, type ChecklistItem
} from '@/db/noteRepository'
import { showAppToast } from '@/composables/useAppDialog'
import store, { resolveEffectiveTheme } from '@/store'

const isDarkTheme = computed(() => resolveEffectiveTheme(store.state.theme) === 'dark')

// ── Color helper ─────────────────────────────────────────────────────────────
const noteColorHex = computed(() => {
  const c = NOTE_COLORS.find(x => x.name === form.value.color)
  if (!c) return isDarkTheme.value ? '#1e293b' : '#ffffff'
  return isDarkTheme.value ? c.darkHex : c.hex
})

const noteColorStyle = computed(() => ({
  '--background': noteColorHex.value,
  '--ion-toolbar-background': noteColorHex.value,
  'background-color': noteColorHex.value,
}))

// ── Props & Emits ───────────────────────────────────────────────────────────
const props = defineProps<{
  isOpen: boolean
  noteId?: number | null
  initialType?: 'text' | 'checklist'
  availableLabels: NoteLabel[]
}>()

const emit = defineEmits<{
  (e: 'dismiss'): void
  (e: 'saved'): void
  (e: 'deleted'): void
}>()

// ── State ───────────────────────────────────────────────────────────────────
const newLabelInput = ref('')
const editorTextarea = ref<HTMLTextAreaElement | null>(null)
const submitting = ref(false)

const defaultForm = (): Omit<NoteItem, 'id' | 'createdAt' | 'updatedAt'> => ({
  title: '',
  content: '',
  type: props.initialType || 'text',
  checklist: [{ id: Date.now().toString(), text: '', completed: false }],
  color: 'default',
  fontFamily: 'sans',
  fontSize: 'md',
  isPinned: false,
  isArchived: false,
  isTrashed: false,
  labels: []
})

const form = ref(defaultForm())

// ── Watch: load note data when modal opens ──────────────────────────────────
watch(() => props.isOpen, async (opened) => {
  if (!opened) return
  newLabelInput.value = ''

  if (props.noteId) {
    const existing = await NoteRepository.getById(props.noteId)
    if (existing) {
      form.value = {
        title: existing.title || '',
        content: existing.content || '',
        type: existing.type || 'text',
        checklist: existing.checklist ? JSON.parse(JSON.stringify(existing.checklist)) : [],
        color: existing.color || 'default',
        fontFamily: existing.fontFamily || 'sans',
        fontSize: existing.fontSize || 'md',
        isPinned: existing.isPinned || false,
        isArchived: existing.isArchived || false,
        isTrashed: existing.isTrashed || false,
        labels: [...(existing.labels || [])],
      }
      return
    }
  }

  // New note
  form.value = defaultForm()
  if (props.initialType) form.value.type = props.initialType
}, { immediate: false })

// ── Helpers ─────────────────────────────────────────────────────────────────
function getCssFont(fontId?: string) {
  const item = FONT_FAMILIES.find(f => f.id === fontId)
  return item ? item.cssFont : FONT_FAMILIES[0].cssFont
}

function getCssSize(sizeId?: string) {
  const item = FONT_SIZES.find(s => s.id === sizeId)
  return item ? item.cssSize : '1rem'
}

function cycleFontSize() {
  const currentIndex = FONT_SIZES.findIndex(s => s.id === form.value.fontSize)
  const nextIndex = (currentIndex + 1) % FONT_SIZES.length
  form.value.fontSize = FONT_SIZES[nextIndex].id as 'sm' | 'md' | 'lg' | 'xl'
}

const currentFontSizeLabel = computed(() => {
  const item = FONT_SIZES.find(s => s.id === form.value.fontSize)
  return item ? item.label : 'Normal'
})

function handleDismiss() {
  emit('dismiss')
}

function toggleType() {
  if (form.value.type === 'text') {
    const lines = form.value.content.split('\n').filter(l => l.trim())
    form.value.checklist = lines.length > 0
      ? lines.map((l, i) => ({ id: `${Date.now()}_${i}`, text: l.replace(/^[•\-\*]\s*/, ''), completed: false }))
      : [{ id: Date.now().toString(), text: '', completed: false }]
    form.value.type = 'checklist'
  } else {
    const textLines = form.value.checklist
      ?.filter(item => item.text.trim())
      ?.map(item => `${item.completed ? '[x]' : '[ ]'} ${item.text}`) || []
    form.value.content = textLines.join('\n')
    form.value.type = 'text'
  }
}

function addChecklistItem() {
  if (!form.value.checklist) form.value.checklist = []
  form.value.checklist.push({ id: Date.now().toString(), text: '', completed: false })
}

function addChecklistItemAfter(idx: number) {
  if (!form.value.checklist) form.value.checklist = []
  form.value.checklist.splice(idx + 1, 0, { id: Date.now().toString(), text: '', completed: false })
}

function removeChecklistItem(idx: number) {
  if (form.value.checklist) form.value.checklist.splice(idx, 1)
}

function insertTextFormat(prefix: string, suffix: string) {
  if (!editorTextarea.value) return
  const ta = editorTextarea.value
  const start = ta.selectionStart || 0
  const end = ta.selectionEnd || 0
  const val = form.value.content
  const selected = val.substring(start, end)
  form.value.content = val.substring(0, start) + prefix + selected + suffix + val.substring(end)
}

function removeLabel(lbl: string) {
  const idx = form.value.labels.indexOf(lbl)
  if (idx >= 0) form.value.labels.splice(idx, 1)
}

async function createNewLabel() {
  if (!newLabelInput.value.trim()) return
  const created = await NoteRepository.addLabel(newLabelInput.value.trim())
  if (!form.value.labels.includes(created.name)) form.value.labels.push(created.name)
  newLabelInput.value = ''
  showAppToast(`Label "${created.name}" dibuat`, 'success')
  emit('saved') // refresh label list on parent
}

async function handleSave() {
  if (submitting.value) return
  const isEmpty = !form.value.title.trim()
    && !form.value.content.trim()
    && (!form.value.checklist || form.value.checklist.every(i => !i.text.trim()))

  if (isEmpty) {
    showAppToast('Catatan tidak boleh kosong', 'warning')
    return
  }

  const payload = JSON.parse(JSON.stringify(form.value))
  payload.title = payload.title.trim()
  if (payload.type === 'checklist') {
    payload.checklist = payload.checklist.filter((i: ChecklistItem) => i.text.trim())
  }

  submitting.value = true
  try {
    if (props.noteId) {
      await NoteRepository.update(props.noteId, payload)
    } else {
      await NoteRepository.add(payload)
    }
    showAppToast('Catatan disimpan ✓', 'success')
    emit('saved')
    emit('dismiss')
  } catch (err: any) {
    showAppToast(`Gagal menyimpan: ${err?.message || err}`, 'error')
  } finally {
    submitting.value = false
  }
}

async function handleDelete() {
  if (!props.noteId || submitting.value) return
  submitting.value = true
  try {
    await NoteRepository.delete(props.noteId)
    showAppToast('Catatan dipindahkan ke sampah', 'warning')
    emit('deleted')
    emit('dismiss')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.max-w-700 { max-width: 720px; }

.btn-icon-head {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: rgba(0,0,0,0.06);
  color: inherit;
  display: grid;
  place-items: center;
  font-size: 1.2rem;
  cursor: pointer;
}

.btn-icon-head.active {
  color: #eab308;
  background: #fef9c3;
}

.editor-title-input {
  width: 100%;
  border: none;
  background: transparent;
  outline: none;
  font-weight: 800;
  font-size: 1.25rem;
  padding: 6px 0;
}

.editor-textarea {
  width: 100%;
  min-height: 200px;
  border: none;
  background: transparent;
  outline: none;
  resize: vertical;
  line-height: 1.6;
}

.format-toolbar {
  padding: 4px 8px;
  border-radius: 12px;
  background: rgba(0,0,0,0.05);
}

.fmt-btn {
  padding: 2px 8px;
  border-radius: 6px;
  border: 1px solid rgba(0,0,0,0.1);
  background: #ffffff;
  font-size: 0.78rem;
  cursor: pointer;
}

.editor-checklist-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-chk-box {
  background: none;
  border: none;
  font-size: 1.25rem;
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
}

.checklist-item-input {
  flex: 1;
  border: none;
  border-bottom: 1.5px dashed rgba(0,0,0,0.15);
  background: transparent;
  outline: none;
  padding: 4px 0;
  font-size: 0.95rem;
}

.checklist-item-input.completed {
  text-decoration: line-through;
  opacity: 0.6;
}

.btn-chk-remove {
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 1.1rem;
  cursor: pointer;
  flex-shrink: 0;
}
.btn-chk-remove:hover { color: #ef4444; }

.btn-add-item {
  border: none;
  background: transparent;
  color: #2563eb;
  font-size: 0.85rem;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
}

.btn-size-cycle {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 10px !important;
  cursor: pointer;
  font-weight: 600;
}

select.font-style-select {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  padding-left: 10px !important;
  padding-right: 26px !important;
  line-height: 32px !important;
}

.dynamic-control {
  height: 34px !important;
  min-height: 34px !important;
  border-radius: 10px !important;
  font-size: 0.8rem !important;
  background-color: rgba(255, 255, 255, 0.7) !important;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(0, 0, 0, 0.15) !important;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  color: #0f172a !important;
  transition: all 0.2s ease;
}

.dynamic-control:hover, .dynamic-control:focus {
  background-color: rgba(255, 255, 255, 0.92) !important;
  border-color: rgba(0, 0, 0, 0.3) !important;
}

[data-theme="dark"] .dynamic-control {
  background-color: rgba(15, 23, 42, 0.65) !important;
  border: 1px solid rgba(255, 255, 255, 0.2) !important;
  color: #f8fafc !important;
}
[data-theme="dark"] .dynamic-control:hover, [data-theme="dark"] .dynamic-control:focus {
  background-color: rgba(15, 23, 42, 0.85) !important;
}

.color-swatches-grid {
  display: flex;
  gap: 8px;
  flex-wrap: nowrap;
  overflow-x: auto;
  padding: 6px 2px;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.color-swatches-grid::-webkit-scrollbar {
  display: none;
}

.swatch-btn {
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  border-radius: 50%;
  border: 2px solid;
  cursor: pointer;
  display: grid;
  place-items: center;
  transition: transform 0.15s;
}
.swatch-btn:hover, .swatch-btn.active { transform: scale(1.15); }

.note-label-chip {
  padding: 2px 8px;
  border-radius: 12px;
  background: rgba(0,0,0,0.06);
  color: #475569;
  font-size: 0.72rem;
  font-weight: 600;
}
.note-label-chip.editable {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
}

</style>
