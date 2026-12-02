<template>
  <div v-if="hasFieldChrome" class="app-input-group" :class="[noMargin ? 'mb-0' : 'mb-3', { 'has-error': !!error }]">
    <label
      v-if="label || hintRight"
      :for="controlId"
      class="form-label app-field-label mb-1 d-flex align-items-center justify-content-between gap-2"
    >
      <span>
        {{ label }}
        <span v-if="required" class="text-danger ms-1" aria-hidden="true">*</span>
      </span>
      <span v-if="hintRight" class="text-muted fw-normal text-xs">{{ hintRight }}</span>
    </label>

    <div :class="hasAddons ? 'input-group' : ''">
      <span v-if="prefix || $slots.prefix" class="input-group-text app-input-addon">
        <slot name="prefix">{{ prefix }}</slot>
      </span>

      <input
        :id="controlId"
        ref="inputRef"
        type="text"
        inputmode="numeric"
        :class="[
          inputClass,
          sizeClass,
          {
            'is-invalid': !!error,
            'has-prefix': !!(prefix || $slots.prefix),
            'has-suffix': !!(suffix || $slots.suffix)
          }
        ]"
        :placeholder="placeholder"
        :disabled="disabled"
        :required="required"
        :value="displayValue"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="describedById"
        @beforeinput="onBeforeInput"
        @input="onInput"
        @focus="onFocus"
        @blur="$emit('blur', $event)"
      />

      <span v-if="suffix || $slots.suffix" class="input-group-text app-input-addon">
        <slot name="suffix">{{ suffix }}</slot>
      </span>
    </div>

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

  <input
    v-else
    :id="id || undefined"
    ref="inputRef"
    type="text"
    inputmode="numeric"
    :class="[inputClass, sizeClass]"
    :placeholder="placeholder"
    :disabled="disabled"
    :value="displayValue"
    @beforeinput="onBeforeInput"
    @input="onInput"
    @focus="onFocus"
    @blur="$emit('blur', $event)"
  />
</template>

<script>
import { IonIcon } from '@ionic/vue'
import { alertCircleOutline } from 'ionicons/icons'

let numberUid = 0

export default {
  name: 'NumberInput',
  components: { IonIcon },
  props: {
    modelValue: {
      type: Number,
      default: null
    },
    label: {
      type: String,
      default: ''
    },
    id: {
      type: String,
      default: ''
    },
    placeholder: {
      type: String,
      default: '0'
    },
    inputClass: {
      type: String,
      default: 'form-control app-control'
    },
    size: {
      type: String,
      default: 'md',
      validator: (v) => ['sm', 'md', 'lg'].includes(v)
    },
    required: {
      type: Boolean,
      default: false
    },
    disabled: {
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
    prefix: {
      type: String,
      default: ''
    },
    suffix: {
      type: String,
      default: ''
    },
    noMargin: {
      type: Boolean,
      default: false
    }
  },
  emits: ['update:modelValue', 'focus', 'blur'],
  data() {
    numberUid += 1
    return {
      generatedId: `app-number-${numberUid}`,
      alertCircleOutline
    }
  },
  computed: {
    controlId() {
      return this.id || this.generatedId
    },
    hasAddons() {
      return Boolean(this.prefix || this.suffix || this.$slots.prefix || this.$slots.suffix)
    },
    hasFieldChrome() {
      return Boolean(this.label || this.hint || this.hintRight || this.error || this.hasAddons)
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
    },
    displayValue() {
      return this.formatNumber(this.modelValue)
    }
  },
  methods: {
    formatNumber(num) {
      if (num === null || num === undefined || num === '') return ''
      return new Intl.NumberFormat('id-ID').format(Number(num))
    },
    stripFormatting(str) {
      return String(str).replace(/[^\d]/g, '')
    },
    onFocus(e) {
      this.$emit('focus', e)
      this.$nextTick(() => {
        const len = e.target.value.length
        e.target.setSelectionRange(len, len)
      })
    },
    onBeforeInput(e) {
      if (e.data && !/^\d$/.test(e.data)) {
        e.preventDefault()
      }
    },
    onInput(e) {
      const el = e.target
      const rawBefore = this.stripFormatting(el.value)
      const cursorFromEnd = el.value.length - el.selectionEnd
      const rawNum = rawBefore === '' ? null : Number(rawBefore)
      this.$emit('update:modelValue', rawNum)

      this.$nextTick(() => {
        const formatted = this.formatNumber(rawNum)
        el.value = formatted
        const newPos = Math.max(0, formatted.length - cursorFromEnd)
        el.setSelectionRange(newPos, newPos)
      })
    },
    focus() {
      this.$refs.inputRef?.focus()
    }
  }
}
</script>
