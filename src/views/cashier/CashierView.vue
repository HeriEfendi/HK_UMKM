<template>
  <ion-page>
    <AppPageHeader
      title="Kasir (POS)"
      subtitle="Lakukan transaksi penjualan cepat dan pantau arus kas secara real-time."
    >
      <div class="px-3 pb-3 pt-1">
        <ion-segment v-model="activeTab" class="custom-segment">
          <ion-segment-button value="pos">
            <ion-label>POS / Kasir</ion-label>
          </ion-segment-button>
          <ion-segment-button value="dashboard">
            <ion-label>Monitoring</ion-label>
          </ion-segment-button>
          <ion-segment-button value="riwayat">
            <ion-label>Riwayat</ion-label>
          </ion-segment-button>
        </ion-segment>
      </div>
    </AppPageHeader>

    <ion-content class="app-content-wrap bg-light">
      <!-- TAB 1: POS / KASIR -->
      <div v-show="activeTab === 'pos'">
        <div class="row g-3">
          <!-- Shopping Cart -->
          <div class="col-12 col-lg-4">
            <div class="mobile-card container-padded m-0">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <div class="d-flex align-items-center gap-2">
                  <h5 class="fw-bold text-dark mb-0">Keranjang</h5>
                  <span v-if="cartCount > 0" class="badge bg-primary rounded-pill">{{ cartCount }}</span>
                </div>
                <AppButton v-if="cart.length > 0" variant="ghost-danger" size="sm" @click="clearCart">
                  Kosongkan
                </AppButton>
              </div>

              <!-- Cart Item List -->
              <div v-if="cart.length === 0" class="text-center py-5 text-muted">
                <ion-icon :icon="cartOutline" class="fs-1 mb-2" />
                <p class="mb-0">Keranjang belanja masih kosong.</p>
                <small class="text-xs">Klik produk di daftar untuk menambahkan.</small>
              </div>

              <div v-else class="cart-items-wrap mb-3">
                <div
                  v-for="item in cart"
                  :key="item.id"
                  class="cart-item-card mb-2 p-2 border rounded-3 d-flex justify-content-between align-items-center gap-2 bg-white"
                >
                  <div class="min-w-0 flex-grow-1">
                    <h6 class="fw-bold text-dark mb-0 text-truncate">{{ item.name }}</h6>
                    <small class="text-muted text-xs">
                      {{ formatPrice(item.price) }} &middot; Stok: {{ item.stock }}
                    </small>
                  </div>
                  <div class="d-flex align-items-center gap-1 flex-shrink-0">
                    <AppButton variant="outline-secondary" size="xs" :icon="removeOutline" icon-only title="Kurangi" @click="updateQty(item.id, -1)" />
                    <input
                      type="number"
                      :value="item.quantity"
                      min="1"
                      :max="item.stock"
                      class="form-control form-control-sm text-center fw-bold px-1 cart-qty-input"
                      aria-label="Jumlah item"
                      @change="setQty(item.id, $event.target.value)"
                    />
                    <AppButton variant="outline-secondary" size="xs" :icon="addOutline" icon-only title="Tambah" @click="updateQty(item.id, 1)" />
                    <AppButton variant="ghost-danger" size="xs" :icon="trashOutline" icon-only title="Hapus item" class="ms-1" @click="removeFromCart(item.id)" />
                  </div>
                </div>
              </div>

              <!-- Summary & Checkout Button -->
              <div v-if="cart.length > 0" class="border-top pt-3">
                <div class="d-flex justify-content-between mb-1">
                  <span class="text-muted">Subtotal</span>
                  <span class="fw-bold">{{ formatPrice(subtotal) }}</span>
                </div>

                <!-- Discount Section -->
                <div class="mb-2 p-2 bg-white rounded-3 border">
                  <div class="d-flex justify-content-between align-items-center mb-1">
                    <span class="text-muted small fw-semibold">Diskon Nota</span>
                    <div class="d-inline-flex gap-1" role="group" aria-label="Tipe diskon">
                      <AppButton
                        size="xs"
                        :variant="discountType === 'percent' ? 'primary' : 'outline-secondary'"
                        @click="discountType = 'percent'"
                      >%</AppButton>
                      <AppButton
                        size="xs"
                        :variant="discountType === 'fixed' ? 'primary' : 'outline-secondary'"
                        @click="discountType = 'fixed'"
                      >Rp</AppButton>
                    </div>
                  </div>

                  <div class="d-flex gap-2 align-items-center mb-1">
                    <AppInput
                      v-model.number="discountValue"
                      type="number"
                      size="sm"
                      :min="0"
                      :max="discountType === 'percent' ? 100 : subtotal"
                      :prefix="discountType === 'percent' ? '%' : 'Rp'"
                      input-class="text-end fw-bold"
                      placeholder="0"
                      no-margin
                      class="flex-grow-1"
                    />
                    <AppButton
                      v-if="discountValue > 0"
                      variant="ghost-danger"
                      size="sm"
                      title="Hapus Diskon"
                      @click="discountValue = 0"
                    >✕</AppButton>
                  </div>

                  <div class="d-flex flex-wrap gap-1 mt-1">
                    <template v-if="discountType === 'percent'">
                      <AppButton
                        v-for="pct in [5, 10, 15, 20]"
                        :key="pct"
                        size="xs"
                        variant="ghost"
                        class="border text-xs"
                        @click="discountValue = pct"
                      >{{ pct }}%</AppButton>
                    </template>
                    <template v-else>
                      <AppButton
                        v-for="nom in [5000, 10000, 20000, 50000]"
                        :key="nom"
                        size="xs"
                        variant="ghost"
                        class="border text-xs"
                        @click="discountValue = nom"
                      >{{ nom / 1000 }}k</AppButton>
                    </template>
                  </div>
                </div>

                <div v-if="discountAmount > 0" class="d-flex justify-content-between text-danger mb-1 small fw-bold">
                  <span>Potongan Diskon</span>
                  <span>-{{ formatPrice(discountAmount) }}</span>
                </div>

                <!-- Pajak / PPN Otomatis -->
                <div v-if="storeProfile.enableTax && currentTaxRate > 0" class="d-flex justify-content-between align-items-center mb-1 text-muted small">
                  <span class="d-flex align-items-center gap-1">
                    <span>Pajak / PPN ({{ currentTaxRate }}%)</span>
                    <span class="badge bg-light text-secondary border px-1 small" title="Otomatis diterapkan dari Profil Toko">Otomatis</span>
                  </span>
                  <span class="fw-semibold text-dark">{{ formatPrice(tax) }}</span>
                </div>

                <div class="d-flex justify-content-between fs-5 fw-black text-indigo border-top pt-2 mt-2">
                  <span>Total Bayar</span>
                  <span>{{ formatPrice(grandTotal) }}</span>
                </div>

                <div class="mt-3">
                  <AppTextarea
                    v-model="notes"
                    size="sm"
                    :rows="2"
                    placeholder="Catatan transaksi (opsional)..."
                    class="mb-2"
                    no-margin
                  />
                  <AppButton variant="primary" block size="lg" @click="openCheckout">
                    Bayar &bull; {{ formatPrice(grandTotal) }}
                  </AppButton>
                </div>
              </div>
            </div>
          </div>

          <!-- Products Catalog -->
          <div class="col-12 col-lg-8">
            <div class="d-flex flex-column flex-lg-row align-items-lg-center justify-content-lg-between gap-2 mb-3">
              <div class="w-100 search-container" @keydown.enter="onSearchEnter">
                <SearchInput
                  v-model="searchQuery"
                  placeholder="Cari produk (Enter untuk tambah cepat)..."
                  size="sm"
                />
              </div>

              <AppFilterChips
                v-model="selectedCategory"
                size="sm"
                no-margin
                :options="[
                  { label: 'Semua', value: 'all' },
                  ...categories.map(cat => ({ label: cat.name, value: cat.id }))
                ]"
              />
            </div>

            <EmptyState
              v-if="filteredProducts.length === 0"
              :icon="basketOutline"
              title="Belum Ada Produk"
              message="Tidak ada produk yang cocok dengan pencarian atau kategori ini."
              class="mobile-card container-padded"
            />

            <div v-else class="row g-2">
              <div
                v-for="product in displayedProducts"
                :key="product.id"
                class="col-12 col-md-6"
              >
                <div
                  class="mobile-card m-0 p-2 h-100 cursor-pointer clickable-card"
                  :class="{ 'opacity-50': product.stock === 0 }"
                  @click="product.stock > 0 && addToCart(product)"
                >
                  <div class="d-flex align-items-center justify-content-between h-100 gap-2">
                    <div class="d-flex align-items-center gap-3 min-w-0">
                      <div class="rounded-3 bg-light overflow-hidden flex-shrink-0 d-flex align-items-center justify-content-center pos-thumb">
                        <img v-if="product.imageURL" :src="product.imageURL" :alt="product.name" class="w-100 h-100 object-fit-cover" />
                        <ion-icon v-else :icon="basketOutline" class="fs-4 text-secondary" />
                      </div>
                      <div class="text-truncate">
                        <h6 class="fw-bold text-dark mb-1 text-truncate medium">{{ product.name }}</h6>
                        <span class="badge bg-secondary mb-0 small">{{ getCategoryName(product.categoryId) }}</span>
                      </div>
                    </div>

                    <div class="text-end flex-shrink-0">
                      <span class="text-indigo fw-bold d-block mb-1 medium">{{ formatPrice(product.price) }}</span>
                      <span v-if="product.stock === 0" class="badge bg-danger px-2 py-1">Habis</span>
                      <span v-else-if="product.stock <= 5" class="badge bg-warning text-dark px-2 py-1">Sisa {{ product.stock }}</span>
                      <span v-else class="badge bg-success px-2 py-1">Stok: {{ product.stock }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <LoadMoreFooter
                v-if="activeTab === 'pos'"
                :has-more="hasMoreProducts"
                :displayed-count="displayedProducts.length"
                :total-count="filteredProducts.length"
                item-name="produk"
                @load-more="loadMoreProducts"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 2: MONITORING / DASHBOARD -->
      <div v-show="activeTab === 'dashboard'">
        <div class="row g-2 mb-3">
          <div class="col-6 col-md-3">
            <MetricCard
              title="Penjualan Hari Ini"
              :value="formatPrice(kpiMetrics.salesToday)"
              :subtitle="`${kpiMetrics.countToday} Transaksi`"
              color="indigo"
            />
          </div>
          <div class="col-6 col-md-3">
            <MetricCard
              title="Pendapatan Bulan Ini"
              :value="formatPrice(kpiMetrics.salesMonth)"
              :subtitle="`${kpiMetrics.countMonth} Transaksi`"
              color="teal"
            />
          </div>
          <div class="col-6 col-md-3">
            <MetricCard
              title="Transaksi Total"
              :value="salesHistory.length"
              :subtitle="`Piutang aktif: ${formatPrice(kpiMetrics.activeReceivable)}`"
              color="amber"
            />
          </div>
          <div class="col-6 col-md-3">
            <MetricCard
              title="Rata-rata Keranjang"
              :value="formatPrice(kpiMetrics.avgBasket)"
              subtitle="Per transaksi"
              color="primary"
            />
          </div>
        </div>

        <div class="row g-2 mb-3">
          <!-- Sales Trend Chart -->
          <div class="col-12 col-lg-6">
            <ion-card class="mobile-card m-0 h-100">
              <ion-card-content class="container-padded">
                <div class="d-flex justify-content-between align-items-center mb-2 gap-2">
                  <h6 class="fw-bold text-dark mb-0">Grafik Penjualan</h6>
                  <AppSelect
                    v-model.number="salesPeriodDays"
                    size="xs"
                    select-class="w-auto bg-light text-muted border fw-bold"
                    no-margin
                    :options="[
                      { label: '7 Hari', value: 7 },
                      { label: '14 Hari', value: 14 },
                      { label: '30 Hari', value: 30 },
                      { label: '90 Hari', value: 90 }
                    ]"
                  />
                </div>
                <div class="d-flex flex-column justify-content-center" style="min-height: 250px;">
                  <v-chart v-if="activeTab === 'dashboard' && hasSalesData" :option="salesChartOption" autoresize style="height: 250px; width: 100%;" />
                  <div v-else class="text-center py-4 text-muted">
                    Belum ada data penjualan dalam {{ salesPeriodDays }} hari terakhir.
                  </div>
                </div>
              </ion-card-content>
            </ion-card>
          </div>

          <!-- Top Selling Products -->
          <div class="col-12 col-lg-6">
            <ion-card class="mobile-card m-0 h-100">
              <ion-card-content class="container-padded">
                <h6 class="fw-bold text-dark mb-3">Produk Terlaris</h6>
                <div v-if="topProducts.length === 0" class="text-center py-3 text-muted">
                  Belum ada data produk terjual.
                </div>
                <div v-else class="list-group list-group-flush">
                  <div v-for="(p, index) in topProducts" :key="index" class="list-group-item d-flex justify-content-between align-items-center py-2 px-1">
                    <div>
                      <span class="fw-black text-indigo me-2 medium">#{{ index + 1 }}</span>
                      <span class="text-dark fw-bold medium">{{ p.name }}</span>
                    </div>
                    <div class="text-end">
                      <span class="pill-badge done small border me-2">{{ p.qtySold }} terjual</span>
                      <span class="fw-semibold text-muted medium">{{ formatPrice(p.revenue) }}</span>
                    </div>
                  </div>
                </div>
              </ion-card-content>
            </ion-card>
          </div>
        </div>
      </div>

      <!-- TAB 3: RIWAYAT TRANSAKSI -->
      <div v-if="activeTab === 'riwayat'">
        <div class="d-flex justify-content-between align-items-center mb-3 gap-2 flex-wrap">
          <h6 class="fw-bold text-dark mb-0">Daftar Transaksi ({{ filteredSales.length }})</h6>
          <AppButton variant="success" size="sm" :icon="downloadOutline" @click="exportExcel">
            Export Excel
          </AppButton>
        </div>

        <div class="mobile-card p-3 mb-3">
          <div class="row g-2">
            <div class="col-12 col-md-7">
              <SearchInput
                v-model="historySearch"
                placeholder="Cari no. nota, produk, pelanggan, atau ref..."
                size="sm"
              />
            </div>
            <div class="col-12 col-md-5">
              <AppSelect
                v-model="historyMethodFilter"
                size="sm"
                no-margin
                :options="[
                  { label: 'Semua Metode Pembayaran', value: '' },
                  { label: 'Tunai', value: 'cash' },
                  { label: 'QRIS', value: 'qris' },
                  { label: 'Transfer Bank', value: 'transfer' },
                  { label: 'Debit / Kartu', value: 'card' },
                  { label: 'Kasbon / Tempo', value: 'credit' }
                ]"
              />
            </div>
          </div>
        </div>

        <EmptyState
          v-if="filteredSales.length === 0"
          :icon="calendarOutline"
          title="Belum Ada Riwayat Transaksi"
          message="Tidak ada riwayat transaksi penjualan yang sesuai filter saat ini."
        />

        <div v-else class="row g-2 mb-2">
          <div
            v-for="sale in displayedSales"
            :key="sale.id"
            class="col-12 col-sm-6 col-lg-4"
          >
            <div class="mobile-card container-padded m-0 h-100 border-start border-4" :class="sale.paymentStatus === 'unpaid' ? 'border-danger' : (sale.paymentStatus === 'partial' ? 'border-warning' : 'border-teal')">
              <div class="d-flex justify-content-between align-items-start mb-2 gap-1">
                <div>
                  <span class="badge bg-indigo mb-1 me-1">INV-{{ sale.id }}</span>
                  <span class="badge bg-secondary mb-1 me-1">{{ formatPaymentMethod(sale.paymentMethod) }}</span>
                  <span v-if="sale.paymentStatus === 'unpaid'" class="badge bg-danger mb-1">Kasbon</span>
                  <span v-else-if="sale.paymentStatus === 'partial'" class="badge bg-warning text-dark mb-1">DP</span>
                  <h6 class="fw-bold text-dark mb-0">{{ formatDateTime(sale.createdAt) }}</h6>
                  <small v-if="sale.customerName" class="text-muted text-xs d-block">
                    Pelanggan: <strong class="text-dark">{{ sale.customerName }}</strong>
                  </small>
                </div>
                <div class="d-flex gap-1 flex-shrink-0">
                  <AppButton variant="ghost-primary" size="sm" :icon="documentTextOutline" title="Lihat Struk" @click="openReceipt(sale)">
                    Detail
                  </AppButton>
                  <AppButton variant="ghost-danger" size="sm" icon-only :icon="trashOutline" title="Hapus" @click="confirmDeleteSale(sale)" />
                </div>
              </div>

              <div class="mt-2 text-muted small">
                <strong>Item:</strong>
                <div v-for="(item, idx) in sale.items" :key="idx" class="d-flex justify-content-between">
                  <span class="text-truncate me-2">{{ item.name }} x{{ item.quantity }}</span>
                  <span class="flex-shrink-0">{{ formatPrice(item.price * item.quantity) }}</span>
                </div>
              </div>

              <div class="d-flex justify-content-between fw-bold text-dark border-top pt-2 mt-2">
                <span>Total Akhir:</span>
                <span class="text-indigo">{{ formatPrice(sale.totalAmount) }}</span>
              </div>
              <div v-if="sale.paymentMethod === 'credit' && (sale.remainingAmount || 0) > 0" class="d-flex justify-content-between text-danger text-xs fw-bold mt-1">
                <span>Sisa Piutang:</span>
                <span>{{ formatPrice(sale.remainingAmount) }}</span>
              </div>
              <div v-if="sale.targetAccountName || sale.paymentReference" class="text-muted text-xs mt-1">
                <span v-if="sale.targetAccountName">Akun: {{ sale.targetAccountName }}</span>
                <span v-if="sale.targetAccountName && sale.paymentReference"> &middot; </span>
                <span v-if="sale.paymentReference">Ref: {{ sale.paymentReference }}</span>
              </div>

              <div v-if="sale.notes" class="mt-2 p-2 bg-light rounded text-muted text-xs fst-italic">
                "{{ sale.notes }}"
              </div>
            </div>
          </div>

          <LoadMoreFooter
            v-if="activeTab === 'riwayat'"
            :has-more="hasMoreSales"
            :displayed-count="displayedSales.length"
            :total-count="filteredSales.length"
            item-name="riwayat transaksi"
            @load-more="loadMoreSales"
          />
        </div>
      </div>
    </ion-content>

    <CheckoutModal
      v-model:is-open="checkoutModalVisible"
      :grand-total="grandTotal"
      :item-count="cartCount"
      :submitting="checkingOut"
      @confirm="handleCheckoutConfirm"
    />

    <ReceiptModal
      v-model:is-open="receiptModalVisible"
      :sale="activeSale"
      :store-profile="storeProfile"
      :default-paper-width="selectedPaperWidth"
      @update:paper-width="selectedPaperWidth = $event"
    />
  </ion-page>
</template>

<script>
import { ref, onMounted, computed, watch, nextTick } from 'vue'
import { ProductRepository, CategoryRepository, salesRepo } from '../../db/repositories'
import { businessProfile } from '../../db/businessProfile'
import {
  IonPage, IonContent, IonIcon, IonSegment, IonSegmentButton,
  IonLabel, IonCard, IonCardContent, onIonViewWillEnter
} from '@ionic/vue'
import {
  addOutline, removeOutline, trashOutline, cartOutline, basketOutline,
  downloadOutline, calendarOutline, documentTextOutline, searchOutline as searchIcon
} from 'ionicons/icons'
import { readProductImage } from '../../composables/useProductImage'
import { showAppToast, showConfirm } from '../../composables/useAppDialog'
import * as XLSX from 'xlsx'
import { exportWorkbookToExcel } from '../../utils/excelExport'
import { getModernTooltip, formatCompactNumber, createAreaGradient } from '../../utils/chartThemes'
import CheckoutModal from './components/CheckoutModal.vue'
import ReceiptModal from './components/ReceiptModal.vue'
import {
  processPosCheckout,
  deletePosSaleWithRollback,
  formatPaymentMethodLabel
} from './composables/useCashierCheckout'

export default {
  name: 'CashierView',
  components: {
    IonPage, IonContent, IonIcon, IonSegment, IonSegmentButton,
    IonLabel, IonCard, IonCardContent, CheckoutModal, ReceiptModal
  },
  setup() {
    const activeTab = ref('pos')
    const salesPeriodDays = ref(7)
    const products = ref([])
    const categories = ref([])
    const salesHistory = ref([])

    watch(activeTab, (tab) => {
      if (tab === 'dashboard') {
        nextTick(() => {
          setTimeout(() => window.dispatchEvent(new Event('resize')), 50)
          setTimeout(() => window.dispatchEvent(new Event('resize')), 250)
        })
      }
    })

    // POS / Cart states
    const searchQuery = ref('')
    const selectedCategory = ref('all')
    const searchOutline = searchIcon
    const cart = ref([])
    const discountType = ref('percent')
    const discountValue = ref(0)
    const notes = ref('')

    // Checkout & Receipt modal states
    const checkoutModalVisible = ref(false)
    const checkingOut = ref(false)
    const receiptModalVisible = ref(false)
    const activeSale = ref(null)

    // History filters
    const historySearch = ref('')
    const historyMethodFilter = ref('')

    const formatPrice = (price) =>
      new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(price || 0))

    const getCategoryName = (catId) => {
      const cat = categories.value.find((c) => c.id === catId)
      return cat ? cat.name : 'Lainnya'
    }

    const loadData = async () => {
      const [catList, prodList, saleList] = await Promise.all([
        CategoryRepository.getAll(),
        ProductRepository.getAll(),
        salesRepo.getAll()
      ])

      await Promise.all(
        prodList.map(async (p) => {
          p.imageURL = p.image ? await readProductImage(p.image) : null
        })
      )

      categories.value = catList
      products.value = prodList
      salesHistory.value = saleList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

      // Sync latest product stock into active cart items
      cart.value = cart.value
        .map((c) => {
          const latest = prodList.find((p) => p.id === c.id)
          if (!latest || latest.stock <= 0) return null
          return {
            ...c,
            price: latest.price,
            costPrice: latest.costPrice || 0,
            stock: latest.stock,
            quantity: Math.min(c.quantity, latest.stock)
          }
        })
        .filter(Boolean)

      nextTick(() => {
        setTimeout(() => window.dispatchEvent(new Event('resize')), 100)
      })
    }

    // POS Products Filter
    const filteredProducts = computed(() => {
      const q = searchQuery.value.toLowerCase().trim()
      return products.value.filter((p) => {
        const matchesSearch = !q || (p.name || '').toLowerCase().includes(q)
        const matchesCategory = selectedCategory.value === 'all' || p.categoryId === selectedCategory.value
        return matchesSearch && matchesCategory
      })
    })

    // Sales History Filter & Lazy Load
    const filteredSales = computed(() => {
      const q = historySearch.value.toLowerCase().trim()
      return salesHistory.value.filter((s) => {
        if (historyMethodFilter.value && s.paymentMethod !== historyMethodFilter.value) return false
        if (!q) return true
        const invStr = `inv-${s.id}`
        const itemsStr = (s.items || []).map((it) => it.name).join(' ').toLowerCase()
        const custStr = (s.customerName || '').toLowerCase()
        const refStr = (s.paymentReference || '').toLowerCase()
        const noteStr = (s.notes || '').toLowerCase()
        return invStr.includes(q) || itemsStr.includes(q) || custStr.includes(q) || refStr.includes(q) || noteStr.includes(q)
      })
    })

    const salesLimit = ref(20)
    const displayedSales = computed(() => filteredSales.value.slice(0, salesLimit.value))
    const hasMoreSales = computed(() => displayedSales.value.length < filteredSales.value.length)
    const loadMoreSales = (ev) => {
      salesLimit.value += 20
      if (ev && ev.target) ev.target.complete()
    }

    watch([historySearch, historyMethodFilter], () => {
      salesLimit.value = 20
    })

    // Lazy load for POS products catalog
    const productLimit = ref(24)
    const displayedProducts = computed(() => filteredProducts.value.slice(0, productLimit.value))
    const hasMoreProducts = computed(() => displayedProducts.value.length < filteredProducts.value.length)
    const loadMoreProducts = (ev) => {
      productLimit.value += 24
      if (ev && ev.target) ev.target.complete()
    }

    watch([searchQuery, selectedCategory], () => {
      productLimit.value = 24
    })

    const storeProfile = businessProfile
    const currentTaxRate = computed(() => (storeProfile.value?.enableTax ? (storeProfile.value.taxRate || 0) : 0))
    const selectedPaperWidth = ref(storeProfile.value.receiptPaperWidth || '58mm')

    // Cart Calculations
    const cartCount = computed(() => cart.value.reduce((total, item) => total + item.quantity, 0))
    const subtotal = computed(() => cart.value.reduce((total, item) => total + item.price * item.quantity, 0))
    const discountAmount = computed(() => {
      if (discountType.value === 'percent') {
        const pct = Math.min(Math.max(discountValue.value || 0, 0), 100)
        return Math.round((subtotal.value * pct) / 100)
      }
      return Math.min(Math.max(discountValue.value || 0, 0), subtotal.value)
    })
    const tax = computed(() => Math.round((subtotal.value - discountAmount.value) * (currentTaxRate.value / 100)))
    const grandTotal = computed(() => Math.max(0, subtotal.value - discountAmount.value + tax.value))

    const addToCart = (product) => {
      const existing = cart.value.find((item) => item.id === product.id)
      const currentQty = existing ? existing.quantity : 0

      if (currentQty + 1 > product.stock) {
        showAppToast(`Stok tidak mencukupi! Tersedia ${product.stock} unit.`, 'warning')
        return
      }

      if (existing) {
        existing.quantity += 1
      } else {
        cart.value.push({
          id: product.id,
          name: product.name,
          price: product.price,
          costPrice: product.costPrice || 0,
          stock: product.stock,
          quantity: 1
        })
      }
    }

    const onSearchEnter = () => {
      if (filteredProducts.value.length === 1 && filteredProducts.value[0].stock > 0) {
        addToCart(filteredProducts.value[0])
        searchQuery.value = ''
      }
    }

    const clearCart = () => {
      cart.value = []
      discountValue.value = 0
      notes.value = ''
    }

    const updateQty = (productId, delta) => {
      const item = cart.value.find((c) => c.id === productId)
      if (!item) return
      if (delta > 0) {
        if (item.quantity + 1 > item.stock) {
          showAppToast(`Stok tidak mencukupi! Tersedia ${item.stock} unit.`, 'warning')
          return
        }
        item.quantity += 1
      } else {
        item.quantity -= 1
        if (item.quantity <= 0) removeFromCart(item.id)
      }
    }

    const setQty = (productId, rawVal) => {
      const item = cart.value.find((c) => c.id === productId)
      if (!item) return
      const parsed = Math.floor(Number(rawVal))
      if (!parsed || parsed <= 0) {
        removeFromCart(item.id)
        return
      }
      if (parsed > item.stock) {
        item.quantity = item.stock
        showAppToast(`Maksimal stok tersedia: ${item.stock} unit.`, 'warning')
        return
      }
      item.quantity = parsed
    }

    const removeFromCart = (itemOrId) => {
      const id = typeof itemOrId === 'object' && itemOrId !== null ? itemOrId.id : itemOrId
      cart.value = cart.value.filter((c) => c.id !== id)
    }

    const openCheckout = () => {
      if (cart.value.length === 0) {
        showAppToast('Keranjang belanja masih kosong!', 'warning')
        return
      }
      checkoutModalVisible.value = true
    }

    const handleCheckoutConfirm = async (paymentDetails) => {
      if (checkingOut.value) return
      checkingOut.value = true
      try {
        const savedSale = await processPosCheckout({
          cartItems: cart.value,
          subtotal: subtotal.value,
          discountValue: discountValue.value,
          discountType: discountType.value,
          discountAmount: discountAmount.value,
          taxAmount: tax.value,
          taxRate: currentTaxRate.value,
          grandTotal: grandTotal.value,
          paymentMethod: paymentDetails.paymentMethod,
          amountPaid: paymentDetails.amountPaid,
          targetAccountId: paymentDetails.targetAccountId,
          targetAccountName: paymentDetails.targetAccountName,
          paymentReference: paymentDetails.paymentReference,
          customerId: paymentDetails.customerId,
          customerName: paymentDetails.customerName,
          customerPhone: paymentDetails.customerPhone,
          dueDate: paymentDetails.dueDate,
          notes: notes.value,
          paperWidth: selectedPaperWidth.value,
          cashierName: storeProfile.value?.ownerName || 'Kasir'
        })

        activeSale.value = savedSale
        clearCart()
        checkoutModalVisible.value = false
        await loadData()
        showAppToast('Transaksi berhasil disimpan!', 'success')
        receiptModalVisible.value = true
      } catch (err) {
        console.error('Checkout error:', err)
        showAppToast(err?.message || 'Gagal memproses transaksi.', 'danger')
      } finally {
        checkingOut.value = false
      }
    }

    const openReceipt = (sale) => {
      activeSale.value = sale
      receiptModalVisible.value = true
    }

    const confirmDeleteSale = async (sale) => {
      const ok = await showConfirm({
        title: `Hapus Nota INV-${sale.id}`,
        message: 'Transaksi akan dihapus beserta pengembalian stok produk, mutasi tabungan, dan catatan kasbon terkait. Lanjutkan?',
        confirmText: 'Ya, Hapus & Pulihkan',
        variant: 'danger'
      })
      if (!ok) return

      try {
        await deletePosSaleWithRollback(sale, true)
        await loadData()
        showAppToast(`Transaksi INV-${sale.id} dihapus & stok dikembalikan.`, 'warning')
      } catch (err) {
        console.error('Failed to delete sale:', err)
        showAppToast('Gagal menghapus transaksi.', 'danger')
      }
    }

    const formatPaymentMethod = (method) => formatPaymentMethodLabel(method)

    const formatDateTime = (isoString) => {
      if (!isoString) return ''
      const date = new Date(isoString)
      return `${date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })} ${date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`
    }

    const toLocalDateStr = (d) => {
      const dt = d instanceof Date ? d : new Date(d)
      if (isNaN(dt.getTime())) return ''
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    }

    const kpiMetrics = computed(() => {
      const now = new Date()
      const todayStr = toLocalDateStr(now)
      const currentMonth = now.getMonth()
      const currentYear = now.getFullYear()

      const todaySales = salesHistory.value.filter((s) => s.createdAt && toLocalDateStr(s.createdAt) === todayStr)
      const monthSales = salesHistory.value.filter((s) => {
        const d = new Date(s.createdAt)
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear
      })

      const salesTodaySum = todaySales.reduce((sum, s) => sum + Number(s.totalAmount || 0), 0)
      const salesMonthSum = monthSales.reduce((sum, s) => sum + Number(s.totalAmount || 0), 0)
      const totalRevenue = salesHistory.value.reduce((sum, s) => sum + Number(s.totalAmount || 0), 0)
      const avgBasketVal = salesHistory.value.length > 0 ? Math.round(totalRevenue / salesHistory.value.length) : 0
      const activeReceivable = salesHistory.value
        .filter((s) => s.paymentMethod === 'credit' && (s.remainingAmount || 0) > 0)
        .reduce((sum, s) => sum + Number(s.remainingAmount || 0), 0)

      return {
        salesToday: salesTodaySum,
        countToday: todaySales.length,
        salesMonth: salesMonthSum,
        countMonth: monthSales.length,
        avgBasket: avgBasketVal,
        activeReceivable
      }
    })

    const topProducts = computed(() => {
      const map = {}
      salesHistory.value.forEach((sale) => {
        ;(sale.items || []).forEach((item) => {
          if (!map[item.name]) {
            map[item.name] = { name: item.name, qtySold: 0, revenue: 0 }
          }
          map[item.name].qtySold += item.quantity
          map[item.name].revenue += item.price * item.quantity
        })
      })

      return Object.values(map)
        .sort((a, b) => b.qtySold - a.qtySold)
        .slice(0, 5)
    })

    const hasSalesData = computed(() => {
      const today = new Date()
      for (let i = salesPeriodDays.value - 1; i >= 0; i--) {
        const d = new Date()
        d.setDate(today.getDate() - i)
        const dateStr = toLocalDateStr(d)
        const dayTotal = salesHistory.value
          .filter((s) => s.createdAt && toLocalDateStr(s.createdAt) === dateStr)
          .reduce((sum, s) => sum + (s.totalAmount || 0), 0)
        if (dayTotal > 0) return true
      }
      return false
    })

    const salesChartOption = computed(() => {
      const categoriesData = []
      const seriesData = []
      const today = new Date()
      const totalDays = salesPeriodDays.value

      for (let i = totalDays - 1; i >= 0; i--) {
        const d = new Date()
        d.setDate(today.getDate() - i)
        const dateStr = toLocalDateStr(d)
        categoriesData.push(
          totalDays > 14
            ? d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
            : d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' })
        )

        const dayTotal = salesHistory.value
          .filter((s) => s.createdAt && toLocalDateStr(s.createdAt) === dateStr)
          .reduce((sum, s) => sum + (s.totalAmount || 0), 0)
        seriesData.push(Number.isFinite(dayTotal) ? dayTotal : 0)
      }

      return {
        color: ['#6366f1'],
        tooltip: getModernTooltip((params) => {
          const item = Array.isArray(params) ? params[0] : params
          return `<div style="font-weight:600;margin-bottom:4px;">${item?.name || ''}</div>
          <div style="color:#a5b4fc;font-weight:bold;">${formatPrice(item?.value || 0)}</div>`
        }),
        grid: { top: '12%', left: '2%', right: '4%', bottom: '8%', containLabel: true },
        xAxis: {
          type: 'category',
          data: categoriesData,
          axisLine: { lineStyle: { color: '#e2e8f0' } },
          axisTick: { show: false },
          axisLabel: { color: '#64748b', fontSize: 11, fontWeight: 500 }
        },
        yAxis: {
          type: 'value',
          splitLine: { lineStyle: { type: 'dashed', color: '#f1f5f9' } },
          axisLabel: {
            color: '#64748b',
            fontSize: 10,
            formatter: (val) => formatCompactNumber(val)
          }
        },
        series: [
          {
            name: 'Omset Penjualan',
            type: 'line',
            smooth: 0.35,
            showSymbol: true,
            symbol: 'circle',
            symbolSize: 6,
            lineStyle: { width: 3, color: '#6366f1' },
            itemStyle: { color: '#6366f1', borderColor: '#ffffff', borderWidth: 2 },
            areaStyle: { color: createAreaGradient('#6366f1') },
            data: seriesData
          }
        ]
      }
    })

    const exportExcel = async () => {
      if (salesHistory.value.length === 0) {
        showAppToast('Tidak ada data transaksi untuk diekspor!', 'warning')
        return
      }

      const rows = []
      salesHistory.value.forEach((sale) => {
        ;(sale.items || []).forEach((item) => {
          rows.push({
            'ID Transaksi': `INV-${sale.id}`,
            Tanggal: formatDateTime(sale.createdAt),
            Kasir: sale.cashierName || storeProfile.value?.ownerName || 'Kasir',
            Pelanggan: sale.customerName || 'Pelanggan Umum',
            'Cara Bayar': formatPaymentMethod(sale.paymentMethod),
            'Status Bayar': sale.paymentStatus || 'paid',
            'Akun Tujuan': sale.targetAccountName || '-',
            'No. Referensi': sale.paymentReference || '-',
            'Nama Produk': item.name,
            'Harga Satuan': item.price,
            Jumlah: item.quantity,
            'Subtotal Item': item.price * item.quantity,
            'Diskon (IDR)': sale.discountAmount || 0,
            'Pajak (PPN)': sale.taxAmount || 0,
            'Total Akhir': sale.totalAmount,
            Dibayar: sale.amountPaid,
            Kembalian: sale.changeAmount,
            'Sisa Piutang': sale.remainingAmount || 0,
            Catatan: sale.notes || ''
          })
        })
      })

      const worksheet = XLSX.utils.json_to_sheet(rows)
      const workbook = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Penjualan_Kasir')

      const maxWidth = rows.reduce((w, r) => Math.max(w, Object.keys(r).length), 10)
      worksheet['!cols'] = Array(maxWidth).fill({ wch: 18 })

      await exportWorkbookToExcel(workbook, `Laporan_Kasir_SME_${toLocalDateStr(new Date())}.xlsx`)
      showAppToast('Laporan Excel berhasil diunduh!', 'success')
    }

    onMounted(loadData)
    onIonViewWillEnter(loadData)

    return {
      activeTab,
      products,
      categories,
      salesHistory,
      searchQuery,
      selectedCategory,
      cart,
      discountType,
      discountValue,
      selectedPaperWidth,
      notes,
      checkoutModalVisible,
      checkingOut,
      receiptModalVisible,
      activeSale,
      historySearch,
      historyMethodFilter,
      filteredSales,
      formatPrice,
      getCategoryName,
      filteredProducts,
      displayedProducts,
      hasMoreProducts,
      loadMoreProducts,
      displayedSales,
      hasMoreSales,
      loadMoreSales,
      cartCount,
      subtotal,
      discountAmount,
      tax,
      grandTotal,
      addToCart,
      onSearchEnter,
      clearCart,
      updateQty,
      setQty,
      removeFromCart,
      openCheckout,
      handleCheckoutConfirm,
      openReceipt,
      confirmDeleteSale,
      formatPaymentMethod,
      formatDateTime,
      kpiMetrics,
      topProducts,
      hasSalesData,
      salesChartOption,
      salesPeriodDays,
      exportExcel,
      addOutline,
      removeOutline,
      trashOutline,
      cartOutline,
      basketOutline,
      downloadOutline,
      calendarOutline,
      documentTextOutline,
      searchOutline,
      storeProfile,
      currentTaxRate
    }
  }
}
</script>

<style scoped>
.pos-thumb {
  width: 50px;
  height: 50px;
}

.cart-qty-input {
  width: 44px;
  min-height: 26px;
  font-size: 0.8rem;
}
</style>
