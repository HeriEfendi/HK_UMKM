import { createApp } from 'vue'
import { IonicVue } from '@ionic/vue';
import '@ionic/vue/css/core.css';
import '@ionic/vue/css/normalize.css';
import '@ionic/vue/css/structure.css';
import '@ionic/vue/css/typography.css';
import { defineCustomElements } from '@ionic/pwa-elements/loader';

import App from './App.vue'
import router from './router'
import store from './store'
import { seedDatabase } from './db/schema'
import NumberInput from './components/NumberInput.vue'
import SearchInput from './components/SearchInput.vue'
import EmptyState from './components/EmptyState.vue'
import AppButton from './components/AppButton.vue'
import AppInput from './components/AppInput.vue'
import AppTextarea from './components/AppTextarea.vue'
import AppSelect from './components/AppSelect.vue'
import AppDropdown from './components/AppDropdown.vue'
import AppCheckbox from './components/AppCheckbox.vue'
import AppToggle from './components/AppToggle.vue'
import AppOptionGroup from './components/AppOptionGroup.vue'
import AppModalHeader from './components/AppModalHeader.vue'
import AppModalFooter from './components/AppModalFooter.vue'
import AppPageHeader from './components/AppPageHeader.vue'
import AppFilterChips from './components/AppFilterChips.vue'
import AppAttachmentField from './components/AppAttachmentField.vue'
import AppImagePreviewModal from './components/AppImagePreviewModal.vue'
import LoadMoreFooter from './components/LoadMoreFooter.vue'
import MetricCard from './components/MetricCard.vue'
import AppToast from './components/AppToast.vue'
import AppDialogHost from './components/AppDialogHost.vue'
import { VChart } from './plugins/echarts'




// Styles
import 'bootstrap/dist/css/bootstrap.min.css'
import '@fortawesome/fontawesome-free/css/all.min.css'
import './style.css'

// Bootstrap JS
import 'bootstrap/dist/js/bootstrap.bundle.min.js'

async function initializeApp() {
  try {
    await seedDatabase();
    const { UsersRepository } = await import('./db/usersRepository');
    await UsersRepository.seed();
  } catch (error) {
    console.error('Failed to seed database:', error);
  }
  const app = createApp(App, {
    compilerOptions: {
      isCustomElement: (tag) => tag.startsWith('ion-')
    }
  });

  app.use(IonicVue);
  app.use(store);
  app.use(router);
  app.component('NumberInput', NumberInput);
  app.component('SearchInput', SearchInput);
  app.component('EmptyState', EmptyState);
  app.component('AppButton', AppButton);
  app.component('AppInput', AppInput);
  app.component('AppTextarea', AppTextarea);
  app.component('AppSelect', AppSelect);
  app.component('AppDropdown', AppDropdown);
  app.component('AppCheckbox', AppCheckbox);
  app.component('AppToggle', AppToggle);
  app.component('AppOptionGroup', AppOptionGroup);
  app.component('AppModalHeader', AppModalHeader);
  app.component('AppModalFooter', AppModalFooter);
  app.component('AppPageHeader', AppPageHeader);
  app.component('AppFilterChips', AppFilterChips);
  app.component('AppAttachmentField', AppAttachmentField);
  app.component('AppImagePreviewModal', AppImagePreviewModal);
  app.component('LoadMoreFooter', LoadMoreFooter);
  app.component('MetricCard', MetricCard);
  app.component('AppToast', AppToast);
  app.component('AppDialogHost', AppDialogHost);
  app.component('v-chart', VChart);
  app.component('VChart', VChart);

  const vm = app.mount('#app');
  // expose app for header toggle interop
  window.__app__ = vm;
  defineCustomElements(window);
}

initializeApp();

