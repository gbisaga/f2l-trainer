import { cases, generateCase } from './f2l-cases.ts'
import { faces, VirtualCube } from './virtual-cube.ts'
import type { Sticker } from './virtual-cube.ts'

type Point = Sticker['position']

const home = new VirtualCube().stickers
const inTargetSlot = ([x, y, z]: Point) => x === 1 && z === 1 && y <= 0

function project([x, y, z]: Point): [number, number] {
  return [72 + 23 * x - 18 * z, 72 - 24 * y + 8 * x + 11 * z]
}

function drawCase(ctx: CanvasRenderingContext2D, number: number) {
  ctx.clearRect(0, 0, 144, 144)
  const cube = generateCase(cases[number - 1])
  cube.stickers.forEach((sticker, index) => {
    const axis = sticker.normal.findIndex(value => value === 1)
    if (axis < 0) return
    const relevant = inTargetSlot(home[index].position) ||
      (sticker.position[1] < 1 && !inTargetSlot(sticker.position))
    const color = relevant ? faces[sticker.color].color : 0x747b83
    ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`
    ctx.strokeStyle = '#15191e'
    ctx.lineWidth = 1.6
    ctx.lineJoin = 'round'
    ctx.beginPath()
    for (const [i, [a, b]] of [[-1, -1], [1, -1], [1, 1], [-1, 1]].entries()) {
      const corner: Point = [...sticker.position]
      corner[axis] += 0.5
      corner[(axis + 1) % 3] += a * 0.5
      corner[(axis + 2) % 3] += b * 0.5
      const [x, y] = project(corner)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  })
}

export function createCasePreview(dialog: HTMLDialogElement) {
  const tooltip = document.createElement('div')
  tooltip.id = 'case-preview'
  tooltip.className = 'case-preview'
  tooltip.setAttribute('role', 'tooltip')
  tooltip.hidden = true
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 288
  canvas.setAttribute('role', 'img')
  tooltip.append(canvas)
  dialog.append(tooltip)
  const ctx = canvas.getContext('2d')
  ctx?.scale(2, 2)
  let anchor: HTMLLabelElement | undefined

  function hide() {
    if (anchor) anchor.control?.removeAttribute('aria-describedby')
    anchor = undefined
    tooltip.hidden = true
  }

  function show(label: HTMLLabelElement, number: number) {
    if (!ctx) return
    hide()
    anchor = label
    drawCase(ctx, number)
    canvas.setAttribute('aria-label', `F2L ${number}, front-right case preview`)
    label.control?.setAttribute('aria-describedby', tooltip.id)
    tooltip.hidden = false

    const bounds = label.getBoundingClientRect()
    const { offsetWidth: width, offsetHeight: height } = tooltip
    const gap = 6
    const left = bounds.right + gap + width <= window.innerWidth
      ? bounds.right + gap : Math.max(gap, bounds.left - width - gap)
    const top = Math.max(gap, Math.min(bounds.top + (bounds.height - height) / 2, window.innerHeight - height - gap))
    tooltip.style.left = `${left}px`
    tooltip.style.top = `${top}px`
  }

  dialog.addEventListener('close', hide)
  dialog.addEventListener('scroll', hide)
  window.addEventListener('resize', hide)
  return (label: HTMLLabelElement, checkbox: HTMLInputElement, number: number) => {
    label.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') show(label, number)
    })
    label.addEventListener('pointerleave', () => { if (anchor === label) hide() })
    checkbox.addEventListener('focus', () => show(label, number))
    checkbox.addEventListener('blur', () => { if (anchor === label) hide() })
  }
}
