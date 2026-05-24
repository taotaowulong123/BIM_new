<template>
  <div id="treeData">
          <el-tree-v2
               ref="modelTree"
              :height="treeHeight"
              :data="localizedModelData"
              :props="defaultProps"
              @node-click="handleNodeClick"
              @check-change="onCheck"
              node-key="id"
              show-checkbox
              :default-expanded-keys="[0]"
              :default-checked-keys=ProjectViewComponent.SpaceTreeCheckIDs.value
           />
    </div>
</template>

<script lang="ts" setup>
import { App } from "../App";
import { onMounted, onBeforeUnmount, ref, computed } from "vue";
import { useI18n } from "vue-i18n";
import { ProjectViewComponent, Tree } from "./ProjectViewComponent";
import { translateCategory } from "../i18n";

const { t, locale } = useI18n();

const defaultProps = {
    children: "children",
    label: "label",
};
const treeHeight=ref(400)
const modelTree = ref();
let resizeObserver: ResizeObserver | null = null;

// 在树渲染时动态把节点 label 替换为本地化文案，原 label 留作回退
const localizeTree = (nodes: Tree[]): any[] => {
  if (!nodes) return [];
  return nodes.map(n => ({
    ...n,
    label: translateCategory(n.label),
    children: n.children ? localizeTree(n.children) : n.children,
  }));
};

const localizedModelData = computed(() => {
  // 依赖 locale 以触发重算
  void locale.value;
  return localizeTree(ProjectViewComponent.ModelData.value);
});

onMounted(() => {
  const el = document.getElementById('treeData');
  if (el) {
    treeHeight.value = el.clientHeight;
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        treeHeight.value = entry.contentRect.height;
      }
    });
    resizeObserver.observe(el);
  }
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
});

ProjectViewComponent.treeHeight=treeHeight;
ProjectViewComponent.modelTree=modelTree
const onCheck = (data: Tree, checked: boolean) => {
  let showIds = modelTree.value.getCheckedKeys()
  if (showIds.length == 0) {
    for (const model of App.scene.mapModels.values()) {
      for (const ele of model.allElementData.values()) {
        ele.show = false;
      }
    }
    App.scene.enableRender()
    return;
  }  // 如果没有节点被勾选,这些元素不被显示
  let setIds: Set<number> = new Set();
  for (const id of showIds) {
    setIds.add(id);
  }  // 将每个勾选的节点 ID 添加到 setIds 集合中
  for (const model of App.scene.mapModels.values()) {
    for (const ele of model.allElementData.values()) {
      if (!setIds.has(ele.id)) {
        ele.show=false;
      }
      else
      {
        ele.show=true;
      }
    }
  }
  App.scene.enableRender()
};


const handleNodeClick = (data: Tree) => {
  if (data.children == null || data.children.length == 0) {


  }
};

// let ModelDataUI: Tree[] = [
//   {
//     id: 0,
//     label: "模型列表",
//     children: [],
//   },
// ];
// ProjectViewComponent.ModelData.value = ModelDataUI;
</script>

<style>
#treeData {
  height: 100%;
  background-color: transparent;
  padding: 0 4px;
  box-sizing: border-box;
  overflow: hidden;
}

/* 主体树结构颜色 */
.el-tree {
  color: #00eaff !important;
  background-color: transparent !important;
  font-size: 13px;
}

/* 树节点文字 */
.el-tree-node__label {
  width: auto;
  font-size: 12px;
  line-height: 20px;
  letter-spacing: 1px;
  color: #00eaff;
}

/* 每个节点行 */
.el-tree-node__content {
  display: flex;
  align-items: center;
  height: 26px;
  padding: 0 6px;
  border-left: 2px solid transparent;
  transition: background-color 0.3s, border-color 0.3s;
}

/* hover 效果：发光背景 + 左边高亮线 */
.el-tree-node__content:hover {
  background-color: rgba(0, 234, 255, 0.1) !important;
  border-left: 2px solid #00eaff;
}

/* 选中节点高亮 */
.el-tree-node:focus > .el-tree-node__content {
  background-color: rgba(0, 234, 255, 0.15) !important;
  border-left: 2px solid #00eaff;
}

/* 复选框颜色 */
:deep(.el-checkbox__inner) {
  background-color: transparent;
  border: 1px solid #00eaff;
}
:deep(.el-checkbox__inner::after) {
  border-color: #00eaff;
}
:deep(.el-checkbox.is-checked .el-checkbox__inner) {
  background-color: #00eaff;
  border-color: #00eaff;
}

/* 暂无数据提示文字 */
.el-tree__empty-block {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100% !important;
}
.el-tree__empty-text {
  color: rgba(0, 234, 255, 0.5) !important;
  font-size: 13px;
  text-shadow: 0 0 4px rgba(0, 234, 255, 0.3);
}

</style>
