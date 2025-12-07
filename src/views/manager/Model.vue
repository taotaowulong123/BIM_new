<template>
  <div id="viewPanel" class="full-height">
    <div class="date-picker-wrapper">
      <el-date-picker
          v-model="selectedDate"
          type="date"
          placeholder="选择日期"
          class="date-picker"
          popper-class="custom-date-dropdown"
      />
    </div>
    <glayout ref="GLayoutRoot" glc-path="./" style="width:100%;height: 100.3%; top:0rem; bottom:0px; position: absolute; ">
      ></glayout>
    <!-- 加载 GLB 模型按钮 -->
    <div class="glb-button-wrapper">
      <label for="fileGLTF" class="glb-button">
        加载GLB模型
        <input id="fileGLTF" name="fileGLTF" type="file" accept=".glb" multiple style="display: none" @change="openGLTFClick" />
      </label>
    </div>

  </div>
</template>


<script setup lang="ts">
import { selectedDate } from '@/stores/dateStore'
import Glayout from "../../components/Glayout.vue";
import OpenTiles from '../../components/OpenTiles.vue';
import {ref, onMounted, getCurrentInstance, onBeforeUnmount} from 'vue';
import { App } from "../../App";
import { OpenTilesComponent, OpenTilesData } from "../../components/OpenTilesComponent";
import { prefinedLayouts } from "../../components/predefined-layouts";
import { EnvironmentLoaders } from "../../loaders/EnvironmentLoaders";
import { GlbLoaders } from "../../loaders/GlbLoaders";
import { SaveFileLoaders } from "../../loaders/SaveFileLoaders";
import { TilesLoaders } from "../../loaders/TilesLoaders";
import {BufferGeometry} from "three";
import * as THREE from "three";

const GLayoutRoot = ref<null | HTMLElement>(null);
const instance = getCurrentInstance();
const isCollapse = ref(false);
onMounted(async () => {
  await (GLayoutRoot.value as any).loadGLLayout(prefinedLayouts.miniRow);
  const panel = document.getElementById('viewPanel')!
  const onFsChange = () => {
    if (document.fullscreenElement === panel) {
      panel.classList.add('is-fullscreen')
    } else {
      panel.classList.remove('is-fullscreen')
    }
  }
  document.addEventListener('fullscreenchange', onFsChange)
  onFsChange() // 初始检查一次
  onBeforeUnmount(() => document.removeEventListener('fullscreenchange', onFsChange))
});
const openTiles = ref<OpenTilesData>();
OpenTilesComponent.OpenTiles=openTiles;


const openGLTFClick = (event) => {
  const srcElement: any = event.srcElement;
  const file = srcElement.files[0];
  if (file) {
    const glbfUrl = URL.createObjectURL(file);
    GlbLoaders.gltfLoader(App.scene, glbfUrl);

    // ✅ 模型加载后尝试重新进入全屏（只针对 viewPanel）
    setTimeout(() => {
      const panel = document.getElementById('viewPanel')!
      if (document.fullscreenElement !== panel) {
        panel.requestFullscreen?.().catch((err: any) => {
          console.warn('viewPanel 全屏失败：', err);
        });
      }
    }, 300);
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
  height: 100.2%;
  width: 100%;
  position: relative;
  margin-top: 0.2em;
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
  bottom: 4rem;
  right: 12.7rem;
  z-index: 9999;
  padding: 6px 8px;
  border-radius: 6px;
  background-color: rgba(0,0,0,0.4);
  backdrop-filter: blur(4px);
  box-shadow: 0 0 8px rgba(0,234,255,0.2);

  transition: bottom 0.3s ease, right 0.3s ease;
}

/* Element Plus 强制宽度 */
.date-picker :deep(.el-input) {
  width: 100px !important;
}

/* ----------------- 全屏模式 ----------------- */
/* 当 #viewPanel 打上 .is-fullscreen 就切换样式 */
#viewPanel.is-fullscreen .date-picker-wrapper {
  position: fixed !important;
  bottom: 4rem !important;     /* 全屏时的上边距 */
  right: 38rem !important;   /* 全屏时的右边距，根据需要调节 */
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
.glb-button-wrapper {
  position: absolute;
  top: -0.3em;
  left: 7rem;
  z-index: 9999;
}

.glb-button {
  display: inline-block;
  padding: 5px 10px;
  font-size: 10px;
  font-weight: bold;
  color: #00eaff;
  background-color: rgba(0, 0, 50, 0.6);
  border: 1px solid #00eaff;
  border-radius: 6px;
  text-align: center;
  cursor: pointer;
  box-shadow: 0 0 6px rgba(0, 234, 255, 0.6);
  transition: all 0.3s ease;
}

.glb-button:hover {
  background-color: rgba(0, 234, 255, 0.15);
  color: #ffd04b;
  box-shadow: 0 0 14px #00eaff;
}

</style>
