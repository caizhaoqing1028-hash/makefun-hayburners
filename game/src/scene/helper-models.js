// The sheep, the combine and the sprinklers, moved to wherever the race says they are.
import * as THREE from '../../vendor/three.min.js';

export class HelperModels {
  constructor(helper, parts, materials) {
    this.group = new THREE.Group();
    this.helper = helper;
    if (!helper) return;
    const take = (name) => {
      const node = materials.dress(parts[name].clone(true));
      this.group.add(node);
      return node;
    };
    if (helper.kind === 'sheep') this.sheep = helper.blocks.map(() => take('sheep'));
    if (helper.kind === 'combine') {
      this.combine = take('combine');
      this.reel = materials.dress(parts.combine_reel.clone(true));
      this.reel.position.set(0, 1.25, 3.35);
      this.combine.add(this.reel);
    }
    if (helper.kind === 'sprinklers') {
      this.jets = helper.heads.map((head) => {
        const base = take('sprinkler');
        base.position.set(head.x, head.y, head.z);
        const nozzle = take('sprinkler_head');
        nozzle.position.set(head.x, head.y + 1.8, head.z);
        return nozzle;
      });
    }
  }

  step(dt, clock, fly) {
    const { helper } = this;
    this.sheep?.forEach((node, i) => {
      const one = helper.blocks[i];
      const hop = one.shove > 0 ? Math.abs(Math.sin(one.shove * 8)) * 0.9 : Math.abs(Math.sin(clock * 5 + i)) * 0.05;
      node.position.set(one.x, one.y + hop, one.z);
      node.rotation.set(one.shove > 0 ? 0 : 0.05 + Math.sin(clock * 1.1 + i) * 0.05, one.heading, one.shove > 0 ? Math.sin(one.shove * 16) * 0.3 : 0);
      node.scale.setScalar(1.15);
    });
    if (this.combine) {
      const one = helper.blocks[0];
      this.combine.position.set(one.x, one.y, one.z);
      this.combine.rotation.y = one.heading;
      this.reel.rotation.x = one.reel;
      const back = one.heading + Math.PI;
      for (let k = 0; k < 5; k++) fly.flake({ x: one.x + Math.sin(back) * 3 + (Math.random() - 0.5) * 2, y: one.y + 1.6, z: one.z + Math.cos(back) * 3 + (Math.random() - 0.5) * 2, vx: Math.sin(back) * 5 + (Math.random() - 0.5) * 5, vy: 3 + Math.random() * 4, vz: Math.cos(back) * 5 + (Math.random() - 0.5) * 5, colour: Math.random() < 0.5 ? '#f3cf62' : '#ffe9a0', size: 0.16 + Math.random() * 0.12, life: 1.4, fall: 7 });
      if (Math.random() < 0.6) fly.puff({ x: one.x + Math.sin(back) * 3, y: one.y + 1.5, z: one.z + Math.cos(back) * 3, vx: Math.sin(back) * 3, vy: 1.5, vz: Math.cos(back) * 3, colour: '#ecd595', a: 0.35, size: 1.6, grow: 3, life: 1.3, fall: -0.3 });
    }
    this.jets?.forEach((nozzle, i) => {
      const head = helper.heads[i];
      nozzle.rotation.y = head.aim;
      const fx = Math.sin(head.aim);
      const fz = Math.cos(head.aim);
      for (let k = 0; k < 7; k++) {
        const v = 11 + Math.random() * 4.5;
        const spread = (Math.random() - 0.5) * 0.09;
        fly.puff({ x: head.x + fx * 0.9, y: head.y + 2.35, z: head.z + fz * 0.9, vx: (fx + fz * spread) * v, vy: 6.3 + Math.random() * 0.8, vz: (fz - fx * spread) * v, colour: '#cfefff', a: 0.75, size: 0.2, grow: 0.65, life: 1.35, fall: 9.8, drag: 0.05, glow: 0.25 });
      }
    });
  }
}
