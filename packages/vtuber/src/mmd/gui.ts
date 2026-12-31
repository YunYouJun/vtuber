import type { Object3D } from 'three'

/**
 * GUI
 */
export async function initGui(
  helper: { enable: (name: 'animation' | 'ik' | 'physics', enabled: boolean) => void },
  effect: { enabled: boolean },
  ikHelper?: Object3D,
  physicsHelper?: Object3D,
) {
  const { GUI } = await import('three/examples/jsm/libs/lil-gui.module.min.js')

  const params = {
    animation: true,
    ik: true,
    outline: true,
    physics: true,
    showIkBones: false,
    showRigidBodies: false,
  }

  const gui = new GUI({ title: '控制面板' })

  gui
    .add(params, 'animation')
    .name('动画')
    .onChange(() => {
      helper.enable('animation', params.animation)
    })

  gui
    .add(params, 'ik')
    .name('反向动力学')
    .onChange(() => {
      helper.enable('ik', params.ik)
    })

  gui
    .add(params, 'outline')
    .name('描边')
    .onChange(() => {
      effect.enabled = params.outline
    })

  gui
    .add(params, 'physics')
    .name('物理')
    .onChange(() => {
      helper.enable('physics', params.physics)
    })

  gui
    .add(params, 'showIkBones')
    .name('显示骨骼')
    .onChange(() => {
      if (ikHelper)
        ikHelper.visible = params.showIkBones
    })

  gui
    .add(params, 'showRigidBodies')
    .name('显示刚体')
    .onChange(() => {
      if (physicsHelper)
        physicsHelper.visible = params.showRigidBodies
    })

  return gui
}
