<template>
  <ion-modal :is-open="isOpen" @didDismiss="closeModal">
    <AppModalHeader title="Struk Penjualan" @close="closeModal" />

    <ion-content class="ion-padding bg-light">
      <!-- Paper Size Selector -->
      <div class="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom gap-2">
        <span class="text-xs text-muted fw-semibold">Format Lebar Kertas Struk:</span>
        <AppOptionGroup
          v-model="paperWidth"
          size="sm"
          no-margin
          :options="[
            { label: '58mm (Kecil)', value: '58mm' },
            { label: '80mm (Lebar)', value: '80mm' }
          ]"
        />
      </div>

      <div v-if="sale" class="receipt-box-card mobile-card p-4 mb-3">
        <!-- Receipt Header -->
        <div class="text-center border-bottom pb-3 mb-3">
          <h4 class="fw-black mb-1 text-dark">{{ storeProfile.storeName }}</h4>
          <p class="text-muted small mb-0">{{ storeProfile.address }}</p>
          <p v-if="storeProfile.phone" class="text-muted small mb-0">Telp/WA: {{ storeProfile.phone }}</p>
          <div class="d-flex justify-content-center align-items-center gap-1 mt-2">
            <span class="badge bg-indigo">INV-{{ sale.id }}</span>
            <span class="badge" :class="statusBadgeClass">{{ statusLabel }}</span>
          </div>
        </div>

        <!-- Invoice Details -->
        <div class="mb-3 small text-dark">
          <div class="d-flex justify-content-between mb-1">
            <span>Tanggal:</span>
            <span class="fw-semibold">{{ formatDateTime(sale.createdAt) }}</span>
          </div>
          <div class="d-flex justify-content-between mb-1">
            <span>Kasir:</span>
            <span class="fw-semibold">{{ resolvedCashierName }}</span>
          </div>
          <div v-if="sale.customerName" class="d-flex justify-content-between mb-1">
            <span>Pelanggan:</span>
            <span class="fw-semibold">{{ sale.customerName }}</span>
          </div>
          <div class="d-flex justify-content-between mb-1">
            <span>Metode:</span>
            <span class="fw-semibold">{{ formatMethod(sale.paymentMethod) }}</span>
          </div>
          <div v-if="sale.targetAccountName" class="d-flex justify-content-between mb-1">
            <span>Akun Tujuan:</span>
            <span class="fw-semibold">{{ sale.targetAccountName }}</span>
          </div>
          <div v-if="sale.paymentReference" class="d-flex justify-content-between mb-1">
            <span>No. Referensi:</span>
            <span class="fw-semibold">{{ sale.paymentReference }}</span>
          </div>
        </div>

        <!-- Items list -->
        <div class="border-bottom pb-2 mb-3">
          <div v-for="(item, idx) in sale.items" :key="item.productId || idx" class="d-flex justify-content-between py-1 text-dark" style="font-size: 0.9rem;">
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
            <span>{{ formatPrice(saleSubtotal) }}</span>
          </div>
          <div v-if="saleDiscount > 0" class="d-flex justify-content-between mb-1 text-danger">
            <span>Diskon{{ sale.discountType === 'fixed' ? '' : ` (${sale.discount || 0}%)` }}:</span>
            <span>-{{ formatPrice(saleDiscount) }}</span>
          </div>
          <div v-if="saleTax > 0" class="d-flex justify-content-between mb-1">
            <span>Pajak ({{ saleTaxRate }}%):</span>
            <span>{{ formatPrice(saleTax) }}</span>
          </div>
          <div class="d-flex justify-content-between border-top pt-2 fw-black fs-5">
            <span>Total Akhir:</span>
            <span class="text-indigo">{{ formatPrice(sale.totalAmount) }}</span>
          </div>
          <div class="d-flex justify-content-between text-muted mt-2 small">
            <span>{{ sale.paymentMethod === 'credit' ? 'DP / Dibayar:' : 'Bayar:' }}</span>
            <span>{{ formatPrice(sale.amountPaid) }}</span>
          </div>
          <div v-if="sale.paymentMethod === 'credit' && (sale.remainingAmount || 0) > 0" class="d-flex justify-content-between text-danger fw-bold small">
            <span>Sisa Piutang:</span>
            <span>{{ formatPrice(sale.remainingAmount) }}</span>
          </div>
          <div v-else class="d-flex justify-content-between text-muted small">
            <span>Kembali:</span>
            <span>{{ formatPrice(sale.changeAmount) }}</span>
          </div>
          <div v-if="sale.dueDate" class="d-flex justify-content-between text-muted small">
            <span>Jatuh Tempo:</span>
            <span>{{ sale.dueDate }}</span>
          </div>
        </div>

        <div v-if="sale.notes" class="alert-info-box mb-3 py-2 px-3">
          <small class="d-block text-muted">Catatan:</small>
          <span class="text-dark small">"{{ sale.notes }}"</span>
        </div>

        <!-- Footer -->
        <div class="text-center pt-3 border-top text-muted small">
          <p class="mb-0 fw-semibold">{{ storeProfile.receiptHeader || 'Terima Kasih atas Kunjungan Anda!' }}</p>
          <p class="mb-0">{{ storeProfile.receiptFooter || 'Barang yang sudah dibeli tidak dapat ditukar.' }}</p>
        </div>
      </div>

      <div class="px-1 pb-4 d-flex flex-column gap-2">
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

      <!-- Hidden Receipt Print Div -->
      <div id="pos-print-section" class="d-none">
        <div
          v-if="sale"
          :style="{
            fontFamily: 'monospace',
            width: paperWidth === '58mm' ? '210px' : '300px',
            padding: paperWidth === '58mm' ? '8px' : '18px',
            color: 'black',
            background: 'white',
            fontSize: paperWidth === '58mm' ? '10px' : '12px',
            lineHeight: '1.3'
          }"
        >
          <div style="text-align: center; border-bottom: 1px dashed black; padding-bottom: 8px; margin-bottom: 8px;">
            <h3 :style="{ margin: '0 0 4px', fontSize: paperWidth === '58mm' ? '13px' : '16px' }">
              {{ (storeProfile.storeName || 'TOKO').toUpperCase() }}
            </h3>
            <p style="margin: 0;">{{ storeProfile.address }}</p>
            <p v-if="storeProfile.phone" style="margin: 0;">Telp/WA: {{ storeProfile.phone }}</p>
            <p style="margin: 4px 0 0;">INV-{{ sale.id }} • {{ statusLabel }}</p>
          </div>

          <div style="margin-bottom: 10px;">
            <div style="display: flex; justify-content: space-between;">
              <span>Tgl:</span><span>{{ formatDateTime(sale.createdAt) }}</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span>Kasir:</span><span>{{ resolvedCashierName }}</span>
            </div>
            <div v-if="sale.customerName" style="display: flex; justify-content: space-between;">
              <span>Pelanggan:</span><span>{{ sale.customerName }}</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span>Bayar:</span><span>{{ formatMethod(sale.paymentMethod) }}</span>
            </div>
            <div v-if="sale.paymentReference" style="display: flex; justify-content: space-between;">
              <span>Ref:</span><span>{{ sale.paymentReference }}</span>
            </div>
          </div>

          <div style="border-bottom: 1px dashed black; padding-bottom: 10px; margin-bottom: 10px;">
            <div v-for="(item, idx) in sale.items" :key="item.productId || idx" style="margin-bottom: 6px;">
              <div style="font-weight: bold;">{{ item.name }}</div>
              <div style="display: flex; justify-content: space-between;">
                <span>{{ formatPrice(item.price) }} x{{ item.quantity }}</span>
                <span>{{ formatPrice(item.price * item.quantity) }}</span>
              </div>
            </div>
          </div>

          <div style="border-bottom: 1px dashed black; padding-bottom: 10px; margin-bottom: 10px;">
            <div style="display: flex; justify-content: space-between;">
              <span>Subtotal:</span><span>{{ formatPrice(saleSubtotal) }}</span>
            </div>
            <div v-if="saleDiscount > 0" style="display: flex; justify-content: space-between;">
              <span>Diskon{{ sale.discountType === 'fixed' ? '' : ` (${sale.discount || 0}%)` }}:</span>
              <span>-{{ formatPrice(saleDiscount) }}</span>
            </div>
            <div v-if="saleTax > 0" style="display: flex; justify-content: space-between;">
              <span>Pajak ({{ saleTaxRate }}%):</span><span>{{ formatPrice(saleTax) }}</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 14px; margin-top: 5px;">
              <span>TOTAL:</span><span>{{ formatPrice(sale.totalAmount) }}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-top: 5px;">
              <span>{{ sale.paymentMethod === 'credit' ? 'DP:' : 'Bayar:' }}</span>
              <span>{{ formatPrice(sale.amountPaid) }}</span>
            </div>
            <div v-if="sale.paymentMethod === 'credit' && (sale.remainingAmount || 0) > 0" style="display: flex; justify-content: space-between; font-weight: bold;">
              <span>Sisa Piutang:</span><span>{{ formatPrice(sale.remainingAmount) }}</span>
            </div>
            <div v-else style="display: flex; justify-content: space-between;">
              <span>Kembali:</span><span>{{ formatPrice(sale.changeAmount) }}</span>
            </div>
          </div>

          <div v-if="sale.notes" style="margin-bottom: 10px; font-style: italic; border-bottom: 1px dashed black; padding-bottom: 5px;">
            Catatan: "{{ sale.notes }}"
          </div>

          <div style="text-align: center;">
            <p style="margin: 0; font-weight: bold;">{{ storeProfile.receiptHeader || 'Terima Kasih!' }}</p>
            <p style="margin: 0;">{{ storeProfile.receiptFooter || 'Barang yang sudah dibeli tidak dapat ditukar.' }}</p>
          </div>
        </div>
      </div>
    </ion-content>
  </ion-modal>
</template>

<script>
import { ref, computed, watch } from 'vue'
import { IonModal, IonContent } from '@ionic/vue'
import { printOutline, logoWhatsapp } from 'ionicons/icons'
import { formatPaymentMethodLabel } from '../composables/useCashierCheckout'

export default {
  name: 'ReceiptModal',
  components: { IonModal, IonContent },
  props: {
    isOpen: { type: Boolean, required: true },
    sale: { type: Object, default: null },
    storeProfile: { type: Object, required: true },
    defaultPaperWidth: { type: String, default: '58mm' }
  },
  emits: ['update:isOpen', 'update:paperWidth'],
  setup(props, { emit }) {
    const paperWidth = ref(props.defaultPaperWidth || '58mm')
    const customerWaNumber = ref('')

    watch(
      () => props.isOpen,
      (open) => {
        if (open) {
          paperWidth.value = props.sale?.paperWidth || props.defaultPaperWidth || '58mm'
          customerWaNumber.value = props.sale?.customerPhone || ''
        }
      }
    )

    watch(paperWidth, (val) => {
      emit('update:paperWidth', val)
    })

    const formatPrice = (price) =>
      new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(price || 0))

    const formatDateTime = (isoString) => {
      if (!isoString) return ''
      const date = new Date(isoString)
      return `${date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })} ${date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`
    }

    const formatMethod = (method) => formatPaymentMethodLabel(method)

    const resolvedCashierName = computed(() => {
      return props.sale?.cashierName || props.storeProfile?.ownerName || 'Kasir'
    })

    const statusLabel = computed(() => {
      const st = props.sale?.paymentStatus
      if (st === 'unpaid') return 'Kasbon'
      if (st === 'partial') return 'DP Sebagian'
      return 'Lunas'
    })

    const statusBadgeClass = computed(() => {
      const st = props.sale?.paymentStatus
      if (st === 'unpaid') return 'bg-danger'
      if (st === 'partial') return 'bg-warning text-dark'
      return 'bg-success'
    })

    const saleSubtotal = computed(() => {
      const s = props.sale
      if (!s) return 0
      return s.subtotal || (s.items || []).reduce((sum, item) => sum + item.price * item.quantity, 0)
    })

    const saleDiscount = computed(() => {
      const s = props.sale
      if (!s) return 0
      return s.discountAmount || Math.round((saleSubtotal.value * (s.discount || 0)) / 100)
    })

    const saleTaxRate = computed(() => {
      const s = props.sale
      if (!s) return 0
      if (s.taxRate !== undefined) return s.taxRate
      return props.storeProfile?.enableTax ? props.storeProfile.taxRate : 0
    })

    const saleTax = computed(() => {
      const s = props.sale
      if (!s) return 0
      if (s.taxAmount !== undefined && s.taxAmount !== null) return s.taxAmount
      if (saleTaxRate.value > 0) {
        return Math.round((saleSubtotal.value - saleDiscount.value) * (saleTaxRate.value / 100))
      }
      return 0
    })

    const printReceipt = () => {
      const printSection = document.getElementById('pos-print-section')
      if (!printSection) return
      const printContent = printSection.innerHTML
      const is58 = paperWidth.value === '58mm'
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
            <title>Print Receipt INV-${props.sale?.id || ''}</title>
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

    const shareReceiptWhatsApp = () => {
      const s = props.sale
      if (!s) return
      const store = props.storeProfile
      let text = `🧾 *STRUK PEMBAYARAN*\n`
      text += `🏪 *${store.storeName}*\n`
      if (store.address) text += `📍 ${store.address}\n`
      if (store.phone) text += `📞 Telp/WA: ${store.phone}\n`
      text += `--------------------------------\n`
      text += `No. Nota  : INV-${s.id}\n`
      text += `Tanggal   : ${formatDateTime(s.createdAt)}\n`
      text += `Kasir     : ${resolvedCashierName.value}\n`
      if (s.customerName) text += `Pelanggan : ${s.customerName}\n`
      text += `Metode    : ${formatMethod(s.paymentMethod)} (${statusLabel.value})\n`
      if (s.paymentReference) text += `Ref       : ${s.paymentReference}\n`
      text += `--------------------------------\n`
      ;(s.items || []).forEach((it) => {
        text += `• ${it.name}\n  ${it.quantity} x ${formatPrice(it.price)} = ${formatPrice(it.quantity * it.price)}\n`
      })
      text += `--------------------------------\n`
      text += `Subtotal : ${formatPrice(saleSubtotal.value)}\n`
      if (saleDiscount.value > 0) text += `Diskon   : -${formatPrice(saleDiscount.value)}\n`
      if (saleTax.value > 0) text += `Pajak (${saleTaxRate.value}%): ${formatPrice(saleTax.value)}\n`
      text += `*TOTAL   : ${formatPrice(s.totalAmount)}*\n`
      text += `${s.paymentMethod === 'credit' ? 'DP' : 'Bayar'}    : ${formatPrice(s.amountPaid)}\n`
      if (s.paymentMethod === 'credit' && (s.remainingAmount || 0) > 0) {
        text += `*Sisa Piutang: ${formatPrice(s.remainingAmount)}*\n`
        if (s.dueDate) text += `Jatuh Tempo  : ${s.dueDate}\n`
      } else {
        text += `Kembali  : ${formatPrice(s.changeAmount)}\n`
      }
      text += `--------------------------------\n`
      if (store.receiptFooter) text += `${store.receiptFooter}\n`

      let cleanPhone = (customerWaNumber.value || '').replace(/\D/g, '')
      if (cleanPhone.startsWith('0')) cleanPhone = '62' + cleanPhone.slice(1)

      const url = cleanPhone
        ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`
        : `https://wa.me/?text=${encodeURIComponent(text)}`
      window.open(url, '_blank')
    }

    const closeModal = () => {
      emit('update:isOpen', false)
    }

    return {
      paperWidth,
      customerWaNumber,
      resolvedCashierName,
      statusLabel,
      statusBadgeClass,
      saleSubtotal,
      saleDiscount,
      saleTaxRate,
      saleTax,
      formatPrice,
      formatDateTime,
      formatMethod,
      printReceipt,
      shareReceiptWhatsApp,
      closeModal,
      printOutline,
      logoWhatsapp
    }
  }
}
</script>

<style scoped>
.receipt-box-card {
  font-family: 'Courier New', Courier, monospace;
}
</style>
