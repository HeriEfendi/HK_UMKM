<template>
  <div class="app-input-group" :class="[noMargin ? 'mb-0' : 'mb-3', { 'has-error': !!error }]">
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

    <select
      :id="controlId"
      ref="selectRef"
      v-model="proxyValue"
      :name="name || undefined"
      :disabled="disabled"
      :required="required"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedById"
      class="form-select app-control"
      :class="[sizeClass, selectClass, { 'is-invalid': !!error }]"
      @change="$emit('change', proxyValue)"
    >
      <option v-if="placeholder" :value="placeholderValue" :disabled="placeholderDisabled">
        {{ placeholder }}
      </option>

      <slot>
        <option
          v-for="(opt, idx) in normalizedOptions"
          :key="idx"
          :value="opt.value"
          :disabled="opt.disabled"
        >
          {{ opt.label }}
        </option>
      </slot>

      <option v-if="allowCustom" :value="customOptionValue">
        {{ customOptionLabel }}
      </option>
    </select>

    <div v-if="allowCustom && isCustomSelected" class="mt-2">
      <AppInput
        ref="customInputRef"
        v-model="customTextValue"
        :label="customLabel"
        :placeholder="customPlaceholder"
        :size="size"
        no-margin
        @update:model-value="onCustomTextInput"
      />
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
import { alertCircleOutline } from 'ionicons/icons'
import AppInput from './AppInput.vue'

let selectUid = 0

export default {
  name: 'AppSelect',
  components: { IonIcon, AppInput },
  props: {
    modelValue: {
      type: [String, Number, Boolean, Object],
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
    options: {
      type: Array,
      default: () => []
    },
    optionLabel: {
      type: String,
      default: 'label'
    },
    optionValue: {
      type: String,
      default: 'value'
    },
    placeholder: {
      type: String,
      default: ''
    },
    placeholderValue: {
      type: [String, Number, Object],
      default: ''
    },
    placeholderDisabled: {
      type: Boolean,
      default: true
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
    size: {
      type: String,
      default: 'md',
      validator: (v) => ['sm', 'md', 'lg'].includes(v)
    },
    selectClass: {
      type: String,
      default: ''
    },
    noMargin: {
      type: Boolean,
      default: false
    },
    allowCustom: {
      type: Boolean,
      default: false
    },
    customOptionValue: {
      type: String,
      default: '__custom__'
    },
    customOptionLabel: {
      type: String,
      default: '+ Kategori Kustom Baru...'
    },
    customLabel: {
      type: String,
      default: 'Tulis Nama Kategori Kustom'
    },
    customPlaceholder: {
      type: String,
      default: 'Ketik pilihan kustom...'
    }
  },
  emits: ['update:modelValue', 'change'],
  data() {
    selectUid += 1
    return {
      generatedId: `app-select-${selectUid}`,
      isCustomSelected: false,
      customTextValue: '',
      alertCircleOutline
    }
  },
  computed: {
    controlId() {
      return this.id || this.generatedId
    },
    normalizedOptions() {
      return (this.options || []).map((opt) => {
        if (opt !== null && typeof opt === 'object') {
          return {
            label: opt[this.optionLabel] ?? String(opt[this.optionValue] ?? ''),
            value: opt[this.optionValue],
            disabled: Boolean(opt.disabled)
          }
        }
        return { label: String(opt), value: opt, disabled: false }
      })
    },
    knownValues() {
      return this.normalizedOptions.map((o) => o.value)
    },
    proxyValue: {
      get() {
        if (this.allowCustom && this.isCustomSelected) {
          return this.customOptionValue
        }
        return this.modelValue
      },
      set(val) {
        if (this.allowCustom && val === this.customOptionValue) {
          this.isCustomSelected = true
          this.customTextValue = this.knownValues.includes(this.modelValue) ? '' : String(this.modelValue || '')
          this.$nextTick(() => {
            this.$refs.customInputRef?.focus()
          })
          return
        }
        this.isCustomSelected = false
        this.customTextValue = ''
        let emitted = val
        if (this.modelModifiers && this.modelModifiers.number && emitted !== '' && emitted !== null) {
          const num = Number(emitted)
          if (!isNaN(num)) emitted = num
        }
        this.$emit('update:modelValue', emitted)
      }
    },
    sizeClass() {
      if (this.size === 'sm') return 'form-select-sm'
      if (this.size === 'lg') return 'form-select-lg'
      return ''
    },
    describedById() {
      if (this.error) return `${this.controlId}-error`
      if (this.hint) return `${this.controlId}-hint`
      return undefined
    }
  },
  watch: {
    modelValue: {
      immediate: true,
      handler(val) {
        if (!this.allowCustom) return
        if (val !== '' && val !== null && val !== undefined && !this.knownValues.includes(val)) {
          this.isCustomSelected = true
          this.customTextValue = String(val)
        } else if (this.knownValues.includes(val)) {
          this.isCustomSelected = false
          this.customTextValue = ''
        }
      }
    }
  },
  methods: {
    onCustomTextInput(val) {
      this.customTextValue = val
      this.$emit('update:modelValue', val)
    }
  }
}
</script>
