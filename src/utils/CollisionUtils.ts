import { App } from "../App";
import { ElementData } from "../data/ElementData";
import { Box3 } from "three";


export interface Point {
    x: number;
    y: number;
    z: number;
}

export interface Triangle {
    p1: Point;
    p2: Point;
    p3: Point;
}



export class CollisionUtils {


    

    /**
     * 包围盒碰撞
     * @param element 
     * @returns 
     */
    public static boxCollision(element: ElementData): ElementData[] {
        let boxCollisionDatas: ElementData[] = []
        for (const model of App.scene.mapModels.values()) {
            for (const ele of model.allElementData.values()) {
                if (ele.id != element.id && this.intersectAABB(element.boundingBox, ele.boundingBox)) {
                    boxCollisionDatas.push(ele)
                }
            }
        }
        return boxCollisionDatas
    }


    /**
     * 实体碰撞
     * @param element 
     * @returns 
     */
    public static elementCollision(element: ElementData): ElementData[] {
        console.time("碰撞测试时间")
        let boxCollisionDatas: ElementData[] = []
        for (const model of App.scene.mapModels.values()) {
            for (const ele of model.allElementData.values()) {

                if(ele.uuid=="80c6b7e4-2dd7-4a4e-ae16-489c86c3eac2-000b3cb3")
                {
                    console.log("test")
                }

                if (ele.id != element.id) {

                    if(element.boundingBox.containsBox(ele.boundingBox)||element.boundingBox.intersectsBox(ele.boundingBox))
                    {
                        if(element.elementCollision(ele))
                        {
                            App.scene.showBox3(ele.boundingBox)
                            boxCollisionDatas.push(ele)
                        }
                    }

                   
                }
            }
        }
        console.timeEnd("碰撞测试时间")
        return boxCollisionDatas
    }


    public static intersectAABB(aabb: Box3, target: Box3): boolean {

        let min = Math.max(aabb.min.x, target.min.x),
            max = Math.min(aabb.max.x, target.max.x);
        if (min > max) {

            return false;

        }

        min = Math.max(aabb.min.y, target.min.y);
        max = Math.min(aabb.max.y, target.max.y);

        if (min > max) {

            return false;

        }

        min = Math.max(aabb.min.z, target.min.z);
        max = Math.min(aabb.max.z, target.max.z);

        if (min > max) {

            return false;

        }

        return true;

    }


    // 计算两个向量的叉积
    private static crossProduct(a: Point, b: Point): Point {
        return {
            x: a.y * b.z - a.z * b.y,
            y: a.z * b.x - a.x * b.z,
            z: a.x * b.y - a.y * b.x,
        };
    }

    // 计算两个点之间的向量
    private static vectorBetweenPoints(a: Point, b: Point): Point {
        return {
            x: b.x - a.x,
            y: b.y - a.y,
            z: b.z - a.z,
        };
    }

    // 检查点是否在三角形内部
    private static isPointInTriangle(point: Point, triangle: Triangle): boolean {
        const edge1 = this.vectorBetweenPoints(triangle.p1, triangle.p2);
        const edge2 = this.vectorBetweenPoints(triangle.p2, triangle.p3);
        const edge3 = this.vectorBetweenPoints(triangle.p3, triangle.p1);

        const c0 = this.crossProduct(edge1, this.vectorBetweenPoints(triangle.p1, point));
        const c1 = this.crossProduct(edge2, this.vectorBetweenPoints(triangle.p2, point));
        const c2 = this.crossProduct(edge3, this.vectorBetweenPoints(triangle.p3, point));

        return (
            (c0.x >= 0 && c1.x >= 0 && c2.x >= 0) ||
            (c0.x <= 0 && c1.x <= 0 && c2.x <= 0)
        );
    }

    // 判断两个三角形是否相交
    public static areTrianglesIntersecting(triangle1: Triangle, triangle2: Triangle): boolean {
        // 检查三角形1的每个顶点是否在三角形2内部
        if (
            this.isPointInTriangle(triangle1.p1, triangle2) ||
            this.isPointInTriangle(triangle1.p2, triangle2) ||
            this.isPointInTriangle(triangle1.p3, triangle2)
        ) {
            return true;
        }

        // 检查三角形2的每个顶点是否在三角形1内部
        if (
            this.isPointInTriangle(triangle2.p1, triangle1) ||
            this.isPointInTriangle(triangle2.p2, triangle1) ||
            this.isPointInTriangle(triangle2.p3, triangle1)
        ) {
            return true;
        }

        // 如果没有顶点在另一个三角形内部，则检查边是否相交
        const edges1 = [
            [triangle1.p1, triangle1.p2],
            [triangle1.p2, triangle1.p3],
            [triangle1.p3, triangle1.p1],
        ];

        const edges2 = [
            [triangle2.p1, triangle2.p2],
            [triangle2.p2, triangle2.p3],
            [triangle2.p3, triangle2.p1],
        ];

        for (const edge1 of edges1) {
            for (const edge2 of edges2) {
                const v1 = this.vectorBetweenPoints(edge1[0], edge1[1]);
                const v2 = this.vectorBetweenPoints(edge2[0], edge2[1]);
                const cross = this.crossProduct(v1, v2);

                if (
                    Math.abs(cross.x) < 1e-6 &&
                    Math.abs(cross.y) < 1e-6 &&
                    Math.abs(cross.z) < 1e-6
                ) {
                    // 边平行，继续检查下一对边
                    continue;
                }

                // 计算相交点的参数
                const t1 = this.vectorBetweenPoints(edge2[0], triangle1.p1);
                const t2 = this.crossProduct(t1, v2);
                const t3 = this.crossProduct(v1, v2);

                const u = t2.x / t3.x;
                const v = t2.y / t3.y;

                if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
                    return true;
                }
            }
        }

        // 如果没有相交点，三角形不相交
        return false;
    }


}

window["CollisionUtils"]=CollisionUtils

