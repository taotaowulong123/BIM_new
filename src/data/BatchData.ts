import { Mesh, BufferAttribute, Color, Box3, Vector3, BufferGeometry, Material, Matrix4 } from "three";
import { MeshData } from "./MeshData";
/**
 * 合批的数据
 */
export class BatchData implements MeshData
{

    constructor(mesh: Mesh,batchID: number)
    {
        this.mesh=mesh;
        this.batchID=batchID;
        this.indexs=[]
        this._matrix=new Matrix4();
        this._tempPoint=new Vector3();
        this._matrix.identity()
    }
    private _matrix: Matrix4;
    public batchID: number;
    // public orignPositions:Array<Vector3>;
    //public orignColors:Array<number[]>;
    public indexs:Array<number>;
    public mesh: Mesh

    private _tempPoint: Vector3

    public set matrix(value:Matrix4)
    {
        this._matrix.copy(value)
        //this._matrix.premultiply(value)
        this.setOrignPositions();
        let positions: BufferAttribute = this.mesh.geometry.attributes.position as BufferAttribute;
        let orignPositions: BufferAttribute = this.mesh.geometry.attributes.orignPositions as BufferAttribute;
        for (let i = 0; i < this.indexs.length; i++) {
            const index = this.indexs[i];

            this._tempPoint.set(orignPositions.getX(index),orignPositions.getY(index),orignPositions.getZ(index))

            //this._tempPoint.copy(this.orignPositions[i])
            this._tempPoint.applyMatrix4(value)
            positions.setX(index, this._tempPoint.x);
            positions.setY(index,  this._tempPoint.y);
            positions.setZ(index,  this._tempPoint.z);
        }
        positions.needsUpdate = true;
        this._boundingBox=null
    }
    public get matrix():Matrix4
    {
        return this._matrix
    }


    public computeBoundingSphere()
    {
        this.mesh.geometry.computeBoundingSphere()
        this._boundingBox=null
    }

    private setOrignPositions()
    {
        let positions: BufferAttribute = this.mesh.geometry.attributes.position as BufferAttribute;

        if(this.mesh.geometry.attributes.orignPositions==null)
        {
            this.mesh.geometry.setAttribute("orignPositions",positions.clone())
        }

        // if(this.orignPositions==null)
        // {
        //     this.orignPositions=[]
        //     for (let i = 0; i < this.indexs.length; i++) {
        //         const index = this.indexs[i];
        //         this.orignPositions.push(new Vector3(positions.getX(index),
        //             positions.getY(index),
        //             positions.getZ(index)))
        //     }
        // }
    }



    private _show:boolean=true
    public set show(value:boolean)
    {
        if(this._show==value) return;
        this._show=value;
        let positions: BufferAttribute = this.mesh.geometry.attributes.position as BufferAttribute;
        let orignPositions: BufferAttribute = this.mesh.geometry.attributes.orignPositions as BufferAttribute;
        this.setOrignPositions();
        
        if(value)
        {
            for (let i = 0; i < this.indexs.length; i++) {
                const index = this.indexs[i];
                // positions.setX(index, this.orignPositions[i].x);
                // positions.setY(index, this.orignPositions[i].y);
                // positions.setZ(index, this.orignPositions[i].z);
                //this._tempPoint.copy(this.orignPositions[i])

                this._tempPoint.set(orignPositions.getX(index),orignPositions.getY(index),orignPositions.getZ(index))

                this._tempPoint.applyMatrix4(this._matrix)
                positions.setX(index, this._tempPoint.x);
                positions.setY(index,  this._tempPoint.y);
                positions.setZ(index,  this._tempPoint.z);
            }
        }
        else
        {
            for (let i = 0; i < this.indexs.length; i++) {
                const index = this.indexs[i];
                positions.setX(index, 0);
                positions.setY(index, 0);
                positions.setZ(index, 0);
            }
        }
        positions.needsUpdate = true;
    }
    public get show():boolean
    {
        return this._show;
    }

    

    private _color:Color=null;
    public set color(value:Color)
    {
        // if(this.orignColors==null)
        // {
        //     let colors: BufferAttribute = this.mesh.geometry.attributes.color as BufferAttribute;
        //     this.orignColors=[]
        //     for (let i = 0; i < this.indexs.length; i++) {
        //         const index = this.indexs[i];
        //         this.orignColors.push([colors.getX(index),
        //             colors.getY(index),
        //             colors.getZ(index)])
        //     }
        // }
        //this.mesh.material["vertexColors"] = true;
        if(value==null)
        {
            let colors: BufferAttribute = this.mesh.geometry.attributes.color as BufferAttribute;
            for (let i = 0; i < this.indexs.length; i++) {
                const index = this.indexs[i];
                colors.setXYZ(index,1,1,1)
            }
            colors.needsUpdate = true;
            return;
        }
        this._color=value;
        let colors: BufferAttribute = this.mesh.geometry.attributes.color as BufferAttribute;
        // let color=value;
        // let materialColor: Color = this.mesh.material["color"]
        // if (materialColor && (materialColor.r + materialColor.g + materialColor.b != 3)) {
        //     let clone = value.clone()
        //     clone.r /= materialColor.r;
        //     clone.g /= materialColor.g;
        //     clone.b /= materialColor.b;
        //     color=clone
        // }

        for (let i = 0; i < this.indexs.length; i++) {
            const index = this.indexs[i];
            colors.setXYZ(index,value.r,value.g,value.b)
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
            this.setOrignPositions();

            let minx=Number.MAX_VALUE
            let miny=Number.MAX_VALUE
            let minz=Number.MAX_VALUE
            let maxx=-Number.MAX_VALUE
            let maxy=-Number.MAX_VALUE
            let maxz=-Number.MAX_VALUE

            let orignPositions: BufferAttribute = this.mesh.geometry.attributes.orignPositions as BufferAttribute;
            // for (const p of this.orignPositions) {

            //     this._tempPoint.copy(p)
            //     this._tempPoint.applyMatrix4(this._matrix)

            //     minx=Math.min(minx,this._tempPoint.x);
            //     miny=Math.min(miny,this._tempPoint.y);
            //     minz=Math.min(minz,this._tempPoint.z);
            //     maxx=Math.max(maxx,this._tempPoint.x);
            //     maxy=Math.max(maxy,this._tempPoint.y);
            //     maxz=Math.max(maxz,this._tempPoint.z);
            // }
            for (let i = 0; i < this.indexs.length; i++) {
                const index = this.indexs[i];
                // positions.setX(index, this.orignPositions[i].x);
                // positions.setY(index, this.orignPositions[i].y);
                // positions.setZ(index, this.orignPositions[i].z);
                //this._tempPoint.copy(this.orignPositions[i])

                this._tempPoint.set(orignPositions.getX(index),orignPositions.getY(index),orignPositions.getZ(index))

                this._tempPoint.applyMatrix4(this._matrix)
                minx = Math.min(minx, this._tempPoint.x);
                miny = Math.min(miny, this._tempPoint.y);
                minz = Math.min(minz, this._tempPoint.z);
                maxx = Math.max(maxx, this._tempPoint.x);
                maxy = Math.max(maxy, this._tempPoint.y);
                maxz = Math.max(maxz, this._tempPoint.z);
            }
            let min=new Vector3(minx,miny,minz)
            let max=new Vector3(maxx,maxy,maxz)
            this._boundingBox =new Box3(min,max)
            let m = this.mesh.matrix.clone();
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

    public dispose()
    {
        this._boundingBox=null
        this._matrix=null
        this._matrix=null
        this.batchID=null
        this.indexs=null
        this._color=null
        //this.orignPositions=null
    }
}
