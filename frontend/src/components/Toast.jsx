import { createContext, useContext, useState, useCallback } from 'react'
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react'

const ToastContext = createContext(null)

const icons = {
  success: <CheckCircle size={18} className="text-emerald-500" />,
  error:   <AlertCircle size={18} className="text-red-500" />,
  info:    <Info size={18} className="text-blue-500" />,
  warning: <AlertTriangle size={18} className="text-yellow-500" />,
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const add = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, message, type }])
    if (duration > 0) {
      setTimeout(() => remove(id), duration)
    }
  }, [])

  const remove = useCallback((id) => {
    setToasts(t => t.filter(x => x.id !== id))
  }, [])

  return (
    <ToastContext.Provider value={{ toast: add }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map(t => (
          <div key={t.id}
            className="pointer-events-auto flex items-start gap-3 bg-white border border-slate-200 rounded-xl shadow-lg px-4 py-3 animate-slide-in">
            <span className="mt-0.5 shrink-0">{icons[t.type]}</span>
            <p className="flex-1 text-sm text-slate-700 font-medium">{t.message}</p>
            <button onClick={() => remove(t.id)} className="shrink-0 text-slate-400 hover:text-slate-600 mt-0.5">
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
      <style>{`
        @keyframes slide-in { from { opacity:0; transform:translateX(100%) } to { opacity:1; transform:translateX(0) } }
        .animate-slide-in { animation: slide-in 0.25s ease-out; }
      `}</style>
    </ToastContext.Provider>
  )
}

export function useToast() { return useContext(ToastContext) }
