<template>
  <div class="task-panel">
    <div class="task-panel-header">
      <span class="task-panel-title">检测任务</span>
      <div class="header-actions">
        <button class="refresh-btn" :disabled="batchBenchmarking" @click="runBatchBenchmark">
          {{ batchBenchmarking ? '实测中' : '批量实测' }}
        </button>
        <button class="refresh-btn" @click="loadTasks">刷新</button>
      </div>
    </div>

    <div class="task-filter">
      <select v-model="filterStatus" @change="loadTasks">
        <option value="">全部</option>
        <option value="created">待下发</option>
        <option value="dispatched">已下发</option>
        <option value="in_progress">进行中</option>
        <option value="done">已完成</option>
      </select>
    </div>
    <div v-if="batchBenchmarking || batchBenchmarkStatus || batchBenchmarkError" class="batch-benchmark-status">
      <span>{{ batchBenchmarkStatus }}</span>
      <strong v-if="batchBenchmarkError">{{ batchBenchmarkError }}</strong>
    </div>

    <div class="task-list">
      <div v-if="tasks.length === 0" class="task-empty">暂无任务</div>
      <div v-for="task in tasks" :key="task.taskId" class="task-item">
        <div class="task-item-header">
          <span class="task-title">{{ task.title }}</span>
          <span class="task-status-badge" :class="'ts-' + task.taskStatus">
            {{ statusLabel(task.taskStatus) }}
          </span>
        </div>
        <div class="task-meta">
          <span v-if="task.assignee">负责人：{{ task.assignee }}</span>
          <span v-if="task.deviceType">设备：{{ task.deviceType }}</span>
        </div>
        <div class="task-types">{{ parseTypes(task.inspectTypes) }}</div>
        <div class="task-actions">
          <button
            v-if="task.taskStatus === 'created'"
            class="btn-dispatch"
            @click="dispatch(task.taskId)"
          >下发</button>
          <button class="btn-package" @click="showTaskPackage(task)">任务包</button>
          <button class="btn-detail" @click="showDetail(task)">详情</button>
        </div>
      </div>
    </div>

    <!-- 详情弹窗 -->
    <div class="detail-mask" v-if="detail" @click.self="detail = null">
      <div class="detail-dialog">
        <div class="detail-title">{{ detail.title }}</div>
        <table class="detail-table">
          <tr><td>状态</td><td>{{ statusLabel(detail.taskStatus) }}</td></tr>
          <tr><td>来源</td><td>{{ detail.source }}</td></tr>
          <tr><td>负责人</td><td>{{ detail.assignee || '-' }}</td></tr>
          <tr><td>设备</td><td>{{ detail.deviceType || '-' }}</td></tr>
          <tr><td>检测内容</td><td>{{ parseTypes(detail.inspectTypes) }}</td></tr>
          <tr><td>目标构件</td><td class="guid-cell">{{ parseGuids(detail.targetGuids) }}</td></tr>
          <tr v-if="detail.deadline"><td>截止时间</td><td>{{ detail.deadline }}</td></tr>
          <tr v-if="detail.remark"><td>备注</td><td>{{ detail.remark }}</td></tr>
        </table>
        <button class="btn-close" @click="detail = null">关闭</button>
      </div>
    </div>

    <!-- MR任务包弹窗 -->
    <div class="detail-mask" v-if="packageDialog.visible" @click.self="closeTaskPackage">
      <div class="package-dialog">
        <div class="detail-title">MR任务包模拟</div>
        <div v-if="packageDialog.loading" class="package-loading">生成中...</div>
        <template v-else-if="packageDialog.data">
          <table class="detail-table package-table">
            <tr><td>任务ID</td><td>{{ packageDialog.data.taskId }}</td></tr>
            <tr><td>目标构件</td><td class="guid-cell">{{ packageDialog.data.targetGuid }}</td></tr>
            <tr><td>目标模型</td><td class="guid-cell">{{ packageDialog.data.targetModelUrl }}</td></tr>
            <tr><td>检测要求</td><td>{{ packageDialog.data.inspectionRequirement || '-' }}</td></tr>
            <tr><td>局部上下文</td><td>{{ packageDialog.data.contextComponentCount || 0 }} 个构件</td></tr>
            <tr><td>预计下载大小</td><td>{{ formatBytes(packageDialog.data.packageSize) }}</td></tr>
          </table>

          <div class="package-action-row">
            <button class="btn-package package-measure-btn" :disabled="packageBenchmarking" @click="runPackageBenchmark">
              {{ packageBenchmarking ? '实测中...' : '实测Web指标' }}
            </button>
            <span v-if="packageBenchmarkError" class="package-error">{{ packageBenchmarkError }}</span>
          </div>

          <div class="package-section-title">轻量化对比</div>
          <div class="package-compare">
            <div class="compare-head"></div>
            <div class="compare-head">整层模型包</div>
            <div class="compare-head">局部任务包</div>
            <div class="compare-head">减少</div>

            <div>构件数量</div>
            <div>{{ metricValue('fullFloorMetrics', 'componentCount') }}</div>
            <div>{{ metricValue('metrics', 'componentCount') }}</div>
            <strong>{{ reductionValue('componentCount') }}</strong>

            <div>模型大小</div>
            <div>{{ formatBytes(metricValue('fullFloorMetrics', 'modelSize')) }}</div>
            <div>{{ formatBytes(metricValue('metrics', 'modelSize')) }}</div>
            <strong>{{ reductionValue('modelSize') }}</strong>

            <div>下载时间</div>
            <div>{{ formatMs(metricValue('fullFloorMetrics', 'downloadTime')) }}</div>
            <div>{{ formatMs(metricValue('metrics', 'downloadTime')) }}</div>
            <strong>{{ reductionValue('downloadTime') }}</strong>

            <div>加载时间</div>
            <div>{{ formatMs(metricValue('fullFloorMetrics', 'loadTime')) }}</div>
            <div>{{ formatMs(metricValue('metrics', 'loadTime')) }}</div>
            <strong>{{ reductionValue('loadTime') }}</strong>

            <div>内存占用</div>
            <div>{{ formatBytes(metricValue('fullFloorMetrics', 'memoryUsage')) }}</div>
            <div>{{ formatBytes(metricValue('metrics', 'memoryUsage')) }}</div>
            <strong>{{ reductionValue('memoryUsage') }}</strong>
          </div>

          <template v-if="packageBenchmark">
            <div class="package-section-title">Web实测结果</div>
            <div v-if="packageBenchmark.fullFloorError" class="package-error package-error-block">
              {{ packageBenchmark.fullFloorError }}
            </div>
            <div class="package-compare">
              <div class="compare-head"></div>
              <div class="compare-head">整层模型包</div>
              <div class="compare-head">局部任务包</div>
              <div class="compare-head">减少</div>

              <div>文件数</div>
              <div>{{ packageBenchmark.fullFloor?.fileCount || '-' }}</div>
              <div>{{ packageBenchmark.local.fileCount }}</div>
              <strong>-</strong>

              <div>构件数量</div>
              <div>{{ packageBenchmark.fullFloor?.componentCount || '-' }}</div>
              <div>{{ packageBenchmark.local.componentCount }}</div>
              <strong>{{ benchmarkReduction('componentCount') }}</strong>

              <div>实际大小</div>
              <div>{{ packageBenchmark.fullFloor ? formatBytes(packageBenchmark.fullFloor.modelSize) : '-' }}</div>
              <div>{{ formatBytes(packageBenchmark.local.modelSize) }}</div>
              <strong>{{ benchmarkReduction('modelSize') }}</strong>

              <div>下载时间</div>
              <div>{{ packageBenchmark.fullFloor ? formatMs(packageBenchmark.fullFloor.downloadTime) : '-' }}</div>
              <div>{{ formatMs(packageBenchmark.local.downloadTime) }}</div>
              <strong>{{ benchmarkReduction('downloadTime') }}</strong>

              <div>解析/加载</div>
              <div>{{ packageBenchmark.fullFloor ? formatMs(packageBenchmark.fullFloor.loadTime) : '-' }}</div>
              <div>{{ formatMs(packageBenchmark.local.loadTime) }}</div>
              <strong>{{ benchmarkReduction('loadTime') }}</strong>

              <div>内存占用</div>
              <div>{{ packageBenchmark.fullFloor ? formatBytes(packageBenchmark.fullFloor.memoryUsage) : '-' }}</div>
              <div>{{ formatBytes(packageBenchmark.local.memoryUsage) }}</div>
              <strong>{{ benchmarkReduction('memoryUsage') }}</strong>

              <div>FPS</div>
              <div>{{ packageBenchmark.fullFloor ? formatFps(packageBenchmark.fullFloor.fps) : '-' }}</div>
              <div>{{ formatFps(packageBenchmark.local.fps) }}</div>
              <strong>-</strong>
            </div>
          </template>

          <div class="package-section-title">上下文模型</div>
          <div class="context-url-list">
            <div v-for="url in packageDialog.data.contextModelUrls || []" :key="url">{{ url }}</div>
          </div>
        </template>
        <div v-else class="task-empty">暂无任务包数据</div>
        <button class="btn-close" @click="closeTaskPackage">关闭</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import request from '../utils/request';
import { benchmarkTaskPackage } from '../services/taskPackageBenchmark';

const tasks = ref<any[]>([]);
const filterStatus = ref('');
const detail = ref<any>(null);
const packageDialog = ref({ visible: false, loading: false, data: null as any });
const packageBenchmarking = ref(false);
const packageBenchmark = ref<any>(null);
const packageBenchmarkError = ref('');
const batchBenchmarking = ref(false);
const batchBenchmarkStatus = ref('');
const batchBenchmarkError = ref('');
const submittedTaskKey = 'field-submitted-task-ids';
const experimentTaskIds = Array.from({ length: 10 }, (_, index) => index + 10);

const statusLabel = (s: string) => ({
  created: '待下发', dispatched: '已下发', in_progress: '进行中', done: '已完成', closed: '已关闭'
}[s] || s);

const parseTypes = (value: any) => {
  if (Array.isArray(value)) return value.join('、');
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.join('、') : value;
  } catch {
    return value || '';
  }
};

const parseGuids = (value: any) => {
  if (Array.isArray(value)) return value.join('\n');
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.join('\n') : value;
  } catch {
    return value || '';
  }
};

const getSubmittedTaskIds = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(submittedTaskKey) || '[]');
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
};

const loadTasks = async () => {
  try {
    const res = await request.axiosInstance.get('/api/task');
    if (res.code === '200') {
      const submittedTaskIds = new Set(getSubmittedTaskIds());
      const normalizedTasks = res.data.map((task: any) => {
        if (submittedTaskIds.has(String(task.taskId)) && task.taskStatus === 'dispatched') {
          return { ...task, taskStatus: 'done' };
        }
        return task;
      });

      tasks.value = filterStatus.value
        ? normalizedTasks.filter((task: any) => task.taskStatus === filterStatus.value)
        : normalizedTasks;
    }
  } catch (e) {
    console.error('加载任务失败:', e);
  }
};

const dispatch = async (id: number) => {
  try {
    await request.axiosInstance.put(`/api/task/${id}/dispatch`);
    await loadTasks();
  } catch (e) {
    alert('下发失败');
  }
};

const showDetail = (task: any) => { detail.value = task; };

const showTaskPackage = async (task: any) => {
  packageDialog.value = { visible: true, loading: true, data: null };
  try {
    const res = await request.axiosInstance.get(`/api/task/${task.taskId}/package`);
    if (res.code === '200') {
      packageDialog.value.data = res.data;
      packageBenchmark.value = null;
      packageBenchmarkError.value = '';
    } else {
      alert(res.msg || '生成任务包失败');
    }
  } catch (e) {
    console.error('生成任务包失败:', e);
    alert('生成任务包失败，请检查后端是否已更新并启动');
  } finally {
    packageDialog.value.loading = false;
  }
};

const closeTaskPackage = () => {
  packageDialog.value = { visible: false, loading: false, data: null };
  packageBenchmark.value = null;
  packageBenchmarkError.value = '';
  packageBenchmarking.value = false;
};

const runPackageBenchmark = async () => {
  const data = packageDialog.value.data;
  if (!data || packageBenchmarking.value) return;
  packageBenchmarking.value = true;
  packageBenchmarkError.value = '';
  try {
    const result = await benchmarkTaskPackage(data);
    packageBenchmark.value = result;
    await saveBenchmarkResult(data.taskId, result);
  } catch (e: any) {
    console.error('任务包实测失败:', e);
    packageBenchmarkError.value = e?.message || '实测失败，请确认模型URL可下载';
  } finally {
    packageBenchmarking.value = false;
  }
};

const saveBenchmarkResult = async (taskId: number | string, result: any) => {
  await request.axiosInstance.post(`/api/task/${taskId}/package/metrics`, result.local);
  if (result.fullFloor) {
    await request.axiosInstance.post(`/api/task/${taskId}/package/metrics`, result.fullFloor);
  }
};

const runBatchBenchmark = async () => {
  if (batchBenchmarking.value) return;
  batchBenchmarking.value = true;
  batchBenchmarkError.value = '';
  batchBenchmarkStatus.value = `准备实测 ${experimentTaskIds[0]}-${experimentTaskIds[experimentTaskIds.length - 1]}`;

  try {
    for (let index = 0; index < experimentTaskIds.length; index += 1) {
      const taskId = experimentTaskIds[index];
      batchBenchmarkStatus.value = `正在实测 task_id=${taskId} (${index + 1}/${experimentTaskIds.length})`;
      const res = await request.axiosInstance.get(`/api/task/${taskId}/package`);
      if (res.code !== '200') {
        throw new Error(`task_id=${taskId} 任务包生成失败`);
      }
      const result = await benchmarkTaskPackage(res.data);
      await saveBenchmarkResult(taskId, result);
      if (result.fullFloorError) {
        throw new Error(`task_id=${taskId} 整层包实测失败：${result.fullFloorError}`);
      }
    }
    batchBenchmarkStatus.value = '批量实测完成，请运行导出脚本生成最终表';
  } catch (e: any) {
    console.error('批量任务包实测失败:', e);
    batchBenchmarkError.value = e?.message || '批量实测失败';
    batchBenchmarkStatus.value = '批量实测中断';
  } finally {
    batchBenchmarking.value = false;
  }
};

const metricValue = (group: 'metrics' | 'fullFloorMetrics', key: string) => {
  return Number(packageDialog.value.data?.[group]?.[key] || 0);
};

const reductionValue = (key: string) => {
  return formatPercent(packageDialog.value.data?.reduction?.[key] || 0);
};

const benchmarkReduction = (key: string) => {
  const value = packageBenchmark.value?.reduction?.[key];
  return value === undefined || value === null ? '-' : formatPercent(value);
};

const formatBytes = (bytes: number) => {
  const value = Number(bytes || 0);
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(2)} MB`;
};

const formatMs = (ms: number) => `${Number(ms || 0).toFixed(0)} ms`;
const formatPercent = (value: number) => `${Number(value || 0).toFixed(1)}%`;
const formatFps = (value: number) => `${Number(value || 0).toFixed(1)}`;

onMounted(loadTasks);
</script>

<style scoped>
.task-panel {
  height: 100%;
  background: transparent;
  color: #cceeff;
  font-size: 12px;
  display: flex;
  flex-direction: column;
  padding: 6px;
  box-sizing: border-box;
}

.task-panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.header-actions {
  display: flex;
  gap: 6px;
}

.task-panel-title {
  color: #00eaff;
  font-weight: bold;
  font-size: 13px;
}

.refresh-btn {
  background: transparent;
  border: 1px solid #00cfff;
  color: #00cfff;
  border-radius: 4px;
  padding: 2px 8px;
  cursor: pointer;
  font-size: 11px;
}

.refresh-btn:disabled {
  cursor: wait;
  opacity: 0.65;
}

.task-filter select {
  width: 100%;
  background: rgba(0,30,60,0.8);
  border: 1px solid #00cfff;
  color: #cceeff;
  border-radius: 4px;
  padding: 4px 6px;
  font-size: 12px;
  margin-bottom: 8px;
}

.batch-benchmark-status {
  border: 1px solid rgba(0,207,255,0.22);
  color: #88ccee;
  border-radius: 4px;
  padding: 5px 7px;
  margin-bottom: 8px;
  font-size: 11px;
  line-height: 1.4;
}

.batch-benchmark-status strong {
  display: block;
  color: #ff8a8a;
  font-weight: normal;
  margin-top: 2px;
}

.task-list {
  flex: 1;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 234, 255, 0.55) rgba(0, 234, 255, 0.08);
}

.task-list::-webkit-scrollbar {
  width: 6px;
}

.task-list::-webkit-scrollbar-thumb {
  background: rgba(0, 234, 255, 0.55);
  border-radius: 999px;
}

.task-list::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 234, 255, 0.78);
}

.task-list::-webkit-scrollbar-track {
  background: rgba(0, 234, 255, 0.08);
  border-radius: 999px;
}

.task-empty {
  text-align: center;
  color: #555;
  margin-top: 40px;
}

.task-item {
  background: rgba(0,20,50,0.6);
  border: 1px solid rgba(0,207,255,0.3);
  border-radius: 6px;
  padding: 8px 10px;
  margin-bottom: 8px;
}

.task-item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.task-title {
  color: #fff;
  font-weight: bold;
  font-size: 12px;
  flex: 1;
  margin-right: 6px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.task-status-badge {
  font-size: 10px;
  padding: 1px 7px;
  border-radius: 8px;
  white-space: nowrap;
}
.ts-created    { background: rgba(100,100,100,0.2); color: #aaa; border: 1px solid #555; }
.ts-dispatched { background: rgba(255,200,0,0.18); color: #ffc800; border: 1px solid #ffc800; }
.ts-in_progress{ background: rgba(0,128,255,0.2); color: #4da6ff; border: 1px solid #4da6ff; }
.ts-done       { background: rgba(0,255,136,0.18); color: #00ff88; border: 1px solid #00ff88; }
.ts-closed     { background: rgba(100,100,100,0.1); color: #666; border: 1px solid #444; }

.task-meta {
  color: #88aacc;
  font-size: 11px;
  margin-bottom: 3px;
  display: flex;
  gap: 10px;
}

.task-types {
  color: #88ccee;
  font-size: 11px;
  margin-bottom: 6px;
}

.task-actions {
  display: flex;
  gap: 6px;
  justify-content: flex-end;
}

.btn-dispatch {
  background: rgba(0,128,255,0.25);
  border: 1px solid #00eaff;
  color: #00eaff;
  border-radius: 4px;
  padding: 2px 10px;
  cursor: pointer;
  font-size: 11px;
}
.btn-dispatch:hover { background: rgba(0,128,255,0.45); }

.btn-package {
  background: rgba(0,255,180,0.12);
  border: 1px solid rgba(0,255,180,0.65);
  color: #6fffd6;
  border-radius: 4px;
  padding: 2px 10px;
  cursor: pointer;
  font-size: 11px;
}
.btn-package:hover { background: rgba(0,255,180,0.22); }

.btn-detail {
  background: transparent;
  border: 1px solid #445;
  color: #88aacc;
  border-radius: 4px;
  padding: 2px 10px;
  cursor: pointer;
  font-size: 11px;
}

/* 详情弹窗 */
.detail-mask {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.6);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
}

.detail-dialog {
  background: #001a33;
  border: 1px solid #00eaff;
  border-radius: 10px;
  padding: 20px;
  width: 360px;
  box-shadow: 0 0 24px rgba(0,234,255,0.3);
}

.package-dialog {
  background: #001a33;
  border: 1px solid #00eaff;
  border-radius: 10px;
  padding: 20px;
  width: min(720px, 92vw);
  max-height: 86vh;
  overflow-y: auto;
  box-shadow: 0 0 24px rgba(0,234,255,0.3);
}

.detail-title {
  color: #00eaff;
  font-size: 14px;
  font-weight: bold;
  margin-bottom: 14px;
  text-align: center;
}

.detail-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}
.detail-table td {
  padding: 4px 8px;
  border-bottom: 1px solid rgba(0,207,255,0.15);
  color: #cceeff;
}
.detail-table td:first-child {
  color: #88ccee;
  width: 30%;
}
.package-table td:first-child {
  width: 22%;
}
.guid-cell {
  word-break: break-all;
  font-size: 10px;
  color: #88aacc !important;
}

.package-loading {
  color: #88aacc;
  text-align: center;
  padding: 28px 0;
}

.package-section-title {
  color: #00eaff;
  font-weight: bold;
  font-size: 12px;
  margin: 14px 0 8px;
}

.package-action-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
}

.package-measure-btn {
  padding: 4px 12px;
}

.package-measure-btn:disabled {
  cursor: wait;
  opacity: 0.65;
}

.package-error {
  color: #ff8a8a;
  font-size: 11px;
  word-break: break-all;
}

.package-compare {
  display: grid;
  grid-template-columns: 0.9fr repeat(3, 1fr);
  border: 1px solid rgba(0,207,255,0.22);
  border-radius: 6px;
  overflow: hidden;
  font-size: 11px;
}

.package-compare > div,
.package-compare > strong {
  padding: 7px 8px;
  border-right: 1px solid rgba(0,207,255,0.16);
  border-bottom: 1px solid rgba(0,207,255,0.16);
  color: #cceeff;
  font-weight: normal;
}

.package-compare > strong {
  color: #6fffd6;
  font-weight: bold;
}

.compare-head {
  color: #00eaff !important;
  background: rgba(0,207,255,0.08);
  font-weight: bold !important;
}

.benchmark-grid {
  grid-template-columns: repeat(6, 1fr);
}

.context-url-list {
  border: 1px solid rgba(0,207,255,0.18);
  border-radius: 6px;
  padding: 8px;
  color: #88aacc;
  font-size: 10px;
  line-height: 1.6;
  word-break: break-all;
}

.btn-close {
  width: 100%;
  margin-top: 14px;
  padding: 6px 0;
  background: transparent;
  border: 1px solid #445;
  color: #88aacc;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}
</style>
