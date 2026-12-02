<template>
  <div class="empty-state text-center py-5 px-3" :class="[card ? 'mobile-card container-padded mx-2 my-2' : '']">
    <div v-if="icon" class="empty-icon-wrap mb-3 text-muted opacity-50">
      <ion-icon :icon="icon" class="display-4" />
    </div>

    <h6 v-if="title" class="fw-bold text-dark mb-1">{{ title }}</h6>
    <p class="text-muted text-xs mb-0 mx-auto empty-msg">
      {{ message }}
    </p>

    <div v-if="$slots.default || actionText" class="mt-3">
      <slot>
        <AppButton
          v-if="actionText"
          :variant="actionVariant"
          size="sm"
          :icon="actionIcon"
          @click="$emit('action')"
        >
          {{ actionText }}
        </AppButton>
      </slot>
    </div>
  </div>
</template>

<script>
import { IonIcon } from '@ionic/vue'
import AppButton from './AppButton.vue'

export default {
  name: 'EmptyState',
  components: { IonIcon, AppButton },
  props: {
    icon: {
      type: String,
      default: ''
    },
    title: {
      type: String,
      default: ''
    },
    message: {
      type: String,
      default: 'Tidak ada data yang ditemukan.'
    },
    card: {
      type: Boolean,
      default: false
    },
    actionText: {
      type: String,
      default: ''
    },
    actionIcon: {
      type: String,
      default: ''
    },
    actionVariant: {
      type: String,
      default: 'primary'
    }
  },
  emits: ['action']
}
</script>

<style scoped>
.empty-msg {
  max-width: 420px;
}
</style>
