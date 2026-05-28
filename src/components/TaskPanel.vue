<template>
  <div class="task-panel">
    <div class="task-panel-header">
      <span class="task-panel-title">检测任务</span>
      <button class="refresh-btn" @click="loadTasks">刷新</button>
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
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import request from '../utils/request';

const tasks = ref<any[]>([]);
const filterStatus = ref('');
const detail = ref<any>(null);

const statusLabel = (s: string) => ({
  created: '待下发', dispatched: '已下发', in_progress: '进行中', done: '已完成', closed: '已关闭'
}[s] || s);

const parseTypes = (json: string) => {
  try { return JSON.parse(json).join('、'); } catch { return json; }
};

const parseGuids = (json: string) => {
  try { return JSON.parse(json).join('\n'); } catch { return json; }
};

const loadTasks = async () => {
  try {
    const params = filterStatus.value ? `?taskStatus=${filterStatus.value}` : '';
    const res = await request.axiosInstance.get(`/api/task${params}`);
    if (res.code === '200') tasks.value = res.data;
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
.guid-cell {
  word-break: break-all;
  font-size: 10px;
  color: #88aacc !important;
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
