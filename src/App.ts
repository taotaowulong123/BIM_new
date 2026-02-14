
import * as THREE from "three";
import { ElementData } from "./data/ElementData";
import { EnvironmentLoaders } from "./loaders/EnvironmentLoaders";
import { GlbLoaders } from "./loaders/GlbLoaders";
import { TilesLoaders } from "./loaders/TilesLoaders";
import { MaterialEditOperation } from "./operation/MaterialEditOperation";
import { ModelEditOperation } from "./operation/ModelEditOperation";
import { OperationBase } from "./operation/OperationBase";
import { OperationType } from "./operation/OperationType";
import { ThreeScene } from "./sence/ThreeScene";
import { RoamOperation } from "./operation/RoamOperation";
import { MeasureOperation } from "./operation/MeasureOperation";
import { BoxSelectHideOperation } from "./operation/BoxSelectHideOperation";
import { useRoute } from 'vue-router';





export class App {


  public static scene: ThreeScene;
  public static currentOperation: OperationBase;
  public static allOperation: Map<string, OperationBase>;
  public static Base: OperationBase;


  constructor(goldenContainer) {
    const route = useRoute();
    window["App"] = App //将 App 赋值给全局变量 App，使得 App 对象在整个应用的任何地方都可以通过 window.App 访问。这种方式将 App 暴露在全局命名空间下
    let params = new URLSearchParams(window.location.search || window.location.hash.substr(1));
    App.scene = new ThreeScene(goldenContainer);
    App.Base = new OperationBase(route);
    App.allOperation = new Map();
    App.allOperation.set(OperationType.Base, App.Base)
    // App.allOperation.set(OperationType.MaterialEdit, new MaterialEditOperation())
    // App.allOperation.set(OperationType.ModelEdit, new ModelEditOperation())
    App.currentOperation = App.Base;
    App.currentOperation.Enter();


    if (params.has("progressive")) {
      {
        App.scene.progressive = true;
        let count = params.get("progressive");
        if (count) {
          window["randerOnece"] = Number(count)
        }
      }

      if (params.has("model")) {
        let id = params.get("model");
        switch (id) {
          case "1":
            GlbLoaders.gltfLoader(App.scene, "glb/1.glb");
            break;
          case "2":
            GlbLoaders.gltfLoader(App.scene, "glb/2.glb");
            break;
          case "3":
            TilesLoaders.tilesLoaders(App.scene, "3dtiles/tileset.json", true);
            break;
          default:
            break;
        }
      }
    }

    // GlbLoaders.gltfLoader(App.scene, "/十号楼.glb");
  }

  public static getElementByID(id: number): ElementData {

    if (id == null) return null
    for (const iterator of App.scene.mapModels.values()) {
      if (iterator.allElementData.has(id)) {
        let element = iterator.allElementData.get(id)
        return element
      }
    }
    return null
  }



  public static runCommand(data: string, route) {
    let operation = this.allOperation.get(data);
    if (operation == null) {
      switch (data) {
        case OperationType.MaterialEdit:
          App.allOperation.set(OperationType.MaterialEdit, new MaterialEditOperation())
          break;
        case OperationType.ModelEdit:
          App.allOperation.set(OperationType.ModelEdit, new ModelEditOperation())
          break;
        case OperationType.Roam:
          App.allOperation.set(OperationType.Roam, new RoamOperation(route))
          break;
        case OperationType.Measure:
          App.allOperation.set(OperationType.Measure, new MeasureOperation(route))
          break;
        case OperationType.BoxSelectHide:
          App.allOperation.set(OperationType.BoxSelectHide, new BoxSelectHideOperation(route))
          break;
        default:
          break;
      }

    }

    App.currentOperation.Quit();
    for (let type of this.allOperation.keys()) {
      if (type == data) {
        App.currentOperation = this.allOperation.get(type);
        App.currentOperation.Enter();
        return;
      }
    }
  }


}
