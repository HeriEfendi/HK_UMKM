<template>
  <ion-header class="app-header">
    <ion-toolbar class="app-toolbar">
      <div class="app-hero gap-2">
        <div class="d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <h1
            class="app-hero-title m-0 p-0 flex-grow-1 min-w-0"
            :class="{ 'has-actions': Boolean($slots.actions) }"
          >
            {{ title }}
          </h1>
          <div v-if="$slots.actions" class="d-flex align-items-center gap-2 flex-shrink-0 ms-auto">
            <slot name="actions" />
          </div>
        </div>
        <p v-if="subtitle" class="app-hero-subtitle m-0">{{ subtitle }}</p>
      </div>
    </ion-toolbar>

    <slot />
  </ion-header>
</template>

<script>
import { IonHeader, IonToolbar } from '@ionic/vue'

export default {
  name: 'AppPageHeader',
  components: { IonHeader, IonToolbar },
  props: {
    title: {
      type: String,
      required: true
    },
    subtitle: {
      type: String,
      default: ''
    }
  }
}
</script>
