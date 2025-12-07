import { Color, MeshStandardMaterial } from "three";


export interface BatchStandardMaterial  extends MeshStandardMaterial
{
    setHighlightedBatchId(id :number);
    setHighlightColor(highlightColor:Color);
    setVisable(value:boolean)
}