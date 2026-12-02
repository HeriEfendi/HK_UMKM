<template>
  <div :class="[card ? 'app-toggle-card p-3' : '', noMargin ? 'mb-0' : 'mb-3']">
    <div class="d-flex justify-content-between align-items-center gap-3">
      <div v-if="label || subtitle || $slots.label">
        <slot name="label">
          <span class="app-field-label d-block mb-0">{{ label }}</span>
          <small v-if="subtitle" class="text-muted text-xs d-block">{{ subtitle }}</small>
        </slot>
      </div>
      <ion-toggle
        :checked="Boolean(modelValue)"
        :disabled="disabled"
        @ionChange="onToggle"
      />
    </div>

    <div v-if="$slots.default" class="mt-2 pt-2 border-top">
      <slot />
    </div>
  </div>
</template>

<script>
import { IonToggle } from '@ionic/vue'

export default {
  name: 'AppToggle',
  components: { IonToggle },
  props: {
    modelValue: {
      type: Boolean,
      default: false
    },
    label: {
      type: String,
      default: ''
    },
    subtitle: {
      type: String,
      default: ''
    },
    disabled: {
      type: Boolean,
      default: false
    },
    card: {
      type: Boolean,
      default: false
    },
    noMargin: {
      type: Boolean,
      default: false
    }
  },
  emits: ['update:modelValue', 'change'],
  methods: {
    onToggle(event) {
      const checked = Boolean(event.detail?.checked)
      this.$emit('update:modelValue', checked)
      this.$emit('change', checked)
    }
  }
}
</script>
