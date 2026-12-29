/**
 * ActScenes — distinct main visual per narrative act.
 *
 * Each act defines subject silhouette, material, lighting logic, motion and
 * sound strategy. The builder returns a lightweight Three.js group swapped in
 * by the renderer; heavy state lives in the simulation engines, not the scene.
 */

import * as THREE from 'three';
import type { PaletteId } from '../config/defaults';

export interface ActVisual {
  actIndex: number;
  zh: string;
  silhouette: string;
  material: string;
  lighting: string;
  motion: string;
  sound: string;
  palette: PaletteId;
}

export const ACT_VISUALS: ActVisual[] = [
  { actIndex: 0, zh: '无之前', silhouette: '单点微光悬浮于绝对黑暗', material: '冷白自发光微粒', lighting: '单一弱逆光，大面积阴影', motion: '极缓漂浮，近乎静止', sound: '低频持续 drone，近静默', palette: 'A' },
  { actIndex: 1, zh: '第一道因果', silhouette: '横跨宇宙的丝线连接织因者', material: '半透明青紫光线纤维', lighting: '丝线自发光，环境低照度', motion: '丝线缓慢延展、追踪', sound: '宇宙环境层进入，稀疏动机脉冲', palette: 'B' },
  { actIndex: 2, zh: '生命的回声', silhouette: '生命网络聚成的发光群落', material: '翠绿群落微粒与琥珀节点', lighting: '群落内暖光向外渐隐', motion: '群体聚合与散开往复', sound: '柔和上行乐句，主题再现', palette: 'C' },
  { actIndex: 3, zh: '因果崩塌', silhouette: '断裂因果结构与坍缩恒星', material: '黑曜石碎裂面 + 暗红辉光', lighting: '骤变高光，强对比低Key', motion: '结构下坠、震颤、眩晕位移', sound: '危机脉冲，空间化碎裂声', palette: 'D' },
  { actIndex: 4, zh: '最后的选择', silhouette: '宇宙核心前的三条命运路径', material: '银灰路径线与微金核心', lighting: '中心聚光，两侧渐暗', motion: ' crane 缓升，路径静态对峙', sound: '主题收束为单线，抉择停顿', palette: 'E' },
  { actIndex: 5, zh: '万物归零之前', silhouette: '消解与重生之间的阈值界面', material: '黑白薄壳与极淡金边缘', lighting: '对称柔光，边缘 Fresnel 落影', motion: '时间冻结感，极慢环绕', sound: '各层消融至最简音色，终和谐振', palette: 'F' },
];

export function buildActGroup(actIndex: number): THREE.Group {
  const group = new THREE.Group();
  const index = Math.max(0, Math.min(5, actIndex));
  const visual = ACT_VISUALS[index];

  if (index === 0) {
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xdfe9f2, transparent: true, opacity: 0.9 }),
    );
    group.add(core);
  } else if (index === 1) {
    const positions = new Float32Array([0, 0, 0, 4, 1.5, -2, 0, 0, 0, -4, -1, -2]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    group.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x6a5fb8 })));
  } else if (index === 2) {
    for (let i = 0; i < 12; i++) {
      const p = new THREE.Vector3().randomDirection().multiplyScalar(1.4);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshBasicMaterial({ color: 0x7fc9a8 }));
      dot.position.copy(p);
      group.add(dot);
    }
  } else if (index === 3) {
    for (let i = 0; i < 10; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.7, 6), new THREE.MeshBasicMaterial({ color: 0xc23b2e }));
      spike.position.randomDirection().multiplyScalar(1.2);
      group.add(spike);
    }
  } else if (index === 4) {
    const paths = new Float32Array([0, 0, 0, 2, 0.4, -1, 0, 0, 0, 0, -0.5, -2, 0, 0, 0, -2, 0.4, -1]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(paths, 3));
    group.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xc9b98a })));
  } else {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.03, 10, 40), new THREE.MeshBasicMaterial({ color: 0xe9dcae, transparent: true, opacity: 0.7 }));
    group.add(ring);
  }

  group.userData.visual = visual;
  return group;
}
