<template>
  <div ref="rootRef" class="app-dropdown position-relative d-inline-block" :class="{ 'w-100': block }">
    <slot name="trigger" :is-open="isOpen" :toggle="toggle">
      <button
        type="button"
        class="btn btn-action d-inline-flex align-items-center justify-content-between gap-2"
        :class="[
          variant,
          sizeClass,
          { 'w-100': block }
        ]"
        :disabled="disabled"
        aria-haspopup="listbox"
        :aria-expanded="isOpen ? 'true' : 'false'"
        @click="toggle"
      >
        <span class="d-inline-flex align-items-center gap-1 text-truncate">
          <ion-icon v-if="icon" :icon="icon" class="flex-shrink-0" />
          <span>{{ displayLabel }}</span>
        </span>
        <ion-icon :icon="chevronDownOutline" class="flex-shrink-0 text-xs" />
      </button>
    </slot>

    <div
      v-if="isOpen"
      class="app-dropdown-menu p-2"
      :class="{ 'align-end': align === 'end' }"
      :style="menuWidth ? { minWidth: menuWidth } : undefined"
      role="listbox"
    >
      <div v-if="searchable || $slots.header" class="pb-2 mb-2 border-bottom">
        <slot name="header">
          <SearchInput
            v-if="searchable"
            v-model="searchText"
            :placeholder="searchPlaceholder"
            size="sm"
          />
        </slot>
      </div>

      <slot :close="close">
        <div v-if="filteredOptions.length === 0" class="text-muted text-xs text-center py-2">
          Tidak ada pilihan.
        </div>

        <button
          v-for="(opt, idx) in filteredOptions"
          :key="idx"
          type="button"
          class="app-dropdown-item"
          :class="{ active: isSelected(opt.value) }"
          :disabled="opt.disabled"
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
            class="text-primary flex-shrink-0"
          />
        </button>
      </slot>

      <div v-if="$slots.footer" class="pt-2 mt-2 border-top">
        <slot name="footer" :close="close" />
      </div>
    </div>
  </div>
</template>

<script>
import { IonIcon } from '@ionic/vue'
import { chevronDownOutline, checkmarkOutline } from 'ionicons/icons'

export default {
  name: 'AppDropdown',
  components: { IonIcon },
  props: {
    modelValue: {
      type: [String, Number, Boolean, Array, Object],
      default: null
    },
    options: {
      type: Array,
      default: () => []
    },
    multiple: {
      type: Boolean,
      default: false
    },
    searchable: {
      type: Boolean,
      default: false
    },
    searchPlaceholder: {
      type: String,
      default: 'Cari pilihan...'
    },
    buttonText: {
      type: String,
      default: ''
    },
    placeholder: {
      type: String,
      default: 'Pilih...'
    },
    icon: {
      type: String,
      default: ''
    },
    variant: {
      type: String,
      default: 'outline'
    },
    size: {
      type: String,
      default: 'sm',
      validator: (v) => ['xs', 'sm', 'md', 'lg'].includes(v)
    },
    align: {
      type: String,
      default: 'start',
      validator: (v) => ['start', 'end'].includes(v)
    },
    block: {
      type: Boolean,
      default: false
    },
    disabled: {
      type: Boolean,
      default: false
    },
    closeOnSelect: {
      type: Boolean,
      default: undefined
    },
    menuWidth: {
      type: String,
      default: ''
    }
  },
  emits: ['update:modelValue', 'select', 'open', 'close'],
  data() {
    return {
      isOpen: false,
      searchText: '',
      chevronDownOutline,
      checkmarkOutline
    }
  },
  computed: {
    normalizedOptions() {
      return (this.options || []).map((opt) => {
        if (opt !== null && typeof opt === 'object') {
          return {
            label: opt.label ?? String(opt.value ?? ''),
            value: opt.value,
            icon: opt.icon || '',
            disabled: Boolean(opt.disabled)
          }
        }
        return { label: String(opt), value: opt, icon: '', disabled: false }
      })
    },
    filteredOptions() {
      const q = this.searchText.trim().toLowerCase()
      if (!q) return this.normalizedOptions
      return this.normalizedOptions.filter((o) => o.label.toLowerCase().includes(q))
    },
    displayLabel() {
      if (this.buttonText) return this.buttonText
      if (this.multiple && Array.isArray(this.modelValue)) {
        if (this.modelValue.length === 0) return this.placeholder
        return `${this.modelValue.length} dipilih`
      }
      const match = this.normalizedOptions.find((o) => o.value === this.modelValue)
      return match ? match.label : this.placeholder
    },
    sizeClass() {
      if (this.size === 'xs') return 'btn-xs'
      if (this.size === 'sm') return 'btn-sm'
      if (this.size === 'lg') return 'btn-lg'
      return 'btn-md'
    },
    shouldCloseOnSelect() {
      if (this.closeOnSelect !== undefined) return this.closeOnSelect
      return !this.multiple
    }
  },
  mounted() {
    document.addEventListener('click', this.handleOutsideClick)
    document.addEventListener('keydown', this.handleKeydown)
  },
  beforeUnmount() {
    document.removeEventListener('click', this.handleOutsideClick)
    document.removeEventListener('keydown', this.handleKeydown)
  },
  methods: {
    toggle() {
      if (this.disabled) return
      if (this.isOpen) this.close()
      else this.open()
    },
    open() {
      this.isOpen = true
      this.searchText = ''
      this.$emit('open')
    },
    close() {
      if (!this.isOpen) return
      this.isOpen = false
      this.$emit('close')
    },
    isSelected(val) {
      if (this.multiple && Array.isArray(this.modelValue)) {
        return this.modelValue.includes(val)
      }
      return this.modelValue === val
    },
    selectOption(opt) {
      if (opt.disabled) return
      if (this.multiple) {
        const current = Array.isArray(this.modelValue) ? [...this.modelValue] : []
        const idx = current.indexOf(opt.value)
        if (idx >= 0) current.splice(idx, 1)
        else current.push(opt.value)
        this.$emit('update:modelValue', current)
      } else {
        this.$emit('update:modelValue', opt.value)
      }
      this.$emit('select', opt)
      if (this.shouldCloseOnSelect) {
        this.close()
      }
    },
    handleOutsideClick(event) {
      if (!this.isOpen) return
      if (this.$refs.rootRef && !this.$refs.rootRef.contains(event.target)) {
        this.close()
      }
    },
    handleKeydown(event) {
      if (this.isOpen && event.key === 'Escape') {
        this.close()
      }
    }
  }
}
</script>
