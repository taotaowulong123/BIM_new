<template>
    <div class="editMenu" v-if="dialogVisible">
        <el-tabs v-model="activeName" type="border-card" tab-position='left'>
            <el-tab-pane name="first">
                <template #label>
                    <el-tooltip effect="dark" content="材质库" placement="right">
                        <span class="custom-tabs-label">
                            <el-icon>
                                <Tickets />
                            </el-icon>
                        </span>
                    </el-tooltip>
                </template>
                <ModelLib></ModelLib>
            </el-tab-pane>
        </el-tabs>

    </div>
</template>

<script setup lang="ts">
import { ref,onMounted ,nextTick} from 'vue';
import { Tickets} from '@element-plus/icons-vue'
import ModelLib from './ModelLib.vue';
const dialogVisible = ref(false)
const activeName = ref('first')



onMounted(() => {

});




defineExpose({
    dialogVisible
})
</script>

<style>
</style>