<template>
  <div class="toolbar">
    <!-- 工具栏按钮组 -->
    <el-checkbox-group v-model="checkboxGroup" size="large" v-if="show">
      <el-tooltip effect="dark" :content="t('toolbar.homeView')" placement="top">
        <el-checkbox-button @change="goHome" :key="'主视图'" :value="'主视图'">
          <el-icon><House /></el-icon>
        </el-checkbox-button>
      </el-tooltip>
      <el-tooltip effect="dark" :content="t('toolbar.fullscreen')" placement="top">
        <el-checkbox-button @change="fullScreen" :key="functions[0]" :value="functions[0]">
          <el-icon><FullScreen size="large" /></el-icon>
        </el-checkbox-button>
      </el-tooltip>
      <el-tooltip effect="dark" :content="t('toolbar.section')" placement="top">
        <el-checkbox-button @change="section" :key="functions[2]" :value="functions[2]">
          <el-icon><Crop size="large" /></el-icon>
        </el-checkbox-button>
      </el-tooltip>
      <el-tooltip effect="dark" :content="t('toolbar.measure')" placement="top">
        <el-checkbox-button @change="measure" :key="functions[3]" :value="functions[3]">
          <el-icon><EditPen size="large" /></el-icon>
        </el-checkbox-button>
      </el-tooltip>
      <el-tooltip effect="dark" :content="t('toolbar.roam')" placement="top">
        <el-checkbox-button @change="firstPerson" :key="functions[4]" :value="functions[4]">
          <el-icon><UserFilled size="large" /></el-icon>
        </el-checkbox-button>
      </el-tooltip>
      <!-- 新增爆炸按钮 -->
      <el-tooltip effect="dark" :content="t('toolbar.explosion')" placement="top">
        <el-checkbox-button @change="explosion" :key="functions[11]" :value="functions[11]">
          <el-icon><Connection /></el-icon>
        </el-checkbox-button>
      </el-tooltip>
      <el-tooltip effect="dark" :content="t('toolbar.showMap')" placement="top">
        <el-checkbox-button @change="showMap" :key="functions[8]" :value="functions[8]">
          <el-icon><MapLocation size="large" /></el-icon>
        </el-checkbox-button>
      </el-tooltip>
      <el-tooltip effect="dark" :content="t('toolbar.filterSensor')" placement="top">
        <el-checkbox-button @click="filterSensor" :key="functions[10]" :value="functions[10]">
          <el-icon><Cpu /></el-icon>
        </el-checkbox-button>
      </el-tooltip>
      <el-tooltip effect="dark" :content="t('toolbar.hideSelected')" placement="top">
        <el-checkbox-button @click.prevent="hideSelected" key="hideSelected" value="hideSelected">
          <el-icon><Hide /></el-icon>
        </el-checkbox-button>
      </el-tooltip>
      <el-tooltip effect="dark" :content="t('toolbar.boxSelectHide')" placement="top">
        <el-checkbox-button @click.prevent="boxSelectHide" key="boxSelectHide" value="boxSelectHide"
            :class="{ 'is-active-mode': isBoxSelectMode }">
          <el-icon><Select /></el-icon>
        </el-checkbox-button>
      </el-tooltip>
      <el-tooltip effect="dark" :content="t('toolbar.showAll')" placement="top">
        <el-checkbox-button @click.prevent="showAll" key="showAll" value="showAll">
          <el-icon><View /></el-icon>
        </el-checkbox-button>
      </el-tooltip>
      <el-tooltip effect="dark" :content="t('toolbar.pickMode')" placement="top">
        <el-checkbox-button @click.prevent="toggleRenderStats" key="renderStats" value="renderStats"
            :class="{ 'is-active-mode': renderStatsVisible }">
          <el-icon><Pointer /></el-icon>
        </el-checkbox-button>
      </el-tooltip>
    </el-checkbox-group>
    <!-- 爆炸控制滑块 - 只在爆炸模式激活时显示 -->
    <div v-if="isExplosionActive" class="explosion-control">
      <div class="explosion-slider-block">
        <span class="demonstration">{{ t('toolbar.explosionRange') }}</span>
        <el-slider
            v-model="explosionValue"
            :min="0"
            :max="100"
            @input="refreshExplosion"
            class="explosion-slider"
        />
        <el-button text @click="resetExplosion" class="reset-button">
          <el-icon><Refresh /></el-icon>
        </el-button>
      </div>
    </div>
    <el-drawer
        v-model="sensorDialogVisible"
        direction="rtl"
        size="280px"
        :with-header="false"
        class="sensor-drawer"
    >
      <div class="drawer-title">{{ t('toolbar.sensor.title') }}</div>
      <el-radio-group v-model="selectedSensorType" class="sensor-radio-group">
        <el-radio
            v-for="item in sensorOptions"
            :key="item.value"
            :label="item.value">
          {{ t(item.labelKey) }}
        </el-radio>
      </el-radio-group>
      <div style="display: flex; flex-direction: column; align-items: center; gap: 12px; margin-top: 30px;">
        <el-button type="warning" size="small" @click="clearAllSensors">
          {{ t('toolbar.sensor.clearAll') }}
        </el-button>
        <el-button type="danger" size="small" @click="closeSensorFilter">
          {{ t('toolbar.sensor.close') }}
        </el-button>
      </div>
    </el-drawer>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  UserFilled, FullScreen, House, Crop, EditPen, MapLocation, Cpu, Connection, Refresh, Hide, View, Pointer, Select
} from '@element-plus/icons-vue'
import { useRoute } from 'vue-router'
import { App } from '../App'
import { OperationType } from "@/operation/OperationType"
import { Controller, GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'
import { GisData } from '@/data/ModelData'
import { renderStatsVisible } from '../services/RenderStatsMetrics'

const { t, locale } = useI18n()

// 核心变量
const show = ref(true)
const checkboxGroup = ref([''])
const functions = ref([
  '全屏', '正交', '剖切', '测量', '漫游', '录制', '材质编辑', '模型编辑', '显示地图',
  '构件筛选', '传感器筛选', '爆炸'
])
const route = useRoute()
const sensorDialogVisible = ref(false)
const selectedSensorType = ref<string>('')  // 默认无选择，高亮
// 爆炸功能相关变量
const isExplosionActive = ref(false)
const explosionValue = ref(0)
const sensorOptions = ref([
  { labelKey: 'toolbar.sensor.vibration', value: 'vibration' },
  { labelKey: 'toolbar.sensor.stress', value: 'stress' },
  { labelKey: 'toolbar.sensor.displacement', value: 'displacement' },
  { labelKey: 'toolbar.sensor.temperature', value: 'temperature' },
])
const filterSensor = () => {
  sensorDialogVisible.value = true
}
// ✅ 页面加载时初始判断
onMounted(() => {
  showToolbar("显示地图", App.scene.showMap)
})
// 关闭抽屉，取消按钮选中状态
const closeSensorFilter = () => {
  selectedSensorType.value = ''
  sensorDialogVisible.value = false
}
// 清除所有传感器
const clearAllSensors = () => {
  selectedSensorType.value = ''
  App.scene.handleSensorType('')
  App.Base.handleSensorType('')
}
// 切换时关闭抽屉
watch(selectedSensorType, (newVal) => {
  App.scene.handleSensorType(newVal)
  App.Base.handleSensorType(newVal)
  sensorDialogVisible.value = false
})
// 抽屉关闭时，无论以何种方式关闭，都取消按钮选中状态
watch(sensorDialogVisible, (val) => {
  if (!val) {
    checkboxGroup.value = checkboxGroup.value.filter(item => item !== '传感器筛选')
  }
})
// 爆炸功能实现
const explosion = () => {
  isExplosionActive.value = !isExplosionActive.value
  if (isExplosionActive.value) {
    for (const model of App.scene.mapModels.values()) {
      if (model.warmExplosionGpu) {
        model.warmExplosionGpu()
      }
    }
    refreshExplosion()
    return
  }
  // ????????0
  explosionValue.value = 0
  finalizeExplosion()
}
// 隐藏选中构件
const hideSelected = () => {
  const selElement = App.currentOperation?.selElement
  if (!selElement) return
  selElement.show = false
  App.currentOperation.resetSelEntity()
  App.scene.enableRender()
}
// 显示全部构件
const showAll = () => {
  for (const model of App.scene.mapModels.values()) {
    for (const ele of model.allElementData.values()) {
      if (!ele.show) {
        ele.show = true
      }
    }
  }
  App.scene.enableRender()
}
// 框选隐藏构件
let isBoxSelectMode = ref(false)
const boxSelectHide = () => {
  isBoxSelectMode.value = !isBoxSelectMode.value
  App.runCommand(isBoxSelectMode.value ? OperationType.BoxSelectHide : OperationType.Base, route)
}
// 拾取模式选择面板
const toggleRenderStats = () => {
  renderStatsVisible.value = !renderStatsVisible.value
}
const resetExplosion = () => {
  explosionValue.value = 0
  finalizeExplosion()
}
const refreshExplosion = () => {
  for (const model of App.scene.mapModels.values()) {
    if (model.setExplosionFactorGPU) {
      model.setExplosionFactorGPU(explosionValue.value)
      continue
    }
    if (model.setExplosion) {
      model.setExplosion(explosionValue.value)
    }
  }
}
const finalizeExplosion = () => {
  for (const model of App.scene.mapModels.values()) {
    if (model.syncExplosionCPU) {
      model.syncExplosionCPU(explosionValue.value)
      continue
    }
    if (model.setExplosion) {
      model.setExplosion(explosionValue.value)
    }
  }
}
// 功能按钮逻辑（无改动）
const goHome = () => {
  for (const iterator of App.scene.mapModels.values()) {
    let box = iterator.boundingBox.clone()
    box.applyMatrix4(iterator.rootObject.matrix)
    App.scene.setCameraByBoxAndRotateTo(box, 2 * Math.PI, Math.PI / 4)
    break
  }
}
let isFullScreen = false;
const fullScreen = () => {
  isFullScreen = !isFullScreen;
  const panel = document.getElementById('viewPanel');
  if (!panel) return;
  if (isFullScreen) {
    // 进入全屏
    panel.requestFullscreen?.();
  } else {
    // 退出全屏
    document.exitFullscreen?.();
  }
  // 给 GoldenLayout 一个机会去重排
  setTimeout(() => {
    window.dispatchEvent(new Event('resize'));
  }, 100);
};
let isSection = false
const section = () => {
  isSection = !isSection
  App.scene.setSection(isSection)
}
let isFirstPerson = false
const firstPerson = () => {
  isFirstPerson = !isFirstPerson
  App.runCommand(isFirstPerson ? OperationType.Roam : OperationType.Base, route)
}
let isMeasure = false
const measure = () => {
  isMeasure = !isMeasure
  App.runCommand(isMeasure ? OperationType.Measure : OperationType.Base, route)
}
let gui: GUI
let lonCtrl: Controller
let latCtrl: Controller
let heightCtrl: Controller
let rotationCtrl: Controller
// 使用 reactive 追踪 GUI 控制的数据对象（内部 key 保持稳定，显示名通过 controller.name() 切换）
const location = reactive({
  经度: 0,
  维度: 0,
  高度: 0,
  角度: 0
})
const applyGuiLabels = () => {
  if (!gui) return
  gui.root.title(t('toolbar.gui.title'))
  lonCtrl?.name(t('toolbar.gui.longitude'))
  latCtrl?.name(t('toolbar.gui.latitude'))
  heightCtrl?.name(t('toolbar.gui.height'))
  rotationCtrl?.name(t('toolbar.gui.rotation'))
}
const showMap = () => {
  App.scene.showMap = !App.scene.showMap
  setMap()
}
const setMap = () => {
  if (!gui) {
    gui = new GUI()
    gui.domElement.style.position = 'absolute'
    gui.domElement.style.left = '50%'
    gui.domElement.style.top = '5px'
    gui.domElement.style.marginLeft = '-122px'
    document.getElementById("container")?.appendChild(gui.domElement)
    lonCtrl = gui.add(location, "经度", -180, 180).onFinishChange(value => {
      for (const m of App.scene.mapModels.values()) {
        m.gisData.longitude = value
        m.setGisData(m.gisData)
        break
      }
    })
    latCtrl = gui.add(location, "维度", -90, 90).onFinishChange(value => {
      for (const m of App.scene.mapModels.values()) {
        m.gisData.latitude = value
        m.setGisData(m.gisData)
        break
      }
    })
    heightCtrl = gui.add(location, "高度", -1000, 1000).onFinishChange(value => {
      for (const m of App.scene.mapModels.values()) {
        m.gisData.height = value
        m.setGisData(m.gisData)
        break
      }
    })
    rotationCtrl = gui.add(location, "角度", -180, 180).onFinishChange(value => {
      for (const m of App.scene.mapModels.values()) {
        m.gisData.rotation = value
        m.setGisData(m.gisData)
        break
      }
    })
    applyGuiLabels()
  }
  if (App.scene.showMap) {
    for (const m of App.scene.mapModels.values()) {
      if (!m.gisData) {
        m.gisData = new GisData()
        m.setGisData(m.gisData)
      }
      // 设置 reactive 对象的值
      location.经度 = m.gisData.longitude
      location.维度 = m.gisData.latitude
      location.高度 = m.gisData.height
      location.角度 = m.gisData.rotation
      // 同步更新 GUI 控件显示
      lonCtrl.setValue(location.经度)
      latCtrl.setValue(location.维度)
      heightCtrl.setValue(location.高度)
      rotationCtrl.setValue(location.角度)
      break
    }
    gui.domElement.style.display = ""
  } else {
    gui.domElement.style.display = "none"
  }
  App.scene.enableRender()
}
// 语言切换时实时刷新 GUI 标签
watch(locale, () => applyGuiLabels())
const showToolbar = (name: string, add: boolean) => {
  if (name === "显示地图") setMap()
  if (add) {
    if (!checkboxGroup.value.includes(name)) {
      checkboxGroup.value.push(name)
    }
    return
  }
  checkboxGroup.value = checkboxGroup.value.filter(v => v !== name)
}
defineExpose({ showToolbar })
</script>
<style>
.toolbar {
  bottom: 10px; /* 原来是 30px，可以改成 10 或 40 你自己调 */
  position: absolute;
  text-align: center;
  width: 100%;
  z-index: 5;
  box-sizing: content-box;
}
.el-checkbox-button__inner {
  background: linear-gradient(145deg, #0b1a2b, #112f4d);
  color: #00eaff;
  border: 1px solid #00eaff;
  border-radius: 6px !important;
  box-shadow: 0 0 6px rgba(0, 234, 255, 0.6);
  font-size: 14px;
  transition: all 0.3s ease;
  padding: 6px 10px;
}
/* 选中状态高亮 - 天蓝色 */
.el-checkbox-button.is-checked .el-checkbox-button__inner {
  background: #87CEEB !important;
  background-image: none !important;
  color: #000;
  border-color: #87CEEB !important;
  box-shadow: 0 0 12px #87CEEB, 0 0 20px rgba(135, 206, 235, 0.5);
}
/* 悬停时发光 */
.el-checkbox-button__inner:hover {
  background-color: rgba(0, 234, 255, 0.1);
  box-shadow: 0 0 10px #00eaff;
}
/* 爆炸控制面板样式 */
.explosion-control {
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  margin-bottom: 20px;
  background: rgba(16, 27, 48, 0.95);
  border: 1px solid #00eaff;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 0 20px rgba(0, 234, 255, 0.3);
  backdrop-filter: blur(10px);
}
.explosion-slider-block {
  min-width: 320px;
  display: flex;
  align-items: center;
  gap: 15px;
}
.explosion-slider-block .demonstration {
  font-size: 14px;
  color: #00eaff;
  white-space: nowrap;
  text-shadow: 0 0 6px #00eaff;
  font-weight: bold;
}
.explosion-slider {
  flex: 1;
  margin: 0 15px;
}
.explosion-slider :deep(.el-slider__runway) {
  background-color: rgba(0, 234, 255, 0.2);
  border: 1px solid rgba(0, 234, 255, 0.3);
}
.explosion-slider :deep(.el-slider__bar) {
  background: linear-gradient(90deg, #00eaff, #0099cc);
  box-shadow: 0 0 8px rgba(0, 234, 255, 0.6);
}
.explosion-slider :deep(.el-slider__button) {
  background: #00eaff;
  border: 2px solid #ffffff;
  box-shadow: 0 0 10px rgba(0, 234, 255, 0.8);
}
.reset-button {
  color: #00eaff !important;
  background: transparent !important;
  border: 1px solid #00eaff !important;
  border-radius: 6px !important;
  padding: 8px 10px !important;
  transition: all 0.3s ease !important;
}
.reset-button:hover {
  background-color: rgba(0, 234, 255, 0.1) !important;
  box-shadow: 0 0 8px rgba(0, 234, 255, 0.6) !important;
}
/* 弹窗整体美化 */
.sensor-dialog .el-dialog {
  background: #1e1e1e;
  border-radius: 16px;
  color: #ffffff;
  box-shadow: 0 0 40px rgba(0, 0, 0, 0.8);
  font-family: 'Microsoft YaHei', 'Arial', sans-serif;
}
.sensor-dialog .el-dialog__header {
  color: #ffffff;
  font-size: 20px;
  font-weight: bold;
  border-bottom: 1px solid #444;
  padding-bottom: 10px;
  text-align: center;
}
.sensor-dialog .el-dialog__body {
  padding: 24px 30px;
}
/* 单选按钮垂直排列 + 间距 */
.sensor-radio-group {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
/* 单个按钮容器居中、对齐 */
.el-radio {
  display: flex !important;
  align-items: center !important;
  justify-content: flex-start !important;
  padding: 12px 20px !important;
  border: 1px solid #00eaff !important;
  border-radius: 12px !important;
  background-color: rgba(0, 234, 255, 0.05) !important;
  color: #00eaff !important;
  font-size: 14px !important;
  width: 100% !important;
  box-sizing: border-box !important;
  cursor: pointer !important;
  transition: all 0.2s ease !important;
}
.el-radio__label {
  font-size: 14px !important;
  color: #00eaff !important;
  text-align: center !important;
  flex: none !important;
  margin-left: 8px !important;
}
.el-radio__input {
  margin-right: 10px !important;
  transform: scale(1.2) !important;
  flex-shrink: 0 !important;
}
.el-radio.is-checked {
  background-color: rgba(0, 234, 255, 0.12) !important;
  border-color: #00eaff !important;
}
.el-radio.is-checked .el-radio__label {
  color: #ffffff !important;
  font-weight: bold !important;
}
.el-radio:hover {
  background-color: rgba(0, 234, 255, 0.08) !important;
}
.el-radio:hover .el-radio__label {
  color: #ffd04b !important;
}
/* Drawer 样式 */
.sensor-drawer {
  background: #101b30;
  box-shadow: -2px 0 20px rgba(0, 234, 255, 0.4);
  border-left: 1px solid #00eaff;
  color: #fff;
  font-family: 'Orbitron', 'Arial', sans-serif;
  padding: 20px;
}
.el-drawer__body {
  background-color: #101b30 !important;
}
/* 标题 */
.drawer-title {
  font-size: 20px;
  font-weight: bold;
  color: #00eaff;
  text-align: center;
  margin-bottom: 20px;
  text-shadow: 0 0 8px #00eaff;
}
/* 单选按钮样式复用原来的 */
.sensor-radio-group {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.el-radio {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding: 12px 20px;
  border: 1px solid #00eaff;
  border-radius: 12px;
  background-color: rgba(0, 234, 255, 0.05);
  transition: all 0.2s ease;
  color: #00eaff;
  font-size: 14px;
  width: 100%;
  box-sizing: border-box;
  cursor: pointer;
}
.el-radio__label {
  flex: 1;
  font-size: 14px;
  color: #00eaff;
}
.el-radio__input {
  margin-right: 10px;
  transform: scale(1.2);
  flex-shrink: 0;
}
.el-radio:hover {
  background-color: rgba(0, 234, 255, 0.08);
}
.el-radio.is-checked {
  background-color: rgba(0, 234, 255, 0.12);
  border-color: #00eaff;
}
.el-radio.is-checked .el-radio__label {
  color: #ffffff;
  font-weight: bold;
}
.el-radio-group {
  width: 100%;
}
.is-active-mode .el-checkbox-button__inner {
  background: #87CEEB !important;
  background-image: none !important;
  color: #000 !important;
  border-color: #87CEEB !important;
  box-shadow: 0 0 12px #87CEEB, 0 0 20px rgba(135, 206, 235, 0.5) !important;
}
</style>
