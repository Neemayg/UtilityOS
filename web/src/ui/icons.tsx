import {
  Combine, Scissors, Minimize2, Image as ImageIcon, FileText, FileType, RotateCw, Layers, Search, Star, X, Upload,
  Download, ChevronUp, ChevronDown, File as FileIcon, Check, AlertCircle, History, Settings, Workflow, GripVertical, Hash, Droplet, Lock, Unlock, PenLine, FileInput, ScanText, Music, Video, Scissors as Trim, Volume2, AudioLines, MousePointer2, Type, Highlighter, Pencil, Eraser, Signature, Undo2, Trash2,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  combine: Combine, scissors: Scissors, minimize: Minimize2, image: ImageIcon, "file-text": FileText,
  "file-type": FileType, rotate: RotateCw, layers: Layers, search: Search, star: Star, x: X, upload: Upload,
  download: Download, up: ChevronUp, down: ChevronDown, file: FileIcon, check: Check, alert: AlertCircle,
  history: History, settings: Settings, workflow: Workflow, grip: GripVertical,
  hash: Hash, droplet: Droplet, lock: Lock, unlock: Unlock, pen: PenLine, form: FileInput, ocr: ScanText, music: Music, video: Video, trim: Trim, volume: Volume2, audio: AudioLines,
  pointer: MousePointer2, type: Type, highlighter: Highlighter, pencil: Pencil, eraser: Eraser, signature: Signature, undo: Undo2, trash: Trash2,
};

export function Icon({ name, size = 18, className }: { name: string; size?: number; className?: string }) {
  const C = ICONS[name] ?? FileIcon;
  return <C size={size} strokeWidth={1.75} className={className} aria-hidden="true" />;
}
