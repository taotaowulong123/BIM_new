<template>
  <div class="metrics-container">
    <div v-if="MetricsViewComponent.visible.value" class="metrics-panel">
      <div class="metrics-title">Attribute Backfilling Latency</div>
      <div class="metrics-badge" :class="metrics.cacheHit ? 'badge-hit' : 'badge-miss'">
        {{ metrics.cacheHit ? 'Cache Hit' : 'Cache Miss' }}
      </div>
      <table class="metrics-table">
        <tr>
          <td class="metrics-label">T<sub>pick</sub></td>
          <td class="metrics-value">{{ metrics.tPick }} ms</td>
        </tr>
        <tr>
          <td class="metrics-label">T<sub>req</sub></td>
          <td class="metrics-value">{{ metrics.tReq }} ms</td>
        </tr>
        <tr>
          <td class="metrics-label">T<sub>decode</sub></td>
          <td class="metrics-value">{{ metrics.tDecode }} ms</td>
        </tr>
        <tr>
          <td class="metrics-label">T<sub>bind</sub></td>
          <td class="metrics-value">{{ metrics.tBind }} ms</td>
        </tr>
        <tr class="metrics-total-row">
          <td class="metrics-label">T<sub>attr</sub></td>
          <td class="metrics-value metrics-total">{{ metrics.tAttr }} ms</td>
        </tr>
        <tr>
          <td class="metrics-label">&Delta;T<sub>attr</sub></td>
          <td class="metrics-value">{{ metrics.deltaT }} ms</td>
        </tr>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { MetricsViewComponent } from './MetricsViewComponent';

const metrics = MetricsViewComponent.metrics;
</script>

<style scoped>
.metrics-container {
  height: 100%;
  background-color: transparent;
  overflow: hidden;
}

.metrics-panel {
  background: rgba(0, 15, 35, 0.95);
  border: 1px solid #00eaff;
  border-radius: 8px;
  padding: 10px 14px;
  margin: 6px;
  box-shadow: 0 0 12px rgba(0, 234, 255, 0.3);
  backdrop-filter: blur(8px);
}

.metrics-title {
  font-size: 12px;
  font-weight: bold;
  color: #00eaff;
  text-align: center;
  margin-bottom: 6px;
  text-shadow: 0 0 6px rgba(0, 234, 255, 0.6);
  letter-spacing: 0.5px;
}

.metrics-badge {
  text-align: center;
  font-size: 11px;
  font-weight: bold;
  padding: 2px 10px;
  border-radius: 10px;
  margin-bottom: 8px;
  display: inline-block;
  width: calc(100% - 20px);
}

.badge-hit {
  background: rgba(0, 255, 136, 0.2);
  color: #00ff88;
  border: 1px solid #00ff88;
}

.badge-miss {
  background: rgba(255, 170, 0, 0.2);
  color: #ffaa00;
  border: 1px solid #ffaa00;
}

.metrics-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  font-family: 'Consolas', 'Monaco', monospace;
}

.metrics-table td {
  padding: 2px 6px;
  border: none;
}

.metrics-label {
  color: #88ccee;
  text-align: left;
  width: 50%;
}

.metrics-value {
  color: #ffffff;
  text-align: right;
  font-weight: bold;
}

.metrics-total-row {
  border-top: 1px solid rgba(0, 234, 255, 0.3);
}

.metrics-total {
  color: #00eaff;
  font-size: 13px;
  text-shadow: 0 0 4px rgba(0, 234, 255, 0.5);
}
</style>
