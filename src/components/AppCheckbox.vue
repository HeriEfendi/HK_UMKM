<template>
  <div class="form-check" :class="[inline ? 'form-check-inline' : '', noMargin ? 'mb-0' : 'mb-2']">
    <input
      :id="controlId"
      v-model="proxyValue"
      class="form-check-input cursor-pointer"
      type="checkbox"
      :value="value"
      :disabled="disabled"
    />
    <label
      v-if="label || $slots.default"
      class="form-check-label text-dark fw-semibold cursor-pointer"
      :class="labelClass"
      :for="controlId"
    >
      <slot>{{ label }}</slot>
      <small v-if="hint" class="text-muted fw-normal d-block text-xs">{{ hint }}</small>
    </label>
  </div>
</template>

<script>
let checkboxUid = 0

export default {
  name: 'AppCheckbox',
  props: {
    modelValue: {
      type: [Boolean, Array],
      default: false
    },
    value: {
      type: [String, Number, Boolean, Object],
      default: undefined
    },
    label: {
      type: String,
      default: ''
    },
    hint: {
      type: String,
      default: ''
    },
    disabled: {
      type: Boolean,
      default: false
    },
    inline: {
      type: Boolean,
      default: false
    },
    noMargin: {
      type: Boolean,
      default: false
    },
    labelClass: {
      type: String,
      default: ''
    },
    id: {
      type: String,
      default: ''
    }
  },
  emits: ['update:modelValue', 'change'],
  data() {
    checkboxUid += 1
    return {
      generatedId: `app-checkbox-${checkboxUid}`
    }
  },
  computed: {
    controlId() {
      return this.id || this.generatedId
    },
    proxyValue: {
      get() {
        return this.modelValue
      },
      set(val) {
        this.$emit('update:modelValue', val)
        this.$emit('change', val)
      }
    }
  }
}
</script>
