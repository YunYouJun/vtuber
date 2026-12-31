import type { VRM } from '@pixiv/three-vrm'
import type { Landmarks } from '../motion'

import { VRMHumanBoneName } from '@pixiv/three-vrm'
import * as Kalidokit from 'kalidokit'
import * as THREE from 'three'

export const vowels = { A: 'aa', I: 'ih', U: 'ou', E: 'ee', O: 'oh' } as const

interface BaseAnimateVrmOptions {
  vrm: VRM
}

export interface KalidokitAnimateOptions extends BaseAnimateVrmOptions {
  type: 'kalidokit'
  imageSize: { width: number, height: number }
  results: Landmarks
}

export interface AnimateResults {
  riggedPose?: Kalidokit.TPose
  riggedLeftHand?: Kalidokit.THand<'Left'>
  riggedRightHand?: Kalidokit.THand<'Right'>
  riggedFace?: Kalidokit.TFace
}

export interface CustomAnimateOptions extends BaseAnimateVrmOptions {
  type?: 'custom' | ''
  results: AnimateResults
}

export type AnimateVrmOptions = KalidokitAnimateOptions | CustomAnimateOptions

/* VRM Character Animator */
export function animateVRM(options: AnimateVrmOptions) {
  const { vrm } = options

  if (!vrm)
    return

  // Animate Rotation Helper function
  const rigRotation = (name: keyof typeof VRMHumanBoneName, rotation = { x: 0, y: 0, z: 0 }, dampener = 1, lerpAmount = 0.3) => {
    const Part = vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName[name])
    if (!Part)
      return

    const euler = new THREE.Euler(rotation.x * dampener, rotation.y * dampener, rotation.z * dampener)
    const quaternion = new THREE.Quaternion().setFromEuler(euler)
    // dfference between slerp & lerp
    // https://forum.unity.com/threads/what-is-the-difference-of-quaternion-slerp-and-lerp.101179/
    // slerp is spherical linear
    Part.quaternion.slerp(quaternion, lerpAmount) // interpolate
  }

  // Animate Position Helper Function
  const rigPosition = (name: keyof typeof VRMHumanBoneName, position = { x: 0, y: 0, z: 0 }, dampener = 1, lerpAmount = 0.3) => {
    const Part = vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName[name])
    if (!Part)
      return

    const vector = new THREE.Vector3(position.x * dampener, position.y * dampener, position.z * dampener)
    Part.position.lerp(vector, lerpAmount) // interpolate
  }

  // Import Helper Functions from Kalidokit
  // const remap = Kalidokit.Utils.remap
  const clamp = Kalidokit.Utils.clamp
  const lerp = (a: number, b: number | null, weight: number) => THREE.MathUtils.lerp(a, b ?? 0, weight)

  const rigFace = (riggedFace: Kalidokit.TFace) => {
    if (!vrm)
      return

    rigRotation('Neck', riggedFace.head, 0.7)

    const expressions = vrm.expressionManager
    if (expressions) {
      const blink = expressions.getValue('blink')
      const eyes = Kalidokit.Face.stabilizeBlink({
        l: lerp(clamp(1 - riggedFace.eye.l, 0, 1), blink, 0.5),
        r: lerp(clamp(1 - riggedFace.eye.r, 0, 1), blink, 0.5),
      }, riggedFace.head.y)
      expressions.setValue('blink', eyes.l)
      for (const key of Object.keys(vowels) as (keyof typeof vowels)[]) {
        const preset = vowels[key]
        expressions.setValue(preset, lerp(riggedFace.mouth.shape[key], expressions.getValue(preset), 0.5))
      }
    }

    if (vrm.lookAt && riggedFace.pupil) {
      // three-vrm now expects gaze angles in degrees.
      vrm.lookAt.yaw = lerp(vrm.lookAt.yaw, THREE.MathUtils.radToDeg(riggedFace.pupil.x), 0.4)
      vrm.lookAt.pitch = lerp(vrm.lookAt.pitch, THREE.MathUtils.radToDeg(riggedFace.pupil.y), 0.4)
    }
  }

  // Take the results from `Holistic` and animate character based on its Face, Pose, and Hand Keypoints.
  let riggedPose: Kalidokit.TPose | undefined
  let riggedLeftHand: Kalidokit.THand<'Left'> | undefined
  let riggedRightHand: Kalidokit.THand<'Right'> | undefined
  let riggedFace: Kalidokit.TFace | undefined

  if (options.type === 'kalidokit') {
    const { imageSize, results } = options

    const faceLandmarks = results.faceLandmarks
    // Pose 3D Landmarks are with respect to Hip distance in meters
    const pose3DLandmarks = results.poseWorldLandmarks
    // Pose 2D landmarks are with respect to videoWidth and videoHeight
    const pose2DLandmarks = results.poseLandmarks
    // Be careful, hand landmarks may be reversed
    const leftHandLandmarks = results.rightHandLandmarks
    const rightHandLandmarks = results.leftHandLandmarks

    // Animate Face
    if (faceLandmarks) {
      riggedFace = Kalidokit.Face.solve(faceLandmarks, {
        runtime: 'mediapipe',
        imageSize,
      })
    }

    // Animate Pose
    if (pose2DLandmarks && pose3DLandmarks) {
      riggedPose = Kalidokit.Pose.solve(pose3DLandmarks, pose2DLandmarks, {
        runtime: 'mediapipe',
        imageSize,
      })
    }

    // Animate Hands
    if (leftHandLandmarks)
      riggedLeftHand = Kalidokit.Hand.solve(leftHandLandmarks, 'Left')
    if (rightHandLandmarks)
      riggedRightHand = Kalidokit.Hand.solve(rightHandLandmarks, 'Right')
  }
  else {
    const { results } = options
    riggedFace = results.riggedFace
    riggedPose = results.riggedPose
    riggedLeftHand = results.riggedLeftHand
    riggedRightHand = results.riggedRightHand
  }

  // rotate by data
  if (riggedFace)
    rigFace(riggedFace)

  if (riggedPose) {
    rigRotation('Hips', riggedPose.Hips.rotation, 0.7)
    if (riggedPose.Hips.worldPosition) {
      rigPosition(
        'Hips',
        {
          x: -riggedPose.Hips.worldPosition.x, // Reverse direction
          y: riggedPose.Hips.worldPosition.y + (vrm.humanoid.normalizedRestPose.hips?.position?.[1] ?? 1),
          z: -riggedPose.Hips.worldPosition.z, // Reverse direction
        },
        1,
        0.07,
      )
    }

    rigRotation('Chest', riggedPose.Spine, 0.25, 0.3)
    rigRotation('Spine', riggedPose.Spine, 0.45, 0.3)

    rigRotation('RightUpperArm', riggedPose.RightUpperArm, 1, 0.3)
    rigRotation('RightLowerArm', riggedPose.RightLowerArm, 1, 0.3)
    rigRotation('LeftUpperArm', riggedPose.LeftUpperArm, 1, 0.3)
    rigRotation('LeftLowerArm', riggedPose.LeftLowerArm, 1, 0.3)

    rigRotation('LeftUpperLeg', riggedPose.LeftUpperLeg, 1, 0.3)
    rigRotation('LeftLowerLeg', riggedPose.LeftLowerLeg, 1, 0.3)
    rigRotation('RightUpperLeg', riggedPose.RightUpperLeg, 1, 0.3)
    rigRotation('RightLowerLeg', riggedPose.RightLowerLeg, 1, 0.3)
  }

  if (riggedLeftHand) {
    if (riggedPose) {
      rigRotation('LeftHand', {
        // Combine pose rotation Z and hand rotation X Y
        z: riggedPose.LeftHand.z,
        y: riggedLeftHand.LeftWrist.y,
        x: riggedLeftHand.LeftWrist.x,
      })
    }
    rigRotation('LeftRingProximal', riggedLeftHand.LeftRingProximal)
    rigRotation('LeftRingIntermediate', riggedLeftHand.LeftRingIntermediate)
    rigRotation('LeftRingDistal', riggedLeftHand.LeftRingDistal)
    rigRotation('LeftIndexProximal', riggedLeftHand.LeftIndexProximal)
    rigRotation('LeftIndexIntermediate', riggedLeftHand.LeftIndexIntermediate)
    rigRotation('LeftIndexDistal', riggedLeftHand.LeftIndexDistal)
    rigRotation('LeftMiddleProximal', riggedLeftHand.LeftMiddleProximal)
    rigRotation('LeftMiddleIntermediate', riggedLeftHand.LeftMiddleIntermediate)
    rigRotation('LeftMiddleDistal', riggedLeftHand.LeftMiddleDistal)
    rigRotation('LeftThumbMetacarpal', riggedLeftHand.LeftThumbProximal)
    rigRotation('LeftThumbProximal', riggedLeftHand.LeftThumbIntermediate)
    rigRotation('LeftThumbDistal', riggedLeftHand.LeftThumbDistal)
    rigRotation('LeftLittleProximal', riggedLeftHand.LeftLittleProximal)
    rigRotation('LeftLittleIntermediate', riggedLeftHand.LeftLittleIntermediate)
    rigRotation('LeftLittleDistal', riggedLeftHand.LeftLittleDistal)
  }

  if (riggedRightHand) {
    if (riggedPose) {
      rigRotation('RightHand', {
        // Combine Z axis from pose hand and X/Y axis from hand wrist rotation
        z: riggedPose.RightHand.z,
        y: riggedRightHand.RightWrist.y,
        x: riggedRightHand.RightWrist.x,
      })
    }
    rigRotation('RightRingProximal', riggedRightHand.RightRingProximal)
    rigRotation('RightRingIntermediate', riggedRightHand.RightRingIntermediate)
    rigRotation('RightRingDistal', riggedRightHand.RightRingDistal)
    rigRotation('RightIndexProximal', riggedRightHand.RightIndexProximal)
    rigRotation('RightIndexIntermediate', riggedRightHand.RightIndexIntermediate)
    rigRotation('RightIndexDistal', riggedRightHand.RightIndexDistal)
    rigRotation('RightMiddleProximal', riggedRightHand.RightMiddleProximal)
    rigRotation('RightMiddleIntermediate', riggedRightHand.RightMiddleIntermediate)
    rigRotation('RightMiddleDistal', riggedRightHand.RightMiddleDistal)
    rigRotation('RightThumbMetacarpal', riggedRightHand.RightThumbProximal)
    rigRotation('RightThumbProximal', riggedRightHand.RightThumbIntermediate)
    rigRotation('RightThumbDistal', riggedRightHand.RightThumbDistal)
    rigRotation('RightLittleProximal', riggedRightHand.RightLittleProximal)
    rigRotation('RightLittleIntermediate', riggedRightHand.RightLittleIntermediate)
    rigRotation('RightLittleDistal', riggedRightHand.RightLittleDistal)
  }
}
