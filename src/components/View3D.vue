<template>
  <div id="container" tabindex="1" @dragover="allowDrop($event, false)">
    <!-- ✅ 自定义 loading 动画 -->
    <div v-if="View3DComponent.showLoading.value" class="custom-loading">
      <div class="spinner"></div>
      <p class="loading-text">{{ View3DComponent.loadingText.value }}... {{ View3DComponent.loadingProgress.value }}%</p>
    </div>

    <!-- 原有内容保持不变 -->
    <Toolbar ref="toolbarComponentRef" @dragover="allowDrop($event, true)" />
    <RenderStatsOverlay />
    <MaterialComponent ref="materialComponentRef" @dragover="allowDrop($event, true)" />
    <ModelComponent ref="modelComponentRef" @dragover="allowDrop($event, true)" />
    <ModelToolbar ref="modelToolbarComponentRef" @dragover="allowDrop($event, true)" />
    <MaterialEditMenu ref="materialEditMenuRef" @dragover="allowDrop($event, true)" />
    <ModelEditMenu ref="modelEditMenuRef" @dragover="allowDrop($event, true)" />
  </div>
</template>


<script setup lang="ts">
import { App } from "../App";
import { defineAsyncComponent, onMounted, onBeforeUnmount, ref } from "vue";
import { View3DComponent } from './View3DComponent';
import { ToolBarComponent,ToolBarData} from "./ToolBarComponent";

import { MaterialComponentData, MaterialData } from "./MaterialEdit/MaterialComponentData";
import { ModelComponentData, ModelData } from "./ModelEdit/ModelComponentData";
import { ModelToolbarData, ModelToolComponent } from "./ModelEdit/ModelToolbarData";
import { MaterialEditMenuComponent, MaterialEditMenuData } from "./MaterialEdit/MaterialEditMenuComponent";
import { ModelEditMenuComponent, ModelEditMenuData } from "./ModelEdit/ModelEditMenuComponent";

const Toolbar = defineAsyncComponent(() => import('./Toolbar.vue'))
const RenderStatsOverlay = defineAsyncComponent(() => import('./RenderStatsOverlay.vue'))
const toolbarComponentRef = ref<ToolBarData>();
ToolBarComponent.component=toolbarComponentRef

const MaterialComponent = defineAsyncComponent(() => import('./MaterialEdit/MaterialComponent.vue'))
const materialComponentRef = ref<MaterialData>();
MaterialComponentData.materialComponent = materialComponentRef;

const ModelComponent = defineAsyncComponent(() => import('./ModelEdit/ModelComponent.vue'))
const modelComponentRef = ref<ModelData>();
ModelComponentData.modelComponent = modelComponentRef;

const MaterialEditMenu = defineAsyncComponent(() => import('./MaterialEdit/MaterialEditMenu.vue'))
const materialEditMenuRef = ref<MaterialEditMenuData>();
MaterialEditMenuComponent.editMenuComponent = materialEditMenuRef

const ModelEditMenu = defineAsyncComponent(() => import('./ModelEdit/ModelEditMenu.vue'))
const modelEditMenuRef = ref<ModelEditMenuData>();
ModelEditMenuComponent.editMenuComponent = modelEditMenuRef

const modelToolbarComponentRef = ref<ModelToolComponent>();
const ModelToolbar = defineAsyncComponent(() => import('./ModelEdit/ModelToolbar.vue'))
ModelToolbarData.modelToolComponent = modelToolbarComponentRef;
let Scene;
onMounted(() => {
  let container = document.getElementById("container");
  let app= new App(container);


  // if (App.scene.css2dRenderer) {
  //   App.scene.css2dRenderer.domElement.classList.add("css2dRenderer");
  //   container.appendChild(App.scene.css2dRenderer.domElement);
  // }
});

onBeforeUnmount(() => {
  if (App.scene) {
    App.scene.clearModel();
  }
});

const allowDrop = (event, stop) => {
  if (stop) {
    event.stopPropagation();
  }
  else {
    event.preventDefault();
  }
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
<style scoped>
#container {
  position: absolute;
  width: 100%;
  height: 100%;
}

/* .css2dRenderer {
    position: absolute;
    top: 0px;
    left: 0px;
    pointer-events: none;
  } */

.videoClick {
  position: absolute;
  top: 2%;
  left: 50%;
}
.custom-loading {
  position: absolute;
  inset: 0;
  z-index: 9999;
  background-color: rgba(0, 10, 30, 0.6); /* 深蓝遮罩 */
  backdrop-filter: blur(2px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(0, 234, 255, 0.4);
  border-top: 3px solid #00eaff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.loading-text {
  margin-top: 10px;
  color: #00eaff;
  font-size: 14px;
  text-shadow: 0 0 6px rgba(0, 234, 255, 0.6);
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

</style>
