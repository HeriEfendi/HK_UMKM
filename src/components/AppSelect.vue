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

    <button
      :id="controlId"
      ref="triggerRef"
      type="button"
      :disabled="disabled"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedById"
      aria-haspopup="listbox"
      :aria-expanded="isOpen ? 'true' : 'false'"
      class="form-select app-control app-select-trigger text-start d-flex align-items-center"
      :class="[sizeClass, selectClass, { 'is-invalid': !!error, 'is-open': isOpen }]"
      @click="toggle"
      @keydown="onTriggerKeydown"
    >
      <span
        class="text-truncate d-block w-100"
        :class="{ 'text-muted': isShowingPlaceholder }"
        :style="selectedOptionStyle"
      >
        {{ displayLabel }}
      </span>
    </button>

    <input v-if="name" type="hidden" :name="name" :value="proxyValue ?? ''" />

    <Teleport to="body">
      <div
        v-if="isOpen"
        class="app-select-backdrop"
        @click="close"
      />
      <Transition name="app-select-pop">
        <div
          v-if="isOpen"
          ref="menuRef"
          class="app-dropdown-menu app-select-menu p-1"
          :class="[`size-${size}`, { 'open-up': openUpward }]"
          :style="menuStyle"
          role="listbox"
          :aria-labelledby="controlId"
        >
          <div v-if="resolvedOptions.length === 0" class="text-muted text-xs text-center py-2 px-3">
            Tidak ada pilihan.
          </div>

          <button
            v-for="(opt, idx) in resolvedOptions"
            :key="idx"
            ref="optionRefs"
            type="button"
            class="app-dropdown-item"
            :class="{
              active: isSelected(opt.value),
              highlighted: idx === highlightedIndex && !opt.disabled
            }"
            :disabled="opt.disabled"
            :style="opt.style"
            role="option"
            :aria-selected="isSelected(opt.value) ? 'true' : 'false'"
            @click="selectOption(opt)"
          >
            <span class="d-inline-flex align-items-center gap-2 text-truncate">
              <ion-icon v-if="opt.icon" :icon="opt.icon" class="flex-shrink-0" />
              <span class="text-truncate">{{ opt.label }}</span>
            </span>
            <ion-icon
              v-if="isSelected(opt.value)"
              :icon="checkmarkOutline"
              class="app-select-check flex-shrink-0"
            />
          </button>
        </div>
      </Transition>
    </Teleport>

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
import { alertCircleOutline, checkmarkOutline } from 'ionicons/icons'
import AppInput from './AppInput.vue'

let selectUid = 0

function extractTextFromChildren(children) {
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children)
  }
  if (Array.isArray(children)) {
    return children
      .map((child) => {
        if (typeof child === 'string' || typeof child === 'number') return String(child)
        if (child && typeof child === 'object') {
          if (typeof child.children === 'string' || typeof child.children === 'number') {
            return String(child.children)
          }
          if (Array.isArray(child.children)) {
            return extractTextFromChildren(child.children)
          }
        }
        return ''
      })
      .join('')
  }
  return ''
}

function flattenOptionVNodes(vnodes, result = []) {
  if (!Array.isArray(vnodes)) return result
  for (const vnode of vnodes) {
    if (!vnode || typeof vnode !== 'object') continue
    if (vnode.type === 'option') {
      const props = vnode.props || {}
      const hasValueProp = Object.prototype.hasOwnProperty.call(props, 'value')
      const label = extractTextFromChildren(vnode.children).trim()
      const value = hasValueProp ? props.value : label
      const disabled =
        props.disabled !== undefined && props.disabled !== false && props.disabled !== 'false'
      result.push({
        label,
        value,
        disabled,
        icon: '',
        style: props.style || undefined
      })
    } else if (Array.isArray(vnode.children)) {
      flattenOptionVNodes(vnode.children, result)
    }
  }
  return result
}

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
      validator: (v) => ['xs', 'sm', 'md', 'lg'].includes(v)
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
      isOpen: false,
      openUpward: false,
      menuStyle: {},
      highlightedIndex: -1,
      isCustomSelected: false,
      customTextValue: '',
      alertCircleOutline,
      checkmarkOutline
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
            disabled: Boolean(opt.disabled),
            icon: opt.icon || '',
            style: opt.style || undefined
          }
        }
        return { label: String(opt), value: opt, disabled: false, icon: '', style: undefined }
      })
    },
    resolvedOptions() {
      return this.getResolvedOptions()
    },
    knownValues() {
      return this.getBaseOptions().map((o) => o.value)
    },
    selectedOption() {
      return this.resolvedOptions.find((o) => this.isSelected(o.value))
    },
    displayLabel() {
      if (this.allowCustom && this.isCustomSelected) {
        return this.customOptionLabel
      }
      if (this.selectedOption) {
        return this.selectedOption.label
      }
      if (this.placeholder) {
        return this.placeholder
      }
      if (this.proxyValue !== '' && this.proxyValue !== null && this.proxyValue !== undefined) {
        return String(this.proxyValue)
      }
      return 'Pilih...'
    },
    selectedOptionStyle() {
      return this.selectedOption?.style || undefined
    },
    isShowingPlaceholder() {
      if (this.allowCustom && this.isCustomSelected) return false
      if (!this.selectedOption && this.placeholder) return true
      if (this.placeholder && this.isOptionEqual(this.proxyValue, this.placeholderValue)) return true
      return false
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
          this.customTextValue = this.knownValues.includes(this.modelValue)
            ? ''
            : String(this.modelValue || '')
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
      if (this.size === 'xs') return 'form-select-xs'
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
  mounted() {
    window.addEventListener('resize', this.handleViewportChange)
    window.addEventListener('keydown', this.handleGlobalKeydown)
  },
  beforeUnmount() {
    window.removeEventListener('resize', this.handleViewportChange)
    window.removeEventListener('keydown', this.handleGlobalKeydown)
  },
  methods: {
    getBaseOptions() {
      const slotFn = this.$slots.default
      if (slotFn) {
        const slotOptions = flattenOptionVNodes(slotFn())
        if (slotOptions.length > 0 || this.normalizedOptions.length === 0) {
          return slotOptions
        }
      }
      return this.normalizedOptions
    },
    getResolvedOptions() {
      const list = []
      if (this.placeholder) {
        list.push({
          label: this.placeholder,
          value: this.placeholderValue,
          disabled: this.placeholderDisabled,
          icon: '',
          style: undefined
        })
      }
      list.push(...this.getBaseOptions())
      if (this.allowCustom) {
        list.push({
          label: this.customOptionLabel,
          value: this.customOptionValue,
          disabled: false,
          icon: '',
          style: undefined
        })
      }
      return list
    },
    isOptionEqual(a, b) {
      if (a === b) return true
      if (
        this.modelModifiers &&
        this.modelModifiers.number &&
        a !== '' &&
        a !== null &&
        a !== undefined &&
        b !== '' &&
        b !== null &&
        b !== undefined
      ) {
        const na = Number(a)
        const nb = Number(b)
        return !Number.isNaN(na) && !Number.isNaN(nb) && na === nb
      }
      return false
    },
    isSelected(val) {
      return this.isOptionEqual(this.proxyValue, val)
    },
    toggle() {
      if (this.disabled) return
      if (this.isOpen) this.close()
      else this.open()
    },
    open() {
      if (this.disabled) return
      this.updateMenuPosition()
      this.isOpen = true
      const activeIdx = this.resolvedOptions.findIndex(
        (o) => !o.disabled && this.isSelected(o.value)
      )
      this.highlightedIndex =
        activeIdx >= 0 ? activeIdx : this.resolvedOptions.findIndex((o) => !o.disabled)
      this.$nextTick(() => {
        this.scrollHighlightedIntoView()
      })
    },
    close() {
      if (!this.isOpen) return
      this.isOpen = false
      this.highlightedIndex = -1
    },
    selectOption(opt) {
      if (opt.disabled) return
      this.proxyValue = opt.value
      this.$emit('change', opt.value)
      this.close()
      this.$nextTick(() => {
        this.$refs.triggerRef?.focus()
      })
    },
    updateMenuPosition() {
      const trigger = this.$refs.triggerRef
      if (!trigger) return
      const rect = trigger.getBoundingClientRect()
      const vw = window.innerWidth
      const vh = window.innerHeight
      const margin = 12
      const gap = 6

      const minWidth = Math.min(Math.max(rect.width, 160), vw - margin * 2)
      const maxWidth = Math.min(Math.max(rect.width, 280), vw - margin * 2)

      const spaceBelow = vh - rect.bottom - margin - gap
      const spaceAbove = rect.top - margin - gap
      const openUpward = spaceBelow < 180 && spaceAbove > spaceBelow
      const availableHeight = openUpward ? spaceAbove : spaceBelow
      const maxHeight = Math.max(120, Math.min(280, availableHeight))

      this.openUpward = openUpward

      const style = {
        position: 'fixed',
        minWidth: `${minWidth}px`,
        maxWidth: `${maxWidth}px`,
        maxHeight: `${maxHeight}px`,
        zIndex: 30001
      }

      if (openUpward) {
        style.bottom = `${Math.max(margin, vh - rect.top + gap)}px`
        style.top = 'auto'
      } else {
        style.top = `${Math.min(vh - margin - 40, rect.bottom + gap)}px`
        style.bottom = 'auto'
      }

      if (rect.left + minWidth > vw - margin) {
        style.right = `${Math.max(margin, vw - rect.right)}px`
        style.left = 'auto'
      } else {
        style.left = `${Math.max(margin, rect.left)}px`
        style.right = 'auto'
      }

      this.menuStyle = style
    },
    scrollHighlightedIntoView() {
      const refs = this.$refs.optionRefs
      if (!Array.isArray(refs) || this.highlightedIndex < 0) return
      const el = refs[this.highlightedIndex]
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ block: 'nearest' })
      }
    },
    moveHighlight(step) {
      const opts = this.resolvedOptions
      if (!opts.length) return
      let idx = this.highlightedIndex
      for (let i = 0; i < opts.length; i += 1) {
        idx = (idx + step + opts.length) % opts.length
        if (!opts[idx].disabled) {
          this.highlightedIndex = idx
          this.$nextTick(() => this.scrollHighlightedIntoView())
          return
        }
      }
    },
    onTriggerKeydown(event) {
      if (this.disabled) return
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        if (!this.isOpen) this.open()
        else this.moveHighlight(1)
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        if (!this.isOpen) this.open()
        else this.moveHighlight(-1)
      } else if (event.key === 'Enter' || event.key === ' ') {
        if (this.isOpen) {
          event.preventDefault()
          const opt = this.resolvedOptions[this.highlightedIndex]
          if (opt && !opt.disabled) this.selectOption(opt)
        }
      }
    },
    handleViewportChange() {
      if (this.isOpen) {
        this.updateMenuPosition()
      }
    },
    handleGlobalKeydown(event) {
      if (this.isOpen && event.key === 'Escape') {
        event.stopPropagation()
        this.close()
        this.$nextTick(() => {
          this.$refs.triggerRef?.focus()
        })
      }
    },
    onCustomTextInput(val) {
      this.customTextValue = val
      this.$emit('update:modelValue', val)
    }
  }
}
</script>
