<template>
  <div class="attributeView">
    <el-scrollbar>
        <!-- 构件基本信息 + 状态徽章 -->
        <div class="status-panel" v-if="componentInfo.guid">
          <div class="status-row">
            <span class="status-badge" :class="'status-' + componentInfo.status">
              {{ statusLabel(componentInfo.status) }}
            </span>
            <span class="risk-badge" :class="'risk-' + componentInfo.riskLevel" v-if="componentInfo.riskLevel && componentInfo.riskLevel !== 'none'">
              {{ riskLabel(componentInfo.riskLevel) }}
            </span>
          </div>
          <table class="info-table">
            <tr v-if="componentInfo.name">
              <td class="info-label">名称</td>
              <td class="info-value">{{ componentInfo.name }}</td>
            </tr>
            <tr v-if="componentInfo.category">
              <td class="info-label">类型</td>
              <td class="info-value">{{ componentInfo.category }}</td>
            </tr>
            <tr v-if="componentInfo.level">
              <td class="info-label">楼层</td>
              <td class="info-value">{{ componentInfo.level }}</td>
            </tr>
          </table>
          <button class="create-task-btn" @click="taskDialog.visible = true">+ 创建检测任务</button>

          <!-- 最近检测结果 -->
          <div class="last-result" v-if="componentInfo.latestResult">
            <div class="last-result-title">最近检测结果</div>
            <div class="last-result-time" v-if="componentInfo.latestInspectionTime">{{ componentInfo.latestInspectionTime }}</div>
            <div class="last-result-desc">{{ componentInfo.latestResultText }}</div>
            <div class="last-result-imgs" v-if="componentInfo.latestMediaUrls.length">
              <img v-for="url in componentInfo.latestMediaUrls" :key="url" :src="url" class="result-thumb" @click="previewImg = url" />
            </div>
          </div>

          <!-- 构件级检测档案 -->
          <div class="history-panel">
            <div class="history-title">
              <span>检测记录历史</span>
              <em v-if="recordLoadTime">{{ recordLoadTime }} ms</em>
            </div>
            <div v-if="inspectionRecords.length === 0" class="history-empty">暂无历史记录</div>
            <div v-for="record in inspectionRecords" :key="record.recordId" class="history-item">
              <div class="history-head">
                <span class="history-time">{{ record.createdAt || '-' }}</span>
                <span class="history-verdict" :class="'status-' + record.verdict">{{ statusLabel(record.verdict) }}</span>
              </div>
              <div class="history-line">
                <span>检测人</span>
                <strong>{{ record.inspector || '-' }}</strong>
              </div>
              <div class="history-line">
                <span>缺陷类型</span>
                <strong>{{ formatList(record.defectTypes) || '-' }}</strong>
              </div>
              <div class="history-line">
                <span>风险等级</span>
                <strong>{{ riskLabel(record.riskLevel) || '无' }}</strong>
              </div>
              <div class="history-desc" v-if="record.description">{{ record.description }}</div>
              <div class="last-result-imgs" v-if="parseList(record.mediaUrls).length">
                <img v-for="url in parseList(record.mediaUrls)" :key="url" :src="url" class="result-thumb" @click="previewImg = url" />
              </div>
            </div>
          </div>

          <!-- 现场数据轻量化实验对比 -->
          <div class="experiment-panel" v-if="metricsSummary.length">
            <div class="history-title">
              <span>轻量化实验对比</span>
            </div>
            <table class="experiment-table">
              <thead>
                <tr>
                  <th>模式</th>
                  <th>样本</th>
                  <th>上传大小</th>
                  <th>压缩率</th>
                  <th>上传耗时</th>
                  <th>后端保存</th>
                  <th>Web显示</th>
                  <th>总耗时</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in metricsSummary" :key="item.experimentMode">
                  <td>{{ modeLabel(item.experimentMode) }}</td>
                  <td>{{ item.count }}</td>
                  <td>{{ formatMetricBytes(item.avgCompressedSize) }}</td>
                  <td>{{ formatMetricPercent(item.avgCompressionRatio) }}</td>
                  <td>{{ formatMetricMs(item.avgUploadTime) }}</td>
                  <td>{{ formatMetricMs(item.avgBackendSaveTime) }}</td>
                  <td>{{ formatMetricMs(item.avgWebDisplayTime) }}</td>
                  <td>{{ formatMetricMs(item.avgTotalTime) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- 图片预览 -->
        <div class="img-preview-mask" v-if="previewImg" @click="previewImg = null">
          <img :src="previewImg" class="img-preview-full" />
        </div>

        <!-- 创建检测任务弹窗 -->
        <div class="task-dialog-mask" v-if="taskDialog.visible" @click.self="taskDialog.visible = false">
          <div class="task-dialog">
            <div class="task-dialog-title">创建检测任务</div>
            <div class="task-dialog-body">
              <div class="task-field">
                <label>任务名称</label>
                <input v-model="taskDialog.title" placeholder="如：3楼外墙裂缝检测" />
              </div>
              <div class="task-field">
                <label>检测内容</label>
                <div class="check-types">
                  <label v-for="t in inspectTypeOptions" :key="t" class="check-type-item">
                    <input type="checkbox" :value="t" v-model="taskDialog.inspectTypes" />
                    {{ t }}
                  </label>
                </div>
              </div>
              <div class="task-field">
                <label>负责人</label>
                <input v-model="taskDialog.assignee" placeholder="负责人姓名" />
              </div>
              <div class="task-field">
                <label>设备类型</label>
                <select v-model="taskDialog.deviceType">
                  <option value="phone">手机</option>
                  <option value="MR">MR设备</option>
                  <option value="robot">机器人</option>
                  <option value="drone">无人机</option>
                </select>
              </div>
            </div>
            <div class="task-dialog-footer">
              <button class="btn-cancel" @click="taskDialog.visible = false">取消</button>
              <button class="btn-confirm" @click="submitTask">确认创建</button>
            </div>
          </div>
        </div>

        <div class="metrics-panel">
          <div class="metrics-title">{{ t('attribute.metrics.title') }}</div>
          <div class="metrics-badge" :class="metrics.cacheHit === null ? 'badge-none' : metrics.cacheHit ? 'badge-hit' : 'badge-miss'">
            {{ metrics.cacheHit === null ? t('attribute.metrics.none') : metrics.cacheHit ? t('attribute.metrics.cacheHit') : t('attribute.metrics.cacheMiss') }}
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
        <el-collapse v-model="activeNames">
          <el-collapse-item v-for="item in localizedAttributes" :title="item.displayName" :name="item.name" :key="item.name">
            <table class="gridtable">
              <tr v-for="(attribute, idx) in item.attributes" :key="idx">
                <td>{{ translateField(attribute.name) }}</td>
                <td>{{ translateValue(attribute.value) }}</td>
              </tr>
            </table>
          </el-collapse-item>
        </el-collapse>
   </el-scrollbar>
  </div>
</template>

<script setup lang="ts">
import { ElementData } from '../data/ElementData';
import { onMounted, ref, nextTick, getCurrentInstance, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { AttributeViewComponent } from './AttributeViewComponent';
import { PropertyCacheService } from '../services/PropertyCacheService';
import { MetricsViewComponent } from './MetricsViewComponent';
import { translateGroup, translateField, translateValue } from '../i18n';
import request from '../utils/request';

const { t, locale } = useI18n();

const attributes = ref([])
const activeNames = ref([])
const metrics = MetricsViewComponent.metrics;

// 构件基本信息（来自 /api/component/{guid}）
const componentInfo = ref({
  guid: '',
  name: '',
  category: '',
  level: '',
  status: 'normal',
  riskLevel: 'none',
  latestResult: '',
  latestResultText: '',
  latestMediaUrls: [] as string[],
  latestInspectionTime: ''
})
const inspectionRecords = ref<any[]>([])
const recordLoadTime = ref('')
const metricsSummary = ref<any[]>([])

const inspectTypeOptions = ['检查裂缝', '检查渗漏', '检查锈蚀', '检查设备故障', '拍摄照片', '复查历史缺陷']

const previewImg = ref<string | null>(null)

const taskDialog = ref({
  visible: false,
  title: '',
  inspectTypes: [],
  assignee: '',
  deviceType: 'phone'
})

const submitTask = async () => {
  if (!taskDialog.value.title) { alert('请填写任务名称'); return; }
  if (!taskDialog.value.inspectTypes.length) { alert('请选择至少一项检测内容'); return; }
  try {
    await request.axiosInstance.post('/api/task', {
      title: taskDialog.value.title,
      targetGuids: JSON.stringify([componentInfo.value.guid]),
      inspectTypes: JSON.stringify(taskDialog.value.inspectTypes),
      assignee: taskDialog.value.assignee,
      deviceType: taskDialog.value.deviceType,
      source: 'manual'
    });
    taskDialog.value.visible = false;
    taskDialog.value.title = '';
    taskDialog.value.inspectTypes = [];
    taskDialog.value.assignee = '';
    alert('任务创建成功');
  } catch (e) {
    console.error('创建任务失败:', e);
    alert('创建失败，请检查后端是否启动');
  }
};

// 状态文案映射
const statusLabel = (s: string) => ({
  normal:   '正常',
  pending:  '待检测',
  abnormal: '异常',
  repaired: '已修复'
}[s] || s);

const riskLabel = (r: string) => ({
  none:   '',
  low:    '低风险',
  medium: '中风险',
  high:   '高风险'
}[r] || r);

const parseList = (value: any): string[] => {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean);
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
};

const formatList = (value: any) => parseList(value).join('、');
const modeLabel = (mode: string) => mode === 'original' ? '原图' : mode === 'compressed' ? '压缩图' : mode;
const formatMetricMs = (value: any) => `${Number(value || 0).toFixed(1)} ms`;
const formatMetricPercent = (value: any) => value ? `${(Number(value) * 100).toFixed(1)}%` : '0%';
const formatMetricBytes = (bytes: any) => {
  const value = Number(bytes || 0);
  if (value < 1024) return `${value.toFixed(0)} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(2)} MB`;
};
const localRecordsKey = 'field-inspection-records';
const normalizeGuid = (value: any) => String(value || '').trim().replace(/[{}]/g, '').toLowerCase();

const getLocalInspectionRecords = (guid: string) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(localRecordsKey) || '[]');
    if (!Array.isArray(parsed)) return [];
    const normalizedGuid = normalizeGuid(guid);

    return parsed
      .filter((record: any) => normalizeGuid(record.targetGuid || record.target_guid || record.guid) === normalizedGuid)
      .sort((a: any, b: any) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  } catch {
    return [];
  }
};

const mergeInspectionRecords = (backendRecords: any[], guid: string) => {
  const normalizedBackendRecords = backendRecords.map((record: any) => ({
    ...record,
    recordId: record.recordId ?? record.record_id,
    taskId: record.taskId ?? record.task_id,
    targetGuid: record.targetGuid ?? record.target_guid,
    defectTypes: record.defectTypes ?? record.defect_types,
    riskLevel: record.riskLevel ?? record.risk_level,
    mediaUrls: record.mediaUrls ?? record.media_urls,
    createdAt: record.createdAt ?? record.created_at
  }));
  const merged = [...getLocalInspectionRecords(guid), ...normalizedBackendRecords];
  const seen = new Set<string>();

  return merged.filter((record: any) => {
    const key = String(record.recordId || `${record.taskId}-${record.targetGuid}-${record.createdAt}`);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const applyLocalLatestRecord = (guid: string) => {
  const [latest] = getLocalInspectionRecords(guid);
  if (!latest) return;

  const text = latest.description || statusLabel(latest.verdict);
  componentInfo.value = {
    ...componentInfo.value,
    guid: componentInfo.value.guid || guid,
    status: latest.verdict || componentInfo.value.status,
    riskLevel: latest.riskLevel || componentInfo.value.riskLevel,
    latestResult: text,
    latestResultText: text,
    latestMediaUrls: parseList(latest.mediaUrls),
    latestInspectionTime: latest.createdAt || componentInfo.value.latestInspectionTime
  };
};

// 协调缓存服务实例（LRU缓存 + 批量合并请求 + 视锥预取）
const cacheService = PropertyCacheService.getInstance(20000);

// 默认空结构（使用键名稳定，显示名由 i18n 派生）
const emptyAttributes = [
  {
    name: "基础数据",
    attributes: [
      { name: "name", value: "--" },
      { name: "ElementID", value: "--" }
    ]
  },
  {
    name: "约束",
    attributes: [
      { name: "明细表标高", value: "--" },
      { name: "工作平面", value: "--" },
      { name: "相对主体的偏移", value: "--" }
    ]
  }
];

// 按当前语言派生显示分组名（原始 name 用于 collapse 的 key 稳定性）
const localizedAttributes = computed(() => {
  // 依赖 locale 触发重算，让字段/值随语言切换刷新
  void locale.value;
  return attributes.value.map((g: any) => ({
    name: g.name,
    displayName: translateGroup(g.name),
    attributes: g.attributes
  }));
});

onMounted(() => {
  AttributeViewComponent.showElementData = showElementData;
  attributes.value = emptyAttributes;
  activeNames.value = ["基础数据", "约束"];

  const instance = getCurrentInstance();
  const requestInstance = instance?.appContext.config.globalProperties.$request;

  // 初始化协调缓存服务
  cacheService.setRequestInstance(requestInstance);

  // 启动视锥引导预取（frustum-guided prefetch）
  // 等模型加载完后延迟启动，确保场景中有元素
  setTimeout(() => {
    cacheService.startFrustumPrefetch();
  }, 3000);
});

/**
 * 通过协调缓存获取构件属性
 * hit → 毫秒级返回（LRU缓存命中）
 * miss → 加入合并队列，批量发送网络请求
 */
const fetchProperty = async (element: ElementData): Promise<any> => {
  const guid = element.useData?.UniqueId || element.uuid;
  if (!guid) return null;

  try {
    return await cacheService.getProperty(guid);
  } catch (e) {
    console.warn('协调缓存查询失败:', e);
    return null;
  }
};

/**
 * 获取构件统一信息（属性 + 状态），用于顶部信息面板
 * 与缓存查询并行，不阻塞属性显示
 */
const fetchComponentInfo = async (guid: string) => {
  try {
    const res = await request.axiosInstance.get(`/api/component/${encodeURIComponent(guid)}`);
    if (res.code === '200' && res.data) return res.data;
  } catch (e) {
    console.warn('构件统一信息查询失败:', e);
  }
  return null;
};

const fetchInspectionRecords = async (guid: string) => {
  const startedAt = performance.now();
  let loadedRecords: any[] = [];
  try {
    const res = await request.axiosInstance.get(`/api/component/${encodeURIComponent(guid)}/records`);
    if (res.code === '200' && Array.isArray(res.data)) {
      loadedRecords = mergeInspectionRecords(res.data, guid);
    } else {
      loadedRecords = mergeInspectionRecords([], guid);
    }
    inspectionRecords.value = loadedRecords;
    applyLocalLatestRecord(guid);
  } catch (e) {
    console.warn('检测历史查询失败:', e);
    loadedRecords = mergeInspectionRecords([], guid);
    inspectionRecords.value = loadedRecords;
    applyLocalLatestRecord(guid);
  } finally {
    await nextTick();
    const webDisplayTime = Math.round(performance.now() - startedAt);
    recordLoadTime.value = webDisplayTime.toFixed(1);
    reportWebDisplayTime(guid, loadedRecords, webDisplayTime);
  }
};

const reportWebDisplayTime = async (guid: string, records: any[], webDisplayTime: number) => {
  const latest = records.find((record: any) => record.taskId || record.task_id);
  if (!latest) return;
  try {
    await request.axiosInstance.post(`/api/component/${encodeURIComponent(guid)}/metrics/web-display-time`, {
      taskId: latest.taskId ?? latest.task_id,
      webDisplayTime
    });
    await fetchMetricsSummary(guid);
  } catch (e) {
    console.warn('Web显示耗时回写失败:', e);
  }
};

const fetchMetricsSummary = async (guid: string) => {
  try {
    const res = await request.axiosInstance.get(`/api/component/${encodeURIComponent(guid)}/metrics/summary`);
    metricsSummary.value = res.code === '200' && Array.isArray(res.data) ? res.data : [];
  } catch (e) {
    console.warn('轻量化指标汇总查询失败:', e);
    metricsSummary.value = [];
  }
};

/**
 * 将数据库返回的属性数据转换为UI展示格式
 */
const buildAttributesFromDb = (dbProperty: any) => {
  let datas = [];
  let names = [];

  // 基础数据
  let groups = [];
  groups.push({ name: "name", value: dbProperty.name || "--" });
  groups.push({ name: "ElementID", value: dbProperty.elementId || "--" });
  datas.push({ name: "基础数据", attributes: groups });
  names.push("基础数据");

  // 解析Parameters JSON
  if (dbProperty.properties) {
    try {
      let params = dbProperty.properties;
      if (typeof params === 'string') {
        params = JSON.parse(params);
      }
      for (let group of params) {
        datas.push({ name: group.GroupName, attributes: group.Parameters });
        names.push(group.GroupName);
      }
    } catch (e) {
      console.warn('解析属性JSON失败:', e);
    }
  }

  return { datas, names };
};

/**
 * 将GLB内嵌的userData转换为UI展示格式（兼容旧模式）
 */
const buildAttributesFromUserData = (element: ElementData) => {
  let datas = [];
  let names = [];
  let groups = [];
  for (let name in element.useData) {
    if (name != "Parameters") {
      if (name == "UniqueId" || name == "modelID") continue;
      let value = element.useData[name];
      let data = { name, value: Array.isArray(value) ? value[0] : value };
      groups.push(data);
    }
  }

  if (groups.length > 0) {
    datas.push({ name: "基础数据", attributes: groups });
    names.push("基础数据");
  }

  if (element.useData.Parameters) {
    for (let group of element.useData.Parameters) {
      datas.push({ name: group.GroupName, attributes: group.Parameters });
      names.push(group.GroupName);
    }
  }

  return { datas, names };
};

const showElementData = async (element: ElementData | null, pickTime?: number) => {
  if (!element) {
    attributes.value = emptyAttributes;
    activeNames.value = ["基础数据", "约束"];
    // 清除属性回填延迟指标
    const m = MetricsViewComponent.metrics;
    m.tPick = '--';
    m.tReq = '--';
    m.tDecode = '--';
    m.tBind = '--';
    m.tAttr = '--';
    m.deltaT = '--';
    m.cacheHit = null;
    // 清空状态面板
    componentInfo.value = {
      guid: '',
      name: '',
      category: '',
      level: '',
      status: 'normal',
      riskLevel: 'none',
      latestResult: '',
      latestResultText: '',
      latestMediaUrls: [],
      latestInspectionTime: ''
    };
    inspectionRecords.value = [];
    recordLoadTime.value = '';
    metricsSummary.value = [];
    return;
  }

  // 辅助函数：安全更新 activeNames，分组不变则不更新，避免 el-collapse 动画闪烁
  const updateNames = (newNames: string[]) => {
    const old = activeNames.value.slice().sort().join(',');
    const cur = newNames.slice().sort().join(',');
    if (old !== cur) {
      activeNames.value = newNames;
    }
  };

  // 立即用 useData 显示数据（同步，无延迟），避免 cache miss 时面板空白或显示旧构件数据
  if (element.useData) {
    const result = buildAttributesFromUserData(element);
    attributes.value = result.datas;
    updateNames(result.names);
  }

  const guid = element.useData?.UniqueId || element.uuid;

  // 状态信息独立请求，不阻塞属性渲染
  if (guid) {
    fetchInspectionRecords(guid);
    fetchMetricsSummary(guid);
    fetchComponentInfo(guid).then(info => {
      if (info) {
        const raw = info.statusInfo?.latestResult || '';
        // 解析 latest_result 格式："描述文字 [附件:["url1","url2"]]"
        let text = raw;
        let mediaUrls: string[] = [];
        const attachMatch = raw.match(/\[附件:(.*)\]$/);
        if (attachMatch) {
          text = raw.replace(/\s*\[附件:.*\]$/, '');
          try { mediaUrls = JSON.parse(attachMatch[1]); } catch {}
        }
        componentInfo.value = {
          guid: info.guid || guid,
          name: info.name || element.useData?.name || '',
          category: info.category || '',
          level: info.level || '',
          status: info.statusInfo?.status || 'normal',
          riskLevel: info.statusInfo?.riskLevel || 'none',
          latestResult: raw,
          latestResultText: text,
          latestMediaUrls: mediaUrls,
          latestInspectionTime: info.statusInfo?.latestInspectionTime || ''
        };
      } else {
        componentInfo.value = {
          guid,
          name: element.useData?.name || '',
          category: '',
          level: '',
          status: 'normal',
          riskLevel: 'none',
          latestResult: '',
          latestResultText: '',
          latestMediaUrls: [],
          latestInspectionTime: ''
        };
      }
      applyLocalLatestRecord(guid);
    });
  }

  // --- T_req: 缓存查询 / 网络请求时间 ---
  const tReqStart = performance.now();
  const dbProperty = await fetchProperty(element);
  const tReq = performance.now() - tReqStart;

  // 读取缓存命中状态
  const cacheHit = cacheService.lastQueryWasCacheHit;

  // --- T_decode: JSON反序列化时间 ---
  const tDecodeStart = performance.now();
  if (dbProperty) {
    // 数据库数据回来后静默更新（分组结构通常与 useData 一致，不会触发 collapse 动画）
    const result = buildAttributesFromDb(dbProperty);
    attributes.value = result.datas;
    updateNames(result.names);
  } else if (!element.useData) {
    // 既无 db 数据也无 useData，显示空结构
    attributes.value = emptyAttributes;
    activeNames.value = ["基础数据", "约束"];
  }
  const tDecode = performance.now() - tDecodeStart;

  // --- T_bind: Vue数据绑定 + DOM渲染时间 ---
  const tBindStart = performance.now();
  await nextTick();
  const tBind = performance.now() - tBindStart;

  // --- 计算汇总指标 ---
  const tPick = pickTime ?? 0;
  const tAttr = tPick + tReq + tDecode + tBind;
  const deltaT = tAttr - tPick;

  // 更新共享指标面板
  const m = MetricsViewComponent.metrics;
  m.tPick = tPick.toFixed(1);
  m.tReq = tReq.toFixed(1);
  m.tDecode = tDecode.toFixed(1);
  m.tBind = tBind.toFixed(1);
  m.tAttr = (tPick + tReq + tDecode + tBind).toFixed(1);
  m.deltaT = (tReq + tDecode + tBind).toFixed(1);
  m.cacheHit = cacheHit;
};
</script>


<style scoped>
.attributeView {
  margin-left: 0px;
  height: 100%;
  background-color: transparent;
  position: relative;
}

/* 炫酷折叠面板样式 */
:deep(.el-collapse) {
  border: none;
  background-color: transparent;
}

:deep(.el-collapse-item__header) {
  background-color: rgba(0, 128, 255, 0.15);
  color: #00eaff;
  font-size: 13px;
  font-weight: bold;
  transition: background-color 0.3s;
  /*border-left: 3px solid #00eaff；*/
}

:deep(.el-collapse-item__header:hover) {
  background-color: rgba(0, 128, 255, 0.3);
}

:deep(.el-collapse-item__wrap) {
  background-color: rgba(255, 255, 255, 0.03);
  border: none;
  transition: none !important;
}

:deep(.el-collapse-item__content) {
  color: #cceeff;
  font-size: 12px;
  padding: 5px 0 0 0;
}

/* 表格样式：带霓虹边框的高对比度风格 */
.gridtable {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 13px;
  color: #cceeff;
  font-family: 'Times New Roman', serif;
}

.gridtable td {
  padding: 4px 8px;
  border: 1px solid #00cfff;
  background-color: rgba(0, 30, 60, 0.4);
  word-wrap: break-word;
  font-family: 'Times New Roman', serif;
}

/* 滚动条样式美化 */
:deep(.el-scrollbar__wrap) {
  scrollbar-width: thin;
  scrollbar-color: #00eaff #001f3f;
}

:deep(.el-scrollbar__thumb) {
  background-color: #00eaff;
  border-radius: 4px;
}

/* 性能指标面板 */
.metrics-panel {
  background: rgba(0, 15, 35, 0.95);
  border: 1px solid #00eaff;
  border-radius: 8px;
  padding: 10px 14px;
  margin: 6px;
  box-shadow: 0 0 12px rgba(0, 234, 255, 0.3);
  backdrop-filter: blur(8px);
  text-align: center;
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
  padding: 0 10px;
  border-radius: 10px;
  margin-bottom: 8px;
  display: inline-block;
  width: calc(100% - 20px);
  height: 22px;
  line-height: 22px;
  box-sizing: border-box;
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

.badge-none {
  background: rgba(100, 100, 100, 0.2);
  color: #888;
  border: 1px solid #555;
}

.metrics-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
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

/* 顶部构件状态面板 */
.status-panel {
  background: rgba(0, 15, 35, 0.95);
  border: 1px solid #00eaff;
  border-radius: 8px;
  padding: 10px 14px;
  margin: 6px;
  box-shadow: 0 0 12px rgba(0, 234, 255, 0.3);
  backdrop-filter: blur(8px);
}

.status-row {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.status-badge,
.risk-badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 700;
  padding: 2px 10px;
  border-radius: 10px;
  letter-spacing: 0.5px;
}

.status-normal   { background: rgba(0, 255, 136, 0.18); color: #00ff88; border: 1px solid #00ff88; }
.status-pending  { background: rgba(255, 200, 0, 0.18); color: #ffc800; border: 1px solid #ffc800; }
.status-abnormal { background: rgba(255, 60, 60, 0.18); color: #ff5050; border: 1px solid #ff5050; }
.status-repaired { background: rgba(0, 200, 255, 0.18); color: #00c8ff; border: 1px solid #00c8ff; }

.risk-low    { background: rgba(255, 200, 0, 0.18); color: #ffc800; border: 1px solid #ffc800; }
.risk-medium { background: rgba(255, 140, 0, 0.18); color: #ff8c00; border: 1px solid #ff8c00; }
.risk-high   { background: rgba(255, 30, 30, 0.18); color: #ff1e1e; border: 1px solid #ff1e1e; }

.info-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  font-family: 'Consolas', 'Monaco', monospace;
}

.info-table td {
  padding: 2px 6px;
  border: none;
}

.info-label {
  color: #88ccee;
  text-align: left;
  width: 40%;
}

.info-value {
  color: #ffffff;
  text-align: right;
  font-weight: bold;
  word-break: break-all;
}

.create-task-btn {
  width: 100%;
  margin-top: 10px;
  padding: 6px 0;
  background: rgba(0, 128, 255, 0.2);
  color: #00eaff;
  border: 1px solid #00eaff;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  transition: background 0.2s;
}
.create-task-btn:hover { background: rgba(0, 128, 255, 0.4); }

.last-result {
  margin-top: 10px;
  padding: 8px;
  background: rgba(0,20,50,0.5);
  border: 1px solid rgba(0,207,255,0.25);
  border-radius: 6px;
}
.last-result-title {
  color: #00eaff;
  font-size: 11px;
  font-weight: bold;
  margin-bottom: 4px;
}
.history-panel {
  margin-top: 10px;
  padding: 8px;
  background: rgba(0,20,50,0.5);
  border: 1px solid rgba(0,207,255,0.25);
  border-radius: 6px;
}
.experiment-panel {
  margin-top: 10px;
  padding: 8px;
  background: rgba(0,20,50,0.5);
  border: 1px solid rgba(0,207,255,0.25);
  border-radius: 6px;
  overflow-x: auto;
}
.experiment-table {
  width: 100%;
  min-width: 560px;
  border-collapse: collapse;
  font-size: 10px;
  color: #cceeff;
}
.experiment-table th,
.experiment-table td {
  padding: 4px 5px;
  border-bottom: 1px solid rgba(0,207,255,0.14);
  text-align: right;
  white-space: nowrap;
}
.experiment-table th:first-child,
.experiment-table td:first-child {
  text-align: left;
}
.experiment-table th {
  color: #88ccee;
  font-weight: normal;
}
.history-title {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  color: #00eaff;
  font-size: 11px;
  font-weight: bold;
  margin-bottom: 6px;
}
.history-title em {
  color: #88aacc;
  font-style: normal;
  font-weight: normal;
}
.history-empty {
  color: #667;
  font-size: 11px;
  text-align: center;
  padding: 12px 0;
}
.history-item {
  border-top: 1px solid rgba(0,207,255,0.16);
  padding: 8px 0;
}
.history-item:first-of-type {
  border-top: 0;
}
.history-head,
.history-line {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
  margin-bottom: 5px;
}
.history-time,
.history-line span {
  color: #88aacc;
  font-size: 10px;
}
.history-line strong {
  color: #cceeff;
  font-size: 11px;
  font-weight: normal;
  text-align: right;
  word-break: break-all;
}
.history-verdict {
  font-size: 10px;
  padding: 1px 7px;
  border-radius: 8px;
  white-space: nowrap;
}
.history-desc {
  color: #cceeff;
  font-size: 11px;
  line-height: 1.5;
  margin: 5px 0 6px;
  word-break: break-all;
}
.last-result-time {
  color: #667;
  font-size: 10px;
  margin-bottom: 4px;
}
.last-result-desc {
  color: #cceeff;
  font-size: 11px;
  margin-bottom: 6px;
  word-break: break-all;
}
.last-result-imgs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.result-thumb {
  width: 60px;
  height: 60px;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid rgba(0,207,255,0.3);
  cursor: pointer;
}
.img-preview-mask {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.85);
  z-index: 99999;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: zoom-out;
}
.img-preview-full {
  max-width: 90vw;
  max-height: 90vh;
  border-radius: 6px;
}

.task-dialog-mask {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.6);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
}

.task-dialog {
  background: #001a33;
  border: 1px solid #00eaff;
  border-radius: 10px;
  padding: 20px;
  width: 340px;
  box-shadow: 0 0 24px rgba(0,234,255,0.3);
}

.task-dialog-title {
  color: #00eaff;
  font-size: 14px;
  font-weight: bold;
  margin-bottom: 16px;
  text-align: center;
}

.task-field {
  margin-bottom: 12px;
}
.task-field label {
  display: block;
  color: #88ccee;
  font-size: 12px;
  margin-bottom: 4px;
}
.task-field input, .task-field select {
  width: 100%;
  background: rgba(0,30,60,0.8);
  border: 1px solid #00cfff;
  border-radius: 4px;
  color: #fff;
  padding: 5px 8px;
  font-size: 12px;
  box-sizing: border-box;
}

.check-types {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.check-type-item {
  color: #cceeff;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 3px;
  cursor: pointer;
}

.task-dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 16px;
}
.btn-cancel {
  padding: 5px 16px;
  background: transparent;
  border: 1px solid #555;
  color: #888;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}
.btn-confirm {
  padding: 5px 16px;
  background: rgba(0,128,255,0.3);
  border: 1px solid #00eaff;
  color: #00eaff;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}
.btn-confirm:hover { background: rgba(0,128,255,0.5); }

</style>
