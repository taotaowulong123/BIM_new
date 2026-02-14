import { reactive, ref } from 'vue';

/**
 * 渲染性能指标的共享响应式状态
 * ThreeScene 写入，RenderStatsOverlay 读取
 */
export const renderStatsMetrics = reactive({
  cpuFrame: 0,     // CPU 帧耗时 (ms)
  gpuFrame: 0,     // GPU 帧耗时 (ms)
  drawCalls: 0,    // Draw Call 次数
  gpuAvailable: false, // GPU 计时是否可用
  pickingMode: 'GPU' as 'CPU' | 'GPU', // 拾取模式
});

export const renderStatsVisible = ref(false);
