import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brush,
  Camera,
  ChevronUp,
  Crosshair,
  Download,
  Eraser,
  Expand,
  Flower2,
  Footprints,
  House,
  Map,
  MapPin,
  Maximize,
  Minus,
  Navigation2,
  Palette,
  Check,
  Pipette,
  Plus,
  Redo2,
  RotateCcwSquare,
  Route,
  Sprout,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  X,
  createElement,
} from 'lucide'

const icons = {
  palette: Palette,
  check: Check,
  book: BookOpen,
  paint: Brush,
  arrow: ArrowRight,
  left: ArrowLeft,
  plus: Plus,
  minus: Minus,
  fit: Maximize,
  expand: Expand,
  pin: MapPin,
  home: House,
  mute: VolumeX,
  sound: Volume2,
  flower: Flower2,
  walk: Footprints,
  map: Map,
  focus: Crosshair,
  x: X,
  camera: Camera,
  chevron: ChevronUp,
  route: Route,
  pipette: Pipette,
  erase: Eraser,
  trash: Trash2,
  undo: Undo2,
  redo: Redo2,
  sprout: Sprout,
  direction: Navigation2,
  download: Download,
  rotate: RotateCcwSquare,
}

export function icon(key: keyof typeof icons) {
  const svg = createElement(icons[key])
  svg.setAttribute('aria-hidden', 'true')
  return svg
}
export function mountIcons() {
  document
    .querySelectorAll<HTMLElement>('[data-i]')
    .forEach((el) => el.replaceWith(icon(el.dataset.i as keyof typeof icons)))
}
