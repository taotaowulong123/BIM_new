<template>
  <div class="render-stats-overlay">
    <div class="stats-title">Render Stats</div>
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
import { renderStatsMetrics as m } from '../services/RenderStatsMetrics';

function togglePicking() {
  m.pickingMode = m.pickingMode === 'GPU' ? 'CPU' : 'GPU';
}
</script>

<style scoped>
.render-stats-overlay {
  position: absolute;
  top: 10px;
  left: 12px;
  z-index: 10000;
  background: rgba(0, 10, 30, 0.92);
  border: 1px solid #00eaff;
  border-radius: 8px;
  padding: 8px 14px;
  min-width: 170px;
  box-shadow: 0 0 16px rgba(0, 234, 255, 0.35);
  backdrop-filter: blur(10px);
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 11px;
  color: #cceeff;
  pointer-events: auto;
}

.stats-title {
  font-size: 12px;
  font-weight: bold;
  color: #00eaff;
  text-align: center;
  margin-bottom: 6px;
  text-shadow: 0 0 6px rgba(0, 234, 255, 0.6);
  letter-spacing: 0.5px;
  border-bottom: 1px solid rgba(0, 234, 255, 0.3);
  padding-bottom: 4px;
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
