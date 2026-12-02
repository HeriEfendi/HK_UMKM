<template>
  <ion-toast
    :is-open="isOpen"
    :message="message"
    :class="toastClass"
    :style="{
      '--background': bgColor,
      '--color': '#fff',
      '--border-radius': '16px',
      '--box-shadow': '0 4px 12px rgba(0,0,0,0.15)',
      '--min-height': '60px'
    }"
    position="top"
    duration="3500"
    @didDismiss="$emit('dismiss')"
  >
    <div class="d-flex align-items-center gap-2 p-2">
      <ion-icon :icon="toastIcon" class="fs-4 flex-shrink-0" />
      <span>{{ message }}</span>
    </div>
  </ion-toast>
</template>

<script>
import { IonToast, IonIcon } from '@ionic/vue'
import {
  checkmarkCircleOutline,
  closeCircleOutline,
  warningOutline,
  informationCircleOutline
} from 'ionicons/icons'

export default {
  name: 'AppToast',
  components: { IonToast, IonIcon },
  props: {
    isOpen: {
      type: Boolean,
      required: true
    },
    message: {
      type: String,
      default: ''
    },
    color: {
      type: String,
      default: 'success'
    }
  },
  emits: ['dismiss'],
  computed: {
    bgColor() {
      if (this.color === 'success') return '#10b981'
      if (this.color === 'warning') return '#f59e0b'
      if (this.color === 'info') return '#3b82f6'
      return '#ef4444'
    },
    toastClass() {
      if (this.color === 'success') return 'toast-success'
      if (this.color === 'warning') return 'toast-warning'
      if (this.color === 'info') return 'toast-info'
      return 'toast-error'
    },
    toastIcon() {
      if (this.color === 'success') return checkmarkCircleOutline
      if (this.color === 'warning') return warningOutline
      if (this.color === 'info') return informationCircleOutline
      return closeCircleOutline
    }
  }
}
</script>
