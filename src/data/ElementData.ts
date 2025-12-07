import { App } from "../App";
import { CollisionUtils, Triangle ,Point} from "../utils/CollisionUtils";
import { Box3, BufferAttribute, Color, Euler, Matrix4, Quaternion, Vector3 } from "three";
import { BatchData } from "./BatchData";
import { ElementCachelData } from "./ElememtSaveData";
import { InstanceData } from "./InstanceData";
import { MeshData } from "./MeshData";
import { ModelData } from "./ModelData";
import * as THREE from "three";


/**
 * 基础元素，理解为对应revit中一个element
 */
export class ElementData {

    //id从1开始增加
    public static id: number=1


    public readonly id: number;
    public name: string;
    public useData: any;

    public uuid: string;


    private _meshDatas:MeshData[]
    private _show: boolean;
    private _color:Color=null;

    //包围盒
    private _boundingBox:Box3



    private _matrix: Matrix4;


    private _position : Vector3;
    private _euler :Euler ;
    private _quaternion :Quaternion;
    private _scale :Vector3;
    private _center  :Vector3;
    private _tempMatrix4 : Matrix4;
    private _tempVector3 : Vector3;

    private _model  :ModelData;

    private _url  :string;

    constructor(model:ModelData)
    {
        this.show=true;
        this._meshDatas=[]
        this.id=ElementData.id++;
        this._matrix=new Matrix4();
        this._tempMatrix4=new Matrix4();
        this._tempVector3=new Vector3();
        this._position= new Vector3(0,0,0);
        this._euler= new Euler(0,0,0);

        this._quaternion= new Quaternion(0,0,0,1);
        //let a= new Quaternion(0,0,0);
        // a.set()

        this._scale= new Vector3(1,1,1);
        // this._center= new Vector3(0,0,0);
        this._matrix.identity()
        this._model=model
    }


    public get url():string
    {
        return this._url
    }


    public set url(value:string)
    {
        this._url=value;
    }

    public get model():ModelData
    {
        return this._model
    }


    public set matrix(value:Matrix4)
    {
        this._matrix.copy(value)
        if(this._meshDatas)
        {
            for (const mesh of this._meshDatas) {
                mesh.matrix=value
            }
        }
    }
    public get matrix():Matrix4
    {
        return this._matrix
    }


    public get position():Vector3
    {
        return this._position
    }
    public multiplyPosition(value:Vector3)
    {
        this._position.add(value)
        this._tempMatrix4.identity();
        this._tempMatrix4.makeTranslation(value.x,value.y, value.z)
        this.matrix.premultiply(this._tempMatrix4)

        //value.applyMatrix4(this._model.matrix)
        this.center.x+=value.x
        this.center.y+=value.y
        this.center.z+=value.z
        this.updateMatrix()
        this.addCacheData();
    }



    public get euler():Euler
    {
        return this._euler
    }


    public get quaternion():Quaternion
    {
        return this._quaternion
    }
    public multiplyQuaternion(value:Quaternion)
    {

        // this._tempQuaternion.setFromRotationMatrix(this.model.invertMatrix)

        // value.multiply( this._tempQuaternion);

        // this._euler.setFromQuaternion(value)
        // let y= this._euler.y
        // this._euler.y=- this._euler.z
        // this._euler.z=y
        // value.setFromEuler( this._euler)
        this._quaternion.premultiply(value)

        // this._tempVector3.copy(this.center)
        // let center= this._tempVector3.applyMatrix4(this._model.invertMatrix)

        let center=this.center
        this._euler.setFromQuaternion(this._quaternion)
        this._tempMatrix4.identity();
        this._tempMatrix4.makeTranslation(-center.x, -center.y, -center.z)
        this.matrix.premultiply(this._tempMatrix4)
        this._tempMatrix4.identity();
        this._tempMatrix4.makeRotationFromQuaternion(value)
        this.matrix.premultiply(this._tempMatrix4)
        this._tempMatrix4.identity();
        this._tempMatrix4.makeTranslation(center.x, center.y, center.z)
        this.matrix.premultiply(this._tempMatrix4)
        this.updateMatrix()
        App.scene.showPoint(this.center.x, this.center.y, this.center.z)
        this.addCacheData();
    }

    public get scale():Vector3
    {
        return this._scale
    }
    public multiplyScale(value:Vector3)
    {


        // value.applyMatrix4(this._model.scaleMatrix)

        // this._tempVector3.copy(this.center)
        // let center= this._tempVector3.applyMatrix4(this._model.invertMatrix)

        this._scale.multiply(value)
        let center=this.center

        this._tempMatrix4.identity();
        this._tempMatrix4.makeTranslation(-center.x, -center.y, -center.z)
        this.matrix.premultiply(this._tempMatrix4)
        this._tempMatrix4.identity();
        this._tempMatrix4.makeScale(value.x, value.y, value.z)
        this.matrix.premultiply(this._tempMatrix4)
        this._tempMatrix4.identity();
        this._tempMatrix4.makeTranslation(center.x, center.y, center.z)
        this.matrix.premultiply(this._tempMatrix4)
        this.updateMatrix()
        this.addCacheData();
    }


    public updateMatrix()
    {
        for (const mesh of this._meshDatas) {
            mesh.matrix=this._matrix
        }

        if(this._boundingBox==null)
        {
            this._boundingBox=new Box3();
        }
        if (this._meshDatas) {
            this._boundingBox.makeEmpty()
            for (const mesh of this._meshDatas) {
                this._boundingBox.union(mesh.boundingBox)
            }
        }
    }


    private addCacheData()
    {
        if(!this._model.elememtCachelDataMap.has(this.id))
        {
            this._model.elememtCachelDataMap.set(this.id, new ElementCachelData())
        }
    }

    public set show(value:boolean)
    {
        if(this._show==value) return;
        this._show=value;
        if(this._meshDatas)
        {
            for (const mesh of this._meshDatas) {
                mesh.show=value
            }
        }
    }
    public get show():boolean
    {
        return this._show;
    }

    public set color(value:Color)
    {
        if(this._meshDatas)
        {
            for (const mesh of this._meshDatas) {
                mesh.color=value
            }
        }
    }
    public get color():Color
    {
        return this._color;
    }

    public addMeshData(mesh:MeshData)
    {
        this._meshDatas.push(mesh);
    }

    public replaceMeshData(oldMeshData:MeshData,newMeshData:MeshData )
    {
        let index = this._meshDatas.indexOf(oldMeshData);
        if (index !== -1) {
            this._meshDatas[index]=newMeshData
        }
        this._boundingBox=null
    }

    public set boundingBox(value:Box3)
    {
        this._boundingBox=value;
    }
    public get boundingBox():Box3
    {
        if(this._boundingBox==null)
        {
            if(this._meshDatas)
            {
                this._boundingBox=new Box3();
                for (const mesh of this._meshDatas) {
                    this._boundingBox.union(mesh.boundingBox)
                }
            }
        }
        return this._boundingBox;
    }

    public computeBoundingSphere()
    {
        if(this._meshDatas)
        {
            for (const mesh of this._meshDatas) {
                mesh.computeBoundingSphere()
            }
        }
    }





    public get center():Vector3
    {
        if(this._center==null)
        {
            this._center=new Vector3
            this.boundingBox.getCenter(this._center)
            //this._center.applyMatrix4(this._model.matrix)

        }
        return this._center
    }


    public get meshDatas():MeshData[]
    {
        return this._meshDatas;
    }


    public elementCollision(other:ElementData):boolean
    {
        if(!CollisionUtils.intersectAABB(other.boundingBox,this.boundingBox))
        {
            return false;
        }

        //判断三角面相交
        let triangles=this.triangles
        let otherTriangles=other.triangles

        for (let index = 0; index < triangles.length; index++) {
            const triangle1 = triangles[index];
            for (let j = 0; j < otherTriangles.length; j++) {
                const triangle2 = otherTriangles[j];
                if(CollisionUtils.areTrianglesIntersecting(triangle1,triangle2))
                {
                    return true;
                }
            }
        }

        //csg求交
        // let csgEntity=this.csgEntity
        // let otherCsgEntitys=other.csgEntity
        // let result =csgEntity.intersect(otherCsgEntitys)
        // if(result&&result.polygons.length>0)
        // {
        //     return true
        // }
        return false;
    }


    private _triangles:Triangle[]
    public get triangles():Triangle[]
    {
        if(this._triangles) return this._triangles
         //判断三角面相交
         let triangles:Triangle[]=[]
         let temp=new Vector3();
         for (const meshData of this._meshDatas) {
             if(meshData instanceof BatchData)
             {
                 let positions: BufferAttribute = meshData.mesh.geometry.attributes.position as BufferAttribute;
                 for (let i = 0; i < meshData.indexs.length/3; i++) {
                     const triangle1: Triangle = {
                         p1: { x: 0, y: 0, z: 0 },
                         p2: { x: 1, y: 0, z: 0 },
                         p3: { x: 0, y: 1, z: 0 },
                     };
                     let p1Index=meshData.indexs[3*i]
                     triangle1.p1.x=positions.getX(p1Index)
                     triangle1.p1.y=positions.getY(p1Index)
                     triangle1.p1.z=positions.getZ(p1Index)
                     let p2Index=meshData.indexs[3*i+1]
                     triangle1.p2.x=positions.getX(p2Index)
                     triangle1.p2.y=positions.getY(p2Index)
                     triangle1.p2.z=positions.getZ(p2Index)
                     let p3Index=meshData.indexs[3*i+2]
                     triangle1.p3.x=positions.getX(p3Index)
                     triangle1.p3.y=positions.getY(p3Index)
                     triangle1.p3.z=positions.getZ(p3Index)
                     triangles.push(triangle1)
                 }
             }
             if(meshData instanceof InstanceData)
             {
                 let positions: BufferAttribute = meshData.mesh.geometry.attributes.position as BufferAttribute;
                 let indexs: BufferAttribute = meshData.mesh.geometry.index
                 for (let i = 0; i < indexs.count/3; i++) {
                     const triangle1: Triangle = {
                         p1: { x: 0, y: 0, z: 0 },
                         p2: { x: 1, y: 0, z: 0 },
                         p3: { x: 0, y: 1, z: 0 },
                     };

                     let p1Index=indexs.getX(3*i)
                     temp.set(
                         positions.getX(p1Index),
                         positions.getY(p1Index),
                         positions.getZ(p1Index))
                     temp.applyMatrix4(meshData.orignMatrix4)
                     triangle1.p1.x = temp.x
                     triangle1.p1.y = temp.y
                     triangle1.p1.z = temp.z

                     let p2Index=indexs.getX(3*i+1)
                     temp.set(
                         positions.getX(p2Index),
                         positions.getY(p2Index),
                         positions.getZ(p2Index))
                     temp.applyMatrix4(meshData.orignMatrix4)
                     triangle1.p2.x = temp.x
                     triangle1.p2.y = temp.y
                     triangle1.p2.z = temp.z

                     let p3Index=indexs.getX(3*i+2)
                     temp.set(
                         positions.getX(p3Index),
                         positions.getY(p3Index),
                         positions.getZ(p3Index))
                     temp.applyMatrix4(meshData.orignMatrix4)
                     triangle1.p3.x = temp.x
                     triangle1.p3.y = temp.y
                     triangle1.p3.z = temp.z
                     triangles.push(triangle1)
                 }
             }
         }
         this._triangles=triangles
         return this._triangles
    }




    public dispose()
    {
        this._meshDatas=[]
        this._matrix=null
        this._tempMatrix4=null
        this._position=null
        this._euler=null
        this._quaternion=null
        this._scale=null
        this._boundingBox=null
        this._color=null
        this._triangles=null

        for (const meshDatas of this._meshDatas) {
            meshDatas.dispose()
        }
        this._meshDatas=null
    }


    public showWireframe()
    {
        if(this._meshDatas)
        {
            for (const mesh of this._meshDatas) {
                // mesh.mesh.material.wireframe=value
                let geometry = new THREE.EdgesGeometry(mesh.mesh.geometry,80);
                geometry.applyMatrix4(this.matrix)
                let lineMaterial = new THREE.LineBasicMaterial({
                    color: 0x000000 ,
                    polygonOffset: true,
                    polygonOffsetFactor:2.0,
                    polygonOffsetUnits:2.0,
                });
                let wireframe = new THREE.LineSegments(geometry, lineMaterial);
                App.scene.scene.add(wireframe);
            }
        }
    }
}
