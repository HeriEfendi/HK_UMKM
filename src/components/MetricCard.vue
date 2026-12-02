<template>
  <div
    class="mobile-card m-0 h-100 p-3 d-flex flex-column justify-content-between"
    :class="[borderAccentClass, cardClass]"
  >
    <div>
      <div class="d-flex justify-content-between align-items-center mb-1 gap-2">
        <small class="text-muted d-block text-xs text-truncate fw-semibold">{{ title }}</small>
        <ion-icon v-if="icon" :icon="icon" :class="textColorClass" class="fs-6 opacity-75 flex-shrink-0" />
      </div>

      <slot>
        <div class="fs-6 fw-black mt-1 text-truncate" :class="textColorClass">
          {{ value }}
        </div>
      </slot>
    </div>

    <div v-if="subtitle || $slots.footer" class="mt-2 pt-1 border-top border-light-subtle">
      <slot name="footer">
        <small v-if="subtitle" class="text-muted d-block text-xs text-truncate">{{ subtitle }}</small>
      </slot>
    </div>
  </div>
</template>

<script>
import { IonIcon } from '@ionic/vue'

export default {
  name: 'MetricCard',
  components: { IonIcon },
  props: {
    title: {
      type: String,
      required: true
    },
    value: {
      type: [String, Number],
      default: ''
    },
    subtitle: {
      type: String,
      default: ''
    },
    icon: {
      type: String,
      default: ''
    },
    color: {
      type: String,
      default: 'primary'
    },
    borderColor: {
      type: String,
      default: ''
    },
    cardClass: {
      type: String,
      default: ''
    }
  },
  computed: {
    textColorClass() {
      if (['indigo', 'teal', 'amber', 'emerald', 'rose'].includes(this.color)) {
        return `text-${this.color}`
      }
      return `text-${this.color}`
    },
    borderAccentClass() {
      if (!this.borderColor) return ''
      return `border-start border-4 border-${this.borderColor}`
    }
  }
}
</script>
