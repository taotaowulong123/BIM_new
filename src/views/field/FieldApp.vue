<template>
  <div class="field-app">
    <!-- 登录态：输入姓名 -->
    <div v-if="!operator" class="login-screen">
      <div class="login-card">
        <div class="login-title">现场检测端</div>
        <input v-model="nameInput" placeholder="请输入您的姓名" class="name-input" />
        <button class="btn-primary" @click="enter">进入</button>
      </div>
    </div>

    <!-- 任务列表 -->
    <div v-else-if="!currentTask" class="task-list-screen">
      <div class="field-header">
        <span>{{ operator }} 的任务</span>
        <button class="btn-logout" @click="operator = ''">退出</button>
      </div>
      <div class="task-list">
        <div v-if="tasks.length === 0" class="empty">暂无待执行任务</div>
        <div v-for="task in tasks" :key="task.taskId" class="task-card" @click="openTask(task)">
          <div class="task-card-title">{{ task.title }}</div>
          <div class="task-card-meta">
            <span class="tag">{{ task.deviceType || '手机' }}</span>
            <span class="tag tag-types">{{ parseTypes(task.inspectTypes) }}</span>
          </div>
          <div class="task-card-guids">目标构件：{{ parseGuids(task.targetGuids).length }} 个</div>
        </div>
      </div>
      <button class="btn-refresh" @click="loadTasks">刷新</button>
    </div>

    <!-- 任务执行 -->
    <div v-else class="execute-screen">
      <div class="field-header">
        <button class="btn-back" @click="currentTask = null">← 返回</button>
        <span>{{ currentTask.title }}</span>
      </div>

      <div class="execute-body">
        <div class="section-label">检测内容</div>
        <div class="types-list">{{ parseTypes(currentTask.inspectTypes) }}</div>

        <div class="section-label">目标构件</div>
        <div v-for="guid in parseGuids(currentTask.targetGuids)" :key="guid" class="guid-tag">{{ guid }}</div>

        <div class="section-label">检测结论</div>
        <div class="verdict-row">
          <button :class="['btn-verdict', form.verdict === 'normal' ? 'active-normal' : '']" @click="form.verdict = 'normal'">正常</button>
          <button :class="['btn-verdict', form.verdict === 'abnormal' ? 'active-abnormal' : '']" @click="form.verdict = 'abnormal'">异常</button>
        </div>

        <div class="section-label">异常类型（可多选）</div>
        <div class="check-types">
          <label v-for="t in abnormalTypes" :key="t" class="check-item">
            <input type="checkbox" :value="t" v-model="form.abnormalTypes" /> {{ t }}
          </label>
        </div>

        <div class="section-label">文字描述</div>
        <textarea v-model="form.description" placeholder="描述检测情况..." class="desc-input" rows="3" />

        <div class="section-label">上传照片/视频</div>
        <input type="file" accept="image/*,video/*" multiple @change="onFileChange" class="file-input" />
        <div class="preview-list">
          <img v-for="(url, i) in previewUrls" :key="i" :src="url" class="preview-img" />
        </div>

        <button class="btn-submit" :disabled="submitting" @click="submit">
          {{ submitting ? '提交中...' : '提交检测结果' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import request from '../../utils/request';

const operator = ref(localStorage.getItem('field-operator') || '');
const nameInput = ref('');
const tasks = ref<any[]>([]);
const currentTask = ref<any>(null);
const submitting = ref(false);
const previewUrls = ref<string[]>([]);
const selectedFiles = ref<File[]>([]);

const form = ref({ verdict: 'normal', abnormalTypes: [] as string[], description: '' });
const abnormalTypes = ['裂缝', '渗漏', '锈蚀', '设备故障', '变形', '其他'];

const parseTypes = (json: string) => { try { return JSON.parse(json).join('、'); } catch { return json; } };
const parseGuids = (json: string): string[] => { try { return JSON.parse(json); } catch { return []; } };

const enter = () => {
  if (!nameInput.value.trim()) return;
  operator.value = nameInput.value.trim();
  localStorage.setItem('field-operator', operator.value);
  loadTasks();
};

const loadTasks = async () => {
  try {
    const res = await request.axiosInstance.get(`/api/task?taskStatus=dispatched`);
    if (res.code === '200') {
      tasks.value = res.data.filter((t: any) => !t.assignee || t.assignee === operator.value);
    }
  } catch (e) { console.error(e); }
};

const openTask = (task: any) => {
  currentTask.value = task;
  form.value = { verdict: 'normal', abnormalTypes: [], description: '' };
  previewUrls.value = [];
  selectedFiles.value = [];
};

// 前端压缩图片到 < 500KB
const compressImage = (file: File): Promise<File> => new Promise(resolve => {
  if (!file.type.startsWith('image/') || file.size < 500 * 1024) { resolve(file); return; }
  const img = new Image();
  const url = URL.createObjectURL(file);
  img.onload = () => {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, Math.sqrt((500 * 1024) / file.size));
    canvas.width = img.width * scale;
    canvas.height = img.height * scale;
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(blob => {
      URL.revokeObjectURL(url);
      resolve(blob ? new File([blob], file.name, { type: 'image/jpeg' }) : file);
    }, 'image/jpeg', 0.8);
  };
  img.src = url;
});

const onFileChange = async (e: Event) => {
  const files = Array.from((e.target as HTMLInputElement).files || []);
  const compressed = await Promise.all(files.map(compressImage));
  selectedFiles.value = compressed;
  previewUrls.value = compressed.filter(f => f.type.startsWith('image/')).map(f => URL.createObjectURL(f));
};

const submit = async () => {
  if (!form.value.verdict) { alert('请选择检测结论'); return; }
  submitting.value = true;
  try {
    // 上传文件
    const mediaUrls: string[] = [];
    for (const file of selectedFiles.value) {
      const fd = new FormData();
      fd.append('file', file);
      const res = await request.axiosInstance.post('/file/upload', fd);
      if (res.code === '200') mediaUrls.push(res.data);
    }

    // 提交结果
    const guids = parseGuids(currentTask.value.targetGuids);
    await request.axiosInstance.post(`/api/task/${currentTask.value.taskId}/result`, {
      guids,
      verdict: form.value.verdict,
      abnormalTypes: form.value.abnormalTypes,
      description: form.value.description,
      mediaUrls,
      operator: operator.value
    });

    alert('提交成功');
    currentTask.value = null;
    loadTasks();
  } catch (e) {
    alert('提交失败，请重试');
  } finally {
    submitting.value = false;
  }
};

onMounted(() => { if (operator.value) loadTasks(); });
</script>

<style scoped>
* { box-sizing: border-box; }
.field-app { min-height: 100vh; background: #0a1628; color: #cceeff; font-family: sans-serif; }

.login-screen { display: flex; align-items: center; justify-content: center; min-height: 100vh; }
.login-card { background: rgba(0,20,50,0.9); border: 1px solid #00eaff; border-radius: 12px; padding: 32px 24px; width: 300px; text-align: center; }
.login-title { color: #00eaff; font-size: 18px; font-weight: bold; margin-bottom: 20px; }
.name-input { width: 100%; padding: 10px; background: rgba(0,30,60,0.8); border: 1px solid #00cfff; border-radius: 6px; color: #fff; font-size: 14px; margin-bottom: 16px; }

.field-header { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; background: rgba(0,15,40,0.95); border-bottom: 1px solid rgba(0,207,255,0.3); font-size: 14px; color: #00eaff; font-weight: bold; position: sticky; top: 0; z-index: 10; }

.task-list-screen, .execute-screen { padding-bottom: 80px; }
.task-list { padding: 12px; }
.task-card { background: rgba(0,20,50,0.7); border: 1px solid rgba(0,207,255,0.3); border-radius: 8px; padding: 14px; margin-bottom: 10px; cursor: pointer; }
.task-card:active { background: rgba(0,40,80,0.8); }
.task-card-title { font-size: 14px; font-weight: bold; color: #fff; margin-bottom: 6px; }
.task-card-meta { display: flex; gap: 6px; margin-bottom: 4px; flex-wrap: wrap; }
.tag { font-size: 11px; padding: 2px 8px; border-radius: 8px; background: rgba(0,128,255,0.2); color: #4da6ff; border: 1px solid #4da6ff; }
.task-card-guids { font-size: 11px; color: #88aacc; }

.execute-body { padding: 14px 16px; }
.section-label { color: #00eaff; font-size: 12px; font-weight: bold; margin: 14px 0 6px; }
.types-list { color: #cceeff; font-size: 13px; }
.guid-tag { font-size: 10px; color: #88aacc; background: rgba(0,30,60,0.6); border: 1px solid #334; border-radius: 4px; padding: 3px 8px; margin-bottom: 4px; word-break: break-all; }

.verdict-row { display: flex; gap: 12px; }
.btn-verdict { flex: 1; padding: 10px; border-radius: 6px; border: 1px solid #445; background: rgba(0,20,50,0.5); color: #88aacc; font-size: 14px; cursor: pointer; }
.active-normal { background: rgba(0,255,136,0.2); color: #00ff88; border-color: #00ff88; }
.active-abnormal { background: rgba(255,60,60,0.2); color: #ff5050; border-color: #ff5050; }

.check-types { display: flex; flex-wrap: wrap; gap: 8px; }
.check-item { font-size: 13px; color: #cceeff; display: flex; align-items: center; gap: 4px; cursor: pointer; }

.desc-input { width: 100%; background: rgba(0,30,60,0.8); border: 1px solid #00cfff; border-radius: 6px; color: #fff; font-size: 13px; padding: 8px; resize: none; }
.file-input { width: 100%; color: #88aacc; font-size: 12px; }
.preview-list { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.preview-img { width: 80px; height: 80px; object-fit: cover; border-radius: 6px; border: 1px solid #00cfff; }

.btn-primary { width: 100%; padding: 12px; background: rgba(0,128,255,0.3); border: 1px solid #00eaff; color: #00eaff; border-radius: 6px; font-size: 15px; cursor: pointer; }
.btn-logout { background: transparent; border: 1px solid #445; color: #88aacc; border-radius: 4px; padding: 4px 12px; font-size: 12px; cursor: pointer; }
.btn-back { background: transparent; border: none; color: #00eaff; font-size: 14px; cursor: pointer; padding: 0; }
.btn-refresh { position: fixed; bottom: 20px; right: 20px; background: rgba(0,128,255,0.3); border: 1px solid #00eaff; color: #00eaff; border-radius: 50%; width: 48px; height: 48px; font-size: 18px; cursor: pointer; }
.btn-submit { width: 100%; margin-top: 24px; padding: 14px; background: rgba(0,128,255,0.3); border: 1px solid #00eaff; color: #00eaff; border-radius: 8px; font-size: 15px; font-weight: bold; cursor: pointer; }
.btn-submit:disabled { opacity: 0.5; cursor: not-allowed; }
.empty { text-align: center; color: #555; margin-top: 60px; font-size: 14px; }
</style>
