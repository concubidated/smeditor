// Arrow art from Peters-Cel by Pete-Lawrence.

import { BLEND_MODES, Container, Sprite, Texture } from "pixi.js"
import { NoteskinOptions } from "../../Noteskin"

import { ModelRenderer } from "../../dance/default/ModelRenderer"
import { NoteFlashContainer } from "../../dance/default/NoteFlash"
import receptorUrl from "../../dance/default/receptor.png"

import holdBodyActiveUrl from "../../dance/default/hold/bodyActive.png"
import holdBodyInactiveUrl from "../../dance/default/hold/bodyInactive.png"
import holdBottomCapActiveUrl from "../../dance/default/hold/bottomCapActive.png"
import holdBottomCapInactiveUrl from "../../dance/default/hold/bottomCapInactive.png"
import holdTopCapActiveUrl from "../../dance/default/hold/topCapActive.png"
import holdTopCapInactiveUrl from "../../dance/default/hold/topCapInactive.png"

import { BezierAnimator } from "../../../../../util/BezierEasing"
import { rgbtoHex } from "../../../../../util/Color"
import { clamp } from "../../../../../util/Math"
import { NotedataEntry } from "../../../../sm/NoteTypes"
import { HoldBody } from "../../_template/HoldBody"
import { HoldTail } from "../../_template/HoldTail"
import rollBodyActiveUrl from "../../dance/default/roll/bodyActive.png"
import rollBodyInactiveUrl from "../../dance/default/roll/bodyInactive.png"
import rollBottomCapActiveUrl from "../../dance/default/roll/bottomCapActive.png"
import rollBottomCapInactiveUrl from "../../dance/default/roll/bottomCapInactive.png"
import rollTopCapActiveUrl from "../../dance/default/roll/topCapActive.png"
import rollTopCapInactiveUrl from "../../dance/default/roll/topCapInactive.png"
import { DiamondRenderer } from "./DiamondRenderer"

const receptorTex = Texture.from(receptorUrl)

const holdTex = {
  hold: {
    active: {
      body: Texture.from(holdBodyActiveUrl),
      topCap: Texture.from(holdTopCapActiveUrl),
      bottomCap: Texture.from(holdBottomCapActiveUrl),
    },
    inactive: {
      body: Texture.from(holdBodyInactiveUrl),
      topCap: Texture.from(holdTopCapInactiveUrl),
      bottomCap: Texture.from(holdBottomCapInactiveUrl),
    },
  },
  roll: {
    active: {
      body: Texture.from(rollBodyActiveUrl),
      topCap: Texture.from(rollTopCapActiveUrl),
      bottomCap: Texture.from(rollBottomCapActiveUrl),
    },
    inactive: {
      body: Texture.from(rollBodyInactiveUrl),
      topCap: Texture.from(rollTopCapInactiveUrl),
      bottomCap: Texture.from(rollBottomCapInactiveUrl),
    },
  },
}

const rotationMap: Record<string, number> = {
  Left: 0,
  Down: -90,
  Up: 90,
  Right: 180,
}

const toRotate = [
  "Receptor",
  "Tap",
  "Lift",
  "Fake",
  "Hold Inactive Head",
  "Hold Active Head",
  "Roll Inactive Head",
  "Roll Active Head",
  "NoteFlash",
]

function makeReceptor(
  tex: Texture,
  size: number,
  options: {
    noteskin: import("../../Noteskin").Noteskin
    columnNumber: number
  }
) {
  let zoomanim: string | undefined
  const container = new Container()
  const spr = new Sprite(tex)
  spr.width = size
  spr.height = size
  spr.anchor.set(0.5)
  const overlay = new Sprite(tex)
  overlay.width = size
  overlay.height = size
  overlay.alpha = 0
  overlay.blendMode = BLEND_MODES.ADD
  overlay.anchor.set(0.5)
  container.addChild(spr, overlay)
  options.noteskin.on(
    container,
    "press",
    opt => opt.columnNumber == options.columnNumber && (overlay.alpha = 0.2)
  )
  options.noteskin.on(
    container,
    "lift",
    opt => opt.columnNumber == options.columnNumber && (overlay.alpha = 0)
  )
  options.noteskin.on(container, "ghosttap", opt => {
    if (opt.columnNumber == options.columnNumber) {
      BezierAnimator.finish(zoomanim)
      zoomanim = BezierAnimator.animate(
        container,
        {
          "0": {
            "scale.x": 0.75,
            "scale.y": 0.75,
          },
          "1": {
            "scale.x": 1,
            "scale.y": 1,
          },
        },
        0.11
      )
    }
  })
  options.noteskin.onUpdate(container, r => {
    const partialBeat = ((r.getVisualBeat() % 1) + 1) % 1
    const col = clamp(1 - partialBeat, 0.5, 1) * 255
    spr.tint = rgbtoHex(col, col, col)
  })
  return container
}

const arrowElements = {
  Receptor: (options: {
    noteskin: import("../../Noteskin").Noteskin
    columnNumber: number
  }) => makeReceptor(receptorTex, 69, options),
  Tap: (options: { note?: NotedataEntry }) => {
    const spr = new Sprite(Texture.WHITE)
    ModelRenderer.setNoteTex(spr, options.note)
    spr.anchor.set(0.5)
    return spr
  },
  NoteFlash: (options: {
    noteskin: import("../../Noteskin").Noteskin
    columnNumber: number
  }) => {
    return new NoteFlashContainer(options.noteskin, options.columnNumber)
  },
  Fake: { element: "Tap" as const },
  Lift: { element: "Tap" as const },
  Mine: { element: "Tap" as const },
  "Hold Active Head": { element: "Tap" as const },
  "Hold Inactive Head": { element: "Tap" as const },
  "Hold Active Body": () => new HoldBody(holdTex.hold.active.body),
  "Hold Inactive Body": () => new HoldBody(holdTex.hold.inactive.body),
  "Hold Active TopCap": () => new Sprite(Texture.EMPTY),
  "Hold Inactive TopCap": () => new Sprite(Texture.EMPTY),
  "Hold Active BottomCap": () => new HoldTail(holdTex.hold.active.bottomCap),
  "Hold Inactive BottomCap": () =>
    new HoldTail(holdTex.hold.inactive.bottomCap),
  "Roll Active Head": { element: "Tap" as const },
  "Roll Inactive Head": { element: "Tap" as const },
  "Roll Active Body": () => new HoldBody(holdTex.roll.active.body),
  "Roll Inactive Body": () => new HoldBody(holdTex.roll.inactive.body),
  "Roll Active TopCap": () => new Sprite(Texture.EMPTY),
  "Roll Inactive TopCap": () => new Sprite(Texture.EMPTY),
  "Roll Active BottomCap": () => new HoldTail(holdTex.roll.active.bottomCap),
  "Roll Inactive BottomCap": () =>
    new HoldTail(holdTex.roll.inactive.bottomCap),
}

const centerElements = {
  Receptor: (options: {
    noteskin: import("../../Noteskin").Noteskin
    columnNumber: number
  }) => makeReceptor(DiamondRenderer.receptorTex, 64, options),
  Tap: (options: { note?: NotedataEntry }) => {
    const spr = new Sprite(Texture.WHITE)
    DiamondRenderer.setNoteTex(spr, options.note)
    spr.anchor.set(0.5)
    return spr
  },
  NoteFlash: (options: {
    noteskin: import("../../Noteskin").Noteskin
    columnNumber: number
  }) => {
    return new NoteFlashContainer(options.noteskin, options.columnNumber)
  },
  Fake: { element: "Tap" as const },
  Lift: { element: "Tap" as const },
  Mine: { element: "Tap" as const },
  "Hold Active Head": { element: "Tap" as const },
  "Hold Inactive Head": { element: "Tap" as const },
  "Hold Active Body": () => new HoldBody(holdTex.hold.active.body),
  "Hold Inactive Body": () => new HoldBody(holdTex.hold.inactive.body),
  "Hold Active TopCap": () => new Sprite(Texture.EMPTY),
  "Hold Inactive TopCap": () => new Sprite(Texture.EMPTY),
  "Hold Active BottomCap": () => new HoldTail(holdTex.hold.active.bottomCap),
  "Hold Inactive BottomCap": () =>
    new HoldTail(holdTex.hold.inactive.bottomCap),
  "Roll Active Head": { element: "Tap" as const },
  "Roll Inactive Head": { element: "Tap" as const },
  "Roll Active Body": () => new HoldBody(holdTex.roll.active.body),
  "Roll Inactive Body": () => new HoldBody(holdTex.roll.inactive.body),
  "Roll Active TopCap": () => new Sprite(Texture.EMPTY),
  "Roll Inactive TopCap": () => new Sprite(Texture.EMPTY),
  "Roll Active BottomCap": () => new HoldTail(holdTex.roll.active.bottomCap),
  "Roll Inactive BottomCap": () =>
    new HoldTail(holdTex.roll.inactive.bottomCap),
}

export default {
  elements: {
    Left: arrowElements,
    Center: centerElements,
  },
  load: function (element, options) {
    const col = element.columnName
    if (col == "Center") {
      return this.loadElement(element, options)
    }

    element.columnName = "Left"
    const sprite = this.loadElement(element, options)
    if (toRotate.includes(element.element) && col in rotationMap) {
      sprite.rotation = (rotationMap[col] * Math.PI) / 180
    }
    return sprite
  },
  init(renderer) {
    ModelRenderer.initArrowTex()
    DiamondRenderer.init(renderer.chartManager.app)
  },
  update(renderer) {
    ModelRenderer.setArrowTexTime(renderer.chartManager.app)
    DiamondRenderer.setArrowTexTime(renderer.chartManager.app)
  },
  hideIcons: ["Lift"],
} satisfies NoteskinOptions
