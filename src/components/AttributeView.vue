<template>
  <div class="attributeView">
    <el-scrollbar>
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

const { t, locale } = useI18n();

const attributes = ref([])
const activeNames = ref([])
const metrics = MetricsViewComponent.metrics;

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

</style>
