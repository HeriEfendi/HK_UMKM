<template>
  <ion-page class="app-page">
    <AppPageHeader
      title="Tentang Aplikasi"
      subtitle="Informasi aplikasi HK UMKM dan pengembang."
    />

    <ion-content class="app-content-wrap">
      <ion-card class="mobile-card profile-card mb-3">
        <ion-card-header class="mobile-card-header">
          <span class="pill-badge done fs-6">Aplikasi UMKM</span>
          <ion-card-title class="mobile-card-title">HK UMKM (Hasil Karya UMKM)</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <p>HK UMKM mencatat transaksi kas, stok barang, penjualan kasir, dan presensi karyawan langsung di perangkat Anda.</p>
          <p>Seluruh data tersimpan secara lokal (Offline-First) sehingga Anda tetap bisa berjualan dan memeriksa laporan tanpa koneksi internet.</p>
          <div class="skill-chips mt-3">
            <span class="pill-badge medium">Buku Kas</span>
            <span class="pill-badge medium">Kasir (POS)</span>
            <span class="pill-badge medium">Manajemen Stok</span>
            <span class="pill-badge medium">Presensi (Ceklok)</span>
          </div>
        </ion-card-content>
      </ion-card>

      <ion-card class="mobile-card mb-0">
        <ion-card-header class="mobile-card-header">
          <span class="pill-badge progress fs-6">Developer</span>
          <ion-card-title class="mobile-card-title">Ahmad Heri Efendi</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <div class="d-flex align-items-center mb-3">
            <img src="/profil.jpg" alt="Foto Profil Ahmad Heri Efendi" width="60" height="60" class="rounded-circle object-fit-cover" />
            <div class="ms-3">
              <div class="d-flex gap-2">
                <AppButton variant="primary" :icon="mailOutline" href="mailto:hheri58@gmail.com">
                  Email
                </AppButton>
                <AppButton variant="dark" :icon="logoGithub" href="https://github.com/HeriEfendi" target="_blank">
                  GitHub
                </AppButton>
              </div>
            </div>
          </div>
          <h4 class="mt-0">Tentang Developer</h4>
          <p>Ahmad Heri Efendi adalah pengembang perangkat lunak dengan pengalaman lebih dari 5 tahun membangun sistem web, ERP, dan aplikasi bisnis.</p>
          <p><strong>Spesialisasi:</strong> Laravel, Vue.js, MariaDB, Redis, dan aplikasi mobile Capacitor.</p>
        </ion-card-content>
      </ion-card>
    </ion-content>
  </ion-page>
</template>

<script>
import { IonPage, IonContent, IonHeader, IonToolbar, IonTitle, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonCardSubtitle, IonButtons, IonBackButton, IonButton, IonIcon } from '@ionic/vue';
import { mailOutline, logoGithub } from 'ionicons/icons';

export default {
  name: 'AboutView',
  components: { IonPage, IonContent, IonHeader, IonToolbar, IonTitle, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonCardSubtitle, IonButtons, IonBackButton, IonButton, IonIcon },
  data() {
    return {
      mailOutline,
      logoGithub,
    }
  }
}
</script>
