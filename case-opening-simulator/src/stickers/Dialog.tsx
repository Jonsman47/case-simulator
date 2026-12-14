import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import './stickers.css'

export function Dialog({ children, label, close, className = '' }: {
  children: ReactNode; label: string; close: () => void; className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  return <dialog ref={ref} className={'st-dialog ' + className} aria-label={label}
    onClick={e => { if (e.target === e.currentTarget) close() }}
    onCancel={e => { e.preventDefault(); close() }}>
    <div className="st-window">
      <button type="button" className="st-close" aria-label={'Close ' + label} onClick={close}><X size={20}/></button>
      {children}
    </div>
  </dialog>
}
