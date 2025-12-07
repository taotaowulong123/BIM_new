<template>
    <div class="material-list-wrapper">
        <el-scrollbar>
            <div class="material-list">
                <div class="material-item-container" v-for="(item) in modelList" :key="item.index" >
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
import { Mesh, Vector3 } from "three";
import { reactive, ref } from 'vue'
import { ElementData } from "../../data/ElementData";
import { ModelEditOperation } from "../../operation/ModelEditOperation";
import { ModelUtils } from "../../utils/ModelUtils";


let allModelList = [];
const modelList = ref([]);
fetch("./model/model.json").then((response)=>{
    return response.json();
}).then((datas)=>{
    allModelList=datas
    pageTotal.value=datas.length
    handlePageChange(1)
})




const pageTotal = ref();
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
    modelList.value=allModelList.slice(start, end);
};


const drag = (event) => {
    event.preventDefault();
}


const dragend = (event, data) => {
    event.preventDefault();
    let intersectPoint = App.scene.raycaster.getIntersectPointByGPU(event);
    if(!intersectPoint)
    {
        return  
    }
    console.log(intersectPoint)
    App.scene.showPoint(intersectPoint.x,intersectPoint.y,intersectPoint.z)

    ModelUtils.insertExternalModel(data["modelUrl"],intersectPoint).then((element:ElementData)=>
    {
      if( ModelEditOperation.instance)
       {
        ModelEditOperation.instance.setElemet(element)
       }
       App.scene.enableRender()
    })
}


defineExpose({
})


</script>

<style>

</style>