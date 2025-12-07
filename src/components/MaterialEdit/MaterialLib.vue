<template>
    <div class="material-list-wrapper">
        <el-scrollbar>
            <div class="material-list">
                <div class="material-item-container" v-for="(item) in materialList" :key="item.materialId">
                    <div class="material-item-wp">
                        <div class="material-item">
                            <div class="preview-img-wrap">
                                <img class="previewImg" :alt="item.name" :src="item.previewUrl" :draggable="true" 
                                  @drag="drag($event)" @dragend="dragend($event, item)" />
                                <div class="preview-img-cover"></div>
                            </div>
                        </div>
                    </div>
                    <div class="title">
                        {{ item.name }}
                    </div>
                </div>
            </div>
        </el-scrollbar>
        <div class="pagination-container">
            <el-pagination layout="prev, pager, next" :current-page="query.pageIndex" :page-size="query.pageSize"
                :total="pageTotal" @current-change="handlePageChange"></el-pagination>
        </div>
    </div>
</template>
  
<script lang="ts" setup>
import { App } from "../../App";
import * as THREE from "three";
import { Mesh } from "three";
import { reactive, ref } from 'vue'
import { MateriaUtils, PBRData } from "../../utils/MateriaUtils";
//let materialSaveDataMap:Map<string,MaterialSaveData>=new Map();


let allMaterialList = [];
const materialList = ref([]);
fetch("./pbr/pbr.json").then((response)=>{
    return response.json();
}).then((datas)=>{
    if (datas && datas.length > 0) {
        for (const data of datas) {
            data.previewUrl=data.path+data.previewUrl
        }
    }
    allMaterialList=datas
    pageTotal.value=datas.length
    handlePageChange(1)
})




const pageTotal = ref(0);
const query = reactive({
    address: '',
    name: '',
    pageIndex: 1,
    pageSize: 20
});
// 分页导航
const handlePageChange = (val: number) => {
    query.pageIndex = val;
    let start = (query.pageIndex - 1) * query.pageSize < 0 ? 0 : (query.pageIndex - 1) * query.pageSize
    let end = query.pageIndex * query.pageSize > pageTotal.value ? pageTotal.value : query.pageIndex * query.pageSize
    materialList.value=allMaterialList.slice(start, end);
};


const drag = (event) => {
    event.preventDefault();
}
const dragend = (event, data: PBRData) => {
    event.preventDefault();
    let mesh = App.scene.raycaster.getIntersectMesh(event);
    if (mesh) {
        console.log("替换材质id" +data.materialId)
        MateriaUtils.changePBRMaterial(mesh.mesh,mesh.id,data)
    }
}


defineExpose({
})


</script>

<style>
.material-list-wrapper {
    height: 100%;
    display: flex;
    flex-direction: column;
    height: calc(100vh - 65px);
    -webkit-touch-callout: none; /* iOS Safari */
    -webkit-user-select: none; /* Safari */
     -khtml-user-select: none; /* Konqueror HTML */
       -moz-user-select: none; /* Firefox */
        -ms-user-select: none; /* Internet Explorer/Edge */
            user-select: none; /* Chrome和其他现代浏览器 */
}

.material-item-container {
    height: 155px;
    width: 120px;
}

.material-list-wrapper .material-list {
    position: relative;
    flex-grow: 1;
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: space-between;
    align-content: flex-start;
    padding: 1px 5px 1px 1px;
    overflow-y: auto;
}

.material-item-wp .material-item.active {
    border: 1px solid #1a7afb;
}



.material-item-wp .material-item,
.material-item-wp .material-item .preview-img-wrap {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 125px;
    width: 120px;

}

.title {
    width: 100%;
    height: 22px;
    padding: 0 10px;
    box-sizing: border-box;
    text-align: center;
    font-size: 12px;
    color: #ddd;
    line-height: 22px;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: default
}

.pagination-container {
    display: flex;
    justify-content: center;
}

.el-pagination {
    --el-pagination-font-size: 14px;
    --el-pagination-bg-color: #96424200;
    --el-pagination-text-color: #ffffff;
    --el-pagination-border-radius: 3px;
    --el-pagination-button-color: #ffffff;
    --el-pagination-button-width: 32px;
    --el-pagination-button-height: 32px;
    --el-pagination-button-disabled-color: #7a7a7a;
    --el-pagination-button-disabled-bg-color: #12121200;
    --el-pagination-button-bg-color: #075fe3;
    --el-pagination-hover-color: var(--el-color-primary);
    --el-pagination-height-extra-small: 24px;
    --el-pagination-line-height-extra-small: var(--el-pagination-height-extra-small);
    white-space: nowrap;
    padding: 2px 5px;
    color: var(--el-pagination-text-color);
    font-weight: 400;
    display: flex;
    align-items: center;
}

.material-item-wp {
    width: 125px;
    margin-bottom: 5px;
    text-transform: none;
}

.previewImg {
    max-width: 100%;
    max-height: 100%;
    width: auto;
    height: auto;
    cursor: pointer;
    border-radius: 6px;
}

.preview-img-wrap:focus,
.preview-img-wrap:hover {
    box-shadow: 0 0 5px #999;
    border: 1px solid #1a7afb;
}

.preview-img-wrap:active {
    cursor: grabbing;
}

.preview-img-wrap:-moz-drag-over {
    cursor: grabbing;
}


</style>