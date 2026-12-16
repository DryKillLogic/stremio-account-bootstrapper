<script setup lang="ts">
/** The addons the presets can install, shown in the FAQ. */
const addons = [
  { logo: 'torrentio.png', name: 'Torrentio' },
  { logo: 'comet.png', name: 'Comet' },
  { logo: 'mediafusion.png', name: 'MediaFusion' },
  { logo: 'jackettio.png', name: 'Jackettio' },
  { logo: 'torrentsdb.png', name: 'TorrentsDB' },
  { logo: 'stremthrutorz.png', name: 'StremThru Torz' },
  { logo: 'sootio.png', name: 'Sootio' },
  { logo: 'meteor.png', name: 'Meteor' },
  { logo: 'aiostreams.png', name: 'AIOStreams' },
  { logo: 'easynews.png', name: 'Easynews++' },
  { logo: 'peerflix.png', name: 'Peerflix' },
  { logo: 'cometa.png', name: 'Cometa' },
  { logo: 'latinobrid.png', name: 'Latinobrid' },
  { logo: 'castellanobrid.png', name: 'Castellanobrid' },
  { logo: 'brazucatorrents.png', name: 'Brazuca Torrents' },
  { logo: 'webstreamr.png', name: 'WebStreamrMBG' },
  { logo: 'hdhub.png', name: 'HdHub' },
  { logo: 'aiometadata.png', name: 'AIOMetadata' },
  { logo: 'cinemeta.png', name: 'Cinemeta' },
  { logo: 'streailer.png', name: 'Streailer' },
  { logo: 'subsense.png', name: 'Subsense' },
  { logo: 'opensubtitlespro.png', name: 'Opensubtitles Pro' },
  { logo: 'localfiles.png', name: 'Local Files' },
  { logo: 'kitsu.png', name: 'Anime Kitsu' },
  { logo: 'stremthrustore.png', name: 'StremThru Store' }
];
</script>

<template>
  <div
    class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4 mb-8"
  >
    <div
      v-for="addon in addons"
      :key="addon.logo"
      class="flex flex-col items-center p-4 hover:bg-base-200 rounded-lg transition-colors"
    >
      <div class="avatar">
        <div class="w-12 rounded">
          <img :src="`/public/logos/${addon.logo}`" :alt="addon.name" />
        </div>
      </div>
      <p class="text-sm mt-2 text-center">{{ addon.name }}</p>
    </div>
  </div>
</template>
