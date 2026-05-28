<template>
  <div id="viewPanel" class="full-height">
    <!-- 加载 GLB 模型 - 独立行 -->
    <div class="glb-bar">
      <el-dropdown trigger="click" @command="downloadModel">
        <span class="glb-button">{{ t('model.loadExampleGlb') }}</span>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item v-for="m in exampleModels" :key="m.url" :command="m">
              {{ t(m.labelKey) }}
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
      <span class="glb-bar-divider"></span>
      <label for="fileGLTF" class="glb-button">
        {{ t('model.loadLocalGlb') }}
        <input id="fileGLTF" name="fileGLTF" type="file" accept=".glb" multiple style="display: none" @change="openGLTFClick" />
      </label>
      <span class="glb-bar-divider"></span>
      <span class="glb-button" @click="loadExampleIFC">{{ t('model.loadExampleIfc') }}</span>
      <span class="glb-bar-divider"></span>
      <label for="fileIFC" class="glb-button">
        {{ t('model.loadLocalIfc') }}
        <input id="fileIFC" name="fileIFC" type="file" accept=".ifc" style="display: none" @change="openIFCClick" />
      </label>
    </div>
    <glayout ref="GLayoutRoot" glc-path="./" style="width:100%; top:25px; bottom:0px; position: absolute;">
      ></glayout>

  </div>
</template>


<script setup lang="ts">
import Glayout from "../../components/Glayout.vue";
import OpenTiles from '../../components/OpenTiles.vue';
import {ref, onMounted, getCurrentInstance, onBeforeUnmount, onActivated, nextTick} from 'vue';
import { useI18n } from 'vue-i18n';
import { App } from "../../App";
import { OpenTilesComponent, OpenTilesData } from "../../components/OpenTilesComponent";
import { prefinedLayouts } from "../../components/predefined-layouts";
import { EnvironmentLoaders } from "../../loaders/EnvironmentLoaders";
import { GlbLoaders } from "../../loaders/GlbLoaders";
import { IFCLoader } from "web-ifc-three/IFCLoader";
import { SaveFileLoaders } from "../../loaders/SaveFileLoaders";
import { TilesLoaders } from "../../loaders/TilesLoaders";

const { t } = useI18n();

const GLayoutRoot = ref<null | HTMLElement>(null);
const instance = getCurrentInstance();
const isCollapse = ref(false);
let onFsChange: (() => void) | null = null;

defineOptions({ name: 'Model' });

onMounted(async () => {
  await (GLayoutRoot.value as any).loadGLLayout(prefinedLayouts.miniRow);
  const panel = document.getElementById('viewPanel')!
  onFsChange = () => {
    if (document.fullscreenElement === panel) {
      panel.classList.add('is-fullscreen')
    } else {
      panel.classList.remove('is-fullscreen')
    }
  }
  document.addEventListener('fullscreenchange', onFsChange)
  onFsChange() // 初始检查一次
});

onActivated(async () => {
  await nextTick();
  onFsChange?.();
  window.dispatchEvent(new Event('resize'));
});

onBeforeUnmount(() => {
  if (onFsChange) {
    document.removeEventListener('fullscreenchange', onFsChange);
    onFsChange = null;
  }
});
const openTiles = ref<OpenTilesData>();
OpenTilesComponent.OpenTiles=openTiles;

const openGLTFClick = (event) => {
  const srcElement: any = event.srcElement;
  const file = srcElement.files[0];
  if (file) {
    const glbfUrl = URL.createObjectURL(file);
    GlbLoaders.gltfLoader(App.scene, glbfUrl);
  }
  srcElement.value = '';
};

// 示例模型列表（用 labelKey 关联 i18n 名称）
const exampleModels = ref([
  { labelKey: 'model.exampleNames.office', url: './models/examples/办公室.glb' },
  { labelKey: 'model.exampleNames.villa', url: './models/examples/别墅.glb' },
  { labelKey: 'model.exampleNames.training', url: './models/examples/建工培训楼.glb' },
  { labelKey: 'model.exampleNames.tenth', url: './models/examples/十号楼.glb' },
  { labelKey: 'model.exampleNames.test', url: './models/examples/test.glb' },
]);

const downloadModel = (model: { labelKey: string; url: string }) => {
  GlbLoaders.gltfLoader(App.scene, encodeURI(model.url));
};

const loadExampleIFC = async () => {
  const ifcUrl = encodeURI('./models/examples/IFC/新光大桥缩尺模型1.ifc');
  const ifcLoader = new IFCLoader();
  await ifcLoader.ifcManager.setWasmPath('./');
  ifcLoader.load(ifcUrl, (ifcModel) => {
    GlbLoaders.processScene(App.scene, ifcUrl, ifcModel);
  }, undefined, (error) => {
    console.error(t('model.ifcLoadFailed') + ':', error);
  });
};

const openIFCClick = async (event) => {
  const srcElement: any = event.srcElement;
  const file = srcElement.files[0];
  if (file) {
    const ifcUrl = URL.createObjectURL(file);
    const ifcLoader = new IFCLoader();
    await ifcLoader.ifcManager.setWasmPath('./');
    ifcLoader.load(ifcUrl, (ifcModel) => {
      GlbLoaders.processScene(App.scene, ifcUrl, ifcModel);
      URL.revokeObjectURL(ifcUrl);
    }, undefined, (error) => {
      console.error(t('model.ifcLoadFailed') + ':', error);
    });
  }
  srcElement.value = '';
};


const openTilesClick=()=>
{
  OpenTilesComponent.OpenTiles.value.dialogVisible=true;
}

const saveClick=()=>
{

  let fileData={
    environmentData:{},
    elementData:[]
  }

  fileData.elementData=[]
  fileData.environmentData=App.scene.saveEmviorment()
  for (const iterator of App.scene.mapModels.values()) {
    let datas = iterator.saveModelData()
    if(datas)
    {
      for (const data of datas) {
        fileData.elementData.push(data)
      }
    }
  }
  let content=JSON.stringify(fileData);
  saveFile(content, "saveFile.json")
}

const openSaveFileClick=(event)=>
{
  let srcElement: any = event.srcElement;
  SaveFileLoaders.LoaderSaveData(URL.createObjectURL(srcElement.files[0]));
}

const saveFile = (content : string, fileName: string) => {
  var data: any = new Blob([content ], { type: "text/plain" });
  var downloadUrl = window.URL.createObjectURL(data);
  var anchor = document.createElement("a");
  anchor.href = downloadUrl;
  anchor.download = fileName;
  anchor.click();
  window.URL.revokeObjectURL(data);
}

</script>
<style src="../../assets/goldenlayout-base.css"  >
</style>
<style src="../../assets/goldenlayout-dark-theme.css"></style>
<!---->
<style src="../../assets/style.css" scoped >
</style>
<style scoped>
#viewPanel {
  position: relative; /* 相对定位容器 */
}
html {
  height: 100%;
}

body {
  height: 100%;
  margin: 0;
  overflow: hidden;
}

.full-height,
#App {
  height: 100%;
  width: 100%;
  position: relative;
  margin-top: 0.2em;
  overflow: hidden;
}

#App {
  font-family: Avenir, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* Add a black background color to the top navigation */
.topnav {
  background-color: #111;
  overflow: hidden;
}

/* Style the links inside the navigation bar */
.topnav a, .topnav label {
  float: left;
  color: #f2f2f2;
  text-align: center;
  padding: 4px 14px;
  text-decoration: none;
  font-size: 13px;
  font-family: Consolas;
}

/* Change the color of links on hover */
.topnav a:hover, .topnav label:hover {
  background-color: #aaa;
  color: black;
}

/* Add a color to the active/current link */
.topnav a.active, label.active {
  background-color: #4CAF50;
  color: white;
}
.centered {
  position: fixed; top: 10%; left: 25%; z-index: 1000;
  width: 50%; height: 80%;
  background: rgb(19, 19, 19); color: white;
  overflow: auto;
}


#tiles {
  width: 500px;
  color: #202020;
  margin-top: 5px;
  height: 99%;
}
.date-picker-wrapper {
  position: absolute;
  bottom: 6rem;
  left: 61.7%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 6px 8px;
  border-radius: 6px;
  background-color: rgba(0,0,0,0.4);
  backdrop-filter: blur(4px);
  box-shadow: 0 0 8px rgba(0,234,255,0.2);

  transition: bottom 0.3s ease;
}

/* Element Plus 强制宽度 */
.date-picker :deep(.el-input) {
  width: 100px !important;
}

/* ----------------- 全屏模式 ----------------- */
/* 当 #viewPanel 打上 .is-fullscreen 就切换样式 */
#viewPanel.is-fullscreen .date-picker-wrapper {
  position: fixed !important;
  bottom: 6rem !important;
  left: 50% !important;
  transform: translateX(-50%) !important;
}

.date-picker :deep(.el-input__wrapper) {
  height: 26px !important;
  padding: 0 6px !important;
  font-size: 12px;
  background-color: #1a1a1a;
  border-radius: 4px;
  border: 1px solid #444;
}

.date-picker :deep(.el-input__inner) {
  color: #fff;
  font-size: 12px;
  text-align: center;
  line-height: 24px;
  height: 24px;
}

.date-picker :deep(.el-icon) {
  font-size: 14px;
  color: #ccc;
}

.glb-bar {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding-left: 8px;
  z-index: 10;
  background-color: rgba(0, 20, 50, 0.4);
  border-bottom: 1px solid rgba(0, 234, 255, 0.2);
  box-sizing: border-box;
}

.glb-button {
  display: inline-block;
  padding: 1px 8px;
  font-family: 'Orbitron', 'Microsoft YaHei', sans-serif;
  font-size: 13px;
  font-weight: bold;
  color: #00eaff;
  background: transparent;
  border: none;
  text-align: center;
  cursor: pointer;
  text-shadow: 0 0 6px rgba(0, 234, 255, 0.8);
  transition: all 0.3s ease;
  white-space: nowrap;
}

.glb-button:hover {
  color: #ffd04b;
  text-shadow: 0 0 8px #00eaff;
}

.glb-bar-divider {
  display: inline-block;
  width: 1px;
  height: 14px;
  background: rgba(0, 234, 255, 0.4);
  margin: 0 10px;
  box-shadow: 0 0 4px rgba(0, 234, 255, 0.3);
}

</style>

<!-- 下拉菜单深色样式（非 scoped） -->
<style>
.el-dropdown__popper.el-popper {
  background: rgba(5, 15, 40, 0.95) !important;
  border: 1px solid rgba(0, 234, 255, 0.3) !important;
  box-shadow: 0 0 12px rgba(0, 234, 255, 0.3) !important;
  backdrop-filter: blur(8px);
}
.el-dropdown__popper .el-dropdown-menu {
  background: transparent !important;
  padding: 4px 0;
}
.el-dropdown__popper .el-dropdown-menu__item {
  color: #00eaff !important;
  font-size: 13px;
  padding: 8px 20px;
}
.el-dropdown__popper .el-dropdown-menu__item:hover {
  background: rgba(0, 234, 255, 0.15) !important;
  color: #ffd04b !important;
}
.el-dropdown__popper .el-popper__arrow::before {
  background: rgba(5, 15, 40, 0.95) !important;
  border-color: rgba(0, 234, 255, 0.3) !important;
}
</style>
