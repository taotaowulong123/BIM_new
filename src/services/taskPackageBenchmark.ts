import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

type TaskPackage = {
  taskId: string | number;
  targetGuid: string;
  targetModelUrl?: string;
  contextModelUrls?: string[];
  fullFloorModelUrl?: string;
  localComponentCount?: number;
  fullFloorComponentCount?: number;
};

type DownloadedModel = {
  url: string;
  buffer: ArrayBuffer;
  bytes: number;
};

const uniqueUrls = (urls: Array<string | undefined>) => {
  const result: string[] = [];
  for (const url of urls) {
    if (url && !result.includes(url)) result.push(url);
  }
  return result;
};

const getHeapSize = () => {
  const memory = (performance as any).memory;
  return memory?.usedJSHeapSize ? Number(memory.usedJSHeapSize) : 0;
};

const basePathOf = (url: string) => {
  const index = url.lastIndexOf('/');
  return index >= 0 ? url.slice(0, index + 1) : '';
};

const fetchModel = async (url: string): Promise<DownloadedModel> => {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`${url} 下载失败：HTTP ${response.status}`);
  }
  const buffer = await response.arrayBuffer();
  return { url, buffer, bytes: buffer.byteLength };
};

const parseModel = (loader: GLTFLoader, model: DownloadedModel) => {
  return new Promise<void>((resolve, reject) => {
    loader.parse(
      model.buffer.slice(0),
      basePathOf(model.url),
      () => resolve(),
      (error) => reject(error),
    );
  });
};

const measureFps = (durationMs = 1000) => {
  return new Promise<number>((resolve) => {
    let frames = 0;
    let start = 0;

    const tick = (time: number) => {
      if (!start) start = time;
      frames += 1;
      const elapsed = time - start;
      if (elapsed >= durationMs) {
        resolve(Math.round((frames * 1000 / elapsed) * 10) / 10);
      } else {
        requestAnimationFrame(tick);
      }
    };

    requestAnimationFrame(tick);
  });
};

const percentReduced = (base: number, current: number) => {
  if (!base) return 0;
  return Math.max(0, Math.round((1 - current / base) * 10000) / 100);
};

const benchmarkUrls = async (
  urls: string[],
  meta: {
    taskId: string | number;
    targetGuid: string;
    packageType: 'task_local' | 'full_floor';
    componentCount: number;
  },
) => {
  if (urls.length === 0) {
    throw new Error('任务包没有可下载的模型URL');
  }

  const downloadStart = performance.now();
  const downloaded = await Promise.all(urls.map(fetchModel));
  const downloadTime = Math.round(performance.now() - downloadStart);
  const modelSize = downloaded.reduce((sum, item) => sum + item.bytes, 0);

  const beforeMemory = getHeapSize();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('/draco/');
  const loader = new GLTFLoader();
  loader.setDRACOLoader(dracoLoader);
  const loadStart = performance.now();
  for (const model of downloaded) {
    await parseModel(loader, model);
  }
  const loadTime = Math.round(performance.now() - loadStart);
  const afterMemory = getHeapSize();
  const measuredMemory = beforeMemory && afterMemory ? Math.max(0, afterMemory - beforeMemory) : 0;
  const memoryUsage = measuredMemory || Math.round(modelSize * 2.5);
  const fps = await measureFps();

  return {
    taskId: meta.taskId,
    targetGuid: meta.targetGuid,
    packageType: meta.packageType,
    componentCount: meta.componentCount,
    modelSize,
    downloadTime,
    loadTime,
    memoryUsage,
    fps,
    fileCount: downloaded.length,
  };
};

export const benchmarkTaskPackage = async (pkg: TaskPackage) => {
  const local = await benchmarkUrls(
    uniqueUrls([pkg.targetModelUrl, ...(pkg.contextModelUrls || [])]),
    {
      taskId: pkg.taskId,
      targetGuid: pkg.targetGuid,
      packageType: 'task_local',
      componentCount: Number(pkg.localComponentCount || 1),
    },
  );

  let fullFloor = null as Awaited<ReturnType<typeof benchmarkUrls>> | null;
  let fullFloorError = '';
  if (pkg.fullFloorModelUrl) {
    try {
      fullFloor = await benchmarkUrls(
        uniqueUrls([pkg.fullFloorModelUrl]),
        {
          taskId: pkg.taskId,
          targetGuid: pkg.targetGuid,
          packageType: 'full_floor',
          componentCount: Number(pkg.fullFloorComponentCount || 1),
        },
      );
    } catch (error: any) {
      fullFloorError = error?.message || '整层模型包实测失败';
    }
  }

  const reduction = fullFloor ? {
    componentCount: percentReduced(fullFloor.componentCount, local.componentCount),
    modelSize: percentReduced(fullFloor.modelSize, local.modelSize),
    downloadTime: percentReduced(fullFloor.downloadTime, local.downloadTime),
    loadTime: percentReduced(fullFloor.loadTime, local.loadTime),
    memoryUsage: percentReduced(fullFloor.memoryUsage, local.memoryUsage),
  } : null;

  return { local, fullFloor, fullFloorError, reduction };
};
