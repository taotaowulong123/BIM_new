<template>
  <div class="cache-debug-overlay">
    <div class="debug-title">Coordinated Cache Debug</div>

    <!-- LRU Cache -->
    <div class="debug-section">
      <div class="section-header">LRU Cache</div>
      <table class="debug-table">
        <tr>
          <td class="debug-label">Size</td>
          <td class="debug-value">{{ m.cacheSize.toLocaleString() }} / {{ m.cacheCapacity.toLocaleString() }}</td>
        </tr>
        <tr>
          <td class="debug-label">Hit Rate</td>
          <td class="debug-value">
            <span :class="hitRate > 80 ? 'val-good' : hitRate > 50 ? 'val-warn' : 'val-bad'">
              {{ hitRate.toFixed(1) }}%
            </span>
            <span class="val-detail">({{ m.hitCount }}/{{ m.hitCount + m.missCount }})</span>
          </td>
        </tr>
        <tr>
          <td class="debug-label">Evictions</td>
          <td class="debug-value">{{ m.evictCount }}</td>
        </tr>
      </table>
    </div>

    <!-- Frustum Prefetch -->
    <div class="debug-section">
      <div class="section-header">Frustum Prefetch</div>
      <table class="debug-table">
        <tr>
          <td class="debug-label">Status</td>
          <td class="debug-value">
            <span class="status-dot" :class="'status-' + m.prefetchStatus"></span>
            {{ m.prefetchStatus }}
          </td>
        </tr>
        <tr>
          <td class="debug-label">Queued</td>
          <td class="debug-value">{{ m.prefetchPending }} GUIDs</td>
        </tr>
        <tr>
          <td class="debug-label">Frustum</td>
          <td class="debug-value">{{ m.frustumGuidCount }} uncached</td>
        </tr>
        <tr>
          <td class="debug-label">Debounce</td>
          <td class="debug-value param-val">{{ m.CAMERA_DEBOUNCE }}ms</td>
        </tr>
      </table>
    </div>

    <!-- Batch Request -->
    <div class="debug-section">
      <div class="section-header">Batch Request</div>
      <table class="debug-table">
        <tr>
          <td class="debug-label">Last Batch</td>
          <td class="debug-value">{{ m.lastBatchSize }} GUIDs</td>
        </tr>
        <tr>
          <td class="debug-label">Trigger</td>
          <td class="debug-value">
            <span class="flush-reason">{{ m.flushReason }}</span>
          </td>
        </tr>
        <tr>
          <td class="debug-label">Pending</td>
          <td class="debug-value">{{ m.pendingQueueSize }}</td>
        </tr>
        <tr>
          <td class="debug-label">Threshold</td>
          <td class="debug-value param-val">{{ m.BATCH_SIZE }} / {{ m.FLUSH_INTERVAL }}ms</td>
        </tr>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { cacheDebugMetrics as m } from '../services/CacheDebugMetrics';

const hitRate = computed(() => {
  const total = m.hitCount + m.missCount;
  return total === 0 ? 0 : (m.hitCount / total) * 100;
});
</script>

<style scoped>
.cache-debug-overlay {
  position: absolute;
  top: 70px;
  right: 12px;
  z-index: 10000;
  background: rgba(0, 10, 30, 0.92);
  border: 1px solid #00eaff;
  border-radius: 8px;
  padding: 10px 14px;
  min-width: 240px;
  box-shadow: 0 0 16px rgba(0, 234, 255, 0.35);
  backdrop-filter: blur(10px);
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 11px;
  color: #cceeff;
  pointer-events: none;
}

.debug-title {
  font-size: 12px;
  font-weight: bold;
  color: #00eaff;
  text-align: center;
  margin-bottom: 8px;
  text-shadow: 0 0 6px rgba(0, 234, 255, 0.6);
  letter-spacing: 0.5px;
  border-bottom: 1px solid rgba(0, 234, 255, 0.3);
  padding-bottom: 6px;
}

.debug-section {
  margin-bottom: 6px;
}

.section-header {
  font-size: 10px;
  font-weight: bold;
  color: #00bcd4;
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: 3px;
  padding-left: 2px;
  border-left: 2px solid #00eaff;
  padding-left: 6px;
}

.debug-table {
  width: 100%;
  border-collapse: collapse;
}

.debug-table td {
  padding: 1px 4px;
  border: none;
}

.debug-label {
  color: #6699aa;
  text-align: left;
  width: 45%;
}

.debug-value {
  color: #ffffff;
  text-align: right;
  font-weight: bold;
}

.val-detail {
  color: #6699aa;
  font-weight: normal;
  font-size: 10px;
  margin-left: 4px;
}

.val-good { color: #00ff88; }
.val-warn { color: #ffaa00; }
.val-bad  { color: #ff4444; }

.param-val {
  color: #8888aa;
  font-weight: normal;
  font-style: italic;
}

/* Status dot */
.status-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  margin-right: 4px;
  vertical-align: middle;
}
.status-idle     { background: #555; }
.status-scanning { background: #ffaa00; animation: pulse 1s infinite; }
.status-fetching { background: #00ff88; animation: pulse 0.5s infinite; }
.status-aborted  { background: #ff4444; }

.flush-reason {
  color: #ffcc00;
  font-size: 10px;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}
</style>
