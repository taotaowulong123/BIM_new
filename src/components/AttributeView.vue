<template>
  <div class="attributeView">
    <el-scrollbar>
        <el-collapse v-model="activeNames">
          <el-collapse-item v-for="(item, index) in attributes" :title="item.name" :name="item.name">
            <table class="gridtable">
              <tr v-for="(attribute) in item.attributes">
                <td>{{ attribute.name }}</td>
                <td>{{ attribute.value }}</td>
              </tr>
            </table>
          </el-collapse-item>
        </el-collapse>
   </el-scrollbar>
  </div>
</template>

<script setup lang="ts">
import { ElementData } from '../data/ElementData';
import { onMounted, ref } from 'vue';
import { AttributeViewComponent } from './AttributeViewComponent';

const attributes = ref([])
const activeNames = ref([])


onMounted(() => {
  AttributeViewComponent.showElementData = showElementData;

  // ✅ 初始化空框架结构
  attributes.value = [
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

  activeNames.value = ["基础数据", "约束"];
});



const showElementData = (element: ElementData | null) => {
  activeNames.value = [];
  attributes.value = [];

  // ✅ 若无 element 或无 useData，只清空值但保留结构
  if (!element || !element.useData) {
    attributes.value = [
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
    activeNames.value = ["基础数据", "约束"];
    return;
  }

  // ✅ 正常构建属性填充流程
  let datas = [];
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
    activeNames.value.push("基础数据");
  }

  if (element.useData.Parameters) {
    for (let group of element.useData.Parameters) {
      datas.push({ name: group.GroupName, attributes: group.Parameters });
      activeNames.value.push(group.GroupName);
    }
  }

  attributes.value = datas;
};





</script>


<style scoped>
.attributeView {
  margin-left: 0px;
  height: 100%;
  background-color: transparent;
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
  font-family: 'Times New Roman', serif; /* ✅ 设置罗马字体 */
}

.gridtable td {
  padding: 4px 8px;
  border: 1px solid #00cfff;
  background-color: rgba(0, 30, 60, 0.4);
  word-wrap: break-word;
  font-family: 'Times New Roman', serif; /* ✅ 确保 td 也使用罗马体 */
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

</style>



