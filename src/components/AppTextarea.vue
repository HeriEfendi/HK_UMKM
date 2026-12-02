<template>
  <div class="app-input-group" :class="[noMargin ? 'mb-0' : 'mb-3', { 'has-error': !!error }]">
    <label
      v-if="label || hintRight || (showCount && maxlength)"
      :for="controlId"
      class="form-label app-field-label mb-1 d-flex align-items-center justify-content-between gap-2"
    >
      <span>
        {{ label }}
        <span v-if="required" class="text-danger ms-1" aria-hidden="true">*</span>
      </span>
      <span v-if="showCount && maxlength" class="text-muted fw-normal text-xs">
        {{ String(modelValue || '').length }}/{{ maxlength }}
      </span>
      <span v-else-if="hintRight" class="text-muted fw-normal text-xs">{{ hintRight }}</span>
    </label>

    <textarea
      :id="controlId"
      ref="textareaRef"
      :name="name || undefined"
      :value="modelValue"
      :placeholder="placeholder"
      :rows="rows"
      :disabled="disabled"
      :readonly="readonly"
      :required="required"
      :maxlength="maxlength"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedById"
      class="form-control app-control"
      :class="[sizeClass, textareaClass, { 'is-invalid': !!error }]"
      @input="onInput"
      @change="$emit('change', $event)"
      @focus="$emit('focus', $event)"
      @blur="$emit('blur', $event)"
    ></textarea>

    <div
      v-if="error"
      :id="`${controlId}-error`"
      class="text-danger mt-1 d-flex align-items-center gap-1 app-field-error"
      role="alert"
    >
      <ion-icon :icon="alertCircleOutline" class="flex-shrink-0" />
      <span>{{ error }}</span>
    </div>
    <div v-else-if="hint" :id="`${controlId}-hint`" class="text-muted mt-1 app-field-hint">
      {{ hint }}
    </div>
  </div>
</template>

<script>
import { IonIcon } from '@ionic/vue'
import { alertCircleOutline } from 'ionicons/icons'

let textareaUid = 0

export default {
  name: 'AppTextarea',
  components: { IonIcon },
  props: {
    modelValue: {
      type: String,
      default: ''
    },
    modelModifiers: {
      type: Object,
      default: () => ({})
    },
    label: {
      type: String,
      default: ''
    },
    name: {
      type: String,
      default: ''
    },
    id: {
      type: String,
      default: ''
    },
    placeholder: {
      type: String,
      default: ''
    },
    rows: {
      type: Number,
      default: 3
    },
    required: {
      type: Boolean,
      default: false
    },
    disabled: {
      type: Boolean,
      default: false
    },
    readonly: {
      type: Boolean,
      default: false
    },
    error: {
      type: String,
      default: ''
    },
    hint: {
      type: String,
      default: ''
    },
    hintRight: {
      type: String,
      default: ''
    },
    maxlength: {
      type: [String, Number],
      default: undefined
    },
    showCount: {
      type: Boolean,
      default: false
    },
    size: {
      type: String,
      default: 'md',
      validator: (v) => ['sm', 'md', 'lg'].includes(v)
    },
    textareaClass: {
      type: String,
      default: ''
    },
    noMargin: {
      type: Boolean,
      default: false
    }
  },
  emits: ['update:modelValue', 'change', 'focus', 'blur'],
  data() {
    textareaUid += 1
    return {
      generatedId: `app-textarea-${textareaUid}`,
      alertCircleOutline
    }
  },
  computed: {
    controlId() {
      return this.id || this.generatedId
    },
    sizeClass() {
      if (this.size === 'sm') return 'form-control-sm'
      if (this.size === 'lg') return 'form-control-lg'
      return ''
    },
    describedById() {
      if (this.error) return `${this.controlId}-error`
      if (this.hint) return `${this.controlId}-hint`
      return undefined
    }
  },
  methods: {
    onInput(event) {
      let val = event.target.value
      if (this.modelModifiers && this.modelModifiers.trim) {
        val = val.trim()
      }
      this.$emit('update:modelValue', val)
    },
    focus() {
      this.$refs.textareaRef?.focus()
    }
  }
}
</script>
