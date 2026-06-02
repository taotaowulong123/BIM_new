<template>
  <div id="app">
    <router-view v-slot="{ Component, route }">
      <keep-alive>
        <component v-if="shouldKeepAliveRoot(route)" :is="Component" />
      </keep-alive>
      <component v-if="!shouldKeepAliveRoot(route)" :is="Component" />
    </router-view>
  </div>
</template>

<script setup lang="ts">
import type { RouteLocationNormalizedLoaded } from 'vue-router';

const shouldKeepAliveRoot = (route: RouteLocationNormalizedLoaded) =>
  route.matched.some((record) => record.meta.keepAliveRoot);
</script>
