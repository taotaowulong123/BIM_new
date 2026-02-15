import { App } from '../App';
import { Frustum, Matrix4 } from 'three';
import { ElementData } from '../data/ElementData';
import { cacheDebugMetrics } from './CacheDebugMetrics';

/**
 * 协调缓存服务（Coordinated Caching）
 *
 * 按论文3.1节实现：
 * 1. LRU属性缓存 — 按GUID粒度存属性，超预算按LRU淘汰
 * 2. 小批量合并请求 — 短时间内产生的GUID去重聚合，满256个或等50ms就flush
 * 3. 视锥引导预取（frustum-guided prefetch）— 可见范围内未缓存的GUID，空闲时后台分片预取
 * 4. 交互请求（点击/框选）会抢占预取，先服务用户操作
 *
 * 针对几十万构件优化：视锥遍历分片执行，每片处理CHUNK_SIZE个元素后让出主线程
 */

// LRU缓存节点
interface CacheNode {
  key: string;
  value: any;
  prev: CacheNode | null;
  next: CacheNode | null;
}

class LRUCache {
  private capacity: number;
  private map: Map<string, CacheNode> = new Map();
  private head: CacheNode;
  private tail: CacheNode;

  constructor(capacity: number) {
    this.capacity = capacity;
    this.head = { key: '', value: null, prev: null, next: null };
    this.tail = { key: '', value: null, prev: null, next: null };
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }

  get(key: string): any | undefined {
    const node = this.map.get(key);
    if (!node) return undefined;
    this.removeNode(node);
    this.addToFront(node);
    return node.value;
  }

  has(key: string): boolean {
    return this.map.has(key);
  }

  put(key: string, value: any): void {
    if (this.map.has(key)) {
      const node = this.map.get(key)!;
      node.value = value;
      this.removeNode(node);
      this.addToFront(node);
      return;
    }
    // 超预算则淘汰最久未使用
    if (this.map.size >= this.capacity) {
      const lru = this.tail.prev!;
      this.removeNode(lru);
      this.map.delete(lru.key);
      cacheDebugMetrics.evictCount++;
    }
    const node: CacheNode = { key, value, prev: null, next: null };
    this.addToFront(node);
    this.map.set(key, node);
  }

  get size(): number {
    return this.map.size;
  }

  get cap(): number {
    return this.capacity;
  }

  private removeNode(node: CacheNode): void {
    node.prev!.next = node.next;
    node.next!.prev = node.prev;
  }

  private addToFront(node: CacheNode): void {
    node.next = this.head.next;
    node.prev = this.head;
    this.head.next!.prev = node;
    this.head.next = node;
  }
}

// 请求回调
interface PendingRequest {
  resolve: (value: any) => void;
  reject: (reason?: any) => void;
  isInteractive: boolean; // 是否为交互请求（点击/框选），交互请求优先
}

export class PropertyCacheService {
  private static instance: PropertyCacheService;

  // LRU缓存，预算可配置（随模型规模调整）
  private lruCache: LRUCache;

  // 批量合并请求队列
  private pendingQueue: Map<string, PendingRequest[]> = new Map(); // guid -> callbacks
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly BATCH_SIZE = 1024;
  private readonly FLUSH_INTERVAL = 50; // ms

  // 视锥预取
  private prefetchQueue: string[] = [];
  private isPrefetching = false;
  private prefetchAborted = false; // 交互请求抢占时设为true

  // （已移除 prevVisibleSet：直接用 lruCache.has() 判断是否需要预取，避免 abort 后 GUID 永远不重试）

  // 分片遍历：每片处理的元素数量，避免遍历几十万元素时卡主线程
  private readonly CHUNK_SIZE = 5000;

  // 相机变化防抖timer
  private cameraDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly CAMERA_DEBOUNCE = 500; // ms，相机停止移动500ms后再预取

  // axios实例引用
  private requestInstance: any = null;

  // 上次查询是否命中缓存（供UI显示指标用）
  public lastQueryWasCacheHit = false;

  // 后端可用性检测
  private backendOnline = true;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly RETRY_INTERVAL = 30000; // 30秒后重试
  private consecutiveFailures = 0;
  private readonly MAX_FAILURES = 1; // 连续失败1次即判定为离线
  private readonly REQUEST_TIMEOUT = 5000; // 属性请求超时5秒（比全局30秒更快失败）

  private constructor(capacity: number = 5000) {
    this.lruCache = new LRUCache(capacity);
    cacheDebugMetrics.cacheCapacity = capacity;
  }

  static getInstance(capacity?: number): PropertyCacheService {
    if (!PropertyCacheService.instance) {
      PropertyCacheService.instance = new PropertyCacheService(capacity);
    }
    return PropertyCacheService.instance;
  }

  setRequestInstance(instance: any): void {
    this.requestInstance = instance;
    // 初始化时立即探测后端是否可用
    this.checkBackendHealth();
  }

  /**
   * 交互查询（点击构件时调用）
   * 先查LRU缓存，hit则毫秒返回；miss则加入合并队列并标记为交互请求（抢占预取）
   */
  async getProperty(guid: string): Promise<any> {
    // 1. 查LRU缓存
    const cached = this.lruCache.get(guid);
    if (cached !== undefined) {
      this.lastQueryWasCacheHit = true;
      cacheDebugMetrics.hitCount++;
      cacheDebugMetrics.cacheSize = this.lruCache.size;
      return cached;
    }

    // 2. 后端离线时直接返回null，不发请求
    if (!this.backendOnline) {
      this.lastQueryWasCacheHit = false;
      cacheDebugMetrics.missCount++;
      return null;
    }

    // 3. 缓存miss — 中断正在进行的预取
    this.lastQueryWasCacheHit = false;
    cacheDebugMetrics.missCount++;
    this.prefetchAborted = true;

    // 4. 加入合并队列，标记为交互请求
    return this.enqueue(guid, true);
  }

  /**
   * 将GUID加入合并队列，去重 + 满256或等50ms就flush
   */
  private enqueue(guid: string, isInteractive: boolean): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.pendingQueue.has(guid)) {
        this.pendingQueue.set(guid, []);
      }
      this.pendingQueue.get(guid)!.push({ resolve, reject, isInteractive });
      cacheDebugMetrics.pendingQueueSize = this.pendingQueue.size;

      // 满256个立刻flush
      if (this.pendingQueue.size >= this.BATCH_SIZE) {
        cacheDebugMetrics.flushReason = 'size\u22651024';
        this.flush();
      } else if (!this.flushTimer) {
        // 否则等50ms
        this.flushTimer = setTimeout(() => {
          cacheDebugMetrics.flushReason = 'timeout 50ms';
          this.flush();
        }, this.FLUSH_INTERVAL);
      }

      // 如果是交互请求且队列中有等待的，提前flush
      if (isInteractive && this.pendingQueue.size > 0) {
        cacheDebugMetrics.flushReason = 'interactive';
        this.flush();
      }
    });
  }

  /**
   * flush：将队列中的GUID去重后，合并为一个批量请求发送
   */
  private async flush(): Promise<void> {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }

    if (this.pendingQueue.size === 0) return;

    // 取出当前队列快照
    const batch = new Map(this.pendingQueue);
    this.pendingQueue.clear();

    const guids = Array.from(batch.keys());
    cacheDebugMetrics.lastBatchSize = guids.length;
    cacheDebugMetrics.pendingQueueSize = this.pendingQueue.size;

    try {
      if (!this.requestInstance) {
        throw new Error('requestInstance未初始化');
      }

      const res = await this.requestInstance.axiosInstance.post('/bim/property/byUniqueIds', guids, { timeout: this.REQUEST_TIMEOUT });

      // 请求成功，重置失败计数
      this.consecutiveFailures = 0;
      if (!this.backendOnline) {
        this.backendOnline = true;
        cacheDebugMetrics.backendStatus = 'online';
      }

      if (res.code === '200' && res.data) {
        // 建立uniqueId -> 属性数据的映射
        const resultMap = new Map<string, any>();
        for (const item of res.data) {
          if (item.uniqueId) {
            resultMap.set(item.uniqueId, item);
          }
        }

        // 写入LRU缓存 + resolve回调
        for (const [guid, callbacks] of batch) {
          const property = resultMap.get(guid) || null;
          if (property) {
            this.lruCache.put(guid, property);
          }
          for (const cb of callbacks) {
            cb.resolve(property);
          }
        }
        cacheDebugMetrics.cacheSize = this.lruCache.size;
      } else {
        for (const [, callbacks] of batch) {
          for (const cb of callbacks) {
            cb.resolve(null);
          }
        }
      }
    } catch (e) {
      // 请求失败，累计失败次数
      this.consecutiveFailures++;
      if (this.consecutiveFailures >= this.MAX_FAILURES) {
        this.markOffline();
      }

      for (const [, callbacks] of batch) {
        for (const cb of callbacks) {
          cb.resolve(null); // 失败时返回null而非reject，避免上层报错
        }
      }
    }
  }

  /**
   * 标记后端离线，停止所有请求，定时重试
   */
  private markOffline(): void {
    if (!this.backendOnline) return;
    this.backendOnline = false;
    cacheDebugMetrics.backendStatus = 'offline';
    console.warn('[PropertyCache] 后端不可用，已暂停请求，' + this.RETRY_INTERVAL / 1000 + '秒后重试');

    // 终止正在进行的预取
    this.prefetchAborted = true;

    // 定时探测恢复
    if (!this.retryTimer) {
      this.retryTimer = setTimeout(() => {
        this.retryTimer = null;
        this.checkBackendHealth();
      }, this.RETRY_INTERVAL);
    }
  }

  /**
   * 探测后端是否恢复，恢复则重新启用请求
   */
  private async checkBackendHealth(): Promise<void> {
    if (!this.requestInstance) return;
    cacheDebugMetrics.backendStatus = 'checking';

    try {
      // 用 GET / 做轻量探测（不需要认证，返回 "success"）
      await this.requestInstance.axiosInstance.get('/', { timeout: this.REQUEST_TIMEOUT });
      // 成功 — 后端在线
      this.backendOnline = true;
      this.consecutiveFailures = 0;
      cacheDebugMetrics.backendStatus = 'online';
    } catch {
      // 不可用，标记离线并定时重试
      this.backendOnline = false;
      cacheDebugMetrics.backendStatus = 'offline';
      console.warn('[PropertyCache] 后端不可用，已暂停请求，' + this.RETRY_INTERVAL / 1000 + '秒后重试');
      this.retryTimer = setTimeout(() => {
        this.retryTimer = null;
        this.checkBackendHealth();
      }, this.RETRY_INTERVAL);
    }
  }

  /**
   * 视锥引导预取（frustum-guided prefetch）
   *
   * 维护"准可见集合"（AABB与frustum相交），把未缓存的GUID放入低优先级队列，
   * 后台分片预取；交互请求（点击/框选）会抢占预取。
   */
  startFrustumPrefetch(): void {
    if (this.isPrefetching) return;
    if (!this.backendOnline) return; // 后端离线时跳过预取
    this.isPrefetching = true;
    this.prefetchAborted = false;
    cacheDebugMetrics.prefetchStatus = 'scanning';

    // 使用requestIdleCallback在浏览器空闲时启动
    const idleCallback = (window as any).requestIdleCallback || ((cb: Function) => setTimeout(cb, 100));

    idleCallback(() => {
      this.doFrustumPrefetch();
    });
  }

  /**
   * 增量式分片遍历 + 分批预取
   * 维护 prevVisibleSet，只对新进入视锥的 GUID 发起预取请求
   */
  private async doFrustumPrefetch(): Promise<void> {
    try {
      if (!App.scene?.camera || !App.scene?.mapModels) return;

      const camera = App.scene.camera;
      const frustum = new Frustum();
      const projScreenMatrix = new Matrix4();
      projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(projScreenMatrix);

      // === 分片遍历：筛选未缓存的可见构件 ===
      this.prefetchQueue = [];
      let processed = 0;
      // 不限制预取数量：每次相机停下只触发一轮预取，LRU自然淘汰旧视角数据

      for (const model of App.scene.mapModels.values()) {
        for (const element of model.allElementData.values()) {
          if (this.prefetchAborted) {
            this.isPrefetching = false;
            cacheDebugMetrics.prefetchStatus = 'aborted';
            return;
          }

          const guid = element.useData?.UniqueId || element.uuid;
          if (!guid) continue;

          // AABB与frustum相交检测
          const box = element.boundingBox;
          if (box && frustum.intersectsBox(box) && !this.lruCache.has(guid)) {
            this.prefetchQueue.push(guid);
          }

          processed++;
          // 每处理CHUNK_SIZE个元素，让出主线程一次
          if (processed % this.CHUNK_SIZE === 0) {
            await this.yieldToMain();
            if (this.prefetchAborted) {
              this.isPrefetching = false;
              cacheDebugMetrics.prefetchStatus = 'aborted';
              return;
            }
          }
        }
      }

      // === 分批发送预取请求 ===
      cacheDebugMetrics.frustumGuidCount = this.prefetchQueue.length;
      cacheDebugMetrics.prefetchPending = this.prefetchQueue.length;
      cacheDebugMetrics.prefetchStatus = this.prefetchQueue.length > 0 ? 'fetching' : 'idle';

      let fetchedThisCycle = 0;
      while (this.prefetchQueue.length > 0 && !this.prefetchAborted) {
        // 本轮已取满容量，继续取只会淘汰刚缓存的数据，停止
        if (fetchedThisCycle >= this.lruCache.cap) break;

        const batchGuids = this.prefetchQueue.splice(0, this.BATCH_SIZE);

        // 过滤掉遍历过程中可能已被交互请求缓存的GUID
        const uncached = batchGuids.filter(g => !this.lruCache.has(g));
        if (uncached.length === 0) continue;

        try {
          const res = await this.requestInstance.axiosInstance.post('/bim/property/byUniqueIds', uncached, { timeout: this.REQUEST_TIMEOUT });
          if (res.code === '200' && res.data) {
            for (const item of res.data) {
              if (item.uniqueId) {
                this.lruCache.put(item.uniqueId, item);
              }
            }
            cacheDebugMetrics.cacheSize = this.lruCache.size;
          }
        } catch {
          // 预取失败静默忽略
        }

        fetchedThisCycle += uncached.length;
        cacheDebugMetrics.prefetchPending = this.prefetchQueue.length;

        // 每批请求之间让出主线程
        await this.yieldToMain();
      }
    } finally {
      this.isPrefetching = false;
      if (cacheDebugMetrics.prefetchStatus !== 'aborted') {
        cacheDebugMetrics.prefetchStatus = 'idle';
      }
    }
  }

  /**
   * 让出主线程：优先使用requestIdleCallback，降级为setTimeout
   * 确保遍历几十万元素时不阻塞渲染和用户交互
   */
  private yieldToMain(): Promise<void> {
    return new Promise(resolve => {
      const idleCallback = (window as any).requestIdleCallback;
      if (idleCallback) {
        idleCallback(resolve, { timeout: 50 });
      } else {
        setTimeout(resolve, 4); // ~1帧
      }
    });
  }

  /**
   * 相机移动/旋转后触发新一轮预取（防抖500ms）
   * 相机持续移动时不会频繁触发，等停下来再预取
   */
  onCameraChange(): void {
    // 终止当前预取
    this.prefetchAborted = true;
    if (this.isPrefetching) {
      cacheDebugMetrics.prefetchStatus = 'aborted';
    }

    // 防抖：500ms内连续移动只触发一次
    if (this.cameraDebounceTimer) {
      clearTimeout(this.cameraDebounceTimer);
    }
    this.cameraDebounceTimer = setTimeout(() => {
      this.cameraDebounceTimer = null;
      this.startFrustumPrefetch();
    }, this.CAMERA_DEBOUNCE);
  }

  get cacheSize(): number {
    return this.lruCache.size;
  }
}
