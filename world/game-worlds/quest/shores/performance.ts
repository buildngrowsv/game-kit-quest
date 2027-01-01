// The greeting is played exactly once per conversation. Mechanical movement
// follows the grip and the weight shift, with cloth and fingertips trailing it.
import * as T from "three";
import { sin, cos, type P } from "./atelier";

type Arm = { sleeve: T.Mesh; elbow: T.Mesh; hand: T.Mesh };
const { smoothstep: ease } = T.MathUtils;
const swell = (t: number, a: number, b: number, c: number) => ease(t, a, b) - ease(t, b, c);

// Bake one secondary displacement at bind time. This keeps the shadow, depth
// and colour passes on the same silhouette without rewriting mesh data per tick.
function shape(mesh: T.Mesh, bend: (p: T.Vector3) => void) {
  const g = mesh.geometry, vertex = g.getAttribute("position");
  const shifted = new Float32Array(vertex.count * 3);
  const p = new T.Vector3();
  for (let i = 0; i < vertex.count; i++) {
    p.fromBufferAttribute(vertex, i);
    bend(p);
    p.toArray(shifted, i * 3);
  }
  const shapes = g.morphAttributes.position ??= [];
  const id = shapes.push(new T.BufferAttribute(shifted, 3)) - 1;
  mesh.updateMorphTargets();
  return (value: number) => { mesh.morphTargetInfluences![id] = value; };
}

// Pose in sternum space. Compute fixed-length humerus and forearm from
// a wrist mark and an elbow line, then distribute the turn of the palm
// down the ulna. The wrist only has to supply the remaining flexion.
function invitation(arm: Arm, mark: P, pole: P, pointing: P, inside: P) {
  const upper = .302, lower = .294;
  const reach = new T.Vector3(...mark).sub(arm.sleeve.position);
  const distance = reach.length();
  const along = (upper * upper - lower * lower + distance * distance) / (2 * distance);
  const radial = new T.Vector3(...pole);
  const axis = reach.clone().normalize();
  radial.addScaledVector(axis, -radial.dot(axis)).normalize();
  const elbow = axis.multiplyScalar(along).addScaledVector(radial, Math.sqrt(upper * upper - along * along));
  const forearm = reach.sub(elbow).normalize();
  const fingers = new T.Vector3(...pointing).normalize();
  const thumb = new T.Vector3(...inside).cross(fingers).normalize();
  const palm = new T.Vector3().crossVectors(fingers, thumb);
  const hand = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(thumb, fingers.clone().negate(), palm));
  return {
    shoulder: new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0), elbow.normalize()),
    lower: new T.Quaternion().setFromUnitVectors(fingers, forearm).multiply(hand),
    hand,
  };
}

export function welcome(legs: T.Mesh, torso: T.Mesh, head: T.Group, right: Arm, left: Arm) {
  const transfer = shape(legs, (p) => {
    // Fixed soles and planted heel. The forward knee bends slightly.
    const k = ease(p.y, .34, .94);
    p.x -= .041 * k;
    p.z += .019 * Math.max(0, 1 - Math.abs(p.y - .533) * 5.3) * ease(p.x, -.1, .14);
    p.y -= .009 * k;
  });
  const flutter = shape(torso, (p) => {
    const hem = ease(-p.y, .085, .32);
    const scarf = ease(p.y, .431, .508) * (1 - ease(p.y, .512, .557)) * ease(p.z, .044, .145);
    p.x += .017 * hem + .007 * scarf;
    p.z += hem * (.012 * sin(p.x * 31 + p.y * 11) + .012) + .006 * scarf;
    p.y += .011 * hem * sin(13 * p.x + 2) + .005 * scarf;
  });
  const cuff = shape(left.elbow, (p) => {
    const loose = ease(-p.y, .209, .28) * ease(Math.hypot(p.x, p.z), .035, .048);
    p.y += (.009 + p.x * .082) * loose;
    p.z -= .006 * loose;
  });
  const digits = (outer:boolean) => shape(left.hand, (p) => {
    // Arc through the metacarpal and distal joints. The pinkie curls furthest,
    // the thumb opposes the palm. Keep the tips and nails together.
    const thumb = ease(p.x, .044, .063);
    const across = ease(p.x,-.006,.006);
    const digit = outer ? 1-across : across;
    const angle = ease(-p.y,.068,.145)*(.52-3.21*p.x)*(1-thumb)*digit;
    const dy = p.y + .079;
    p.y = dy * cos(angle) + p.z * sin(angle) - .079;
    p.z = p.z * cos(angle) - dy * sin(angle) + thumb * .012 * digit;
    p.x *= 1 - (ease(-p.y,.057,.123)*.13 + thumb*.115)*digit;
  });
  const index = digits(false), pinkie = digits(true);
  // Three landmarks from the quay performance. Between them we rotate
  // each bone in chest space, keeping limb lengths constant through the arc.
  const breast = invitation(left, [.247,.348,.309], [.791,-1,-.465],
    [-.78,-.063,.581], [-.563,-.447,-.822]);
  const offer = invitation(left, [.418,.28,.392], [.524,-1,-.52],
    [.571,.327,.709], [-.82,1,.387]);
  const purse = invitation(left, [.173,.112,.226], [.713,-.88,-.443],
    [-.919,-.28,.244], [-.362,.135,-1]);
  const shoulder = new T.Quaternion(), ulna = new T.Quaternion(), hand = new T.Quaternion();
  const turn = new T.Euler(0, 0, 0, "ZXY");
  const swing = (to: typeof breast, weight: number, follow: number) => {
    shoulder.slerp(to.shoulder, weight);
    ulna.slerp(to.lower, weight);
    hand.slerp(to.hand, follow);
  };
  let atPier: number | undefined, lineStart: number | undefined;
  return (t: number, at: number | undefined, reduced: boolean, onPier: boolean) => {
    const idle = at === undefined;
    // Begin on the landing, so the interview opens on the raised palm.
    // If the player chooses early, let the gesture finish without a cut.
    if (idle && !onPier) {
      atPier = lineStart = undefined;
    } else if (at !== undefined) {
      if (at === 0 && lineStart !== undefined && t-lineStart > 3.84) atPier = t;
      lineStart = t-at;
    } else if (lineStart === undefined) {
      atPier ??= t;
    }
    const a = reduced ? .52 : at ?? (lineStart === undefined ? 0 : t-lineStart);
    const approach = atPier === undefined ? 0 : 1-ease(t-atPier, .017, .756);
    const restPose = reduced ? 0 : idle && !onPier ? 1 : approach*(1-ease(a,0,.437));
    const breeze = reduced ? 0 : .6 * sin(t * 3.07 + .23) + .4 * sin(t * 4.1);
    const rest = reduced ? 0 : sin(t * 1.56);
    const inhale = swell(a, 0, .59, 1.68);
    const lean = ease(a, .02, .71) - .45 * ease(a, 2.86, 4.33);
    const arc = swell(a, .606, 1.066, 1.69);
    const rise = swell(a, .592, 1.138, 2.29);
    const nod = swell(a, 1.253, 1.811, 2.361);
    const inward = ease(a, 1.104, 1.904);
    const point = ease(a, 1.963, 2.712);
    const invite = swell(a, 1.91, 2.721, 3.69);
    const settle = ease(a, 2.869, 3.872);
    const glance = swell(a, 2.77, 3.546, 4.466);
    const delay = swell(a, .893, 1.318, 1.782);
    const wait = Math.max(0, a - 3.86);
    transfer(lean);
    flutter(.38 + .26 * breeze + .27 * swell(a, 2.96, 3.823, 4.521) + .09 * rise);
    cuff(.28 - .11 * breeze + .41 * delay + .297 * swell(a,1.51,2.049,2.396)
      + .61 * swell(a, 2.942, 3.887, 4.457) + .22 * invite);
    const tendons = swell(a, 1.286, 1.935, 2.55);
    index(.057 + .034 * rest + .24 * delay + .57 * tendons + .318 * (ease(a,3.238,3.992) + restPose));
    pinkie(.114 + .062 * rest + .335 * swell(a,.793,1.203,1.746) + .719 * tendons
      + .471 * (ease(a,3.089,3.912) + restPose));
    torso.position.set(-.018 - .041 * lean, .94 + .004 * rest + .008 * inhale - .009 * lean, .007 * lean);
    torso.rotation.set(.026 + .041 * nod + .045 * invite,
      .112 - .078 * inward - .093 * invite + .021 * rest, .025 + .041 * lean - .02 * settle);
    head.rotation.set(.038 - .025 * inhale + .139 * nod + .055 * glance + .018 * rest,
      .019 + (idle ? .08 * rest : .073 * (1 - ease(a, 0, .592))) + .156 * glance + .014 * sin(wait * 1.94),
      -.217 + .027 * ease(a, .1, .774) - .049 * nod + .043 * point + .032 * settle);
    // His own right arm hangs just clear of the coat and counters the lift.
    right.sleeve.rotation.set(-.058 - .035 * lean, .038, -.176 - .014 * rise);
    right.elbow.rotation.set(-.207 + .034 * rest, .044, .021);
    right.hand.rotation.set(.068, .831 + .078 * rest, -.022 + .052 * lean);
    const relaxed = idle ? .024 + .023 * rest : 0;
    shoulder.setFromEuler(turn.set(-.201, .056, .409 + .099 * rise - relaxed, "XYZ"));
    ulna.setFromEuler(turn.set(-.392 + .029 * rest, .098, 2.52 + .211 * rise - relaxed, "ZXY"));
    hand.setFromEuler(turn.set(-.113 + .034 * rest, .083, 2.639 + .316 * arc - .063 * delay - relaxed));
    swing(breast, inward, ease(a, 1.148, 1.952));
    swing(offer, point, ease(a, 2.018, 2.781));
    swing(purse, settle + restPose, ease(a, 2.941, 3.903) + restPose);
    left.sleeve.quaternion.copy(shoulder);
    left.elbow.quaternion.copy(shoulder).invert().multiply(ulna);
    left.hand.quaternion.copy(ulna).invert().multiply(hand);
  };
}

// Determine a smith's reachable grip from the rear of the counter. Solve the
// two fixed bone lengths in chest space, with her elbow behind and outside
// the wrist. The fingers can pass over the blade without crossing its edge.
export function presentBlade(root:T.Group,torso:T.Mesh,arm:Arm) {
  const direction=new T.Vector3(), elbow=new T.Vector3(), forearm=new T.Vector3();
  const down=new T.Vector3(0,-1,0), pole=new T.Vector3(), wrist=new T.Vector3();
  const finger=new T.Vector3(), thumb=new T.Vector3(), palm=new T.Vector3(), basis=new T.Matrix4();
  const frame=new T.Quaternion(), local=new T.Quaternion();
  const upper=.302, lower=.294;
  return (offer:number, pulse:number) => {
    frame.copy(root.quaternion).invert();
    wrist.set(-2.963-.124*offer,1.813+.217*offer+.001*pulse,-5.468+.077*offer);
    wrist.sub(root.position).divideScalar(root.scale.x).applyQuaternion(frame);
    frame.copy(torso.quaternion).invert();
    wrist.sub(torso.position).applyQuaternion(frame).sub(arm.sleeve.position);
    const reach=Math.min(upper+lower-.003,wrist.length());
    direction.copy(wrist).normalize();
    const along=(upper*upper-lower*lower+reach*reach)/(2*reach);
    pole.set(-.535,-1,-.615);
    pole.addScaledVector(direction,-pole.dot(direction)).normalize();
    elbow.copy(direction).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-along*along)));
    forearm.copy(direction).multiplyScalar(reach).sub(elbow).normalize();
    arm.sleeve.quaternion.setFromUnitVectors(down,elbow.normalize());
    local.setFromUnitVectors(down,forearm);
    arm.elbow.quaternion.copy(arm.sleeve.quaternion).invert().multiply(local);
    // Preserve a neutral wrist while the hand sweeps along the bevel.
    finger.set(.161+.247*offer,.214-.15*offer,-1).normalize();
    palm.set(.356+.173*offer,-1+.854*offer,.03).normalize();
    thumb.crossVectors(finger,palm).normalize();
    palm.crossVectors(thumb,finger);
    basis.makeBasis(thumb,finger,palm);
    frame.copy(root.quaternion).multiply(torso.quaternion).multiply(local).invert();
    arm.hand.quaternion.setFromRotationMatrix(basis).premultiply(frame);
  };
}
