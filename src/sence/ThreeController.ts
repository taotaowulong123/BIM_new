import { ElementData } from "../data/ElementData";
import * as THREE from "three";
import { TransformControls } from "three/examples/jsm/controls/TransformControls";
import { CameraControls } from "./controls/CameraControls";


export class ThreeController {

    private _sence:THREE.Scene


    public transform_controls : TransformControls;
    private sphere_mesh:THREE.Mesh 

    public renderer:THREE.Mesh 
    public controls:CameraControls
    constructor(sence:THREE.Scene,controls:CameraControls, domElement?: HTMLElement)
    {
        this._sence=sence
        this.sphere_mesh = new THREE.Mesh(new THREE.SphereGeometry(0.01),new THREE.MeshStandardMaterial());
        this.sphere_mesh["lastPosition"]= new THREE.Vector3();
        this.sphere_mesh["lastScale"]= new THREE.Vector3(1,1,1);
        this.sphere_mesh["lastQuaternion"]= new THREE.Quaternion(0,0,0,1);
        this._sence.add(this.sphere_mesh);
        this.transform_controls = new TransformControls(controls.camera,domElement);
        this.transform_controls.attach(this.sphere_mesh);
        this.transform_controls.setSize(0.8);
        this._sence.add(this.transform_controls);
        this.transform_controls.visible = true;
        this.transform_controls.enabled = true;
        this.transform_controls.dragging=true
    }


    public setElemet(element:ElementData)
    {

        //let center=element.center.clone().applyMatrix4(element.model.invertMatrix)
        let center=element.center


        this.position.copy(center)
        this.lastPosition.copy(this.position)
        this.lastQuaternion.copy(this.quaternion)
        this.quaternion.copy(element.quaternion)
        // this.sphere_mesh.matrix.set(1, 0, 0, 0,
        //     0, 0, 1, 0, 
        //     0, -1, 0, 0,  
        //     0, 0, 0, 1)
        //     this.sphere_mesh.matrixAutoUpdate=true
    }


    private _visible:boolean=true
    public set visible(value:boolean)
    {
        if(this._visible==value) return;
        this._visible=value;
        this.transform_controls.visible=value
        this.sphere_mesh.visible=value
    }
    public get visible():boolean
    {
        return this._visible;
    }
   
   
    public set position(value:THREE.Vector3)
    {
        this.sphere_mesh.position.set(value.x,value.y,value.z)
    }
    public get position():THREE.Vector3
    {
        return  this.sphere_mesh.position
    }
    public set lastPosition(value:THREE.Vector3)
    {
        this.sphere_mesh["lastPosition"]=value;
    }
    public get lastPosition():THREE.Vector3
    {
        return  this.sphere_mesh["lastPosition"]
    }


    public set quaternion(value:THREE.Quaternion)
    {
        this.sphere_mesh.quaternion.set(value.x,value.y,value.z,value.z)
    }
    public get quaternion():THREE.Quaternion
    {
        return  this.sphere_mesh.quaternion
    }
    public set lastQuaternion(value:THREE.Quaternion)
    {
        this.sphere_mesh["lastQuaternion"]=value;
    }
    public get lastQuaternion():THREE.Quaternion
    {
        return  this.sphere_mesh["lastQuaternion"]
    }
    public set scale(value:THREE.Vector3)
    {
        this.sphere_mesh.scale.set(value.x,value.y,value.z)
    }
    public get scale():THREE.Vector3
    {
        return  this.sphere_mesh.scale
    }
    public set lastScale(value:THREE.Vector3)
    {
        this.sphere_mesh["lastScale"]=value;
    }
    public get lastScale():THREE.Vector3
    {
        return  this.sphere_mesh["lastScale"]
    }


    


    public set mode(value:'translate' | 'rotate' | 'scale')
    {
        this.transform_controls.mode=value;

    }
    public get mode():'translate' | 'rotate' | 'scale'
    {
        return  this.transform_controls.mode
    }


    private _adsorb:boolean=true

    public set adsorb(value:boolean)
    {
        this._adsorb=value;

    }
    public get adsorb():boolean
    {
        return  this._adsorb
    }


}