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
          <!-- Right side: Shopping Cart -->
          <div class="col-12 col-lg-4">
            <div class="mobile-card container-padded m-0">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h5 class="fw-bold text-dark mb-0">Keranjang Belanja</h5>
                <AppButton v-if="cart.length > 0" variant="ghost-danger" size="sm" @click="clearCart">
                  Kosongkan
                </AppButton>
              </div>

              <!-- Cart Item List -->
              <div v-if="cart.length === 0" class="text-center py-5 text-muted">
                <ion-icon :icon="cartOutline" style="font-size: 3rem;" class="mb-2" />
                <p>Keranjang belanja masih kosong.</p>
              </div>

              <div v-else class="cart-items-wrap mb-3">
                <div v-for="item in cart" :key="item.id" class="cart-item-card mb-2 p-2 border rounded d-flex justify-content-between align-items-center">
                  <div class="cart-item-info">
                    <h6 class="fw-bold text-dark mb-0 text-truncate" style="max-width: 140px;">{{ item.name }}</h6>
                    <small class="text-muted">{{ formatPrice(item.price) }}</small>
                  </div>
                  <div class="cart-item-qty d-flex align-items-center gap-1">
                    <AppButton variant="outline-secondary" size="xs" :icon="removeOutline" icon-only title="Kurangi" @click="updateQty(item.id, -1)" />
                    <span class="fw-bold mx-1">{{ item.quantity }}</span>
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

                <!-- Discount Section with % / Rp Toggle & Presets (M-02) -->
                <div class="mb-2 p-2 bg-white rounded border">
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

                  <!-- Quick Discount Presets -->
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

                <!-- Pajak / PPN Otomatis dari Pengaturan Toko -->
                <div v-if="storeProfile.enableTax && currentTaxRate > 0" class="d-flex justify-content-between align-items-center mb-1 text-muted small">
                  <span class="d-flex align-items-center gap-1">
                    <span>Pajak / PPN ({{ currentTaxRate }}%)</span>
                    <span class="badge bg-light text-secondary border px-1" style="font-size: 0.65rem;" title="Otomatis diterapkan dari Profil Toko">Otomatis</span>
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
                    Bayar Sekarang
                  </AppButton>
                </div>
              </div>

            </div>
          </div>

          <!-- Left side: Products catalog -->
          <div class="col-12 col-lg-8">
            
        <!-- Filters & Search -->
        <div class="d-flex flex-column flex-lg-row align-items-lg-center justify-content-lg-between gap-2 mb-3">
          <!-- Search input -->
          <div class="w-100 search-container">
            <SearchInput 
              v-model="searchQuery" 
              placeholder="Cari produk..." 
              size="sm" 
            />
          </div>

          <!-- Category filter chips -->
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

            <!-- Products Grid -->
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
                  <div class="d-flex align-items-center justify-content-between h-100">
                    <div class="d-flex align-items-center gap-3" style="max-width: 65%;">
                      <div class="rounded-3 bg-light overflow-hidden flex-shrink-0" style="width: 50px; height: 50px; display: grid; place-items: center;">
                        <img v-if="product.imageURL" :src="product.imageURL" :alt="product.name" style="width: 100%; height: 100%; object-fit: cover;" />
                        <ion-icon v-else :icon="basketOutline" style="font-size: 1.5rem; color: #adb5bd;" />
                      </div>
                      <div class="text-truncate">
                        <h6 class="fw-bold text-dark mb-1 text-truncate medium">{{ product.name }}</h6>
                        <span class="badge bg-secondary mb-0 small">{{ getCategoryName(product.categoryId) }}</span>
                      </div>
                    </div>

                    <div class="text-end">
                      <span class="text-indigo fw-bold d-block mb-1" style="font-size: 0.85rem;">{{ formatPrice(product.price) }}</span>
                      <span v-if="product.stock === 0" class="badge bg-danger fs-6 px-2 py-1">Habis</span>
                      <span v-else-if="product.stock <= 5" class="badge bg-warning text-dark fs-6 px-2 py-1">Sisa {{ product.stock }}</span>
                      <span v-else class="badge bg-success medium px-2 py-1">Stok: {{ product.stock }}</span>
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
        <!-- Dashboard Metrics KPI Card -->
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
              subtitle="Seluruh transaksi"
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
                <div style="min-height: 250px;" class="d-flex flex-column justify-content-center">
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
        <!-- Actions & Export -->
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h6 class="fw-bold text-dark mb-0">Daftar Transaksi</h6>
          <AppButton variant="success" size="sm" :icon="downloadOutline" @click="exportExcel">
            Export Excel
          </AppButton>
        </div>

        <EmptyState
          v-if="salesHistory.length === 0"
          :icon="calendarOutline"
          title="Belum Ada Riwayat Transaksi"
          message="Belum ada riwayat transaksi penjualan yang tercatat."
        />

        <!-- Transaction Cards -->
        <div v-else class="row g-2 mb-2">
          <div 
            v-for="sale in displayedSales" 
            :key="sale.id" 
            class="col-12 col-sm-6 col-lg-4"
          >
            <div class="mobile-card container-padded m-0 h-100 border-start border-4 border-teal">
              <div class="d-flex justify-content-between align-items-start mb-2">
                <div>
                  <span class="badge bg-indigo mb-1 me-1">INV-{{ sale.id }}</span>
                  <span class="badge bg-secondary mb-1">{{ formatPaymentMethod(sale.paymentMethod) }}</span>
                  <h6 class="fw-bold text-dark mb-0">{{ formatDateTime(sale.createdAt) }}</h6>
                </div>
                <div class="d-flex gap-1">
                  <AppButton variant="ghost-primary" size="sm" :icon="documentTextOutline" title="Lihat Struk" @click="openReceipt(sale)">
                    Detail
                  </AppButton>
                  <AppButton variant="ghost-danger" size="sm" icon-only :icon="trashOutline" title="Hapus" @click="confirmDeleteSale(sale.id)" />
                </div>
              </div>

              <div class="mt-2 text-muted small">
                <strong>Item:</strong>
                <div v-for="(item, idx) in sale.items" :key="idx" class="d-flex justify-content-between">
                  <span>{{ item.name }} x{{ item.quantity }}</span>
                  <span>{{ formatPrice(item.price * item.quantity) }}</span>
                </div>
              </div>

              <div class="d-flex justify-content-between fw-bold text-dark border-top pt-2 mt-2" style="font-size: 0.95rem;">
                <span>Total Akhir:</span>
                <span class="text-indigo">{{ formatPrice(sale.totalAmount) }}</span>
              </div>

              <div v-if="sale.notes" class="mt-2 p-2 bg-light rounded text-muted" style="font-size: 0.8rem; font-style: italic;">
                "{{ sale.notes }}"
              </div>
            </div>
          </div>

          <LoadMoreFooter
            v-if="activeTab === 'riwayat'"
            :has-more="hasMoreSales"
            :displayed-count="displayedSales.length"
            :total-count="salesHistory.length"
            item-name="riwayat transaksi"
            @load-more="loadMoreSales"
          />
        </div>
      </div>
    </ion-content>

    <!-- CHECKOUT PAYMENT MODAL -->
    <ion-modal ref="checkoutModal" :is-open="checkoutModalVisible" @didDismiss="checkoutModalVisible = false">
      <AppModalHeader title="Pembayaran POS" @close="checkoutModalVisible = false" />

      <ion-content class="ion-padding bg-light">
        <div class="mobile-card p-3 mb-4">
          <div class="text-center py-3">
            <small class="text-muted d-block">TOTAL PEMBAYARAN</small>
            <div class="fs-2 fw-black text-indigo">{{ formatPrice(grandTotal) }}</div>
          </div>
        </div>

        <div class="mobile-card p-3 mb-4">
          <AppOptionGroup
            v-model="paymentMethod"
            label="Metode Pembayaran (M-01)"
            layout="grid"
            :columns="2"
            :options="[
              { label: 'Tunai', emoji: '💵', value: 'cash', activeVariant: 'teal' },
              { label: 'QRIS', emoji: '📱', value: 'qris', activeVariant: 'teal' },
              { label: 'Transfer', emoji: '🏦', value: 'transfer', activeVariant: 'teal' },
              { label: 'Debit/Kartu', emoji: '💳', value: 'card', activeVariant: 'teal' }
            ]"
            @change="amountPaid = grandTotal"
          />

          <div v-if="paymentMethod === 'cash'">
            <NumberInput
              v-model="amountPaid"
              label="Uang Diterima (Tunai)"
              input-class="form-control app-control fs-6 fw-bold text-dark"
            />

            <!-- Enhanced Quick Cash Buttons (B-02) -->
            <div class="mb-3">
              <div class="d-flex flex-wrap gap-2">
                <AppButton variant="primary" size="sm" @click="amountPaid = grandTotal">Uang Pas</AppButton>
                <AppButton variant="warning" size="sm" @click="roundUpCash">Bulatkan</AppButton>
                <AppButton variant="outline" size="sm" @click="addQuickCash(10000)">+10k</AppButton>
                <AppButton variant="outline" size="sm" @click="addQuickCash(20000)">+20k</AppButton>
                <AppButton variant="outline" size="sm" @click="addQuickCash(50000)">+50k</AppButton>
                <AppButton variant="outline" size="sm" @click="amountPaid = 50000">50k</AppButton>
                <AppButton variant="outline" size="sm" @click="amountPaid = 100000">100k</AppButton>
                <AppButton variant="outline" size="sm" @click="amountPaid = 200000">200k</AppButton>
              </div>
            </div>

            <!-- Change display -->
            <div class="d-flex justify-content-between align-items-center p-3 rounded" :class="changeAmount >= 0 ? 'bg-success-light' : 'bg-danger-light'">
              <span class="fw-semibold text-dark">Kembalian:</span>
              <span class="fs-6 fw-black" :class="changeAmount >= 0 ? 'text-success' : 'text-danger'">
                {{ changeAmount >= 0 ? formatPrice(changeAmount) : 'Kurang ' + formatPrice(Math.abs(changeAmount)) }}
              </span>
            </div>
          </div>

          <div v-else class="alert-info-box mt-2">
            <div class="d-flex gap-2">
              <span>💳</span>
              <div class="text-xs text-primary">
                <strong>QRIS atau Kartu:</strong> Nominal pembayaran akan disamakan secara otomatis sesuai tagihan ({{ formatPrice(grandTotal) }}). Pastikan pembayaran eksternal telah berhasil sebelum menekan tombol Selesai.
              </div>
            </div>
          </div>
        </div>
      </ion-content>

      <AppModalFooter
        layout="single"
        submit-text="Selesaikan Transaksi"
        :disabled="amountPaid < grandTotal"
        @submit="completeCheckout"
      />
    </ion-modal>

    <!-- DETAILED RECEIPT / STRUK MODAL -->
    <ion-modal ref="receiptModal" :is-open="receiptModalVisible" @didDismiss="receiptModalVisible = false">
      <AppModalHeader title="Struk Penjualan" @close="receiptModalVisible = false" />

      <ion-content class="ion-padding bg-light">
        <!-- Paper Size Selector (B-01) -->
        <div class="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom gap-2">
          <span class="text-xs text-muted fw-semibold">Format Lebar Kertas Struk:</span>
          <AppOptionGroup
            v-model="selectedPaperWidth"
            size="sm"
            no-margin
            :options="[
              { label: '58mm (Kecil)', value: '58mm' },
              { label: '80mm (Lebar)', value: '80mm' }
            ]"
          />
        </div>

        <div v-if="activeSale" class="receipt-box-card mobile-card p-4">
          <!-- Receipt Print Header -->
          <div class="text-center border-bottom pb-3 mb-3">
            <h4 class="fw-black mb-1 text-dark">{{ storeProfile.storeName }}</h4>
            <p class="text-muted small mb-0">{{ storeProfile.address }}</p>
            <p class="text-muted small mb-0" v-if="storeProfile.phone">Telp/WA: {{ storeProfile.phone }}</p>
            <div class="badge bg-indigo mt-1">INV-{{ activeSale.id }}</div>
          </div>

          <!-- Invoice Details -->
          <div class="mb-3 small text-dark">
            <div class="d-flex justify-content-between mb-1">
              <span>Tanggal:</span>
              <span class="fw-semibold">{{ formatDateTime(activeSale.createdAt) }}</span>
            </div>
            <div class="d-flex justify-content-between mb-1">
              <span>Metode:</span>
              <span class="fw-semibold">{{ formatPaymentMethod(activeSale.paymentMethod) }}</span>
            </div>
          </div>

          <!-- Items list -->
          <div class="border-bottom pb-2 mb-3">
            <div v-for="item in activeSale.items" :key="item.productId" class="d-flex justify-content-between py-1 text-dark" style="font-size: 0.9rem;">
              <div>
                <span class="fw-bold">{{ item.name }}</span>
                <div class="text-muted small">{{ formatPrice(item.price) }} x {{ item.quantity }}</div>
              </div>
              <span class="fw-semibold">{{ formatPrice(item.price * item.quantity) }}</span>
            </div>
          </div>

          <!-- Calculation -->
          <div class="mb-3 text-dark" style="font-size: 0.92rem;">
            <div class="d-flex justify-content-between mb-1">
              <span>Subtotal:</span>
              <span>{{ formatPrice(activeSale.subtotal || getSaleSubtotal(activeSale)) }}</span>
            </div>
            <div class="d-flex justify-content-between mb-1 text-danger" v-if="activeSale.discountAmount > 0 || getSaleDiscount(activeSale) > 0">
              <span>Diskon{{ activeSale.discountType === 'fixed' ? '' : ` (${activeSale.discount || 0}%)` }}:</span>
              <span>-{{ formatPrice(activeSale.discountAmount || getSaleDiscount(activeSale)) }}</span>
            </div>
            <div class="d-flex justify-content-between mb-1" v-if="(activeSale.taxAmount || getSaleTax(activeSale)) > 0">
              <span>Pajak ({{ activeSale.taxRate !== undefined ? activeSale.taxRate : (storeProfile.enableTax ? storeProfile.taxRate : 0) }}%):</span>
              <span>{{ formatPrice(activeSale.taxAmount || getSaleTax(activeSale)) }}</span>
            </div>
            <div class="d-flex justify-content-between border-top pt-2 fw-black fs-5">
              <span>Total Akhir:</span>
              <span class="text-indigo">{{ formatPrice(activeSale.totalAmount) }}</span>
            </div>
            <div class="d-flex justify-content-between text-muted mt-2 small">
              <span>Bayar:</span>
              <span>{{ formatPrice(activeSale.amountPaid) }}</span>
            </div>
            <div class="d-flex justify-content-between text-muted small">
              <span>Kembali:</span>
              <span>{{ formatPrice(activeSale.changeAmount) }}</span>
            </div>
          </div>

          <div v-if="activeSale.notes" class="alert-info-box mb-3 py-2 px-3">
            <small class="d-block text-muted">Catatan:</small>
            <span class="text-dark small">"{{ activeSale.notes }}"</span>
          </div>

          <!-- Footer -->
          <div class="text-center pt-3 border-top text-muted small">
            <p class="mb-0 fw-semibold">{{ storeProfile.receiptHeader || 'Terima Kasih atas Kunjungan Anda!' }}</p>
            <p>{{ storeProfile.receiptFooter || 'Barang yang sudah dibeli tidak dapat ditukar.' }}</p>
          </div>
        </div>

        <div class="px-2 pb-4 d-flex flex-column gap-2">
          <AppInput
            v-model="customerWaNumber"
            type="tel"
            prefix="No. WA (Opsional)"
            placeholder="08123456789"
            no-margin
          />
          <AppButton variant="success" size="lg" block :icon="logoWhatsapp" @click="shareReceiptWhatsApp">
            Kirim Struk ke WhatsApp
          </AppButton>
          <AppButton variant="primary" size="lg" block :icon="printOutline" @click="printReceipt">
            Cetak Struk
          </AppButton>
        </div>
      </ion-content>
    </ion-modal>

    <!-- Hapus Sale Alert -->
    <ion-alert
      :is-open="deleteSaleId !== null"
      header="Hapus Transaksi"
      message="Apakah Anda yakin ingin menghapus catatan transaksi ini? Stok tidak akan dikembalikan otomatis."
      :buttons="[
        { text: 'Batal', role: 'cancel', handler: cancelDeleteSale },
        { text: 'Hapus', role: 'destructive', handler: deleteSale }
      ]"
      @didDismiss="cancelDeleteSale"
    />

    <!-- Hidden Receipt Print Div -->
    <div id="print-section" class="d-none">
      <div v-if="activeSale" :style="{ fontFamily: 'monospace', width: selectedPaperWidth === '58mm' ? '210px' : '300px', padding: selectedPaperWidth === '58mm' ? '8px' : '18px', color: 'black', background: 'white', fontSize: selectedPaperWidth === '58mm' ? '10px' : '12px', lineHeight: '1.3' }">
        <div style="text-align: center; border-bottom: 1px dashed black; padding-bottom: 8px; margin-bottom: 8px;">
          <h3 :style="{ margin: '0 0 4px', fontSize: selectedPaperWidth === '58mm' ? '13px' : '16px' }">{{ storeProfile.storeName.toUpperCase() }}</h3>
          <p style="margin: 0;">{{ storeProfile.address }}</p>
          <p style="margin: 0;" v-if="storeProfile.phone">Telp/WA: {{ storeProfile.phone }}</p>
          <p style="margin: 4px 0 0;">INV-{{ activeSale.id }}</p>
        </div>

        <div style="margin-bottom: 10px;">
          <div style="display: flex; justify-content: space-between;">
            <span>Tgl:</span>
            <span>{{ formatDateTime(activeSale.createdAt) }}</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>Kasir:</span>
            <span>Administrator</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>Cara Bayar:</span>
            <span>{{ formatPaymentMethod(activeSale.paymentMethod) }}</span>
          </div>
        </div>

        <div style="border-bottom: 1px dashed black; padding-bottom: 10px; margin-bottom: 10px;">
          <div v-for="item in activeSale.items" :key="item.productId" style="margin-bottom: 8px;">
            <div style="font-weight: bold;">{{ item.name }}</div>
            <div style="display: flex; justify-content: space-between;">
              <span>{{ formatPrice(item.price) }} x{{ item.quantity }}</span>
              <span>{{ formatPrice(item.price * item.quantity) }}</span>
            </div>
          </div>
        </div>

        <div style="border-bottom: 1px dashed black; padding-bottom: 10px; margin-bottom: 10px;">
          <div style="display: flex; justify-content: space-between;">
            <span>Subtotal:</span>
            <span>{{ formatPrice(activeSale.subtotal || getSaleSubtotal(activeSale)) }}</span>
          </div>
          <div style="display: flex; justify-content: space-between; color: red;" v-if="activeSale.discountAmount > 0 || getSaleDiscount(activeSale) > 0">
            <span>Diskon{{ activeSale.discountType === 'fixed' ? '' : ` (${activeSale.discount || 0}%)` }}:</span>
            <span>-{{ formatPrice(activeSale.discountAmount || getSaleDiscount(activeSale)) }}</span>
          </div>
          <div style="display: flex; justify-content: space-between;" v-if="(activeSale.taxAmount || getSaleTax(activeSale)) > 0">
            <span>Pajak ({{ activeSale.taxRate !== undefined ? activeSale.taxRate : (storeProfile.enableTax ? storeProfile.taxRate : 0) }}%):</span>
            <span>{{ formatPrice(activeSale.taxAmount || getSaleTax(activeSale)) }}</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 14px; margin-top: 5px;">
            <span>TOTAL:</span>
            <span>{{ formatPrice(activeSale.totalAmount) }}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-top: 5px;">
            <span>Bayar:</span>
            <span>{{ formatPrice(activeSale.amountPaid) }}</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>Kembali:</span>
            <span>{{ formatPrice(activeSale.changeAmount) }}</span>
          </div>
        </div>

        <div v-if="activeSale.notes" style="margin-bottom: 10px; font-style: italic; border-bottom: 1px dashed black; padding-bottom: 5px;">
          Catatan: "{{ activeSale.notes }}"
        </div>

        <div style="text-align: center;">
          <p style="margin: 0; font-weight: bold;">Terima Kasih!</p>
          <p style="margin: 0;">Barang yang sudah dibeli tidak dapat ditukar.</p>
        </div>
      </div>
    </div>
  </ion-page>
</template>

<script>
import { ref, onMounted, computed, defineAsyncComponent, watch, nextTick } from 'vue'
import { ProductRepository, CategoryRepository, salesRepo, stockMutationsRepo } from '../../db/repositories'
import { businessProfile, BusinessProfileRepository } from '../../db/businessProfile'
import { IonPage, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, IonSegment, IonSegmentButton, IonLabel, IonButtons, IonBackButton, IonModal, IonAlert, toastController, IonGrid, IonRow, IonCol, IonCard, IonCardContent, onIonViewWillEnter, IonInfiniteScroll, IonInfiniteScrollContent } from '@ionic/vue';
import { addOutline, removeOutline, trashOutline, cartOutline, basketOutline, printOutline, downloadOutline, calendarOutline, documentTextOutline, logoWhatsapp, searchOutline as searchIcon } from 'ionicons/icons';
import { readProductImage } from '../../composables/useProductImage';
import * as XLSX from 'xlsx';
import { exportWorkbookToExcel } from '../../utils/excelExport';
import { getModernTooltip, formatCompactNumber, createAreaGradient } from '../../utils/chartThemes';

export default {
  name: 'CashierView',
  components: { 
    IonPage, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, 
    IonSegment, IonSegmentButton, IonLabel, IonButtons, IonBackButton, IonModal, IonAlert,
    IonGrid, IonRow, IonCol, IonCard, IonCardContent,
    IonInfiniteScroll, IonInfiniteScrollContent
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
          setTimeout(() => {
            window.dispatchEvent(new Event('resize'))
          }, 50)
          setTimeout(() => {
            window.dispatchEvent(new Event('resize'))
          }, 250)
        })
      }
    })

    // POS/Cart states
    const searchQuery = ref('')
    const selectedCategory = ref('all')
    // expose icon for template
    const searchOutline = searchIcon;
    const cart = ref([])
    const discountType = ref('percent') // 'percent' | 'fixed'
    const discountValue = ref(0)
    const discount = discountValue // backward compat
    const notes = ref('')

    // Checkout modal states
    const checkoutModalVisible = ref(false)
    const paymentMethod = ref('cash')
    const amountPaid = ref(0)

    // Detailed receipt modal states
    const receiptModalVisible = ref(false)
    const activeSale = ref(null)
    const deleteSaleId = ref(null)

    const formatPrice = (price) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(price)

    const getCategoryName = (catId) => {
      const cat = categories.value.find(c => c.id === catId)
      return cat ? cat.name : 'Lainnya'
    }

    const loadData = async () => {
      categories.value = await CategoryRepository.getAll()
      const data = await ProductRepository.getAll()
      await Promise.all(data.map(async (p) => {
        if (p.image) {
          p.imageURL = await readProductImage(p.image)
        } else {
          p.imageURL = null
        }
      }))
      products.value = data
      salesHistory.value = (await salesRepo.getAll()).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      nextTick(() => {
        setTimeout(() => {
          window.dispatchEvent(new Event('resize'))
        }, 100)
      })
    }

    // POS Products Filter
    const filteredProducts = computed(() => {
      return products.value.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(searchQuery.value.toLowerCase())
        const matchesCategory = selectedCategory.value === 'all' || p.categoryId === selectedCategory.value
        return matchesSearch && matchesCategory
      })
    })

    // Lazy load state for sales history
    const salesLimit = ref(20)
    const displayedSales = computed(() => {
      return salesHistory.value.slice(0, salesLimit.value)
    })
    const hasMoreSales = computed(() => {
      return displayedSales.value.length < salesHistory.value.length
    })
    const loadMoreSales = (ev) => {
      salesLimit.value += 20
      if (ev && ev.target) {
        ev.target.complete()
      }
    }

    // Lazy load state for POS products catalog
    const productLimit = ref(24)
    const displayedProducts = computed(() => {
      return filteredProducts.value.slice(0, productLimit.value)
    })
    const hasMoreProducts = computed(() => {
      return displayedProducts.value.length < filteredProducts.value.length
    })
    const loadMoreProducts = (ev) => {
      productLimit.value += 24
      if (ev && ev.target) {
        ev.target.complete()
      }
    }

    watch([searchQuery, selectedCategory], () => {
      productLimit.value = 24
    })

    const storeProfile = businessProfile
    const currentTaxRate = computed(() => (storeProfile.value?.enableTax ? (storeProfile.value.taxRate || 0) : 0))
    const selectedPaperWidth = ref(storeProfile.value.receiptPaperWidth || '58mm')
    const customerWaNumber = ref('')

    // Cart Calculations
    const cartCount = computed(() => cart.value.reduce((total, item) => total + item.quantity, 0))
    const subtotal = computed(() => cart.value.reduce((total, item) => total + (item.price * item.quantity), 0))
    const discountAmount = computed(() => {
      if (discountType.value === 'percent') {
        const pct = Math.min(Math.max(discountValue.value || 0, 0), 100)
        return Math.round((subtotal.value * pct) / 100)
      } else {
        return Math.min(Math.max(discountValue.value || 0, 0), subtotal.value)
      }
    })
    const tax = computed(() => Math.round((subtotal.value - discountAmount.value) * (currentTaxRate.value / 100)))
    const grandTotal = computed(() => Math.max(0, subtotal.value - discountAmount.value + tax.value))
    const changeAmount = computed(() => amountPaid.value - grandTotal.value)

    const roundUpCash = () => {
      if (grandTotal.value <= 0) return
      const step = grandTotal.value >= 100000 ? 50000 : 10000
      amountPaid.value = Math.ceil(grandTotal.value / step) * step
    }

    const showToast = async (msg, color = 'success') => {
      const toast = await toastController.create({
        message: msg,
        duration: 2000,
        color: color,
        position: 'top'
      })
      await toast.present()
    }

    const addToCart = (product, isIncreaseOnly = false) => {
      const existing = cart.value.find(item => item.id === product.id)
      const currentQty = existing ? existing.quantity : 0
      
      if (currentQty + 1 > product.stock) {
        showToast(`Stok tidak mencukupi! Hanya tersedia ${product.stock} unit.`, 'warning')
        return
      }

      if (existing) {
        existing.quantity++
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

    const clearCart = () => {
      cart.value = []
      discountValue.value = 0
      notes.value = ''
    }

    const updateQty = (productId, delta) => {
      const item = cart.value.find(c => c.id === productId)
      if (!item) return
      if (delta > 0) {
        if (item.quantity + 1 > item.stock) {
          showToast(`Stok tidak mencukupi! Hanya tersedia ${item.stock} unit.`, 'warning')
          return
        }
        item.quantity++
      } else {
        item.quantity--
        if (item.quantity <= 0) {
          removeFromCart(item.id)
        }
      }
    }

    const decreaseQty = (item) => {
      const existing = cart.value.find(c => c.id === (item?.id || item))
      if (existing) {
        existing.quantity--
        if (existing.quantity <= 0) {
          removeFromCart(existing.id)
        }
      }
    }

    const removeFromCart = (itemOrId) => {
      const id = typeof itemOrId === 'object' && itemOrId !== null ? itemOrId.id : itemOrId
      cart.value = cart.value.filter(c => c.id !== id)
    }

    const openCheckout = () => {
      if (cart.value.length === 0) {
        showToast('Keranjang belanja masih kosong!', 'warning')
        return
      }
      paymentMethod.value = 'cash'
      amountPaid.value = grandTotal.value
      checkoutModalVisible.value = true
    }

    const addQuickCash = (amt) => {
      amountPaid.value += amt
    }

    const completeCheckout = async () => {
      if (amountPaid.value < grandTotal.value) {
        showToast('Jumlah uang dibayarkan kurang!', 'danger')
        return
      }

      // Check stock once more
      for (const item of cart.value) {
        const prod = await ProductRepository.getById(item.id)
        if (!prod || prod.stock < item.quantity) {
          showToast(`Stok ${item.name} tidak mencukupi untuk diselesaikan!`, 'danger')
          return
        }
      }

      // Save transaction first
      const totalCostCalc = cart.value.reduce((sum, c) => sum + ((c.costPrice || 0) * c.quantity), 0)
      const saleRecord = {
        items: cart.value.map(c => ({
          productId: c.id,
          name: c.name,
          price: c.price,
          costPrice: c.costPrice || 0,
          quantity: c.quantity
        })),
        subtotal: subtotal.value,
        discount: discountValue.value,
        discountType: discountType.value,
        discountAmount: discountAmount.value,
        taxAmount: tax.value,
        taxRate: currentTaxRate.value,
        totalAmount: grandTotal.value,
        totalCost: totalCostCalc,
        profit: grandTotal.value - totalCostCalc,
        paymentMethod: paymentMethod.value,
        amountPaid: amountPaid.value,
        changeAmount: changeAmount.value,
        notes: notes.value,
        paperWidth: selectedPaperWidth.value
      }

      const savedSale = await salesRepo.add(saleRecord)
      activeSale.value = savedSale

      // Deduct stock and log mutation
      for (const item of cart.value) {
        const prod = await ProductRepository.getById(item.id)
        const newStock = Math.max(0, (prod.stock || 0) - item.quantity)
        await ProductRepository.update(item.id, { ...prod, stock: newStock })

        await stockMutationsRepo.add({
          productId: item.id,
          type: 'sale',
          changeQuantity: -item.quantity,
          beforeStock: prod.stock,
          afterStock: newStock,
          notes: `Penjualan POS INV-${savedSale.id}`
        })
      }

      // Clear POS cart states
      cart.value = []
      discountValue.value = 0
      notes.value = ''
      amountPaid.value = 0

      checkoutModalVisible.value = false
      await loadData()
      showToast('Transaksi berhasil disimpan!', 'success')
      
      // Auto open receipt printed
      receiptModalVisible.value = true
    }

    const openReceipt = (sale) => {
      activeSale.value = sale
      receiptModalVisible.value = true
    }

    const getSaleSubtotal = (sale) => sale.subtotal || sale.items.reduce((sum, item) => sum + (item.price * item.quantity), 0)
    const getSaleDiscount = (sale) => sale.discountAmount || Math.round((getSaleSubtotal(sale) * (sale.discount || 0)) / 100)
    const getSaleTax = (sale) => {
      if (sale.taxAmount !== undefined && sale.taxAmount !== null) return sale.taxAmount
      if (sale.taxRate && sale.taxRate > 0) {
        return Math.round((getSaleSubtotal(sale) - getSaleDiscount(sale)) * (sale.taxRate / 100))
      }
      return 0
    }

    const printReceipt = () => {
      // Show hidden print div for printing, run print, then hide it
      const printSection = document.getElementById('print-section')
      if (printSection) {
        const printContent = printSection.innerHTML
        const is58 = selectedPaperWidth.value === '58mm'
        const printWidth = is58 ? '58mm' : '80mm'
        const bodyWidth = is58 ? '48mm' : '72mm'
        const fontSize = is58 ? '10px' : '12px'
        
        const popupWin = window.open('', '_blank', 'width=380,height=600')
        if (!popupWin) {
          window.print()
          return
        }
        popupWin.document.open()
        popupWin.document.write(`
          <html>
            <head>
              <title>Print Receipt</title>
              <style>
                @page { size: ${printWidth} auto; margin: 0; }
                body { 
                  margin: 0 auto; 
                  padding: 8px; 
                  width: ${bodyWidth}; 
                  font-family: 'Courier New', Courier, monospace; 
                  font-size: ${fontSize}; 
                  line-height: 1.3;
                  color: #000;
                }
                @media print { 
                  body { margin: 0 auto; padding: 4px; } 
                }
              </style>
            </head>
            <body onload="window.print();window.close();">
              ${printContent}
            </body>
          </html>
        `)
        popupWin.document.close()
      }
    }

    const shareReceiptWhatsApp = () => {
      if (!activeSale.value) return
      const s = activeSale.value
      const store = storeProfile.value
      let text = `🧾 *STRUK PEMBAYARAN*\n`
      text += `🏪 *${store.storeName}*\n`
      if (store.address) text += `📍 ${store.address}\n`
      if (store.phone) text += `📞 Telp/WA: ${store.phone}\n`
      text += `--------------------------------\n`
      text += `No. Nota: INV-${s.id}\n`
      text += `Tanggal : ${formatDateTime(s.createdAt)}\n`
      text += `Metode  : ${formatPaymentMethod(s.paymentMethod)}\n`
      text += `--------------------------------\n`
      s.items.forEach(it => {
        text += `• ${it.name}\n  ${it.quantity} x ${formatPrice(it.price)} = ${formatPrice(it.quantity * it.price)}\n`
      })
      text += `--------------------------------\n`
      text += `Subtotal : ${formatPrice(s.subtotal || getSaleSubtotal(s))}\n`
      if ((s.discountAmount || 0) > 0) text += `Diskon   : -${formatPrice(s.discountAmount)}\n`
      if ((s.taxAmount || 0) > 0) text += `Pajak (${s.taxRate !== undefined ? s.taxRate : (store.taxRate || 0)}%): ${formatPrice(s.taxAmount)}\n`
      text += `*TOTAL   : ${formatPrice(s.totalAmount)}*\n`
      text += `Bayar    : ${formatPrice(s.amountPaid)}\n`
      text += `Kembali  : ${formatPrice(s.changeAmount)}\n`
      text += `--------------------------------\n`
      if (store.receiptFooter) text += `${store.receiptFooter}\n`

      let cleanPhone = (customerWaNumber.value || '').replace(/\D/g, '')
      if (cleanPhone.startsWith('0')) cleanPhone = '62' + cleanPhone.slice(1)

      const url = cleanPhone
        ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`
        : `https://wa.me/?text=${encodeURIComponent(text)}`
      window.open(url, '_blank')
    }

    const confirmDeleteSale = (id) => {
      deleteSaleId.value = id
    }

    const cancelDeleteSale = () => {
      deleteSaleId.value = null
    }

    const deleteSale = async () => {
      if (deleteSaleId.value !== null) {
        await salesRepo.delete(deleteSaleId.value)
        deleteSaleId.value = null
        await loadData()
        showToast('Transaksi berhasil dihapus.', 'warning')
      }
    }

    const formatPaymentMethod = (method) => {
      if (method === 'cash') return 'Tunai'
      if (method === 'qris') return 'QRIS'
      if (method === 'transfer') return 'Transfer Bank'
      if (method === 'card') return 'Debit/Kartu'
      return method
    }

    const formatDateTime = (isoString) => {
      if (!isoString) return ''
      const date = new Date(isoString)
      return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) + ' ' + date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    }

    const toLocalDateStr = (d) => {
      const dt = d instanceof Date ? d : new Date(d)
      if (isNaN(dt.getTime())) return ''
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    }

    // Monitoring KPI Analytics Computations
    const kpiMetrics = computed(() => {
      const now = new Date()
      const todayStr = toLocalDateStr(now)
      const currentMonth = now.getMonth()
      const currentYear = now.getFullYear()

      const todaySales = salesHistory.value.filter(s => s.createdAt && toLocalDateStr(s.createdAt) === todayStr)
      const monthSales = salesHistory.value.filter(s => {
        const d = new Date(s.createdAt)
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear
      })

      const salesTodaySum = todaySales.reduce((sum, s) => sum + s.totalAmount, 0)
      const salesMonthSum = monthSales.reduce((sum, s) => sum + s.totalAmount, 0)

      const totalRevenue = salesHistory.value.reduce((sum, s) => sum + s.totalAmount, 0)
      const avgBasketVal = salesHistory.value.length > 0 ? Math.round(totalRevenue / salesHistory.value.length) : 0

      return {
        salesToday: salesTodaySum,
        countToday: todaySales.length,
        salesMonth: salesMonthSum,
        countMonth: monthSales.length,
        avgBasket: avgBasketVal
      }
    })

    // Top Selling Products Calculation
    const topProducts = computed(() => {
      const map = {}
      salesHistory.value.forEach(sale => {
        sale.items.forEach(item => {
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

    // Trend Chart Options and Data
    const hasSalesData = computed(() => {
      const today = new Date()
      for (let i = salesPeriodDays.value - 1; i >= 0; i--) {
        const d = new Date()
        d.setDate(today.getDate() - i)
        const dateStr = toLocalDateStr(d)
        const daySales = salesHistory.value.filter(s => s.createdAt && toLocalDateStr(s.createdAt) === dateStr)
        const dayTotal = daySales.reduce((sum, s) => sum + (s.totalAmount || 0), 0)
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

        const daySales = salesHistory.value.filter(s => s.createdAt && toLocalDateStr(s.createdAt) === dateStr)
        const dayTotal = daySales.reduce((sum, s) => sum + (s.totalAmount || 0), 0)
        seriesData.push(Number.isFinite(dayTotal) ? dayTotal : 0)
      }

      return {
        color: ['#6366f1'],
        tooltip: getModernTooltip((params) => {
          const item = Array.isArray(params) ? params[0] : params
          return `<div style="font-weight:600;margin-bottom:4px;">${item?.name || ''}</div>
          <div style="color:#a5b4fc;font-weight:bold;">${formatPrice(item?.value || 0)}</div>`
        }),
        grid: {
          top: '12%',
          left: '2%',
          right: '4%',
          bottom: '8%',
          containLabel: true
        },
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
            areaStyle: {
              color: createAreaGradient('#6366f1')
            },
            data: seriesData
          }
        ]
      }
    })

    // Export Sales History report to Excel
    const exportExcel = async () => {
      if (salesHistory.value.length === 0) {
        showToast('Tidak ada data transaksi untuk diekspor!', 'warning')
        return
      }

      const rows = []
      salesHistory.value.forEach(sale => {
        sale.items.forEach(item => {
          rows.push({
            'ID Transaksi': 'INV-' + sale.id,
            'Tanggal': formatDateTime(sale.createdAt),
            'Cara Bayar': formatPaymentMethod(sale.paymentMethod),
            'Nama Produk': item.name,
            'Harga Satuan': item.price,
            'Jumlah': item.quantity,
            'Subtotal Item': item.price * item.quantity,
            'Diskon Transaksi (%)': sale.discount || 0,
            'Diskon Transaksi (IDR)': sale.discountAmount || 0,
            'Pajak Transaksi (PPN)': sale.taxAmount || 0,
            'Tarif Pajak (%)': sale.taxRate !== undefined ? sale.taxRate : 0,
            'Total Akhir Transaksi': sale.totalAmount,
            'Uang Diterima': sale.amountPaid,
            'Uang Kembalian': sale.changeAmount,
            'Catatan': sale.notes || ''
          })
        })
      })

      const worksheet = XLSX.utils.json_to_sheet(rows)
      const workbook = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Penjualan_Kasir')

      // Set columns widths
      const max_width = rows.reduce((w, r) => Math.max(w, Object.keys(r).length), 10)
      worksheet['!cols'] = Array(max_width).fill({ wch: 18 })

      await exportWorkbookToExcel(workbook, `Laporan_Kasir_SME_${toLocalDateStr(new Date())}.xlsx`)
      showToast('Laporan Excel berhasil diunduh!', 'success')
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
      discount,
      discountType,
      discountValue,
      roundUpCash,
      selectedPaperWidth,
      notes,
      checkoutModalVisible,
      paymentMethod,
      amountPaid,
      receiptModalVisible,
      activeSale,
      deleteSaleId,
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
      taxAmount: tax,
      grandTotal,
      totalAmount: grandTotal,
      changeAmount,
      addToCart,
      clearCart,
      updateQty,
      decreaseQty,
      removeFromCart,
      openCheckout,
      openCheckoutModal: openCheckout,
      addQuickCash,
      completeCheckout,
      openReceipt,
      getSaleSubtotal,
      getSaleDiscount,
      getSaleTax,
      printReceipt,
      confirmDeleteSale,
      cancelDeleteSale,
      deleteSale,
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
      printOutline,
      downloadOutline,
      calendarOutline,
      documentTextOutline,
      searchOutline,
      storeProfile,
      currentTaxRate,
      customerWaNumber,
      shareReceiptWhatsApp,
      logoWhatsapp
    }
  }
}
</script>

<style scoped>
.pos-product-card {
  transition: transform 0.15s ease;
}
.pos-product-card:active {
  transform: scale(0.96);
}
.sticky-cart {
  position: sticky;
  top: 15px;
}
.bg-success-light {
  background-color: #d1e7dd !important;
}
.bg-danger-light {
  background-color: #f8d7da !important;
}
.text-success {
  color: #0f5132 !important;
}
.text-danger {
  color: #842029 !important;
}
.receipt-box-card {
  font-family: 'Courier New', Courier, monospace;
}
</style>
