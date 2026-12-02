<template>
  <div class="load-more-footer-wrapper w-100">
    <ion-infinite-scroll
      :disabled="!hasMore"
      @ionInfinite="handleInfinite"
    >
      <ion-infinite-scroll-content
        loading-spinner="bubbles"
        :loading-text="loadingText"
      />
    </ion-infinite-scroll>

    <div v-if="hasMore" class="text-center py-3 w-100">
      <AppButton
        variant="outline-primary"
        size="sm"
        pill
        class="px-3 shadow-none"
        @click="$emit('loadMore')"
      >
        Muat Lebih Banyak ({{ displayedCount }} dari {{ totalCount }})
      </AppButton>
    </div>

    <div
      v-else-if="totalCount > initialLimit"
      class="text-center py-2 text-muted text-xs w-100"
    >
      Semua {{ totalCount }} {{ itemName }} telah ditampilkan
    </div>
  </div>
</template>

<script>
import { IonInfiniteScroll, IonInfiniteScrollContent } from '@ionic/vue'
import AppButton from './AppButton.vue'

export default {
  name: 'LoadMoreFooter',
  components: { IonInfiniteScroll, IonInfiniteScrollContent, AppButton },
  props: {
    hasMore: {
      type: Boolean,
      required: true
    },
    displayedCount: {
      type: Number,
      required: true
    },
    totalCount: {
      type: Number,
      required: true
    },
    initialLimit: {
      type: Number,
      default: 20
    },
    itemName: {
      type: String,
      default: 'data'
    },
    loadingText: {
      type: String,
      default: 'Memuat data lebih banyak...'
    }
  },
  emits: ['loadMore'],
  methods: {
    handleInfinite(ev) {
      this.$emit('loadMore', ev)
    }
  }
}
</script>
