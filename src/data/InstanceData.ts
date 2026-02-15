import { GlbLoaders } from "../loaders/GlbLoaders";
import { Box3, BufferGeometry, Color, InstancedMesh, Material, Matrix4, Mesh, Vector3 } from "three";
import { MaterialData } from "./MaterialData";
import { MeshData } from "./MeshData";


export class InstanceData  implements MeshData
{

    //private _instanceMesh: InstancedMesh;
    private _index: number;
    private _orignMatrix4:Matrix4;
    private _show:boolean=true;
    private _color:Color;

    private _matrix: Matrix4;
    private _tempMatrix4: Matrix4;
    public mesh: InstancedMesh

    constructor(mesh: InstancedMesh,index: number)
    {
        this.mesh=mesh
        this._index=index;
        this._orignMatrix4=new Matrix4();

        this._matrix=new Matrix4();
        this._tempMatrix4=new Matrix4();
        this._matrix.identity()
        this.mesh.getMatrixAt(index, this._orignMatrix4)
    }
  

    public set matrix(value:Matrix4)
    {
        this._matrix.copy(value)
        this._tempMatrix4.copy(this._orignMatrix4).premultiply(value)
        this.mesh.setMatrixAt(this._index, this._tempMatrix4);
        this.mesh.instanceMatrix.needsUpdate = true;
        this._boundingBox=null
    }
    public get matrix():Matrix4
    {
        return this._matrix
    }

    public computeBoundingSphere()
    {
        this.mesh.computeBoundingSphere()
        this._boundingBox=null
    }

    public set show(value:boolean)
    {
        if(this._show==value) return;
        this._show=value;
        if(value)
        {
            let m=this._orignMatrix4.clone();
            m.premultiply( this._matrix)
            this.mesh.setMatrixAt(this._index,m)
        }
        else
        {
            this.mesh.setMatrixAt(this._index, MaterialData.zeroMatrix4)
        }
        this.mesh.instanceMatrix.needsUpdate = true;
    }

    public get show():boolean
    {
        return this._show;
    }

    public set color(value:Color)
    {

        if(value==null)
        {
            this.mesh.setColorAt(this._index, MaterialData.normalColor);
        }
        else
        {
            this.mesh.setColorAt(this._index, value);
        }
        this.mesh.instanceColor.needsUpdate = true;
    }
    public get color():Color
    {
        return this._color;
    }



    public _boundingBox: Box3
    public set boundingBox(value: Box3) {
        this._boundingBox = value;
    }
    public get boundingBox(): Box3 {
        if (this._boundingBox == null) {
            if(this.mesh.geometry.boundingBox==null)
            {
                this.mesh.geometry.computeBoundingBox();
            }
            this._boundingBox =this.mesh.geometry.boundingBox.clone()

            let orignMatrix4=this._orignMatrix4.clone();
            orignMatrix4.premultiply(this._matrix)

            let m = orignMatrix4.multiply(this.mesh.matrix);
            let getMatrix4 = (obj) => {
                if (obj.parent) {
                    m = m.premultiply(obj.parent.matrix);
                    getMatrix4(obj.parent)
                }
            }
            getMatrix4(this.mesh);
            this._boundingBox.applyMatrix4(m)    
        }
        return this._boundingBox;
    }

    public get orignMatrix4() :Matrix4
    {
       return this._orignMatrix4
    }

    public get index(): number
    {
        return this._index
    }


    public dispose()
    {
        this._boundingBox=null
        this._matrix=null
        this._color=null
        this._orignMatrix4=null
    }
}
