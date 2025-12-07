import { Ref } from "vue";
import {LayoutConfig} from "golden-layout";

export interface GlayoutData
{
    addGLComponent(componentType: string, title: string,id:string) :any
    focusComponent( title: string);
    loadGLLayout(layoutConfig:LayoutConfig)
    getLayoutConfig():LayoutConfig
    getTitleByElement(ele:Element)
}

export interface GlComponentData
{
    setPosAndSize(
        left: number,
        top: number,
        width: number,
        height: number
    )
    setVisibility (visible: boolean)
    setZIndex (value: string)
    getElement ():HTMLElement
}


export class Components
{
    static GLayoutRoot: Ref<GlayoutData>
}