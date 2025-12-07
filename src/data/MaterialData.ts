import { ShaderUtils } from "../utils/ShaderUtils";
import * as THREE from "three";
import { MeshStandardMaterial, Material, ShaderLib, Color, Matrix4 } from "three";


// 1. 定义一个剪裁平面数组
const myPlanes = [
    // 剪裁 x 轴负半轴
    new THREE.Plane(new THREE.Vector3(-1, 0, 0), -2),
    // 剪裁 y 轴负半轴
    new THREE.Plane(new THREE.Vector3(0, -1, 0), -2),
    // 剪裁 z 轴负半轴
    new THREE.Plane(new THREE.Vector3(0, 0, -1), -2),
  ]

const uniforms = {
    myClippingPlanes: {
      value: myPlanes.map(plane => new THREE.Vector4().fromArray(plane.normal.toArray().concat(plane.constant)))
    }
  }

export class MaterialData
{

    private static _normalMaterial: MeshStandardMaterial

    public static get normalMaterial(): MeshStandardMaterial {
        if (this._normalMaterial == null) {
            this._normalMaterial = new MeshStandardMaterial();
            this._normalMaterial.name="batchColorMaterial"
        }
        return this._normalMaterial;
    }



    private static _pickMaterial: THREE.Material

    public static get pickMaterial(): THREE.Material {
        // if (this._pickMaterial == null) {
        //     this._pickMaterial =new THREE.ShaderMaterial({
        //         vertexShader: pick_vertex,
        //         fragmentShader:pick_frag,
        //     });
        // }

        if (this._pickMaterial == null) {
            this._pickMaterial=new THREE.MeshBasicMaterial()
            ShaderUtils.pickShader(this._pickMaterial)
        }
        return this._pickMaterial;
    }



    private static _depthMaterial: THREE.Material

    public static get depthMaterial(): THREE.Material {
        // if (this._pickMaterial == null) {
        //     this._pickMaterial =new THREE.ShaderMaterial({
        //         vertexShader: pick_vertex,
        //         fragmentShader:pick_frag,
        //     });
        // }

        if (this._depthMaterial == null) {
            this._depthMaterial=new THREE.MeshBasicMaterial()
            ShaderUtils.depethShader(this._depthMaterial)
        }
        return this._depthMaterial;
    }

    private static _depthMaterial2: THREE.Material

    public static get depthMaterial2(): THREE.Material {
        // if (this._pickMaterial == null) {
        //     this._pickMaterial =new THREE.ShaderMaterial({
        //         vertexShader: pick_vertex,
        //         fragmentShader:pick_frag,
        //     });
        // }

        if (this._depthMaterial2 == null) {
            this._depthMaterial2=new THREE.MeshDepthMaterial({
                depthPacking: THREE.RGBADepthPacking
            });
        }
        return this._depthMaterial2;
    }


    private static _zeroMatrix4: Matrix4
    public static get zeroMatrix4(): Matrix4 {
        if (this._zeroMatrix4 == null) {
            this._zeroMatrix4 = new Matrix4();
            this._zeroMatrix4.set(0,0,0,0,
                                  0,0,0,0,
                                  0,0,0,0,
                                  0,0,0,0)
        }
        return this._zeroMatrix4;
    }

    private static _normalColor: Color

    public static get normalColor(): Color {
        if (this._normalColor == null) {
            this._normalColor = new Color(1, 1, 1);
        }
        return this._normalColor;
    }


    private static _selColor: Color

    public static get selColor(): Color {
        if (this._selColor == null) {
            this._selColor = new Color(1, 0, 0);
        }
        return this._selColor;
    }
}
