<template>
  <ion-footer>
    <div class="app-modal-footer-bar" :style="footerStyle">
      <slot>
        <div v-if="layout === 'single'">
          <AppButton
            :variant="submitVariant"
            size="lg"
            block
            :loading="loading"
            :disabled="disabled"
            @click="$emit('submit')"
          >
            {{ submitText }}
          </AppButton>
        </div>

        <div v-else-if="layout === 'stack'" class="d-flex flex-column gap-2">
          <AppButton
            :variant="submitVariant"
            block
            :loading="loading"
            :disabled="disabled"
            @click="$emit('submit')"
          >
            {{ submitText }}
          </AppButton>
          <AppButton v-if="showCancel" variant="light" block @click="$emit('cancel')">
            {{ cancelText }}
          </AppButton>
        </div>

        <div v-else class="d-flex align-items-center gap-2">
          <AppButton
            v-if="showCancel"
            variant="light"
            :class="showDelete ? '' : 'flex-fill'"
            @click="$emit('cancel')"
          >
            {{ cancelText }}
          </AppButton>
          <AppButton
            v-if="showDelete"
            variant="danger"
            @click="$emit('delete')"
          >
            {{ deleteText }}
          </AppButton>
          <AppButton
            :variant="submitVariant"
            class="flex-fill"
            :loading="loading"
            :disabled="disabled"
            @click="$emit('submit')"
          >
            {{ submitText }}
          </AppButton>
        </div>
      </slot>
    </div>
  </ion-footer>
</template>

<script>
import { IonFooter } from '@ionic/vue'
import AppButton from './AppButton.vue'

export default {
  name: 'AppModalFooter',
  components: { IonFooter, AppButton },
  props: {
    submitText: {
      type: String,
      default: 'Simpan'
    },
    cancelText: {
      type: String,
      default: 'Batal'
    },
    deleteText: {
      type: String,
      default: 'Hapus'
    },
    showCancel: {
      type: Boolean,
      default: true
    },
    showDelete: {
      type: Boolean,
      default: false
    },
    submitVariant: {
      type: String,
      default: 'primary'
    },
    loading: {
      type: Boolean,
      default: false
    },
    disabled: {
      type: Boolean,
      default: false
    },
    layout: {
      type: String,
      default: 'split',
      validator: (v) => ['split', 'stack', 'single'].includes(v)
    },
    footerStyle: {
      type: [String, Object],
      default: undefined
    }
  },
  emits: ['submit', 'cancel', 'delete']
}
</script>
