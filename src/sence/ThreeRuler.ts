import { App } from "../App";
import * as THREE from "three";
import { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer";


export class ThreeRuler {
   
    private static material = new THREE.LineBasicMaterial({ color: 0x000000,depthWrite:true ,depthTest:false,transparent: true});


    private _geometry:THREE.BufferGeometry

    private _group:THREE.Object3D

    private _ruler:THREE.LineSegments


    private _tempLabel: CSS2DObject

    private _input: HTMLInputElement

    private _distance: number

    constructor()
    {
        this._group=new THREE.Object3D()
        this._geometry= new THREE.BufferGeometry();
        this._ruler = new THREE.LineSegments(this._geometry, ThreeRuler.material);
        this._group.add(this._ruler)
        this._distance=0
    }


    private _show:boolean=true
    public set show(value:boolean)
    {
        if(this._show==value) this._ruler;

        this._show=value;
        this._group.visible=value
        if(value)
        {
            this._group.add(this._tempLabel)
            App.scene.scene.add( this._group)
        }
        else
        {
            this._group.remove(this._tempLabel)
            App.scene.scene.remove( this._group)
        }
    }
    public get show():boolean
    {
        return this._show;
    }

    public get input():HTMLInputElement
    {
        if (!this._tempLabel) {
            this._tempLabel = this.createLabel("");
            this._group.add(this._tempLabel)
        }
        return this._input;
    }

    public get value():number
    {
        return  Number(this._input?.value);
    }

    public get distance():number
    {
        return  this._distance
    }


    private _edit=true;

    public get edit():boolean
    {
        return  this._edit
    }

    public set edit(value:boolean)
    {
        this._edit=value
       
    }

    public showRuler(start:THREE.Vector3,end:THREE.Vector3)
    {
        this._geometry.setFromPoints([start,end])
        this._geometry.attributes.position.needsUpdate=true;
        this._geometry.computeBoundingSphere()
        let center=start.clone();
        center.add(end)
        center.multiplyScalar(0.5)

        let dis= Math.round(start.distanceTo(end)*1000)/1000
        this._distance=dis
        if (!this._tempLabel) {
            this._tempLabel = this.createLabel(dis.toString());
            this._group.add(this._tempLabel)
        }
        this._tempLabel.position.set(center.x, center.y, center.z);
        
        this._input.value = dis.toString();

        this.show=true;
        this._input.disabled= this._edit
    }

    private createLabel(text: string): CSS2DObject {
        //const div = document.createElement("div");

        App.scene.initCss2dRenderer()
        const input = document.createElement("input");
        input.type="text"
        input.value=text
        input.style.pointerEvents = 'auto' 
        input.style.color ="#fff";
        input.style.backgroundColor ="rgba(25, 25, 25, 0.8)";
        input.style.borderRadius = "12px";
        input.style.fontSize = "12px";
        input.style.padding = "3px 3px";
        input.style.width = "auto";
        input.style.minWidth = "10px";
        input.style.maxWidth = "50px";

        this._input=input

        

        // input.addEventListener('blur', function(event) {
        //     console.log('输入框内容变化:', event.target);  
        // });
        const obj = new CSS2DObject(input);
        return obj;
    }


    public dispose() {
        this.show=false;
        if(this._geometry)
        {
            this._geometry.dispose()
            this._geometry=null
        }

        if(this._tempLabel)
        {
            this._tempLabel.clear()
            this._tempLabel=null
        }
        if(this._group)
        {
            this._group.clear()
            this._group=null
        }
        if(this._ruler)
        {
            this._ruler.clear()
            this._ruler=null
        }
        if(this._input)
        {
            this._input=null
        }
    }

    //public addEventListener()
}