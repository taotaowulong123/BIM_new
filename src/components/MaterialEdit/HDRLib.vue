
<template>
    <el-dialog v-model="dialogVisible" title="参数设置" >
        <el-scrollbar height="520px">
            <el-row>
                <el-col v-for="(image, index) in hdrList" :key="index" :span="8">
                    <div class="card-container">
                        <el-card :body-style="{ padding: '0' }" shadow="hover" @click="changeHDR($event, image)">
                            <!-- <el-image :src="image.previewUrl" fit="cover"></el-image> -->
                            <img :src="image.previewUrl" class="image" />
                            <div style="padding: 10px">{{ image.name }}</div>
                        </el-card>
                    </div>
                </el-col>
            </el-row>
        </el-scrollbar>
        <el-pagination layout="prev, pager, next" :current-page="query.pageIndex" :page-size="query.pageSize"
            :total="pageTotal" @current-change="handlePageChange"></el-pagination>

        <!-- <template #footer>
            <span class="dialog-footer">
                <el-button @click=BtnCancel_OnClick>取 消</el-button>
                <el-button type="primary" @click=BtnConfirm_OnClick>确认</el-button>

            </span>
        </template> -->
    </el-dialog>
</template>

<script setup lang='ts'>
import { App } from '../../App';
import { HDRData, MateriaUtils } from '../../utils/MateriaUtils';
import { reactive, ref } from 'vue';
import { MaterialEditMenuComponent } from './MaterialEditMenuComponent';

let alHDRList = [];
const hdrList = ref([]);
fetch("./hdr/hdr.json").then((response)=>{
    return response.json();
}).then((datas)=>{
    // if (datas && datas.length > 0) {
    //     for (const data of datas) {
    //         if (data.id) {
    //             MateriaUtils.hdrDataMap.set(data.id, data)
    //         }
    //     }
    // }
    pageTotal.value=datas.length
    alHDRList=datas
    handlePageChange(1)
    //App.scene.initEnvironment(datas[0])
})

const changeHDR = (event, data: HDRData) => {
    App.scene.initEnvironment(data).then(()=>{
        MaterialEditMenuComponent.editMenuComponent.value.showEnvironmentlData();
    })
}

const dialogVisible = ref(false)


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
    hdrList.value=alHDRList.slice(start, end);
};

defineExpose({
    dialogVisible
})
</script>


<style scoped>
.card-container {
    margin-bottom: 10px;
    margin-left: 10px;
    margin-right: 10px;
}

.image {
    width: 285px;
    height: 214px;
    display: block;
}
</style>