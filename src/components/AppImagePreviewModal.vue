<template>
  <ion-modal :is-open="isOpen" @didDismiss="$emit('close')">
    <AppModalHeader :title="title" @close="$emit('close')" />
    <ion-content class="ion-padding text-center">
      <div class="d-flex flex-column align-items-center justify-content-center h-100">
        <div v-if="headerTitle || amountText || headerSubtitle" class="mb-3 text-start w-100 p-2 bg-light rounded border">
          <div class="d-flex justify-content-between align-items-center gap-2">
            <span v-if="headerTitle" class="fw-bold text-dark fs-6">{{ headerTitle }}</span>
            <span v-if="amountText" class="fw-bold" :class="amountClass">{{ amountText }}</span>
          </div>
          <div v-if="headerSubtitle" class="text-muted text-xs mt-1">{{ headerSubtitle }}</div>
        </div>

        <img
          v-if="imageUrl"
          :src="imageUrl"
          :alt="alt"
          class="app-image-zoom-preview"
        />

        <div v-if="metaText" class="mt-2 text-muted text-xs">
          {{ metaText }}
        </div>
      </div>
    </ion-content>
  </ion-modal>
</template>

<script>
import { IonModal, IonContent } from '@ionic/vue'
import AppModalHeader from './AppModalHeader.vue'

export default {
  name: 'AppImagePreviewModal',
  components: { IonModal, IonContent, AppModalHeader },
  props: {
    isOpen: {
      type: Boolean,
      required: true
    },
    title: {
      type: String,
      default: 'Lampiran Nota'
    },
    imageUrl: {
      type: String,
      default: ''
    },
    alt: {
      type: String,
      default: 'Lampiran'
    },
    headerTitle: {
      type: String,
      default: ''
    },
    headerSubtitle: {
      type: String,
      default: ''
    },
    amountText: {
      type: String,
      default: ''
    },
    amountClass: {
      type: String,
      default: 'text-primary'
    },
    metaText: {
      type: String,
      default: ''
    }
  },
  emits: ['close']
}
</script>
