<script setup>
import { useI18n } from 'vue-i18n';
import { computed, ref } from 'vue';
import Header from './components/Header.vue';
import DarkModeToggle from './components/DarkModeToggle.vue';
import LanguageSelector from './components/LanguageSelector.vue';
import Summary from './components/Summary.vue';
import Configuration from './components/Configuration.vue';
import FAQ from './components/FAQ.vue';
import ThankYou from './components/ThankYou.vue';
import Footer from './components/Footer.vue';
import Authentication from './components/Authentication.vue';
import Backup from './components/Backup.vue';
import Notifications from './components/Notifications.vue';

const { t } = useI18n();

const selectedPlatform = ref('stremio');
const authKeysByPlatform = ref({
  stremio: '',
  nuvio: ''
});

const nuvioProfileId = ref(1);

const authSourceByPlatform = ref({
  stremio: '',
  nuvio: ''
});

const activeAuthKey = computed(
  () => authKeysByPlatform.value[selectedPlatform.value] || ''
);

const activeAuthSource = computed(
  () => authSourceByPlatform.value[selectedPlatform.value] || ''
);

function setPlatform(platform) {
  selectedPlatform.value = platform;
}

function setAuthKey(payload) {
  if (!payload || !payload.platform) {
    return;
  }

  authKeysByPlatform.value[payload.platform] = payload.key || '';
  authSourceByPlatform.value[payload.platform] = payload.source || '';
}
</script>

<template>
  <header>
    <div class="flex justify-between items-center mt-4 px-4">
      <LanguageSelector />
      <DarkModeToggle />
    </div>
    <Header
      addonName="Stremio Account Bootstrapper"
      :addonSummary="
        t('addon_summary', {
          platform: selectedPlatform === 'nuvio' ? 'Nuvio' : 'Stremio'
        })
      "
      addonLogo="logo.png"
    />
  </header>
  <main class="max-w-4xl mx-auto">
    <Notifications />
    <Summary :platform="selectedPlatform" />
    <Authentication
      :platform="selectedPlatform"
      @platform-change="setPlatform"
      @auth-key="setAuthKey"
    />
    <Backup
      :platform="selectedPlatform"
      :authKey="activeAuthKey"
      :profileId="nuvioProfileId"
    />
    <Configuration
      @profile-change="nuvioProfileId = $event"
      :platform="selectedPlatform"
      :authKey="activeAuthKey"
      :authSource="activeAuthSource"
    />
    <FAQ :platform="selectedPlatform" />
    <ThankYou />
  </main>
  <footer>
    <Footer />
  </footer>
</template>
