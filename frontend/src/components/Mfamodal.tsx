// frontend/src/components/MFAModal.tsx
// Shown when the backend automation pauses for an email verification code.
// The user types their code here; it is POSTed to /api/submit-code which
// resolves the Promise in publicLoadSite.js and resumes the browser script.

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Mail, ShieldCheck } from "lucide-react"

interface MFAModalProps {
  isOpen: boolean
  onSubmit: (code: string) => Promise<void>
}

export function MFAModal({ isOpen, onSubmit }: MFAModalProps) {
  const [code, setCode]           = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError]         = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-focus input when modal opens
  useEffect(() => {
    if (isOpen) {
      setCode("")
      setError(null)
      setIsSubmitting(false)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSubmit = async () => {
    const trimmed = code.trim()
    if (!trimmed) {
      setError("Please enter the verification code.")
      return
    }
    setError(null)
    setIsSubmitting(true)
    try {
      await onSubmit(trimmed)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit code.")
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-slate-800 rounded-xl border border-slate-600 shadow-2xl max-w-md w-full mx-4">

        {/* Header */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-700">
          <div className="w-10 h-10 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center flex-shrink-0">
            <ShieldCheck className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-100">Email Verification Required</h2>
            <p className="text-slate-400 text-xs mt-0.5">Automation paused — user action needed</p>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <div className="flex items-start gap-3 p-3 bg-amber-900/20 border border-amber-700/40 rounded-lg">
            <Mail className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
            <p className="text-amber-200 text-sm leading-relaxed">
              Check your email for a verification code and enter it below. The automation will
              resume automatically once the code is submitted.
            </p>
          </div>

          <div>
            <Label htmlFor="mfa-code" className="text-sm font-semibold text-slate-300 mb-2 block">
              Verification Code
            </Label>
            <input
              ref={inputRef}
              id="mfa-code"
              type="text"
              inputMode="numeric"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              placeholder="Enter 6-digit code"
              maxLength={8}
              className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-slate-100
                         placeholder-slate-500 text-xl tracking-[0.4em] font-mono text-center
                         focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {error && (
            <p className="text-red-400 text-sm font-medium">{error}</p>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 pb-6">
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || !code.trim()}
            className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-semibold
                       disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Submitting…" : "Submit Code & Resume Automation"}
          </Button>
        </div>

      </div>
    </div>
  )
}