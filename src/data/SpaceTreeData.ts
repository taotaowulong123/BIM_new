import { ElementData } from "./ElementData";




//楼层数据
export class LevelData {
    public name: string;
    public elevation: number;
    public categoryDataMap: Map<string, CategoryData>
}

//类别数据
export class CategoryData {
    public name: string;
    public elementDataMap: Map<number, ElementData>
}