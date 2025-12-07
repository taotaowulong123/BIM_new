import { GlbLoaders } from "../loaders/GlbLoaders";
import { Box3, BufferGeometry, Color, BatchedMesh, Material, Matrix4, Mesh, Vector3, BufferAttribute } from "three";
import { MaterialData } from "./MaterialData";
import { MeshData } from "./MeshData";


export class BatchMeshData   implements MeshData
{

    //private _instanceMesh: InstancedMesh;
    private _batchid: number;
    private _orignMatrix4:Matrix4;
    private _show:boolean=true;
    private _color:Color;

    private _matrix: Matrix4;
    public mesh: BatchedMesh

    constructor(mesh: BatchedMesh,batchid: number)
    {
        this.mesh=mesh
        this._batchid=batchid;
        this._orignMatrix4=new Matrix4();

        this._matrix=new Matrix4();
        this._matrix.identity()
        this.mesh.getMatrixAt(batchid, this._orignMatrix4)
    }
  

    public set matrix(value:Matrix4)
    {
        this._matrix.copy(value)
        let m=this._orignMatrix4.clone();
        m.premultiply(value)
        this.mesh.setMatrixAt(this._batchid, m);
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
            this.mesh.setVisibleAt(this._batchid,value)
        }
        else
        {
            this.mesh.setVisibleAt(this._batchid, value)
        }
    }

    public get show():boolean
    {
        return this._show;
    }

    public set color(value:Color)
    {
        if(value==null)
        {
            let colors: BufferAttribute = this.mesh.geometry.attributes.color as BufferAttribute;
            let batchId: BufferAttribute = this.mesh.geometry.attributes.batchId as BufferAttribute;
            for (let i = 0; i < batchId.count; i++) {
                const batchid = batchId.getX(i);
                if(batchid==this._batchid)
                {
                    colors.setXYZ(i,1,1,1)
                }
            }
            colors.needsUpdate = true;
            this._color=value;
            return;
        }
        this._color=value;
        let colors: BufferAttribute = this.mesh.geometry.attributes.color as BufferAttribute;
        let batchId: BufferAttribute = this.mesh.geometry.attributes.batchId as BufferAttribute;
        // let color=value;
        // let materialColor: Color = this.mesh.material["color"]
        // if (materialColor && (materialColor.r + materialColor.g + materialColor.b != 3)) {
        //     let clone = value.clone()
        //     clone.r /= materialColor.r;
        //     clone.g /= materialColor.g;
        //     clone.b /= materialColor.b;
        //     color=clone
        // }
        for (let i = 0; i < batchId.count; i++) {
            const batchid = batchId.getX(i);
            if(batchid==this._batchid)
            {
                colors.setXYZ(i,value.r,value.g,value.b)
            }
        }
        colors.needsUpdate = true;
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


    public dispose()
    {
        this._boundingBox=null
        this._matrix=null
        this._color=null
        this._orignMatrix4=null
    }
}
