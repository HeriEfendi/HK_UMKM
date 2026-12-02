<template>
  <div class="filter-chip-row align-items-center" :class="{ 'pb-0': noMargin }">
    <button
      v-for="(opt, idx) in normalizedOptions"
      :key="idx"
      type="button"
      class="app-filter-chip"
      :class="[
        size === 'sm' ? 'size-sm' : '',
        opt.variant ? `variant-${opt.variant}` : '',
        { active: modelValue === opt.value }
      ]"
      :aria-pressed="modelValue === opt.value ? 'true' : 'false'"
      @click="$emit('update:modelValue', opt.value)"
    >
      <span v-if="opt.emoji">{{ opt.emoji }}</span>
      <ion-icon v-else-if="opt.icon" :icon="opt.icon" />
      <span>{{ opt.label }}</span>
      <ion-badge v-if="opt.count !== undefined && opt.count !== null" class="small-badge ms-1">
        {{ opt.count }}
      </ion-badge>
    </button>

    <slot name="append" />
  </div>
</template>

<script>
import { IonIcon, IonBadge } from '@ionic/vue'

export default {
  name: 'AppFilterChips',
  components: { IonIcon, IonBadge },
  props: {
    modelValue: {
      type: [String, Number, Boolean],
      default: ''
    },
    options: {
      type: Array,
      default: () => []
    },
    size: {
      type: String,
      default: 'md',
      validator: (v) => ['sm', 'md'].includes(v)
    },
    noMargin: {
      type: Boolean,
      default: false
    }
  },
  emits: ['update:modelValue'],
  computed: {
    normalizedOptions() {
      return (this.options || []).map((opt) => {
        if (opt !== null && typeof opt === 'object') {
          return {
            label: opt.label ?? String(opt.value),
            value: opt.value,
            count: opt.count,
            emoji: opt.emoji || '',
            icon: opt.icon || '',
            variant: opt.variant || ''
          }
        }
        return { label: String(opt), value: opt }
      })
    }
  }
}
</script>
