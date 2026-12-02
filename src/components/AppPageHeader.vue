<template>
  <ion-header class="app-header">
    <ion-toolbar class="app-toolbar">
      <div class="app-hero gap-2">
        <div class="d-flex align-items-center justify-content-between gap-2">
          <ion-title class="app-hero-title p-0">{{ title }}</ion-title>
          <div v-if="$slots.actions" class="d-flex align-items-center gap-2 flex-shrink-0">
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
import { IonHeader, IonToolbar, IonTitle } from '@ionic/vue'

export default {
  name: 'AppPageHeader',
  components: { IonHeader, IonToolbar, IonTitle },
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
