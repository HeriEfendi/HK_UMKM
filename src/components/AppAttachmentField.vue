<template>
  <div class="app-input-group" :class="[noMargin ? 'mb-0' : 'mb-3']">
    <label v-if="label || badgeText" class="form-label app-field-label d-flex justify-content-between align-items-center mb-1">
      <span>{{ label }}</span>
      <span v-if="badgeText" class="badge bg-success text-white text-xs">
        {{ badgeText }}
      </span>
    </label>

    <!-- Square Product Photo Mode -->
    <div v-if="mode === 'square'">
      <div class="square-preview-box mb-3">
        <img v-if="previewUrl" :src="previewUrl" :alt="label || 'Foto'" class="w-100 h-100 object-fit-cover" />
        <div v-else class="d-flex flex-column align-items-center gap-1 text-muted opacity-75">
          <ion-icon :icon="imageOutline" class="fs-1" />
          <span class="text-xs">Belum ada foto</span>
        </div>
        <div v-if="loading" class="square-loading-overlay">
          <ion-spinner name="crescent" />
        </div>
      </div>

      <div class="d-flex gap-2">
        <AppButton variant="outline-primary" class="flex-fill py-2" :icon="cameraOutline" :disabled="loading" @click="$emit('camera')">
          Kamera
        </AppButton>
        <AppButton variant="outline-secondary" class="flex-fill py-2" :icon="imagesOutline" :disabled="loading" @click="$emit('gallery')">
          Galeri
        </AppButton>
      </div>
    </div>

    <!-- Receipt / Document Attachment Mode -->
    <div v-else>
      <div v-if="!previewUrl && !loading">
        <div class="d-flex gap-2">
          <AppButton variant="outline-primary" class="flex-fill py-2" :icon="cameraOutline" @click="$emit('camera')">
            Jepret Kamera
          </AppButton>
          <AppButton variant="outline-secondary" class="flex-fill py-2" :icon="imageOutline" @click="$emit('gallery')">
            Pilih Galeri
          </AppButton>
        </div>

        <input
          ref="fileInputRef"
          type="file"
          :accept="accept"
          class="d-none"
          @change="onFileChange"
        />
      </div>

      <div v-else-if="loading" class="text-center p-3 border rounded-3 bg-light">
        <ion-spinner name="crescent" color="primary" />
        <p class="text-xs text-muted mb-0 mt-2">{{ loadingText }}</p>
      </div>

      <div v-else class="border rounded-3 p-2 bg-light">
        <div class="d-flex align-items-center gap-3">
          <img
            :src="previewUrl"
            :alt="fileName || 'Preview'"
            class="rounded border shadow-sm cursor-pointer app-attachment-preview-thumb flex-shrink-0"
            @click="$emit('zoom')"
          />
          <div class="flex-grow-1 min-w-0">
            <div class="fw-bold text-dark text-truncate text-xs">
              {{ fileName || 'Lampiran.webp' }}
            </div>
            <div class="text-muted text-xs" v-if="fileSizeText || dimensions">
              <span v-if="fileSizeText">Ukuran: <strong class="text-success">{{ fileSizeText }}</strong></span>
              <span v-if="dimensions"> • {{ dimensions }}</span>
            </div>
            <div class="mt-2 d-flex gap-2">
              <AppButton v-if="showZoom" variant="outline-primary" size="xs" :icon="eyeOutline" @click="$emit('zoom')">
                Lihat Penuh
              </AppButton>
              <AppButton v-if="showRemove" variant="outline-danger" size="xs" :icon="trashOutline" @click="$emit('remove')">
                Hapus
              </AppButton>
            </div>
          </div>
        </div>
      </div>
    </div>

    <small v-if="hint" class="text-muted d-block mt-2 app-field-hint">
      {{ hint }}
    </small>
  </div>
</template>

<script>
import { IonIcon, IonSpinner } from '@ionic/vue'
import { cameraOutline, imageOutline, imagesOutline, eyeOutline, trashOutline } from 'ionicons/icons'
import AppButton from './AppButton.vue'

export default {
  name: 'AppAttachmentField',
  components: { IonIcon, IonSpinner, AppButton },
  props: {
    label: {
      type: String,
      default: ''
    },
    hint: {
      type: String,
      default: ''
    },
    previewUrl: {
      type: String,
      default: ''
    },
    fileName: {
      type: String,
      default: ''
    },
    fileSize: {
      type: Number,
      default: 0
    },
    dimensions: {
      type: String,
      default: ''
    },
    formatLabel: {
      type: String,
      default: ''
    },
    loading: {
      type: Boolean,
      default: false
    },
    loadingText: {
      type: String,
      default: 'Mengompres & mengoptimalkan gambar ke WebP...'
    },
    mode: {
      type: String,
      default: 'receipt',
      validator: (v) => ['receipt', 'square'].includes(v)
    },
    accept: {
      type: String,
      default: 'image/*'
    },
    showZoom: {
      type: Boolean,
      default: true
    },
    showRemove: {
      type: Boolean,
      default: true
    },
    noMargin: {
      type: Boolean,
      default: false
    }
  },
  emits: ['camera', 'gallery', 'file-selected', 'zoom', 'remove'],
  data() {
    return {
      cameraOutline,
      imageOutline,
      imagesOutline,
      eyeOutline,
      trashOutline
    }
  },
  computed: {
    fileSizeText() {
      const bytes = this.fileSize
      if (!bytes || bytes <= 0) return ''
      if (bytes < 1024) return `${bytes} B`
      const kb = bytes / 1024
      if (kb < 1024) return `${kb.toFixed(1)} KB`
      return `${(kb / 1024).toFixed(2)} MB`
    },
    badgeText() {
      if (!this.previewUrl && !this.fileSize) return ''
      if (this.formatLabel && this.fileSizeText) return `${this.formatLabel} • ${this.fileSizeText}`
      return this.formatLabel || this.fileSizeText
    }
  },
  methods: {
    openFilePicker() {
      this.$refs.fileInputRef?.click()
    },
    onFileChange(event) {
      const file = event.target.files?.[0]
      if (file) {
        this.$emit('file-selected', file)
      }
      event.target.value = ''
    }
  }
}
</script>

<style scoped>
.square-preview-box {
  position: relative;
  width: 160px;
  height: 160px;
  border-radius: 14px;
  border: 2px dashed #bfdbfe;
  background: #f8fbff;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.square-loading-overlay {
  position: absolute;
  inset: 0;
  background: rgba(255, 255, 255, 0.82);
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
