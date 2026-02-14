<template>
  <div
    v-if="renderStatsVisible"
    class="render-stats-overlay"
    :style="{ left: pos.x + 'px', top: pos.y + 'px' }"
  >
    <div class="stats-header" @mousedown="startDrag">
      <span class="stats-title">拾取模式选择</span>
      <span class="stats-close" @click="renderStatsVisible = false">&times;</span>
    </div>
    <table class="stats-table">
      <tr>
        <td class="stats-label">CPU Frame</td>
        <td class="stats-value">
          <span :class="m.cpuFrame < 8 ? 'val-good' : m.cpuFrame < 16 ? 'val-warn' : 'val-bad'">
            {{ m.cpuFrame }}
          </span>
          <span class="stats-unit">ms</span>
        </td>
      </tr>
      <tr>
        <td class="stats-label">GPU Frame</td>
        <td class="stats-value">
          <template v-if="m.gpuAvailable">
            <span :class="m.gpuFrame < 8 ? 'val-good' : m.gpuFrame < 16 ? 'val-warn' : 'val-bad'">
              {{ m.gpuFrame }}
            </span>
            <span class="stats-unit">ms</span>
          </template>
          <span v-else class="val-na">N/A</span>
        </td>
      </tr>
      <tr>
        <td class="stats-label">Draw Calls</td>
        <td class="stats-value">{{ m.drawCalls }}</td>
      </tr>
    </table>

    <!-- Picking Mode 切换 -->
    <div class="picking-section">
      <span class="picking-label">Picking Mode</span>
      <div class="picking-switch" @click="togglePicking">
        <span class="pick-opt" :class="{ active: m.pickingMode === 'CPU' }">CPU</span>
        <span class="pick-opt" :class="{ active: m.pickingMode === 'GPU' }">GPU</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import { renderStatsMetrics as m, renderStatsVisible } from '../services/RenderStatsMetrics';

const pos = reactive({ x: 12, y: 10 });
let dragging = false;
let offsetX = 0;
let offsetY = 0;

function startDrag(e: MouseEvent) {
  dragging = true;
  offsetX = e.clientX - pos.x;
  offsetY = e.clientY - pos.y;
  document.addEventListener('mousemove', onDrag);
  document.addEventListener('mouseup', stopDrag);
}

function onDrag(e: MouseEvent) {
  if (!dragging) return;
  pos.x = e.clientX - offsetX;
  pos.y = e.clientY - offsetY;
}

function stopDrag() {
  dragging = false;
  document.removeEventListener('mousemove', onDrag);
  document.removeEventListener('mouseup', stopDrag);
}

function togglePicking() {
  m.pickingMode = m.pickingMode === 'GPU' ? 'CPU' : 'GPU';
}
</script>

<style scoped>
.render-stats-overlay {
  position: absolute;
  z-index: 10000;
  background: rgba(0, 10, 30, 0.92);
  border: 1px solid #00eaff;
  border-radius: 8px;
  padding: 0 14px 8px;
  min-width: 170px;
  box-shadow: 0 0 16px rgba(0, 234, 255, 0.35);
  backdrop-filter: blur(10px);
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 11px;
  color: #cceeff;
  pointer-events: auto;
  user-select: none;
}

.stats-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: move;
  padding: 8px 0 6px;
  border-bottom: 1px solid rgba(0, 234, 255, 0.3);
  margin-bottom: 6px;
}

.stats-title {
  font-size: 12px;
  font-weight: bold;
  color: #00eaff;
  text-shadow: 0 0 6px rgba(0, 234, 255, 0.6);
  letter-spacing: 0.5px;
}

.stats-close {
  cursor: pointer;
  color: #6699aa;
  font-size: 16px;
  line-height: 1;
  transition: color 0.2s;
}

.stats-close:hover {
  color: #ff4444;
}

.stats-table {
  width: 100%;
  border-collapse: collapse;
}

.stats-table td {
  padding: 2px 4px;
  border: none;
}

.stats-label {
  color: #6699aa;
  text-align: left;
  width: 55%;
}

.stats-value {
  color: #ffffff;
  text-align: right;
  font-weight: bold;
}

.stats-unit {
  color: #6699aa;
  font-weight: normal;
  font-size: 10px;
  margin-left: 2px;
}

.val-good { color: #00ff88; }
.val-warn { color: #ffaa00; }
.val-bad  { color: #ff4444; }
.val-na   { color: #555; font-style: italic; }

/* Picking Mode 开关 */
.picking-section {
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px solid rgba(0, 234, 255, 0.3);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.picking-label {
  color: #6699aa;
  font-size: 11px;
}

.picking-switch {
  display: flex;
  border: 1px solid #00eaff;
  border-radius: 4px;
  overflow: hidden;
  cursor: pointer;
}

.pick-opt {
  padding: 2px 10px;
  font-size: 10px;
  font-weight: bold;
  color: #6699aa;
  background: transparent;
  transition: all 0.2s ease;
}

.pick-opt.active {
  background: #00eaff;
  color: #000a1e;
  text-shadow: none;
  box-shadow: 0 0 6px rgba(0, 234, 255, 0.6);
}
</style>
