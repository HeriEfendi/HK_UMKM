<template>
  <div class="app-input-group" :class="[noMargin ? 'mb-0' : 'mb-3', { 'has-error': !!error }]">
    <label v-if="label" class="form-label app-field-label mb-2 d-block">
      {{ label }}
      <span v-if="required" class="text-danger ms-1" aria-hidden="true">*</span>
    </label>

    <div
      role="radiogroup"
      :aria-label="label || undefined"
      :class="containerClass"
      :style="gridStyle"
    >
      <button
        v-for="(opt, idx) in normalizedOptions"
        :key="idx"
        type="button"
        role="radio"
        :aria-checked="modelValue === opt.value ? 'true' : 'false'"
        :disabled="disabled || opt.disabled"
        class="app-option-btn"
        :class="[
          layout === 'row' ? 'flex-fill' : 'w-100',
          layout === 'stack' ? 'justify-content-start text-start' : '',
          layout === 'grid' ? 'flex-column py-2' : '',
          size === 'sm' ? 'size-sm' : '',
          opt.activeVariant ? `variant-${opt.activeVariant}` : '',
          { active: modelValue === opt.value }
        ]"
        @click="select(opt)"
      >
        <span v-if="opt.emoji" class="flex-shrink-0">{{ opt.emoji }}</span>
        <ion-icon v-else-if="opt.icon" :icon="opt.icon" class="flex-shrink-0" />
        <span :class="{ 'text-xs': layout === 'grid' }">{{ opt.label }}</span>
      </button>
    </div>

    <div v-if="error" class="text-danger mt-1 app-field-error">{{ error }}</div>
    <div v-else-if="hint" class="text-muted mt-1 app-field-hint">{{ hint }}</div>
  </div>
</template>

<script>
import { IonIcon } from '@ionic/vue'

export default {
  name: 'AppOptionGroup',
  components: { IonIcon },
  props: {
    modelValue: {
      type: [String, Number, Boolean],
      default: ''
    },
    label: {
      type: String,
      default: ''
    },
    required: {
      type: Boolean,
      default: false
    },
    hint: {
      type: String,
      default: ''
    },
    error: {
      type: String,
      default: ''
    },
    options: {
      type: Array,
      default: () => []
    },
    layout: {
      type: String,
      default: 'row',
      validator: (v) => ['row', 'grid', 'stack'].includes(v)
    },
    columns: {
      type: Number,
      default: 0
    },
    size: {
      type: String,
      default: 'md',
      validator: (v) => ['sm', 'md'].includes(v)
    },
    disabled: {
      type: Boolean,
      default: false
    },
    noMargin: {
      type: Boolean,
      default: false
    }
  },
  emits: ['update:modelValue', 'change'],
  computed: {
    normalizedOptions() {
      return (this.options || []).map((opt) => {
        if (opt !== null && typeof opt === 'object') {
          return {
            label: opt.label ?? String(opt.value),
            value: opt.value,
            icon: opt.icon || '',
            emoji: opt.emoji || '',
            activeVariant: opt.activeVariant || '',
            disabled: Boolean(opt.disabled)
          }
        }
        return { label: String(opt), value: opt, icon: '', emoji: '', activeVariant: '', disabled: false }
      })
    },
    containerClass() {
      if (this.layout === 'stack') return 'd-flex flex-column gap-2'
      if (this.layout === 'grid') return 'd-grid gap-2'
      return 'd-flex gap-2'
    },
    gridStyle() {
      if (this.layout !== 'grid') return undefined
      const cols = this.columns || Math.min(this.normalizedOptions.length || 2, 5)
      return { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }
    }
  },
  methods: {
    select(opt) {
      if (this.disabled || opt.disabled) return
      this.$emit('update:modelValue', opt.value)
      this.$emit('change', opt.value)
    }
  }
}
</script>
