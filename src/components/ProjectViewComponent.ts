import {ref, Ref } from "vue";


export interface Tree {
    label: string;
    children?: Tree[];
    id: number|string;
    checked?: boolean;
}

export class ProjectViewComponent
{
    static ModelData:Ref<Tree[]>=ref<Tree[]>([])

    static SpaceTreeCheckIDs = ref([]);

    static SpaceTreeExpandedIDs = ref([]);

    static modelTree

    static  treeHeight:Ref<number>
}


