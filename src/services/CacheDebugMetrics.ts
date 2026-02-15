import { reactive } from 'vue';

/**
 * 协调缓存 debug 面板的共享响应式状态
 * PropertyCacheService 写入，CacheDebugOverlay 读取
 */
export const cacheDebugMetrics = reactive({
  // LRU Cache
  cacheSize: 0,
  cacheCapacity: 20000,
  hitCount: 0,
  missCount: 0,
  evictCount: 0,

  // Frustum Prefetch
  prefetchStatus: 'idle' as 'idle' | 'scanning' | 'fetching' | 'aborted',
  frustumGuidCount: 0,
  prefetchPending: 0,

  // Batch Request
  lastBatchSize: 0,
  flushReason: '--' as string,
  pendingQueueSize: 0,

  // 后端状态
  backendStatus: 'online' as 'online' | 'offline' | 'checking',

  // 固定参数（展示用）
  BATCH_SIZE: 1024,
  FLUSH_INTERVAL: 50,
  CAMERA_DEBOUNCE: 500,
});
