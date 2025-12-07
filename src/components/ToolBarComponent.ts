import { Ref } from "vue";

export class ToolBarComponent
{
    static component: Ref<ToolBarData>
}

export interface ToolBarData
{
  showToolbar(name:string,add:boolean)
}