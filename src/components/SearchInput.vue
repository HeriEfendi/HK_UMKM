<template>
  <div class="search-input-wrapper position-relative w-100">
    <ion-icon
      :icon="searchOutline"
      class="position-absolute top-50 start-0 translate-middle-y ms-2 text-muted pe-none app-input-icon"
    />
    <input
      ref="inputRef"
      type="search"
      :value="modelValue"
      :placeholder="placeholder"
      :aria-label="placeholder"
      :disabled="disabled"
      autocomplete="off"
      autocorrect="off"
      autocapitalize="none"
      spellcheck="false"
      enterkeyhint="search"
      class="form-control app-control has-leading-icon has-trailing-clear"
      :class="[sizeClass, inputClass]"
      @input="$emit('update:modelValue', $event.target.value)"
      @focus="$emit('focus', $event)"
      @blur="$emit('blur', $event)"
    />
    <button
      v-if="modelValue"
      type="button"
      class="position-absolute top-50 end-0 translate-middle-y me-2 btn btn-link p-0 text-muted border-0 shadow-none text-decoration-none d-flex align-items-center justify-content-center app-input-clear"
      title="Hapus pencarian"
      aria-label="Hapus pencarian"
      @click="onClear"
    >
      <ion-icon :icon="closeCircleOutline" class="fs-6" />
    </button>
  </div>
</template>

<script>
import { IonIcon } from '@ionic/vue'
import { searchOutline, closeCircleOutline } from 'ionicons/icons'

export default {
  name: 'SearchInput',
  components: { IonIcon },
  props: {
    modelValue: {
      type: String,
      default: ''
    },
    placeholder: {
      type: String,
      default: 'Cari data...'
    },
    disabled: {
      type: Boolean,
      default: false
    },
    size: {
      type: String,
      default: 'sm',
      validator: (v) => ['sm', 'md', 'lg'].includes(v)
    },
    inputClass: {
      type: String,
      default: ''
    }
  },
  emits: ['update:modelValue', 'clear', 'focus', 'blur'],
  data() {
    return {
      searchOutline,
      closeCircleOutline
    }
  },
  computed: {
    sizeClass() {
      if (this.size === 'sm') return 'form-control-sm'
      if (this.size === 'lg') return 'form-control-lg'
      return ''
    }
  },
  methods: {
    onClear() {
      this.$emit('update:modelValue', '')
      this.$emit('clear')
      this.$nextTick(() => {
        this.$refs.inputRef?.focus()
      })
    }
  }
}
</script>
