import { Ref } from "vue";

export class OpenTilesComponent
{
    static  OpenTiles: Ref<OpenTilesData | undefined>
}


export interface OpenTilesData
{
    dialogVisible:boolean
}

