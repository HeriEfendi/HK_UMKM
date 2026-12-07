<template>
  <ion-page class="app-page">
    <AppPageHeader
      :title="isEdit ? 'Edit Pengeluaran' : 'Tambah Pengeluaran'"
      subtitle="Catat pengeluaran Anda dan potong saldo akun bank secara otomatis."
    />

    <ion-content class="app-content-wrap">
      <div v-if="!loaded" class="loading-state text-center py-5">
        <ion-spinner />
        <p>Memuat data...</p>
      </div>

      <ion-card v-else class="mobile-card m-0">
        <ion-card-content>
          <div class="form-stack">
            <AppInput
              v-model="form.description"
              label="Deskripsi / Keperluan"
              placeholder="Contoh: Beli Bahan Baku, Bayar Listrik Toko"
              required
              no-margin
            />

            <NumberInput
              v-model="form.amount"
              label="Jumlah (Rp)"
              placeholder="0"
              required
              no-margin
            />

            <AppInput
              v-model="form.date"
              label="Tanggal"
              type="date"
              required
              no-margin
            />

            <AppSelect
              v-model="form.category"
              label="Kategori Biaya (M-05)"
              :options="categories"
              allow-custom
              custom-label="Tulis Nama Kategori Kustom"
              custom-placeholder="Contoh: Pemeliharaan Mesin, Iklan IG"
              no-margin
            />

            <AppSelect
              v-model="form.accountId"
              label="Sumber Dana / Rekening"
              :options="accountOptions"
              :hint="form.accountId ? 'Memilih akun bank akan otomatis memotong saldo tabungan terkait.' : ''"
              no-margin
            />

            <AppAttachmentField
              ref="attachmentFieldRef"
              label="Lampiran Nota / Struk (Opsional)"
              hint="⚡ Otomatis di-resize & kompres ke format WebP (ringan di DB, hemat memori, dan tetap jernih)."
              :preview-url="attachmentPreviewUrl || ''"
              :file-name="attachmentFileName"
              :file-size="attachmentSize"
              :dimensions="attachmentDimensions"
              :format-label="attachmentFormat"
              :loading="compressing"
              no-margin
              @camera="handleCameraCapture"
              @gallery="handleGalleryPick"
              @file-selected="onFileSelected"
              @zoom="showZoomModal = true"
              @remove="removeAttachment"
            />
          </div>

          <div class="mobile-card-footer mt-4">
            <AppButton variant="light" to="/expenses">Batal</AppButton>
            <AppButton
              variant="primary"
              :loading="submitting"
              :disabled="!form.description?.trim() || Number(form.amount || 0) <= 0 || compressing || submitting"
              @click="onSubmit"
            >
              {{ isEdit ? 'Simpan Perubahan' : 'Simpan' }}
            </AppButton>
          </div>
        </ion-card-content>
      </ion-card>

      <AppImagePreviewModal
        :is-open="showZoomModal"
        title="Lampiran Nota"
        alt="Nota Lengkap"
        :image-url="attachmentPreviewUrl || ''"
        :meta-text="attachmentBlob ? `${attachmentFileName} • ${attachmentFormat} • ${formatFileSize(attachmentSize)}` : ''"
        @close="showZoomModal = false"
      />
    </ion-content>
  </ion-page>
</template>

<script>
import { computed, ref, onBeforeUnmount } from 'vue'
import { onIonViewWillEnter } from '@ionic/vue'
import { useRoute, useRouter } from 'vue-router'
import { expensesRepo, savingAccountsRepo, savingTransactionsRepo, expenseAttachmentsRepo } from '../../../db/repositories'
import { showAlert, showAppToast } from '../../../composables/useAppDialog'
import {
  IonPage,
  IonContent,
  IonSpinner,
  IonCard,
  IonCardContent
} from '@ionic/vue'
import {
  compressReceiptImage,
  capturePhotoFromCamera,
  pickPhotoFromGallery
} from '../../../utils/attachmentHelper'

export default {
  name: 'AccountingExpensesFormView',
  components: {
    IonPage,
    IonContent,
    IonSpinner,
    IonCard,
    IonCardContent
  },
  setup() {
    const route = useRoute()
    const router = useRouter()
    const loaded = ref(false)
    const submitting = ref(false)
    const accounts = ref([])
    const accountBalances = ref({})
    const attachmentFieldRef = ref(null)

    const getLocalDateStr = (d = new Date()) => {
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    }

    const formatPrice = (price) =>
      new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(price || 0))

    const attachmentBlob = ref(null)
    const attachmentMime = ref('image/webp')
    const attachmentFileName = ref('')
    const attachmentSize = ref(0)
    const attachmentDimensions = ref('')
    const attachmentFormat = ref('WEBP')
    const attachmentPreviewUrl = ref(null)
    const attachmentChanged = ref(false)
    const compressing = ref(false)
    const showZoomModal = ref(false)

    const categories = [
      'Makanan & Minuman',
      'Transportasi & Bensin',
      'Perawatan & Servis Kendaraan',
      'Kebutuhan Rumah Tangga',
      'Amal & Sosial',
      'Hiburan & Liburan',
      'Tagihan & Utilitas',
      'Sewa Tempat / Kios',
      'Listrik, Air & Internet',
      'Perlengkapan Toko',
      'Bahan Baku / Modal Kulakan',
      'Pemasaran & Promosi',
      'Pajak & Retribusi Usaha',
      'Lain-lain'
    ]

    const form = ref({
      description: '',
      amount: null,
      date: getLocalDateStr(),
      category: 'Makanan & Minuman',
      accountId: null,
      savingTxId: null
    })

    const accountOptions = computed(() => [
      { label: '-- Tanpa Potong Saldo (Hanya Catat) --', value: null },
      ...accounts.value.map((acc) => ({
        label: `${acc.name} (${formatPrice(accountBalances.value[acc.id] || 0)})`,
        value: acc.id
      }))
    ])

    const isEdit = computed(() => Boolean(route.params.id))

    const clearAttachmentPreview = () => {
      if (attachmentPreviewUrl.value) {
        URL.revokeObjectURL(attachmentPreviewUrl.value)
        attachmentPreviewUrl.value = null
      }
    }

    const setAttachmentData = (compressedResult, fileName = '') => {
      clearAttachmentPreview()
      attachmentBlob.value = compressedResult.blob
      attachmentMime.value = compressedResult.mimeType
      attachmentSize.value = compressedResult.size
      attachmentDimensions.value = `${compressedResult.width}×${compressedResult.height}px`
      attachmentFormat.value = (compressedResult.mimeType.split('/')[1] || 'webp').toUpperCase()
      attachmentFileName.value = fileName || `nota_${Date.now()}.${compressedResult.mimeType === 'image/jpeg' ? 'jpg' : 'webp'}`
      attachmentPreviewUrl.value = URL.createObjectURL(compressedResult.blob)
      attachmentChanged.value = true
    }

    const handleCameraCapture = async () => {
      try {
        compressing.value = true
        const result = await capturePhotoFromCamera()
        if (result) {
          setAttachmentData(result, `nota_kamera_${Date.now()}.webp`)
        }
      } catch (err) {
        console.warn('Camera capture error, fallback to file input:', err)
        attachmentFieldRef.value?.openFilePicker()
      } finally {
        compressing.value = false
      }
    }

    const handleGalleryPick = async () => {
      try {
        compressing.value = true
        const result = await pickPhotoFromGallery()
        if (result) {
          setAttachmentData(result, `nota_galeri_${Date.now()}.webp`)
        }
      } catch (err) {
        console.warn('Gallery pick error, fallback to file input:', err)
        attachmentFieldRef.value?.openFilePicker()
      } finally {
        compressing.value = false
      }
    }

    const onFileSelected = async (file) => {
      if (!file) return
      try {
        compressing.value = true
        const result = await compressReceiptImage(file, 1200, 0.75)
        const ext = result.mimeType === 'image/jpeg' ? 'jpg' : 'webp'
        const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || 'nota'
        setAttachmentData(result, `${baseName}.${ext}`)
      } catch (err) {
        console.error('File compression error:', err)
        await showAlert({ title: 'Gagal Mengompres Gambar', message: err.message, variant: 'danger' })
      } finally {
        compressing.value = false
      }
    }

    const removeAttachment = () => {
      clearAttachmentPreview()
      attachmentBlob.value = null
      attachmentSize.value = 0
      attachmentDimensions.value = ''
      attachmentFileName.value = ''
      attachmentChanged.value = true
    }

    const formatFileSize = (bytes) => {
      if (!bytes || bytes <= 0) return '0 B'
      if (bytes < 1024) return bytes + ' B'
      const kb = bytes / 1024
      if (kb < 1024) return kb.toFixed(1) + ' KB'
      return (kb / 1024).toFixed(2) + ' MB'
    }

    const resetForm = () => {
      form.value = {
        description: '',
        amount: null,
        date: getLocalDateStr(),
        category: 'Makanan & Minuman',
        accountId: null,
        savingTxId: null
      }
      removeAttachment()
      attachmentChanged.value = false
    }

    const load = async () => {
      loaded.value = false
      try {
        const [accList, txList] = await Promise.all([
          savingAccountsRepo.getAll(),
          savingTransactionsRepo.getAll()
        ])
        const balances = {}
        accList.forEach((a) => { balances[a.id] = 0 })
        txList.forEach((tx) => {
          if (balances[tx.accountId] === undefined) balances[tx.accountId] = 0
          if (tx.type === 'DEPOSIT') balances[tx.accountId] += Number(tx.amount || 0)
          else if (tx.type === 'WITHDRAWAL') balances[tx.accountId] -= Number(tx.amount || 0)
        })
        accounts.value = accList
        accountBalances.value = balances

        if (!isEdit.value) {
          resetForm()
          loaded.value = true
          return
        }

        const data = await expensesRepo.getById(Number(route.params.id))
        if (!data) return router.push('/expenses')

        form.value = {
          description: data.description || '',
          amount: data.amount || 0,
          date: (data.date || getLocalDateStr()).slice(0, 10),
          category: data.category || 'Lain-lain',
          accountId: data.accountId || null,
          savingTxId: data.savingTxId || null
        }

        clearAttachmentPreview()
        attachmentBlob.value = null
        attachmentChanged.value = false

        const existingAtt = await expenseAttachmentsRepo.getByExpenseId(Number(route.params.id))
        if (existingAtt && existingAtt.blob instanceof Blob) {
          attachmentBlob.value = existingAtt.blob
          attachmentMime.value = existingAtt.mimeType || existingAtt.blob.type || 'image/webp'
          attachmentFileName.value = existingAtt.fileName || 'nota.webp'
          attachmentSize.value = existingAtt.blob.size
          attachmentFormat.value = (attachmentMime.value.split('/')[1] || 'webp').toUpperCase()
          attachmentPreviewUrl.value = URL.createObjectURL(existingAtt.blob)
        }
      } catch (err) {
        console.error('Failed to load expense form data:', err)
      } finally {
        loaded.value = true
      }
    }

    const onSubmit = async () => {
      if (submitting.value) return
      const desc = String(form.value.description || '').trim()
      const amt = Number(form.value.amount || 0)
      if (!desc || !Number.isFinite(amt) || amt <= 0) {
        showAppToast('Deskripsi dan jumlah pengeluaran wajib diisi dengan benar!', 'warning')
        return
      }
      submitting.value = true

      const payload = {
        ...form.value,
        description: desc,
        category: String(form.value.category || '').trim() || 'Lain-lain',
        amount: amt,
        accountId: form.value.accountId ? Number(form.value.accountId) : null,
        hasAttachment: Boolean(attachmentBlob.value)
      }

      try {
        let expenseId = null

        if (isEdit.value) {
          expenseId = Number(route.params.id)

          if (payload.savingTxId) {
            if (payload.accountId) {
              const updatedCount = await savingTransactionsRepo.update(payload.savingTxId, {
                accountId: payload.accountId,
                amount: payload.amount,
                date: payload.date,
                description: `Pengeluaran: ${payload.description}`
              })
              if (!updatedCount) {
                const tx = await savingTransactionsRepo.add({
                  accountId: payload.accountId,
                  type: 'WITHDRAWAL',
                  amount: payload.amount,
                  date: payload.date,
                  category: 'Pengeluaran',
                  description: `Pengeluaran: ${payload.description}`
                })
                payload.savingTxId = tx.id
              }
            } else {
              await savingTransactionsRepo.delete(payload.savingTxId)
              payload.savingTxId = null
            }
          } else if (payload.accountId) {
            const tx = await savingTransactionsRepo.add({
              accountId: payload.accountId,
              type: 'WITHDRAWAL',
              amount: payload.amount,
              date: payload.date,
              category: 'Pengeluaran',
              description: `Pengeluaran: ${payload.description}`
            })
            payload.savingTxId = tx.id
          }

          await expensesRepo.update(expenseId, payload)

          if (attachmentChanged.value) {
            await expenseAttachmentsRepo.deleteByExpenseId(expenseId)
            if (attachmentBlob.value) {
              await expenseAttachmentsRepo.add({
                expenseId,
                blob: attachmentBlob.value,
                mimeType: attachmentMime.value || 'image/webp',
                fileName: attachmentFileName.value || `nota_${expenseId}.webp`
              })
            }
          }
        } else {
          if (payload.accountId) {
            const tx = await savingTransactionsRepo.add({
              accountId: payload.accountId,
              type: 'WITHDRAWAL',
              amount: payload.amount,
              date: payload.date,
              category: 'Pengeluaran',
              description: `Pengeluaran: ${payload.description}`
            })
            payload.savingTxId = tx.id
          }

          const created = await expensesRepo.add(payload)
          expenseId = created.id

          if (attachmentBlob.value && expenseId) {
            await expenseAttachmentsRepo.add({
              expenseId,
              blob: attachmentBlob.value,
              mimeType: attachmentMime.value || 'image/webp',
              fileName: attachmentFileName.value || `nota_${expenseId}.webp`
            })
          }
        }

        showAppToast(isEdit.value ? 'Perubahan pengeluaran disimpan!' : 'Pengeluaran berhasil dicatat!', 'success')
        await router.push('/expenses')
      } catch (err) {
        console.error('Failed to save expense:', err)
        await showAlert({ title: 'Gagal Menyimpan', message: 'Gagal menyimpan pengeluaran: ' + err.message, variant: 'danger' })
      } finally {
        submitting.value = false
      }
    }

    onIonViewWillEnter(load)

    onBeforeUnmount(() => {
      clearAttachmentPreview()
    })

    return {
      form,
      onSubmit,
      loaded,
      submitting,
      isEdit,
      categories,
      accountOptions,
      attachmentBlob,
      attachmentFileName,
      attachmentSize,
      attachmentDimensions,
      attachmentFormat,
      attachmentPreviewUrl,
      compressing,
      showZoomModal,
      attachmentFieldRef,
      handleCameraCapture,
      handleGalleryPick,
      onFileSelected,
      removeAttachment,
      formatFileSize
    }
  }
}
</script>
