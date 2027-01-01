<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import type {
  GetStartedAudience,
  GetStartedAudienceSlide,
} from "../../i18n/get-started-audiences";
import { getStartedSlideImages } from "../../get-started-media";

const props = defineProps<{
  label: string;
  prevLabel: string;
  nextLabel: string;
  pauseLabel: string;
  playLabel: string;
  audiences: GetStartedAudience[];
  slides: GetStartedAudienceSlide[];
}>();

const viewport = ref<HTMLElement | null>(null);
const paused = ref(false);
const hovering = ref(false);
const reducedMotion = ref(false);

const audienceById = computed(() => {
  return new Map(props.audiences.map((audience) => [audience.id, audience]));
});

const loopSlides = computed(() => [...props.slides, ...props.slides]);

let frame = 0;
let lastTime = 0;
let offset = 0;

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function cardStep(): number {
  const card = viewport.value?.querySelector<HTMLElement>(".get-started__slide");
  if (!card) return 320;
  const styles = window.getComputedStyle(card.parentElement ?? card);
  const gap = Number.parseFloat(styles.columnGap || styles.gap || "16") || 16;
  return card.getBoundingClientRect().width + gap;
}

function applyOffset() {
  const track = viewport.value?.querySelector<HTMLElement>(".get-started__carousel-track");
  if (!track) return;
  const half = track.scrollWidth / 2;
  if (half > 0) {
    offset = ((offset % half) + half) % half;
  }
  track.style.transform = `translateX(${-offset}px)`;
}

function tick(time: number) {
  if (!lastTime) lastTime = time;
  const delta = Math.min(48, time - lastTime);
  lastTime = time;
  if (!paused.value && !hovering.value && !reducedMotion.value) {
    offset += delta * 0.045;
    applyOffset();
  }
  frame = window.requestAnimationFrame(tick);
}

function scrollByCard(direction: -1 | 1) {
  offset += direction * cardStep();
  applyOffset();
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    scrollByCard(-1);
  }
  if (event.key === "ArrowRight") {
    event.preventDefault();
    scrollByCard(1);
  }
}

onMounted(() => {
  reducedMotion.value = prefersReducedMotion();
  paused.value = reducedMotion.value;
  frame = window.requestAnimationFrame(tick);
});

onUnmounted(() => {
  window.cancelAnimationFrame(frame);
});

watch(reducedMotion, (value) => {
  if (value) paused.value = true;
});
</script>

<template>
  <div
    class="get-started__carousel"
    role="region"
    :aria-label="label"
    tabindex="0"
    @mouseenter="hovering = true"
    @mouseleave="hovering = false"
    @focusin="hovering = true"
    @focusout="hovering = false"
    @keydown="onKeydown"
  >
    <div class="get-started__carousel-toolbar">
      <button
        type="button"
        class="get-started__carousel-btn"
        :aria-label="paused ? playLabel : pauseLabel"
        @click="paused = !paused"
      >
        {{ paused ? playLabel : pauseLabel }}
      </button>
      <div class="get-started__carousel-nav">
        <button
          type="button"
          class="get-started__carousel-btn"
          :aria-label="prevLabel"
          @click="scrollByCard(-1)"
        >
          ‹
        </button>
        <button
          type="button"
          class="get-started__carousel-btn"
          :aria-label="nextLabel"
          @click="scrollByCard(1)"
        >
          ›
        </button>
      </div>
    </div>
    <div ref="viewport" class="get-started__carousel-viewport">
      <div class="get-started__carousel-track">
        <article
          v-for="(slide, index) in loopSlides"
          :key="`${slide.id}-${index}`"
          class="get-started__slide"
          :aria-hidden="index >= slides.length ? 'true' : undefined"
        >
          <img
            class="get-started__slide-image"
            :src="getStartedSlideImages[slide.id]"
            :alt="index >= slides.length ? '' : slide.alt"
            width="1280"
            height="720"
            :loading="index < 3 ? 'eager' : 'lazy'"
            decoding="async"
          />
          <div class="get-started__slide-body">
            <a
              class="get-started__slide-kicker"
              :href="audienceById.get(slide.audienceId)?.href"
              :tabindex="index >= slides.length ? -1 : undefined"
            >
              {{ audienceById.get(slide.audienceId)?.title }}
            </a>
            <p class="get-started__slide-text">
              {{ audienceById.get(slide.audienceId)?.body }}
            </p>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>
