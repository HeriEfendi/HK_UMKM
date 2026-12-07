<template>
  <ion-modal :is-open="isOpen" @didDismiss="emit('close')">
    <AppModalHeader
      :title="isEdit ? 'Edit Produk' : 'Tambah Produk'"
      @close="emit('close')"
    />

    <ion-content class="app-content-wrap bg-light">
      <div class="mobile-card p-4">
        <div class="form-stack">
          <AppInput
            v-model="product.name"
            label="Nama Produk"
            placeholder="Contoh: Es Teh Manis"
            required
            no-margin
          />

          <AppSelect
            v-model="product.categoryId"
            label="Kategori"
            placeholder="Pilih Kategori"
            :placeholder-value="null"
            :options="categories.map(cat => ({ label: cat.name, value: cat.id }))"
            no-margin
          />

          <div class="row g-2">
            <div class="col-6">
              <NumberInput
                v-model="product.price"
                label="Harga Jual (IDR)"
                placeholder="0"
                no-margin
              />
            </div>
            <div class="col-6">
              <NumberInput
                v-model="product.costPrice"
                label="Harga Modal / HPP"
                placeholder="0"
                no-margin
              />
            </div>
          </div>

          <!-- Profit Margin Preview Badge -->
          <div v-if="product.price > 0" class="p-2 bg-light rounded-3 border d-flex justify-content-between align-items-center">
            <div class="text-xs">
              <span class="text-muted d-block">Estimasi Laba Kotor:</span>
              <strong class="text-success fs-6">
                {{ formatPrice((product.price || 0) - (product.costPrice || 0)) }}
              </strong>
            </div>
            <span class="badge" :class="calcMarginPercent(product) >= 20 ? 'bg-success' : (calcMarginPercent(product) > 0 ? 'bg-warning text-dark' : 'bg-danger')">
              {{ calcMarginPercent(product) }}% Margin
            </span>
          </div>

          <div class="row g-2">
            <div class="col-6">
              <NumberInput
                v-model="product.stock"
                label="Stok"
                placeholder="0"
                no-margin
              />
            </div>
            <div class="col-6">
              <AppInput
                v-model="product.sku"
                label="Kode SKU / Barcode"
                placeholder="PRD-001"
                no-margin
              />
            </div>
          </div>

          <AppInput
            v-model="product.expiryDate"
            label="Tanggal Kedaluwarsa (Expired Date)"
            hint-right="M-04 (Opsional)"
            type="date"
            no-margin
          />

          <AppTextarea
            v-model="product.description"
            label="Deskripsi"
            :rows="3"
            placeholder="Tulis deskripsi produk di sini..."
            no-margin
          />

          <AppAttachmentField
            mode="square"
            label="Foto Produk"
            hint="Gambar akan di-crop otomatis menjadi 500×500 px dan disimpan sebagai WebP."
            :preview-url="previewUrl || ''"
            :loading="isProcessing"
            no-margin
            @camera="openCamera"
            @gallery="openGallery"
          />

          <AppCheckbox
            v-model="product.isFeatured"
            id="featuredCheck"
            label="Produk Unggulan (Tampilkan di halaman depan)"
            no-margin
          />
        </div>
      </div>
    </ion-content>

    <AppModalFooter
      layout="single"
      submit-text="Simpan Perubahan"
      :disabled="isProcessing || !product?.name?.trim()"
      @submit="save"
    />
  </ion-modal>
</template>

<script setup lang="ts">
import { IonModal, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent, IonFooter, IonSpinner } from '@ionic/vue';
import { showAlert, showAppToast } from '@/composables/useAppDialog';
import { 
    closeOutline, cameraOutline, imagesOutline, folderOpenOutline, 
    imageOutline, checkmarkCircleOutline, sparklesOutline 
} from 'ionicons/icons';
import { ref, onMounted, watch } from 'vue';
import { 
    captureFromCamera, pickFromGallery, cropAndConvertToWebP, readProductImage, saveProductImageFromBase64 
} from '../../../composables/useProductImage';

const props = defineProps<{ isOpen: boolean, isEdit: boolean, product: any, categories: any[] }>();
const emit = defineEmits(['close', 'save']);

const fileInput = ref(null); // ponytail: Hapus saat refactoring template tuntas
const previewUrl = ref(null);
const isProcessing = ref(false);

const formatPrice = (price: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(price || 0);

const calcMarginPercent = (p: any) => {
  if (!p || !p.price || p.price <= 0) return 0;
  const margin = ((p.price - (p.costPrice || 0)) / p.price) * 100;
  return Math.round(margin);
};

const applyBase64 = (base64: string) => {
    props.product.pendingBase64 = base64;
    previewUrl.value = `data:image/webp;base64,${base64}`;
};

const openCamera = async () => {
  if (isProcessing.value) return;
  isProcessing.value = true;
  try {
    const base64 = await captureFromCamera();
    if (base64) {
      applyBase64(base64);
    }
  } catch (error: any) {
    const msg = error?.message ?? '';
    if (
      !msg.includes('cancelled') &&
      !msg.includes('User cancelled') &&
      !msg.includes('No image picked')
    ) {
      console.error('Camera error:', error);
      await showAlert({ title: 'Gagal Membuka Kamera', message: msg, variant: 'danger' });
    }
  } finally {
    isProcessing.value = false;
  }
};

const openGallery = async () => {
    isProcessing.value = true;
    try {
        const base64 = await pickFromGallery();
        if (base64) {
          applyBase64(base64);
        }
    } catch (err: any) {
        console.error('Gagal membuka galeri:', err);
        await showAlert({
          title: 'Gagal Membuka Galeri',
          message: err?.message || 'Gagal membuka galeri. Pastikan izin penyimpanan telah diberikan.',
          variant: 'danger'
        });
    } finally { isProcessing.value = false; }
};

const handleFileInput = async (e: any) => {
    const f = e.target.files[0];
    if (!f) return;
    isProcessing.value = true;
    try {
        const base64 = await cropAndConvertToWebP(f);
        const fileName = await saveProductImageFromBase64(base64, Date.now());
        props.product.image = fileName;
        applyBase64(base64);
    } catch (err) { console.error(err); } finally { isProcessing.value = false; }
};

const save = () => {
    const name = String(props.product?.name || '').trim();
    if (!name) {
        showAppToast('Nama produk wajib diisi!', 'warning');
        return;
    }
    const price = Number(props.product?.price || 0);
    const stock = Number(props.product?.stock || 0);
    if (!Number.isFinite(price) || price < 0 || !Number.isFinite(stock) || stock < 0) {
        showAppToast('Harga dan stok tidak boleh bernilai negatif!', 'warning');
        return;
    }
    if (props.product) {
        props.product.name = name;
        props.product.price = price;
        props.product.stock = stock;
        props.product.costPrice = Math.max(0, Number(props.product.costPrice || 0));
        props.product.featured = props.product.isFeatured ? 1 : 0;
    }
    emit('save', props.product);
};

onMounted(async () => {
  if (props.product) {
    if (props.product.featured === 1 && props.product.isFeatured === undefined) {
      props.product.isFeatured = true;
    }
    if (props.product.image) {
      if (typeof props.product.image === 'string' && props.product.image.startsWith('data:')) {
        previewUrl.value = props.product.image;
      } else if (typeof props.product.image === 'string') {
        previewUrl.value = await readProductImage(props.product.image);
      } else {
        previewUrl.value = URL.createObjectURL(props.product.image);
      }
    }
  }
});

watch(() => props.isOpen, async (val) => {
    if (val && props.product) {
        if (props.product.featured === 1 && props.product.isFeatured === undefined) {
            props.product.isFeatured = true;
        }
        if (props.product.image) {
            previewUrl.value = await readProductImage(props.product.image);
        } else {
            previewUrl.value = null;
        }
    } else {
        previewUrl.value = null;
    }
});
</script>

