<script setup lang="ts">
const shell =
  'M-83 -68 Q-123 -70 -139 -20 L-163 56 C-176 106 -132 124 -101 91 L-59 44 Q-52 37 -39 37 H39 Q52 37 59 44 L101 91 C132 124 176 106 163 56 L139 -20 Q123 -70 83 -68 Q0 -55 -83 -68Z'
</script>

<template>
  <svg class="art" viewBox="0 0 660 260" aria-hidden="true">
    <defs>
      <linearGradient id="pad-ink" x2="1" y2=".4">
        <stop stop-color="#42a2ff" />
        <stop offset=".52" stop-color="#4CEAD3" />
        <stop offset="1" stop-color="#b6fff5" />
      </linearGradient>
      <pattern
        id="pad-grid"
        width="12"
        height="12"
        patternUnits="userSpaceOnUse"
        patternTransform="skewX(-14)"
      >
        <path d="M12 0H0V12" fill="none" stroke="currentColor" stroke-opacity=".4" />
      </pattern>
    </defs>
    <g transform="translate(383 122)" fill="none" stroke="currentColor">
      <ellipse rx="277" ry="65" transform="rotate(-13)" opacity=".3" />
      <ellipse rx="246" ry="74" transform="rotate(18)" stroke-dasharray="4 7" opacity=".4" />
      <g transform="rotate(-12) scale(.99 .91)" stroke="url(#pad-ink)">
        <path
          v-for="n in 12"
          :key="n"
          :d="shell"
          :transform="'translate(' + n * 0.36 + ' ' + n * 1.2 + ')'"
          stroke-opacity=".38"
        />
        <path :d="shell" fill="var(--panel)" stroke-width="2.5" />
        <path :d="shell" fill="url(#pad-grid)" />
        <path :d="shell" transform="scale(.96 .93)" opacity=".65" />
        <g fill="var(--panel)" stroke="currentColor">
          <g transform="translate(-91 -10)">
            <circle r="39" opacity=".68" />
            <path
              d="M-9 -28H9V-9H28V9H9V28H-9V9H-28V-9H-9Z"
              fill="currentColor"
              fill-opacity=".38"
              stroke-width="2"
            />
          </g>
          <g transform="translate(91 -10)">
            <circle r="39" opacity=".68" />
            <g v-for="i in 4" :key="i" :transform="'rotate(' + i * 90 + ') translate(0 -21)'">
              <circle r="11" stroke-width="2" />
              <circle r="7" fill="currentColor" opacity=".52" />
            </g>
          </g>
          <g v-for="side in [-1, 1]" :key="side" :transform="'translate(' + side * 43 + ' 13)'">
            <circle r="21" stroke-width="2" />
            <circle v-for="i in 5" :key="i" :r="10 + i * 1.5" :cy="-i * 0.84" opacity=".8" />
          </g>
        </g>
        <path d="M-16 -29h9M7 -29h9" stroke="currentColor" stroke-linecap="round" stroke-width="5" />
      </g>
      <path d="M-213 -41h14m-7 -7v14M191 23h12m-6 -6v12M-62 -98h9m-4 -4v8M216 -76h8m-4 -4v8" />
      <circle
        v-for="i in 54"
        :key="i"
        :cx="Math.sin(i * 52) * 270"
        :cy="Math.sin(i * 21) * 109"
        :r="0.4 + (i % 4) * 0.25"
        :opacity="0.24 + (i % 5) * 0.1"
      />
    </g>
  </svg>
</template>
