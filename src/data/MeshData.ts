import { Box3, Color, Matrix4, Mesh } from "three";


export  interface MeshData {
    matrix:Matrix4;
    show:boolean;
    color:Color;
    mesh: Mesh;
    boundingBox:Box3;
    computeBoundingSphere();
    dispose();
}

