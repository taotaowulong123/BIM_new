<template>
    <div class="editMenu" v-if="dialogVisible">
        <el-tabs v-model="activeName" type="border-card" tab-position='left'>
            <el-tab-pane name="first">
                <template #label>
                    <el-tooltip effect="dark" content="灯光环境" placement="right">
                        <span class="custom-tabs-label">
                            <el-icon>
                                <Opportunity />
                            </el-icon>
                        </span>
                    </el-tooltip>
                </template>
                <EnvironmentEdit ref="environmentEditRef"></EnvironmentEdit>
            </el-tab-pane>
            <el-tab-pane name="second">
                <template #label>
                    <el-tooltip effect="dark" content="材质库" placement="right">
                        <span class="custom-tabs-label">
                            <el-icon>
                                <Tickets />
                            </el-icon>
                        </span>
                    </el-tooltip>
                </template>
                <MaterialLib></MaterialLib>
            </el-tab-pane>
        </el-tabs>

    </div>
</template>

<script setup lang="ts">
import { ref,onMounted ,nextTick} from 'vue';
import { Opportunity,Tickets
 } from '@element-plus/icons-vue'
import EnvironmentEdit from './EnvironmentEdit.vue';
import MaterialLib from './MaterialLib.vue';
const dialogVisible = ref(false)
const activeName = ref('first')

const environmentEditRef = ref();

const showEnvironmentlData = () => {
nextTick(() => {
    if(environmentEditRef.value)
    {
        environmentEditRef.value.showEnvironmentData()
    }
    else
    {
        showEnvironmentlData()
    }
});
}

onMounted(() => {
   
});




defineExpose({
    dialogVisible,
    showEnvironmentlData
})

</script>

<style>
.editMenu {
    position: absolute;
    left: 0;
    width: 350px;
    height: 100%;
    background-color: #4b4b4b;
    padding: 0px;
}



.editMenu .el-tabs--left.el-tabs--border-card .el-tabs__item.is-left.is-active {
    border-color: transparent;
    border-top-color: #4b4b4b;
    border-bottom-color: #4b4b4b;
    background-color: #4b4b4b;
}

.editMenu .el-tabs__nav-scroll {
    overflow: hidden;
    background: #2c2c2c;
    width: 40px;
}

.editMenu .el-tabs--left .el-tabs__header.is-left {
    float: left;
    margin-bottom: 0;
    margin-right: 3px;
}

.custom-tabs-label .el-icon {
  margin-left: -7px;
}

</style>