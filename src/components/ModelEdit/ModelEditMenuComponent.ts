import { Mesh } from "three";
import { Ref } from "vue";

export class ModelEditMenuComponent
{
    static editMenuComponent: Ref<ModelEditMenuData>
}

export interface ModelEditMenuData
{
    dialogVisible:boolean;
}
