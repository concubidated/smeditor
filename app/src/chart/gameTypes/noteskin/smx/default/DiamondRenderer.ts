import {
  BaseTexture,
  Container,
  Geometry,
  Graphics,
  Mesh,
  MIPMAP_MODES,
  Rectangle,
  RenderTexture,
  Shader,
  Sprite,
  Texture,
} from "pixi.js"
import { App } from "../../../../../App"
import { Options } from "../../../../../util/Options"
import { NotedataEntry } from "../../../../sm/NoteTypes"

import tapPartsUrl from "../../dance/default/tap/parts.png"
import liftPartsUrl from "../../dance/default/lift/parts.png"
import mineFrameUrl from "../../dance/default/mine/frame.png"
import minePartsUrl from "../../dance/default/mine/parts.png"

import arrowGradientFrag from "../../dance/default/shader/arrow_gradient.frag?raw"
import liftGradientFrag from "../../dance/default/shader/lift_gradient.frag?raw"
import mineGradientFrag from "../../dance/default/shader/mine_gradient.frag?raw"
import noopFrag from "../../dance/default/shader/noop.frag?raw"
import noopVert from "../../dance/default/shader/noop.vert?raw"

const BODY_U = 0.421875
const FRAME_OUTER_U = 0.1
const FRAME_INNER_U = 0.22

function diamondGeometry(
  radius: number,
  u: number,
  v0 = 0.3,
  v1 = 0.9
): Geometry {
  const positions = [0, -radius, radius, 0, 0, radius, -radius, 0]
  const uvs = [u, v0, u, (v0 + v1) / 2, u, v1, u, (v0 + v1) / 2]
  return new Geometry()
    .addAttribute("aVertexPosition", positions, 2)
    .addAttribute("aUvs", uvs, 2)
    .addIndex([0, 1, 2, 0, 2, 3])
}

function diamondFrameGeometry(
  outer: number,
  inner: number,
  uOuter: number,
  uInner: number
): Geometry {
  const positions = [
    0,
    -outer,
    outer,
    0,
    0,
    outer,
    -outer,
    0,
    0,
    -inner,
    inner,
    0,
    0,
    inner,
    -inner,
    0,
  ]
  const uvs = [
    uOuter,
    0.15,
    uOuter,
    0.45,
    uOuter,
    0.85,
    uOuter,
    0.45,
    uInner,
    0.2,
    uInner,
    0.45,
    uInner,
    0.8,
    uInner,
    0.45,
  ]
  const indices = [
    0,
    1,
    5,
    0,
    5,
    4, // top-right
    1,
    2,
    6,
    1,
    6,
    5, // right-bottom
    2,
    3,
    7,
    2,
    7,
    6, // bottom-left
    3,
    0,
    4,
    3,
    4,
    7, // left-top
  ]
  return new Geometry()
    .addAttribute("aVertexPosition", positions, 2)
    .addAttribute("aUvs", uvs, 2)
    .addIndex(indices)
}

function drawDiamond(g: Graphics, radius: number) {
  g.drawPolygon(0, -radius, radius, 0, 0, radius, -radius, 0)
}

export class DiamondRenderer {
  static arrowPartsTex = BaseTexture.from(tapPartsUrl, {
    mipmap: MIPMAP_MODES.OFF,
  })
  static liftPartsTex = BaseTexture.from(liftPartsUrl, {
    mipmap: MIPMAP_MODES.OFF,
  })
  static minePartsTex = BaseTexture.from(minePartsUrl, {
    mipmap: MIPMAP_MODES.OFF,
  })

  static noteTex: RenderTexture
  static noteContainer = new Container()
  static liftTex: RenderTexture
  static liftContainer = new Container()
  static mineTex: RenderTexture
  static mineContainer = new Container()
  static receptorTex: RenderTexture

  private static loaded = false

  static init(app: App) {
    if (this.loaded) return

    this.noteTex = RenderTexture.create({
      width: 256,
      height: 320,
      resolution: Options.performance.resolution,
    })
    this.liftTex = RenderTexture.create({
      width: 256,
      height: 320,
      resolution: Options.performance.resolution,
    })
    this.mineTex = RenderTexture.create({
      width: 64,
      height: 64,
      resolution: Options.performance.resolution,
    })
    this.receptorTex = RenderTexture.create({
      width: 64,
      height: 64,
      resolution: Options.performance.resolution,
    })

    const bodyGeom = diamondGeometry(20, BODY_U)
    const frameGeom = diamondFrameGeometry(26, 20, FRAME_OUTER_U, FRAME_INNER_U)
    const liftBodyGeom = diamondGeometry(20, 0.42)

    for (let i = 0; i < 10; i++) {
      const cell = new Container()
      cell.x = (i % 3) * 64 + 32
      cell.y = Math.floor(i / 3) * 64 + 32

      const frame = new Mesh(
        frameGeom,
        Shader.from(noopVert, noopFrag, { sampler0: this.arrowPartsTex })
      )
      const body = new Mesh(
        bodyGeom,
        Shader.from(noopVert, arrowGradientFrag, {
          sampler0: this.arrowPartsTex,
          time: 0,
          quant: i,
        })
      )
      body.name = "body" + i
      cell.addChild(frame, body)
      this.noteContainer.addChild(cell)
    }

    for (let i = 0; i < 10; i++) {
      const cell = new Container()
      cell.x = (i % 3) * 64 + 32
      cell.y = Math.floor(i / 3) * 64 + 32
      const body = new Mesh(
        liftBodyGeom,
        Shader.from(noopVert, liftGradientFrag, {
          sampler0: this.liftPartsTex,
          time: 0,
          quant: i,
        })
      )
      body.name = "body" + i
      cell.addChild(body)
      this.liftContainer.addChild(cell)
    }

    {
      const mineBody = new Mesh(
        diamondGeometry(22, 0.5, 0.2, 0.9),
        Shader.from(noopVert, mineGradientFrag, {
          sampler0: this.minePartsTex,
          time: 0,
        })
      )
      const mineFrame = new Sprite(Texture.from(mineFrameUrl))
      mineFrame.width = 56
      mineFrame.height = 56
      mineFrame.anchor.set(0.5)

      const mask = new Graphics()
      mask.beginFill(0xffffff)
      drawDiamond(mask, 26)
      mask.endFill()
      this.mineContainer.position.set(32)
      this.mineContainer.addChild(mineBody, mineFrame, mask)
      this.mineContainer.mask = mask
    }

    const receptor = new Graphics()
    receptor.beginFill(0x1a1a1a)
    drawDiamond(receptor, 28)
    receptor.endFill()
    receptor.beginFill(0xf0f0f0)
    drawDiamond(receptor, 25)
    receptor.endFill()
    receptor.beginFill(0x2c2c2c)
    drawDiamond(receptor, 21)
    receptor.endFill()
    receptor.beginFill(0x3a3a3a)
    drawDiamond(receptor, 19)
    receptor.endFill()
    receptor.position.set(32, 32)
    app.renderer.render(receptor, { renderTexture: this.receptorTex })

    this.loaded = true
  }

  static setArrowTexTime(app: App) {
    if (!this.loaded) return
    const beat = app.chartManager.chartView!.getVisualBeat()
    const second = app.chartManager.chartView!.getVisualTime()

    for (let i = 0; i < 10; i++) {
      const noteCell = this.noteContainer.children[i] as Container
      const noteBody = noteCell.getChildByName("body" + i) as Mesh<Shader>
      noteBody.shader.uniforms.time = beat

      const liftCell = this.liftContainer.children[i] as Container
      const liftBody = liftCell.getChildByName("body" + i) as Mesh<Shader>
      liftBody.shader.uniforms.time = beat
    }

    const mineBody = this.mineContainer.children[0] as Mesh<Shader>
    mineBody.shader.uniforms.time = second
    this.mineContainer.rotation = (second % 1) * Math.PI * 2

    app.renderer.render(this.noteContainer, { renderTexture: this.noteTex })
    app.renderer.render(this.liftContainer, { renderTexture: this.liftTex })
    app.renderer.render(this.mineContainer, { renderTexture: this.mineTex })
  }

  static setNoteTex(sprite: Sprite, note: NotedataEntry | undefined) {
    if (note?.type == "Mine") {
      sprite.texture = this.mineTex
      return
    }
    const i = [4, 8, 12, 16, 24, 32, 48, 64, 96, 192].indexOf(note?.quant ?? 4)
    const base =
      (note?.type ?? "Tap") == "Lift"
        ? this.liftTex.baseTexture
        : this.noteTex.baseTexture
    sprite.texture = new Texture(
      base,
      new Rectangle((i % 3) * 64, Math.floor(i / 3) * 64, 64, 64)
    )
  }
}
