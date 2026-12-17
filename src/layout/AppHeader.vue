<template>
  <ion-header>
    <ion-toolbar>
      <ion-buttons slot="start">
        <ion-button v-if="!isDashboard" @click="goBack" class="rounded-circle app-header-btn" aria-label="Kembali">
          <ion-icon slot="icon-only" :icon="arrowBack" />
        </ion-button>
      </ion-buttons>
      <ion-title class="ion-text-center justify-content-center">
        <router-link to="/" class="rounded-pill d-flex align-items-center justify-content-center text-decoration-none mx-auto app-header-brand">
          HK UMKM
        </router-link>
      </ion-title>
      <ion-buttons slot="end">
        <ion-button @click="toggleSidebar" class="rounded-circle app-header-btn" aria-label="Buka menu navigasi">
          <ion-icon slot="icon-only" :icon="menu" />
        </ion-button>
      </ion-buttons>
    </ion-toolbar>
  </ion-header>
</template>

<script>
import { IonHeader, IonToolbar, IonButtons, IonButton, IonTitle, IonIcon, menuController } from '@ionic/vue';
import { menu, arrowBack } from 'ionicons/icons';
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

export default {
  name: 'AppHeader',
  components: {
    IonHeader, IonToolbar, IonButtons, IonButton, IonTitle, IonIcon
  },
  setup() {
    const route = useRoute();
    const router = useRouter();
    const isDashboard = computed(() => route ? route.path === '/dashboard' : false)
    const goBack = () => {
      if (window.history.length > 1 && window.history.state?.back) {
        router.back();
      } else {
        router.push('/dashboard');
      }
    }

    const toggleSidebar = async () => {
      await menuController.toggle();
    }
    
    return { menu, arrowBack, isDashboard, goBack, toggleSidebar }
  },
}
</script>



