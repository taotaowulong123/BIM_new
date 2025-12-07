import { ElementData } from "@/data/ElementData";
import { ThreeController } from "@/sence/ThreeController";
import { Ref } from "vue";

export class ModelToolbarData
{
    static modelToolComponent: Ref<ModelToolComponent>
}

export interface ModelToolComponent
{
    dialogVisible:boolean;
    showModelData(model:ElementData,threeController :ThreeController)
}
