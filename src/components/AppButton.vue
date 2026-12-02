<template>
  <router-link
    v-if="to"
    :to="to"
    class="btn d-inline-flex align-items-center justify-content-center gap-1 text-decoration-none"
    :class="buttonClasses"
    :title="title || undefined"
    :aria-label="ariaLabel || title || undefined"
    @click="$emit('click', $event)"
  >
    <ion-icon v-if="icon" :icon="icon" class="flex-shrink-0" />
    <span v-if="$slots.default && !iconOnly"><slot /></span>
    <ion-icon v-if="iconEnd" :icon="iconEnd" class="flex-shrink-0 ms-1" />
  </router-link>

  <a
    v-else-if="href"
    :href="href"
    :target="target || undefined"
    :rel="target === '_blank' ? 'noopener noreferrer' : undefined"
    class="btn d-inline-flex align-items-center justify-content-center gap-1 text-decoration-none"
    :class="buttonClasses"
    :title="title || undefined"
    :aria-label="ariaLabel || title || undefined"
    @click="$emit('click', $event)"
  >
    <ion-icon v-if="icon" :icon="icon" class="flex-shrink-0" />
    <span v-if="$slots.default && !iconOnly"><slot /></span>
    <ion-icon v-if="iconEnd" :icon="iconEnd" class="flex-shrink-0 ms-1" />
  </a>

  <button
    v-else
    :type="type"
    class="btn d-inline-flex align-items-center justify-content-center gap-1"
    :class="buttonClasses"
    :disabled="disabled || loading"
    :title="title || undefined"
    :aria-label="ariaLabel || title || undefined"
    @click="$emit('click', $event)"
  >
    <ion-spinner v-if="loading" name="crescent" class="app-btn-spinner me-1" />
    <ion-icon v-else-if="icon" :icon="icon" class="flex-shrink-0" />

    <span v-if="$slots.default && !iconOnly">
      <slot />
    </span>

    <ion-icon v-if="iconEnd && !loading" :icon="iconEnd" class="flex-shrink-0 ms-1" />
  </button>
</template>

<script>
import { IonIcon, IonSpinner } from '@ionic/vue'

export default {
  name: 'AppButton',
  components: { IonIcon, IonSpinner },
  props: {
    type: {
      type: String,
      default: 'button',
      validator: (v) => ['button', 'submit', 'reset'].includes(v)
    },
    variant: {
      type: String,
      default: 'primary'
    },
    size: {
      type: String,
      default: 'md',
      validator: (v) => ['xs', 'sm', 'md', 'lg'].includes(v)
    },
    icon: {
      type: String,
      default: ''
    },
    iconEnd: {
      type: String,
      default: ''
    },
    iconOnly: {
      type: Boolean,
      default: false
    },
    loading: {
      type: Boolean,
      default: false
    },
    disabled: {
      type: Boolean,
      default: false
    },
    pill: {
      type: Boolean,
      default: false
    },
    block: {
      type: Boolean,
      default: false
    },
    to: {
      type: [String, Object],
      default: ''
    },
    href: {
      type: String,
      default: ''
    },
    target: {
      type: String,
      default: ''
    },
    title: {
      type: String,
      default: ''
    },
    ariaLabel: {
      type: String,
      default: ''
    }
  },
  emits: ['click'],
  computed: {
    computedVariantClass() {
      if (this.variant === 'link') return 'btn-link text-decoration-none'
      if (this.variant === 'ghost') return 'btn-light text-secondary'
      if (this.variant.startsWith('ghost-')) {
        const color = this.variant.replace('ghost-', '')
        return `btn-light text-${color}`
      }
      if (this.variant.startsWith('outline-')) {
        return `btn-${this.variant}`
      }
      return `btn-action ${this.variant}`
    },
    sizeClass() {
      if (this.size === 'xs') return 'btn-xs'
      if (this.size === 'sm') return 'btn-sm'
      if (this.size === 'lg') return 'btn-lg'
      return 'btn-md'
    },
    buttonClasses() {
      return [
        this.computedVariantClass,
        this.sizeClass,
        {
          'rounded-pill': this.pill && !this.iconOnly,
          'w-100': this.block,
          'btn-icon-action': this.iconOnly
        }
      ]
    }
  }
}
</script>

<style scoped>
.app-btn-spinner {
  width: 16px;
  height: 16px;
}
</style>
