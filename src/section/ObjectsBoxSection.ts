import { BaseBoxSection } from "./BaseBoxSection";
import { Box3, Scene, WebGLRenderer, PerspectiveCamera, OrthographicCamera, Mesh } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import * as THREE from "three";
import { CameraControls } from "../sence/controls/CameraControls";
import { MaterialData } from "../data/MaterialData";
import {App} from "../App";

/**
 * Object's box section
 **/
export class ObjectsBoxSection extends BaseBoxSection {
  // basic member data
  //private objectUuids: string[];
  /**
   * Constructor
   */
  constructor(box3:Box3, scene: THREE.Object3D, camera: PerspectiveCamera | OrthographicCamera, renderer: WebGLRenderer,controls:CameraControls,goldenContainer: HTMLElement) {
    super(scene, camera, renderer,controls,goldenContainer);

    // this.objectUuids = objectsUuids;
    //const box3 = new Box3();


    let boxHelper = new THREE.BoxHelper(scene);
    boxHelper.geometry.computeBoundingBox();
    //const box3=boxHelper.geometry.boundingBox

    // this.objectUuids.forEach(uuid => {
    //   const object = this.scene.getObjectByProperty("uuid", uuid);
    //   object && box3.expandByObject(object); // gets object's bounding box
    // });

    // this.scene.children.forEach(object => {
    //   // object && object.traverse((child: any) => {
    //   //   box3.expandByObject(child);
    //   // });
    //   box3.expandByObject(object);
    // });

    box3.expandByScalar(1.5); // expand bounding box a bit
    super.setSectionBox(box3);
  }



  public resBox()
  {
    let boxHelper = new THREE.BoxHelper(this.scene);
    boxHelper.geometry.computeBoundingBox();
    const box3=boxHelper.geometry.boundingBox;
    this.sectionBox = box3;
  }

  /**
   * Initialize 6 section plane
   **/
  protected initPlanes() {
    super.initPlanes();

   
    this.scene.children.forEach(object => {
      object && object.traverse((child: any) => {
        if (["Mesh", "LineSegments"].includes(child.type)) {
          child.material.clippingPlanes = this.planes;
          // clipIntersection is false by default, but it may changed by other section (ObjectsPlaneClipper, etc.)
          // so, need to set it back here
          child.material.clipIntersection = false;
        }
      });
    });

    MaterialData.pickMaterial.clippingPlanes=this.planes;
    MaterialData.pickMaterial.clipIntersection= false;
    // this.objectUuids.forEach(uuid => {
    //   const object = this.scene.getObjectByProperty("uuid", uuid);
    //   object && object.traverse((child: any) => {
    //     if (["Mesh", "LineSegments"].includes(child.type)) {
    //       child.material.clippingPlanes = this.planes;
    //       // clipIntersection is false by default, but it may changed by other section (ObjectsPlaneClipper, etc.)
    //       // so, need to set it back here
    //       child.material.clipIntersection = false;
    //     }
    //   });
    // });
  }

  /**
   * Clears section box
   **/
  protected clearSectionBox() {
    super.clearSectionBox();
    this.scene.children.forEach(object => {
      //const object = this.scene.getObjectByProperty("uuid", uuid);
      object && object.traverse((child: any) => {
        if (["Mesh", "LineSegments"].includes(child.type)) {
          child.material.clippingPlanes = [];
        }
      });
    });
    MaterialData.pickMaterial.clippingPlanes=[];
  }
}
