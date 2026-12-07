<script setup lang="ts">
import { useRoute } from 'vue-router';
import { computed } from 'vue';

const route = useRoute();

const navItems = [
  {
    name: 'map',
    path: '/',
    label: 'Carte',
    icon: 'map',
    filled: true,
  },
  {
    name: 'lines',
    path: '/search',
    label: 'Lignes',
    icon: 'route',
    filled: false,
  },
  {
    name: 'report',
    path: '/share',
    label: 'Signaler',
    icon: 'report_problem',
    filled: false,
  },
  {
    name: 'account',
    path: '/profile',
    label: 'Compte',
    icon: 'person',
    filled: false,
  },
];

const activePath = computed(() => route.path);
</script>

<template>
  <nav aria-label="Navigation principale" class="sticky bottom-0 z-20 bg-surface border-t border-outline/15 px-gutter-sm py-gutter-xs grid grid-cols-4 items-center">
    <a
      v-for="item in navItems"
      :key="item.name"
      :href="item.path"
      class="flex flex-col items-center justify-center gap-0.5 py-gutter-xs font-label text-label-sm transition-colors duration-state-change ease-state-change"
      :class="activePath === item.path ? 'text-primary' : 'text-on-surface/70 hover:text-primary'"
    >
      <span class="material-symbols-outlined text-[22px]" :style="item.filled ? 'font-variation-settings: \'FILL\' 1;' : ''" aria-hidden="true">{{ item.icon }}</span>
      <span>{{ item.label }}</span>
    </a>
  </nav>
</template>
