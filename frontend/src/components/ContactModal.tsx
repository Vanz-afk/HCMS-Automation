import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { X } from "lucide-react"

type ContactRole = "RPO" | "Tenant" | "Authorized Agent"

interface ContactFormData {
  firstName: string
  lastName: string
  email: string
}

interface ContactModalProps {
  isOpen: boolean
  onClose: () => void
  onSaveSuccess?: () => void
}

export function ContactModal({ isOpen, onClose, onSaveSuccess }: ContactModalProps) {
  const [selectedRole, setSelectedRole] = useState<ContactRole>("RPO")
  const [formData, setFormData] = useState<ContactFormData>({
    firstName: "",
    lastName: "",
    email: ""
  })
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error", text: string } | null>(null)

  const roles: ContactRole[] = ["RPO", "Tenant", "Authorized Agent"]

  const handleInputChange = (field: keyof ContactFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const validateForm = (): boolean => {
    if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.email.trim()) {
      setMessage({
        type: "error",
        text: "Please fill out all required fields before saving."
      })
      return false
    }
    return true
  }

  const handleSave = async () => {
    if (!validateForm()) return

    setIsSaving(true)
    setMessage(null)

    try {
      // Map role names to contact types
      const typeMap: { [key: string]: string } = {
        'RPO': 'rpo',
        'Tenant': 'tenant',
        'Authorized Agent': 'agent'
      }
      const contactType = typeMap[selectedRole]

      const response = await fetch(`/api/contacts/${contactType}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          email: formData.email.trim()
        })
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(errorText || "Failed to save contact information")
      }

      setMessage({
        type: "success",
        text: `Contact information for ${selectedRole} saved successfully.`
      })

      setFormData({
        firstName: "",
        lastName: "",
        email: ""
      })

      setTimeout(() => {
        onSaveSuccess?.()
        onClose()
      }, 1500)
    } catch (err) {
      setMessage({
        type: "error",
        text: `Error: ${err instanceof Error ? err.message : "Unknown error occurred"}`
      })
    } finally {
      setIsSaving(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-slate-800 rounded-xl border border-slate-700 shadow-xl max-w-md w-full mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
          <h2 className="text-xl font-bold text-slate-100">Contact Information</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-300 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Role Selection Tabs */}
          <div>
            <Label className="text-sm font-semibold text-slate-300 mb-3 block">Select Role</Label>
            <div className="flex flex-col gap-2">
              {roles.map(role => (
                <button
                  key={role}
                  onClick={() => {
                    setSelectedRole(role)
                    setFormData({ firstName: "", lastName: "", email: "" })
                    setMessage(null)
                  }}
                  className={`px-4 py-3 rounded-lg text-sm font-medium transition-all text-left ${
                    selectedRole === role
                      ? "bg-blue-600 text-white ring-2 ring-blue-400"
                      : "bg-slate-700 text-slate-200 hover:bg-slate-600"
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>

          {/* Form Fields */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="firstName" className="text-sm font-semibold text-slate-300 mb-2 block">
                First Name
              </Label>
              <input
                id="firstName"
                type="text"
                value={formData.firstName}
                onChange={(e) => handleInputChange("firstName", e.target.value)}
                placeholder="Enter first name"
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <Label htmlFor="lastName" className="text-sm font-semibold text-slate-300 mb-2 block">
                Last Name
              </Label>
              <input
                id="lastName"
                type="text"
                value={formData.lastName}
                onChange={(e) => handleInputChange("lastName", e.target.value)}
                placeholder="Enter last name"
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <Label htmlFor="email" className="text-sm font-semibold text-slate-300 mb-2 block">
                Email Address
              </Label>
              <input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                placeholder="Enter email address"
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Message */}
          {message && (
            <div
              className={`p-3 rounded-lg text-sm font-medium ${
                message.type === "success"
                  ? "bg-green-900/30 border border-green-700 text-green-300"
                  : "bg-red-900/30 border border-red-700 text-red-300"
              }`}
            >
              {message.text}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 py-4 border-t border-slate-700">
          <Button
            onClick={onClose}
            className="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-100"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
          >
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>
    </div>
  )
}
