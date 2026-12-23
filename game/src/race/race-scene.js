// Shows a running race: builds the land and the karts once, then follows the simulation every frame.
import * as THREE from '../../vendor/three.min.js';
import { GrowthMaps } from '../scene/growth-maps.js';
import { layGround } from '../scene/ground.js';
import { chalkLines } from '../scene/chalk-lines.js';
import { GrowthBlades } from '../scene/growth-blades.js';
import { SkyAndSun } from '../scene/sky-and-sun.js';
import { LeafPuffs } from '../scene/leaf-puffs.js';
import { buildRoadside } from '../scene/roadside.js';
import { ChaseCamera } from '../scene/chase-camera.js';
import { RoadsideCamera } from '../scene/roadside-camera.js';
import { KartModel } from '../scene/kart-model.js';
import { GhostKart } from '../scene/ghost-kart.js';
import { ValleyProps } from '../scene/valley-props.js';
import { CropFields } from '../scene/crop-fields.js';
import { LanternLights } from '../scene/lantern-lights.js';
import { Water } from '../scene/water.js';
import { farHills } from '../scene/far-hills.js';
import { ItemModels } from '../scene/item-models.js';
import { HelperModels } from '../scene/helper-models.js';
import { FireLine } from '../scene/fire-line.js';
import { ChaffAndFire } from '../scene/chaff-and-fire.js';
import { TyreMarks } from '../scene/tyre-marks.js';
import { RaceSpectacle } from '../scene/race-spectacle.js';
import { HayStream } from '../scene/hay-stream.js';
import { LOOKS } from '../scene/looks.js';
import { eyeLight } from '../scene/shed-materials.js';

const SWEEP_ENDS = -1.05; // the look along the grid is over in time for the last second of the lights

export class RaceScene {
  constructor(stage, models, race, ghost = null) {
    this.stage = stage;
    this.race = race;
    this.look = LOOKS[race.track.plan.look];
    this.scene = new THREE.Scene();
    this.chase = new ChaseCamera(window.innerWidth / window.innerHeight);
    this.roadside = new RoadsideCamera(race.track);
    this.view = 'chase'; // or 'pass' beside the road, 'home' at the finish line, 'circle' round a kart
    this.maps = new GrowthMaps(stage.renderer, race.track, race.field);
    this.sky = new SkyAndSun(this.scene, stage.renderer, this.look);
    this.scene.add(layGround(race.track, this.maps, this.look), chalkLines(race.track, this.look, race.karts.length), farHills(race.track, this.look));
    this.blades = new GrowthBlades(this.maps, this.look, race.track.place(0), stage.quality.growth);
    this.blades.uniforms.through.value.copy(this.sky.way);
    this.scene.add(this.blades.group);
    const puffs = new LeafPuffs(this.look, this.maps.shared.clock);
    const roadside = buildRoadside(race.track, this.look, puffs, models.materials);
    this.valley = new ValleyProps(race.track, this.look, models.valley, models.materials, puffs, roadside.posts);
    this.crops = new CropFields(race.track, this.look, models.valley, models.materials);
    this.lanterns = new LanternLights(race.track, this.look, models.valley, models.materials);
    this.water = new Water(race.track, this.look, this.maps, this.sky.way, this.lanterns.flames);
    this.scene.add(this.crops.group, this.lanterns.group, this.water.group);
    this.items = new ItemModels(race, models.valley, models.karts, models.materials);
    this.helper = new HelperModels(race.helper, models.valley, models.materials);
    this.fireLine = race.helper?.kind === 'moorfire' ? new FireLine(race.helper, this.maps, this.look) : null;
    if (this.fireLine) this.scene.add(this.fireLine.group);
    this.fly = new ChaffAndFire(race.track);
    this.marks = new TyreMarks(race.track);
    this.scene.add(roadside.group, this.valley.group, this.items.group, this.helper.group, this.fly.group, this.marks.mesh);
    if (puffs.list.length) this.scene.add(puffs.build());
    this.karts = race.karts.map((kart) => {
      const model = new KartModel(models.karts, models.materials, kart.driver);
      this.scene.add(model.root);
      return model;
    });
    this.ghost = ghost && new GhostKart(models.karts, models.materials, ghost.driver, ghost);
    if (this.ghost) this.scene.add(this.ghost.root);
    this.spectacle = new RaceSpectacle(race, this.look, this.fly, this.marks);
    this.spectacle.attach(this.karts);
    this.stream = new HayStream(this.karts, this.look);
    this.scene.add(this.spectacle.group, this.stream.mesh);
    this.before = race.karts.map((kart) => this.#where(kart));
    this.poses = this.before.map((p) => ({ ...p }));
    this.time = 0;
    this.rush = 0;
    eyeLight.value = this.look.eyeLight;
    this.focus = Math.max(0, race.hero);
    this.camera = this.chase.camera; // whichever of the two filmed the last frame
    stage.open(this.scene, this.chase.camera, this.look);
  }

  #where(kart) {
    const loop = kart.spin.loop(kart.heading);
    return { x: kart.x, y: kart.y, z: kart.z, facing: kart.facing, loopX: loop.x, loopZ: loop.z };
  }

  /** Call before each tick, so the frame can blend between the two. */
  remember() {
    this.race.karts.forEach((kart, i) => Object.assign(this.before[i], this.#where(kart)));
  }

  /** Call after each tick, with what happened in it. */
  react() {
    for (const event of this.race.events) this.spectacle.show(event, this.chase, this.focus);
  }

  draw(dt, blend) {
    const { race, maps } = this;
    this.time += dt;
    maps.shared.clock.value = this.time;
    race.karts.forEach((kart, i) => {
      const a = this.before[i];
      const b = this.#where(kart);
      const mix = (key) => a[key] + (b[key] - a[key]) * blend;
      const turn = Math.atan2(Math.sin(b.facing - a.facing), Math.cos(b.facing - a.facing));
      const pose = { x: mix('x'), y: mix('y'), z: mix('z'), loopX: mix('loopX'), loopZ: mix('loopZ'), facing: a.facing + turn * blend };
      this.poses[i] = pose;
      this.karts[i].solid = i === this.focus;
      this.karts[i].watcher = i === this.focus ? this.camera.position : null;
      this.karts[i].pose(pose, kart, race.track, dt, this.time);
      maps.shared.crowd.value[i].set(pose.x, pose.z, kart.air ? 0 : 1, 0);
    });
    this.ghost?.step(race.clock + (blend - 1) / 60, this.poses[this.focus], race.track, dt, this.time);
    maps.refresh();
    this.valley.lights(race.clock);
    this.valley.step(dt, this.time, race.karts);
    this.crops.step(this.time);
    this.items.step(dt, this.time, this.fly);
    this.helper.step(dt, this.time, this.fly);
    this.fireLine?.step(this.poses[this.focus], this.time);
    this.spectacle.step(dt, this.time, this.focus);
    this.stream.step(race.karts, dt, this.time);
    this.fly.step(dt, this.camera.position);
    this.#film(race.karts[this.focus], this.poses[this.focus], dt);
  }

  /** The kart that comes home right behind this one, if there is one within a few lengths. */
  #onHisTail(kart) {
    const near = this.race.karts.filter((k) => k !== kart && kart.laps.total - k.laps.total > 0 && kart.laps.total - k.laps.total < 9);
    return near.sort((a, b) => b.laps.total - a.laps.total)[0] ?? null;
  }

  /** Points the chosen camera at the watched kart, lights what it sees and draws the frame. */
  #film(kart, pose, dt) {
    const seen = { ...pose, looping: kart.spin.busy ? kart.spin.way : 0, heading: kart.heading, speed: kart.speed, lean: kart.lean, drift: kart.drift, air: kart.air, kerb: kart.kerb, rack: kart.rack, laps: kart.laps };
    let rush = 0;
    const waiting = this.view === 'chase' && this.race.clock < SWEEP_ENDS;
    if (waiting) this.roadside.grid(this.race.clock, kart);
    else if (this.view === 'chase') {
      this.chase.follow(seen, this.race.track, dt, this.time);
      this.rush += ((kart.rack.burning > 0 ? 1 : 0) - this.rush) * Math.min(1, dt * 7);
      rush = this.rush * (this.chase.stand === 'behind' ? 0.35 : 1);
    } else if (this.view === 'pass') this.roadside.pass(seen, dt);
    else if (this.view === 'home') this.view = this.roadside.home({ ...seen, side: kart.side }, dt, this.#onHisTail(kart)) ? 'home' : 'circle';
    else this.roadside.circle(seen, this.race.track, dt);
    const riding = this.view === 'chase' && !waiting;
    const { camera } = riding ? this.chase : this.roadside;
    this.camera = camera;
    const reach = riding ? 22 : 0;
    this.sky.follow({ x: seen.x + Math.sin(seen.heading) * reach, y: seen.y, z: seen.z + Math.cos(seen.heading) * reach }, camera, this.time);
    this.lanterns.step({ x: seen.x + Math.sin(seen.heading) * 9, z: seen.z + Math.cos(seen.heading) * 9 }, this.time);
    this.water.step(camera);
    this.blades.settle(camera);
    this.stage.aimSun(camera, this.sky.way, this.look.sun.rays ?? 0, this.look.sun.colour);
    this.stage.draw(camera, rush, this.time);
  }

  /** Gives everything back to the graphics card before the next race is built. */
  close() {
    this.scene.traverse((node) => {
      if (node.isInstancedMesh) node.dispose();
      if (node.geometry && !node.userData.shared) node.geometry.dispose();
    });
    for (const map of [this.maps.growth, this.maps.place, this.maps.height, this.scene.environment]) map.dispose();
    this.sky.light.shadow.dispose();
  }
}
