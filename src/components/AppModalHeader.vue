<template>
  <ion-header>
    <ion-toolbar class="px-2" :class="toolbarClass" :style="toolbarStyle">
      <ion-buttons v-if="$slots.start" slot="start">
        <slot name="start" />
      </ion-buttons>

      <ion-title class="fw-bold fs-6">{{ title }}</ion-title>

      <ion-buttons slot="end">
        <slot name="end" />
        <ion-button v-if="showClose" aria-label="Tutup" @click="$emit('close')">
          <ion-icon :icon="closeOutline" />
        </ion-button>
      </ion-buttons>
    </ion-toolbar>
  </ion-header>
</template>

<script>
import { IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon } from '@ionic/vue'
import { closeOutline } from 'ionicons/icons'

export default {
  name: 'AppModalHeader',
  components: { IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon },
  props: {
    title: {
      type: String,
      required: true
    },
    toolbarClass: {
      type: String,
      default: ''
    },
    toolbarStyle: {
      type: [String, Object],
      default: undefined
    },
    showClose: {
      type: Boolean,
      default: true
    }
  },
  emits: ['close'],
  data() {
    return { closeOutline }
  }
}
</script>
