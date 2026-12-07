<template>
  <Teleport to="body">
    <!-- Custom Themed Toast Stack -->
    <div v-if="toastState.items.length" class="app-toast-stack" aria-live="polite">
      <TransitionGroup name="app-toast-pop">
        <div
          v-for="item in toastState.items"
          :key="item.id"
          class="app-toast-card"
          :class="`variant-${item.color || 'success'}`"
          role="status"
          @click="dismissToast(item.id)"
        >
          <ion-icon :icon="getToastIcon(item.color)" class="app-toast-icon flex-shrink-0" />
          <span class="app-toast-message">{{ item.message }}</span>
          <ion-icon :icon="closeOutline" class="app-toast-close flex-shrink-0" />
        </div>
      </TransitionGroup>
    </div>

    <!-- Custom Themed Confirm / Alert Dialog -->
    <Transition name="app-dialog-fade">
      <div
        v-if="dialogState.isOpen"
        class="app-dialog-backdrop"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        @click.self="onCancel"
      >
        <div class="app-dialog-card">
          <div class="app-dialog-body text-center">
            <div class="app-dialog-icon-wrap mx-auto mb-3" :class="`variant-${dialogState.variant}`">
              <ion-icon :icon="dialogIcon" />
            </div>
            <h5 :id="titleId" class="fw-bold text-dark mb-2">{{ dialogState.title }}</h5>
            <p class="text-muted mb-0 app-dialog-message">{{ dialogState.message }}</p>
          </div>

          <div class="app-dialog-actions d-flex gap-2" :class="dialogState.mode === 'confirm' ? 'justify-content-between' : 'justify-content-center'">
            <AppButton
              v-if="dialogState.mode === 'confirm'"
              variant="light"
              class="flex-grow-1"
              @click="onCancel"
            >
              {{ dialogState.cancelText || 'Batal' }}
            </AppButton>
            <AppButton
              :variant="confirmButtonVariant"
              class="flex-grow-1"
              @click="onConfirm"
            >
              {{ dialogState.confirmText || 'OK' }}
            </AppButton>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script>
import { IonIcon } from '@ionic/vue'
import {
  alertCircleOutline,
  checkmarkCircleOutline,
  closeCircleOutline,
  closeOutline,
  helpCircleOutline,
  informationCircleOutline,
  warningOutline
} from 'ionicons/icons'
import { useAppDialog } from '../composables/useAppDialog'

export default {
  name: 'AppDialogHost',
  components: { IonIcon },
  setup() {
    const { dialogState, toastState, closeAppDialog, dismissToast } = useAppDialog()
    return {
      dialogState,
      toastState,
      closeAppDialog,
      dismissToast,
      closeOutline
    }
  },
  data() {
    return {
      titleId: 'app-global-dialog-title'
    }
  },
  computed: {
    dialogIcon() {
      if (this.dialogState.variant === 'danger') return warningOutline
      if (this.dialogState.variant === 'warning') return alertCircleOutline
      if (this.dialogState.variant === 'success') return checkmarkCircleOutline
      if (this.dialogState.mode === 'confirm') return helpCircleOutline
      return informationCircleOutline
    },
    confirmButtonVariant() {
      if (this.dialogState.variant === 'danger') return 'danger'
      if (this.dialogState.variant === 'warning') return 'warning'
      if (this.dialogState.variant === 'success') return 'success'
      return 'primary'
    }
  },
  mounted() {
    window.addEventListener('keydown', this.handleKeydown)
  },
  beforeUnmount() {
    window.removeEventListener('keydown', this.handleKeydown)
  },
  methods: {
    onConfirm() {
      this.closeAppDialog(true)
    },
    onCancel() {
      this.closeAppDialog(false)
    },
    handleKeydown(event) {
      if (!this.dialogState.isOpen) return
      if (event.key === 'Escape') {
        event.preventDefault()
        this.onCancel()
      }
    },
    getToastIcon(color) {
      if (color === 'warning') return warningOutline
      if (color === 'info' || color === 'primary') return informationCircleOutline
      if (color === 'danger' || color === 'error') return closeCircleOutline
      return checkmarkCircleOutline
    }
  }
}
</script>
