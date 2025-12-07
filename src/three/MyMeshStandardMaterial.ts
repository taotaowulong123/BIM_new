import * as THREE from "three";
import { MeshStandardMaterial, MeshStandardMaterialParameters, WebGLProgramParametersWithUniforms, WebGLRenderer } from "three"
import { EnhanceShaderLighting } from "./EnhanceShaderLighting";

export class MyMeshStandardMaterial extends MeshStandardMaterial
{

    public shader: WebGLProgramParametersWithUniforms

    constructor(parameters?: MeshStandardMaterialParameters)
    {
        super(parameters);
    }

    onBeforeCompile(shader: WebGLProgramParametersWithUniforms, renderer: WebGLRenderer): void {
        this.shader=shader
        EnhanceShaderLighting(shader, MyMeshStandardMaterial.enhanceShaderLightingParams)
    }

    static enhanceShaderLightingParams = {
        aoColor: new THREE.Color(0x000000),//在较暗区域（例如被阴影覆盖的区域）普遍存在的颜色，根据场景的不同，它应该是蓝色或只是黑
        hemisphereColor: new THREE.Color(0xffffff),//真正的黑点也会收敛的颜色，在有太阳和蓝天的典型场景中，黑点往往更蓝（因为它们主要受蓝天而不是太阳的影响），这种相当微妙的颜色描述了这些斑点应该淡化成什么颜色
        irradianceColor: new THREE.Color(0xffffff),//场景的平均颜色，它基本上模拟了光线反射的颜色
        radianceColor: new THREE.Color(0x87CEEB),//直接反射的天空颜色，应该是类似于天空的蓝色

        sunIntensity: 0.5,//太阳光应该有多强 此外，将照明点的环境照明（通过AO图计算）乘以给定值
        smoothingPower: 1,//值越高，沿场景的环境光照对比度越大
        envPower: 1,//环境照明应增强的指数
        aoPower: 1,//值越高，受环境光照影响的区域越小
        aoSmoothing: 1,//平滑AO的程度
        radianceIntensity: 1,//场景应该受到直接环境光照的影响程度，对于室内场景，通常接近 0，因为此处大多数对象不受直接环境光照的影响

        aoMapGamma: 1,//AO 照明的伽玛值
        lightMapGamma: 0,//光照贴图光照的伽玛值
        lightMapSaturation: 0.5,//光照贴图光照的饱和度
        roughnessPower: 0.2,//增强材料粗糙度的指数
        
        
        mapContrast: 1.0,//将漫反射纹理的对比度值乘以给定值，值越高对比度越高
        lightMapContrast: 1.0,//将光照贴图的对比度值乘以给定值，值越高对比度越大
        
        irradianceIntensity: Math.PI,//间接环境光照对场景的影响程度，通常是所有场景的PI
       
        hardcodeValues: false
    }
}