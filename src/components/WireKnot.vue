<script setup lang="ts">
// Trefoil knot. Project a family of parallel curves onto the banner.
const tau = 2 * Math.PI
function point(t: number, a: number) {
  const r = 68 + 32 * Math.cos(3 * t) + 28 * Math.cos(a)
  const x = r * Math.cos(2 * t)
  const y = r * Math.sin(2 * t)
  const z = 46 * Math.sin(3 * t) + 30 * Math.sin(a)
  return [x * 1.24, y * 0.69 + z * 0.64].map((n) => n.toFixed(1)).join(',')
}
const lines = Array.from({ length: 42 }, (_, i) =>
  Array.from({ length: 241 }, (_, k) => point((k * tau) / 240, (i * tau) / 42)).join(' '),
)
const rings = Array.from({ length: 108 }, (_, i) =>
  Array.from({ length: 41 }, (_, k) => point((i * tau) / 108, (k * tau) / 40)).join(' '),
)
</script>

<template>
  <svg class="art" viewBox="0 0 660 260" aria-hidden="true">
    <defs>
      <linearGradient id="wire" x2="1" y2=".35">
        <stop stop-color="#5d7eff" />
        <stop offset=".46" stop-color="#8971ff" />
        <stop offset="1" stop-color="#d1a5ff" />
      </linearGradient>
    </defs>
    <g transform="translate(385 130)">
      <g fill="none" stroke="currentColor" stroke-width=".7">
        <ellipse rx="288" ry="63" transform="rotate(-13)" opacity=".28" />
        <ellipse rx="245" ry="84" transform="rotate(19)" stroke-dasharray="4 6" opacity=".38" />
      </g>
      <g transform="rotate(-17)" stroke="url(#wire)" fill="none" stroke-width=".8">
        <polyline v-for="(line, i) in lines" :key="i" :points="line" stroke-opacity=".76" />
        <polyline v-for="(ring, i) in rings" :key="'r' + i" :points="ring" stroke-opacity=".38" />
      </g>
      <g fill="currentColor">
        <circle
          v-for="i in 75"
          :key="i"
          :cx="Math.sin(i * 52) * 297 - 28"
          :cy="Math.sin(i * 21) * 113"
          :r="0.4 + (i % 4) * 0.28"
          :opacity="0.24 + (i % 5) * 0.1"
        />
        <circle cx="-213" cy="6" r="3" />
        <circle cx="180" cy="-89" r="2.8" />
        <circle cx="142" cy="70" r="2" />
      </g>
      <path
        d="M-160 -70h12m-6 -6v12M189 15h10m-5 -5v10M-85 87h8m-4 -4v8M-300 49h8m-4 -4v8"
        stroke="currentColor"
      />
    </g>
  </svg>
</template>
