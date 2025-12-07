import * as THREE from 'three';

/**
 * 创建一个全新的六足昆虫机器人3D模型
 * @param color 机器人的主色调
 * @returns 返回一个 THREE.Group 对象，代表完整的机器人模型
 */
export const createRobotModel = (color: THREE.ColorRepresentation): THREE.Group => {
    const robotGroup = new THREE.Group();
    const baseColor = new THREE.Color(color);

    // 材质
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.4, metalness: 0.5 });
    const shellMaterial = new THREE.MeshStandardMaterial({ color: baseColor.clone().offsetHSL(0.05, 0.2, 0.1), metalness: 0.9 });
    const jointMaterial = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.1, metalness: 1.0 });
    const stripeMaterial = new THREE.MeshStandardMaterial({ color: 0xffff00, emissive: 0xffff00, emissiveIntensity: 0.5 });

    // 🧠 头部 + 触角
    const head = new THREE.Group();
    const headMain = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), bodyMaterial);
    headMain.position.set(0, 0, 0.15);
    head.add(headMain);

    for (let i = -1; i <= 1; i += 2) {
        const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.005, 0.25, 6), stripeMaterial);
        antenna.position.set(i * 0.05, 0, 0.35);
        antenna.rotation.x = Math.PI / 4;
        head.add(antenna);
    }
    head.position.set(0.4, 0, 0.4);
    robotGroup.add(head);

    // 🛡 胸部 + 外壳
    const thorax = new THREE.Group();
    const bodyCore = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.3, 8, 16), bodyMaterial);
    bodyCore.rotation.z = Math.PI / 2;
    thorax.add(bodyCore);

    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 16, 0, Math.PI), shellMaterial);
    shell.rotation.x = Math.PI / 2;
    shell.position.z = 0.15;
    thorax.add(shell);

    thorax.position.set(0, 0, 0.3);
    robotGroup.add(thorax);

    // 🍑 腹部（球体）
    const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), bodyMaterial);
    abdomen.position.set(-0.4, 0, 0.25);
    robotGroup.add(abdomen);

    // 🦿 六条腿（带装饰条纹）
    const legOffsets = [
        [0.15, 0.2], [0, 0.25], [-0.15, 0.2],
        [0.15, -0.2], [0, -0.25], [-0.15, -0.2]
    ];

    legOffsets.forEach(([xOffset, yOffset]) => {
        const leg = new THREE.Group();
        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 6), jointMaterial);
        upper.rotation.x = Math.PI / 3;
        upper.position.set(0, 0, -0.1);
        leg.add(upper);

        const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.25, 6), jointMaterial);
        lower.rotation.x = -Math.PI / 3;
        lower.position.set(0, 0, -0.35);
        upper.add(lower);

        // 装饰条纹
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.005), stripeMaterial);
        stripe.position.set(0.015, 0, -0.05);
        upper.add(stripe);

        leg.position.set(xOffset, yOffset, 0.15);
        robotGroup.add(leg);
    });

    // 整体缩放
    robotGroup.scale.setScalar(0.6);
    return robotGroup;
};
