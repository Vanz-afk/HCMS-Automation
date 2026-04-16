import React, { useState } from "react"
import { ChevronDown, ChevronUp, Terminal, X } from "lucide-react"
import { Button } from "@/components/ui/button"

interface TerminalPanelProps {
  lines: string[]
  isLoading: boolean
}

/**
 * ===========================================================================
 * COLLAPSIBLE TERMINAL PANEL
 * ===========================================================================
 * Modern terminal output panel that:
 * - Can be toggled collapsed/expanded
 * - Displays as a bottom panel (not fixed to the side)
 * - Has proper scrolling for long output
 * - Shows connection status
 * - Auto-scrolls to latest output
 */
export const TerminalPanel: React.FC<TerminalPanelProps> = ({ lines, isLoading }) => {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isVisible, setIsVisible] = useState(true)

  if (!isVisible) {
    return (
      <div className="fixed bottom-4 right-4 z-40">
        <Button
          onClick={() => setIsVisible(true)}
          className="bg-slate-700 hover:bg-slate-600 text-white gap-2 shadow-lg"
        >
          <Terminal className="w-4 h-4" />
          Show Output
        </Button>
      </div>
    )
  }

  return (
    <div
      className={`
        fixed bottom-0 left-0 right-0 z-50
        bg-slate-950 border-t border-slate-700 shadow-2xl
        transition-all duration-300
        ${isCollapsed ? "h-12" : "h-80 md:h-96"}
      `}
    >
      {/* Header */}
      <div className="flex-none flex items-center justify-between px-5 py-3 bg-slate-900 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <Terminal className="w-4 h-4 text-green-400" />
          <span className="text-sm font-mono font-semibold text-green-400">System Output</span>
          <div className="ml-2 flex gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/60" />
            <div className="w-2.5 h-2.5 rounded-full bg-green-500/60" />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Connection Status */}
          <div className="flex items-center gap-2 px-3 py-1 bg-slate-800 rounded-full border border-slate-700 text-xs font-mono text-slate-400">
            <div className={`w-1.5 h-1.5 rounded-full ${isLoading ? "bg-yellow-400 animate-pulse" : "bg-green-500"}`} />
            <span>{isLoading ? "Processing…" : "Ready"}</span>
          </div>

          {/* Control Buttons */}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="h-8 w-8 p-0 text-slate-400 hover:text-slate-200"
          >
            {isCollapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={() => setIsVisible(false)}
            className="h-8 w-8 p-0 text-slate-400 hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Terminal Output */}
      {!isCollapsed && (
        <div
          className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed custom-scrollbar"
          ref={(el) => {
            if (el) el.scrollTop = el.scrollHeight
          }}
        >
          {lines.length === 0 ? (
            <div className="text-slate-500 italic text-center py-8">No output yet...</div>
          ) : (
            lines.map((line, i) => {
              let color = "text-slate-300"
              if (line.includes("[ERROR]")) color = "text-red-400"
              else if (line.includes("[OK]")) color = "text-green-400"
              else if (line.includes("[BACKEND]")) color = "text-cyan-400"
              else if (line.includes("[SYSTEM]")) color = "text-yellow-400"
              else if (line.includes("[INFO]")) color = "text-blue-400"
              else if (line.includes("[SERVER]")) color = "text-purple-400"

              return (
                <div key={i} className={`${color} mb-0.5 whitespace-pre-wrap break-all`}>
                  {line}
                </div>
              )
            })
          )}
        </div>
      )}

      {/* Optional: Footer status bar when expanded */}
      {!isCollapsed && (
        <div className="flex-none px-4 py-2 bg-slate-900 border-t border-slate-700 text-xs font-mono text-slate-500">
          Total output lines: {lines.length}
        </div>
      )}
    </div>
  )
}

/**
 * Floating Terminal Button - shown when terminal is minimized
 * Use this if you want a floating button approach instead of fixed bottom panel
 */
export const FloatingTerminalButton: React.FC<{ lineCount: number }> = ({ lineCount }) => (
  <div className="fixed bottom-4 right-4 z-40">
    <Button className="bg-slate-700 hover:bg-slate-600 text-white gap-2 shadow-lg rounded-full">
      <Terminal className="w-4 h-4" />
      <span className="text-xs font-semibold">{lineCount} lines</span>
    </Button>
  </div>
)
