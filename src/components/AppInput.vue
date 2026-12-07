<template>
  <div class="app-input-group" :class="[noMargin ? 'mb-0' : 'mb-3', { 'has-error': !!error }]">
    <label
      v-if="label || hintRight || $slots['label-end']"
      :for="controlId"
      class="form-label app-field-label mb-1 d-flex align-items-center justify-content-between gap-2"
    >
      <span>
        {{ label }}
        <span v-if="required" class="text-danger ms-1" aria-hidden="true">*</span>
      </span>
      <slot name="label-end">
        <span v-if="hintRight" class="text-muted fw-normal text-xs">{{ hintRight }}</span>
      </slot>
    </label>

    <div :class="hasAddons ? 'input-group' : 'position-relative d-flex align-items-center w-100'">
      <span v-if="prefix || $slots.prefix" class="input-group-text app-input-addon">
        <slot name="prefix">{{ prefix }}</slot>
      </span>

      <ion-icon
        v-if="icon && !hasAddons"
        :icon="icon"
        class="position-absolute text-muted app-input-icon"
      />

      <textarea
        v-if="type === 'textarea'"
        :id="controlId"
        ref="controlRef"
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
        :class="[
          sizeClass,
          inputClass,
          {
            'is-invalid': !!error,
            'has-leading-icon': !!icon && !hasAddons,
            'has-trailing-clear': clearable && !!modelValue && !hasAddons,
            'has-prefix': !!(prefix || $slots.prefix),
            'has-suffix': !!(suffix || $slots.suffix)
          }
        ]"
        @input="onInput"
        @change="$emit('change', $event)"
        @focus="$emit('focus', $event)"
        @blur="$emit('blur', $event)"
        @keydown="$emit('keydown', $event)"
      ></textarea>

      <AppDateTimePicker
        v-else-if="type === 'date' || type === 'time'"
        ref="controlRef"
        :model-value="modelValue"
        :mode="type"
        :control-id="controlId"
        :name="name"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readonly"
        :required="required"
        :min="min"
        :max="max"
        :has-error="!!error"
        :described-by-id="describedById"
        :size-class="sizeClass"
        :input-class="inputClass"
        @update:model-value="$emit('update:modelValue', $event)"
        @change="$emit('change', $event)"
      />

      <input
        v-else
        :id="controlId"
        ref="controlRef"
        :type="type"
        :name="name || undefined"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readonly"
        :required="required"
        :min="min"
        :max="max"
        :step="step"
        :maxlength="maxlength"
        :autocomplete="autocomplete || undefined"
        :inputmode="inputmode || undefined"
        :enterkeyhint="enterkeyhint || undefined"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="describedById"
        class="form-control app-control"
        :class="[
          sizeClass,
          inputClass,
          {
            'is-invalid': !!error,
            'has-leading-icon': !!icon && !hasAddons,
            'has-trailing-clear': clearable && !!modelValue && !hasAddons,
            'has-prefix': !!(prefix || $slots.prefix),
            'has-suffix': !!(suffix || $slots.suffix)
          }
        ]"
        @input="onInput"
        @change="$emit('change', $event)"
        @focus="$emit('focus', $event)"
        @blur="$emit('blur', $event)"
        @keydown="$emit('keydown', $event)"
      />

      <button
        v-if="clearable && modelValue !== '' && modelValue !== null && modelValue !== undefined && !hasAddons"
        type="button"
        class="btn btn-link p-0 position-absolute text-muted text-decoration-none d-flex align-items-center justify-content-center app-input-clear"
        aria-label="Hapus input"
        @click="clear"
      >
        <ion-icon :icon="closeCircleOutline" class="fs-6" />
      </button>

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
</template>

<script>
import { IonIcon } from '@ionic/vue'
import { closeCircleOutline, alertCircleOutline } from 'ionicons/icons'
import AppDateTimePicker from './AppDateTimePicker.vue'

let uidCounter = 0

export default {
  name: 'AppInput',
  components: { IonIcon, AppDateTimePicker },
  props: {
    modelValue: {
      type: [String, Number],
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
    type: {
      type: String,
      default: 'text'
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
    icon: {
      type: String,
      default: ''
    },
    clearable: {
      type: Boolean,
      default: false
    },
    rows: {
      type: Number,
      default: 3
    },
    size: {
      type: String,
      default: 'md',
      validator: (v) => ['sm', 'md', 'lg'].includes(v)
    },
    min: {
      type: [String, Number],
      default: undefined
    },
    max: {
      type: [String, Number],
      default: undefined
    },
    step: {
      type: [String, Number],
      default: undefined
    },
    maxlength: {
      type: [String, Number],
      default: undefined
    },
    autocomplete: {
      type: String,
      default: ''
    },
    inputmode: {
      type: String,
      default: ''
    },
    enterkeyhint: {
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
    inputClass: {
      type: String,
      default: ''
    },
    noMargin: {
      type: Boolean,
      default: false
    }
  },
  emits: ['update:modelValue', 'change', 'focus', 'blur', 'clear', 'keydown'],
  data() {
    uidCounter += 1
    return {
      generatedId: `app-input-${uidCounter}`,
      closeCircleOutline,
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
      if (this.modelModifiers && this.modelModifiers.trim && typeof val === 'string') {
        val = val.trim()
      }
      if (this.modelModifiers && this.modelModifiers.number) {
        const parsed = parseFloat(val)
        val = val === '' || isNaN(parsed) ? (val === '' ? '' : val) : parsed
      }
      this.$emit('update:modelValue', val)
    },
    clear() {
      this.$emit('update:modelValue', '')
      this.$emit('clear')
      this.$nextTick(() => {
        this.$refs.controlRef?.focus()
      })
    },
    focus() {
      this.$refs.controlRef?.focus()
    }
  }
}
</script>
