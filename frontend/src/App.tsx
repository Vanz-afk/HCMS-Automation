import './App.css'
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { FileText, Loader2, Plus, Minus, Trash2, Users, Lock } from "lucide-react"
import { ContactModal } from '@/components/ContactModal'
import { ApplicationContactModal } from '@/components/ApplicationContactModal'
import { MFAModal } from '@/components/Mfamodal'
import { Container, Section, Card, Grid, PageHeader } from "@/components/Layout"
import { TerminalPanel } from "@/components/TerminalPanel"

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

type PermitType = "BLU" | "Sign" | "Entrance" | "Encroachment Sign" | "Encroachment Util" | "Encroachment Other"
type LDRType = "Site Specific" | "Non-Site Specific"
type FileType = "Permit" | "LDR" | "Pre Consultation" | "General Inquiry"
type CreationMethod = "Public" | "Employee"

type PermitStatus = 
  | "No Status"
  | "Permit Application On Hold"
  | "Permit Approved (Pending Payment)"
  | "No Permit Required"
  | "Permit Canceled"
  | "Post permit issuance"
  | "Pending payment"
  | "Permit Expired"
  | "Permit Issued"
  | "PSC CMO"
  | "Approval menu from manager"
  | "Permit application declined"
  | "Permit application withdrawn by client"
  | "Permit replacement"
  | "Permit version update"

type LDRStatus =
  | "No Status"
  | "LDR Review processes"
  | "Initial review complete"
  | "Initial review complete / final comments"
  | "Interim correspondence"
  | "No LDR required"
  | "Withdraw"
  | "Final correspondence"
  | "Clarification"

// Used by Sign, BLU, Entrance only — these three have an RPO contact slot
type RPORelation =
  | "RPO = Applicant Contact"    // RPO and submitter are the same person → use TEST_* credentials
  | "RPO = Different Person"     // RPO has their own record → use RPO_* credentials

// Tenant can be one of three things depending on permit type:
//   "Tenant = RPO"               → Sign/BLU/Entrance only ... reuse whatever RPO resolved to
//   "Tenant = Applicant Contact" → Encroachment only ... reuse TEST_* credentials  
//   "Tenant = Different Person"  → Either group ... use TENANT_* credentials
type TenantRelation =
  | "Tenant = RPO"
  | "Tenant = Applicant Contact"
  | "Tenant = Different Person"

// Auth agent is binary across all permit types
type AuthAgentRelation =
  | "Auth. Agent = None"             // skip agent module entirely
  | "Auth. Agent = Different Person" // use AGENT_* credentials

// ============================================================================
// INTERFACE DEFINITIONS
// ============================================================================

interface QueueItem {
  id: string
  creationMethod: CreationMethod
  fileType: FileType
  subType?: PermitType | LDRType
  status?: PermitStatus | LDRStatus | "No Status"
  quantity: number
  timestamp: string
  contacts?: ContactInfo //optional...LDR/PC/GI don't have this functionality yet
}

// Output format sent to the backend for each queue item
interface OutputRecord {
  Site: string
  Type: string
  SubType: string
  Status: string
  Amount: number
  Contacts?:{
    RPOIsADiffPerson: boolean
    TenantIsADiffPerson: boolean
    TenantIsRPO: boolean //True for Sign/BLU/Entrance, false for Encroachment
    TenantIsApplicant: boolean //true for Encroachment, false for Sign/BLU/Entrance
    AuthAgentIsSet: boolean
  }
}

//Used for Step 4 in the form ... helps determine which contact info fields to show and which credentials backend should use when looking up contacts
interface ContactInfo {
  rpoRelation: RPORelation | null
  tenantRelation: TenantRelation | null
  authAgentRelation: AuthAgentRelation | null
}

// Boolean flags from /api/contact-status — true when that contact type is saved in contacts.json.
// test = applicant/submitter (required). agent/rpo/tenant are optional and gate Step 4 choices.
interface ContactStatus {
  agent: boolean
  rpo: boolean
  tenant: boolean
  test: boolean
}

// ============================================================================
// MAIN APP COMPONENT
// ============================================================================
function App() {

  // ============================================================================
  // STATE VARIABLES
  // ============================================================================
  const [selectedCreationMethod, setSelectedCreationMethod] = useState<CreationMethod | null>(null)
  const [selectedFileType, setSelectedFileType] = useState<FileType | null>(null)
  const [selectedPermitType, setSelectedPermitType] = useState<PermitType | null>(null)
  const [selectedLDRType, setSelectedLDRType] = useState<LDRType | null>(null)
  const [selectedPermitStatus, setSelectedPermitStatus] = useState<PermitStatus | null>(null)
  const [selectedLDRStatus, setSelectedLDRStatus] = useState<LDRStatus | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isContactModalOpen, setIsContactModalOpen] = useState(false)
  const [showApplicationContactModal, setShowApplicationContactModal] = useState(false)
  const [isApplicationReady, setIsApplicationReady] = useState(false)

  // MFA pause/resume
  const [showMFAModal, setShowMFAModal] = useState(false)

  const [contactStatus, setContactStatus] = useState({
    agent: false,
    rpo: false,
    tenant: false,
    test: false
  })

  //This is the contact info state...step 4's choices for the item currently being built
  const [contacts, setContacts] = useState<ContactInfo>({
    rpoRelation: null,
    tenantRelation: null,
    authAgentRelation: null
  })

  // terminalLines holds everything printed to the in-app terminal panel
  // Each entry is a string like "[INFO] Connected" or "[ERROR] Failed"
  const [terminalLines, setTerminalLines] = useState<string[]>([
    "[SYSTEM] Permit Management System ready.",
    "[SYSTEM] Waiting for queue submission..."
  ])

// ============================================================================
  // CHECK ALL CONTACT STATUS ON MOUNT
  //
  // Single endpoint now returns ALL contact statuses including the submitter (test).
  // If status.test is false, the app blocks with the ApplicationContactModal.
  // The agent/rpo/tenant fields power Step 4's lock/unlock logic.
  //
  // TODO (Vansh): This replaces both the old /api/check-application-contact AND
  // the old /api/contact-status. See your TODO section below.
  // ============================================================================
  useEffect(() => {
    const checkApplicationContact = async () => {
      try {
        const response = await fetch("/api/contact-status")
        if (!response.ok) throw new Error("Failed to fetch contact status")
        const status = await response.json()
        setContactStatus(status)
        if (status.test) {
          setIsApplicationReady(true)
        } else {
          setShowApplicationContactModal(true)
          setIsApplicationReady(false)
        }
      } catch (err) {
        console.error("Error checking application contact:", err)
        setShowApplicationContactModal(true)
        setIsApplicationReady(false)
      }
    }
    checkApplicationContact()
  }, [])

  // ============================================================================
  // TERMINAL HELPER
  // Adds a new line to the terminal panel. Call this anywhere instead of console.log
  // so non-technical users (or you during testing) can see what's happening.
  // ============================================================================
  const termLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString()
    const line = `[${timestamp}] ${message}`
    console.log(line) // still logs to browser devtools terminal for debugging
    setTerminalLines(prev => [...prev, line])
  }

  // ============================================================================
  // CONSTANT DATA ARRAYS
  // ============================================================================
  const permitTypes: PermitType[] = ["BLU", "Sign", "Entrance", "Encroachment Sign", "Encroachment Util", "Encroachment Other"]
  const ldrTypes: LDRType[] = ["Site Specific", "Non-Site Specific"]
  
  const permitStatuses: PermitStatus[] = [
    "No Status", "Permit Application On Hold", "Permit Approved (Pending Payment)",
    "No Permit Required", "Permit Canceled", "Post permit issuance", "Pending payment",
    "Permit Expired", "Permit Issued", "PSC CMO", "Approval menu from manager",
    "Permit application declined", "Permit application withdrawn by client",
    "Permit replacement", "Permit version update"
  ]

  const ldrStatuses: LDRStatus[] = [
    "No Status", "LDR Review processes", "Initial review complete",
    "Initial review complete / final comments", "Interim correspondence",
    "No LDR required", "Withdraw", "Final correspondence", "Clarification"
  ]

// Standard permits (BLU/Sign/Entrance) have RPO. Encroachment permits do not.
const isStandardPermit: boolean =
  selectedPermitType === "BLU" ||
  selectedPermitType === "Sign" ||
  selectedPermitType === "Entrance"

const isEncroachmentPermit: boolean =
  selectedPermitType === "Encroachment Sign" ||
  selectedPermitType === "Encroachment Util" ||
  selectedPermitType === "Encroachment Other"

// If RPO contact is not configured, default standard permits to "RPO = Applicant Contact"
// so the user isn't blocked from proceeding when RPO isn't set up.
const effectiveRpoRelation: RPORelation | null =
  (isStandardPermit && !contactStatus.rpo)
    ? "RPO = Applicant Contact"
    : contacts.rpoRelation

  // ============================================================================
  // VALIDATION
  // ============================================================================
  const canAddToQueue = () => {
    if (!selectedCreationMethod) return false
    if (!selectedFileType) return false
    if (selectedFileType === "Permit" && (!selectedPermitType || !selectedPermitStatus)) return false
    if (selectedFileType === "LDR" && (!selectedLDRType || !selectedLDRStatus)) return false
    
    // Standard permits (BLU/Sign/Entrance) require RPO, Tenant, and Auth Agent selections.
    // Encroachment permits have no RPO — only Tenant and Auth Agent.
    if (isStandardPermit) {
      if (!effectiveRpoRelation) return false
      if (!contacts.tenantRelation) return false
      if (!contacts.authAgentRelation) return false
    } else if (isEncroachmentPermit) {
      if (!contacts.tenantRelation) return false
      if (!contacts.authAgentRelation) return false
    }

    return true
  }

  // ============================================================================
  // ADD TO QUEUE
  // ============================================================================
  const addToQueue = () => {
    if (!canAddToQueue()) return

    const contactsInfoSnapshot: ContactInfo = {
      rpoRelation:      effectiveRpoRelation,
      tenantRelation:   contacts.tenantRelation,
      authAgentRelation: contacts.authAgentRelation,
    }

    const newItem: QueueItem = {
      id:             `${selectedFileType}-${Date.now()}`,
      creationMethod: selectedCreationMethod!,
      fileType:       selectedFileType!,
      subType:        selectedFileType === "Permit" ? selectedPermitType! : selectedFileType === "LDR" ? selectedLDRType! : undefined,
      status:         selectedFileType === "Permit" ? selectedPermitStatus! : selectedFileType === "LDR" ? selectedLDRStatus! : "No Status",
      quantity,
      timestamp:      new Date().toLocaleString(),
      contacts:       (isStandardPermit || isEncroachmentPermit ? contactsInfoSnapshot : undefined)
    }

    setQueue(prev => [...prev, newItem])
    termLog(`Queued: ${newItem.quantity}x ${newItem.fileType}${newItem.subType ? ` (${newItem.subType})` : ''} [${newItem.creationMethod}]`)

    setSelectedFileType(null)
    setSelectedPermitType(null)
    setSelectedLDRType(null)
    setSelectedPermitStatus(null)
    setSelectedLDRStatus(null)
    setQuantity(1)
    setContacts({ rpoRelation: null, tenantRelation: null, authAgentRelation: null })
  }

  const removeFromQueue = (id: string) => {
    setQueue(prev => prev.filter(item => item.id !== id))
    termLog(`Removed item from queue.`)
  }

  // Converts internal queue items into the flat format the backend expects.
  // Contacts relations are translated to boolean flags for the backend modules.
  const buildOutputRecords = (items: QueueItem[]): OutputRecord[] =>
    items.map(item => ({
      Site:    item.creationMethod,
      Type:    item.fileType,
      SubType: item.subType ?? "N/A",
      Status:  item.status  ?? "No Status",
      Amount:  item.quantity,
      ...(item.contacts ? {
        Contacts: {
          RPOIsADiffPerson:    item.contacts.rpoRelation        === "RPO = Different Person",
          TenantIsADiffPerson: item.contacts.tenantRelation     === "Tenant = Different Person",
          TenantIsRPO:         item.contacts.tenantRelation     === "Tenant = RPO",
          TenantIsApplicant:   item.contacts.tenantRelation     === "Tenant = Applicant Contact",
          AuthAgentIsSet:      item.contacts.authAgentRelation  === "Auth. Agent = Different Person",
        }
      } : {})
    }))

  // POSTs the queue as JSON, then reads the response as an SSE stream.
  // The backend keeps the connection open and sends progress events until it sends "DONE".
  const handleSubmit = async () => {
    if (queue.length === 0) return

    setIsLoading(true)
    termLog("=".repeat(50))
    termLog("Submitting queue to backend...")

    const outputRecords = buildOutputRecords(queue)
    const jsonPayload   = JSON.stringify(outputRecords, null, 2)

    termLog("JSON Payload being sent:")
    jsonPayload.split('\n').forEach(line => termLog(`  ${line}`))

    try {
      termLog("POST /api/process → sending JSON...")

      const response = await fetch('/api/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: jsonPayload
      })

      if (!response.ok) {
        termLog(`[ERROR] POST failed with status: ${response.status}`)
        setIsLoading(false)
        return
      }

      const reader  = await response.body!.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          buffer += decoder.decode(value)

          while (true) {
            const newlineIndex = buffer.indexOf('\n\n')
            if (newlineIndex === -1) break

            const rawMessage = buffer.substring(0, newlineIndex)
            buffer           = buffer.substring(newlineIndex + 2)
            const message    = rawMessage.replace(/^data:\s*/, '').trim()

            // MFA pause sentinel — frontend shows MFA modal
            if (message === 'WAITING_FOR_CODE') {
              setShowMFAModal(true)
              termLog('[ACTION REQUIRED] Automation paused — enter email verification code.')
              continue
            }

            if (message === 'DONE') {
              termLog('[OK] SERVER finished processing all files.')
              termLog('='.repeat(50))
              reader.cancel()
              setShowMFAModal(false)
              setQueue([])
              return
            }

            termLog(`[SERVER] ${message}`)
          }
        }
      } finally {
        setIsLoading(false)
      }

    } catch (err) {
      termLog(`[ERROR] Could not reach server: ${err}`)
      termLog('[INFO] Make sure server.js is running: node server.js inside the backend/ folder')
      setIsLoading(false)
      setQueue([])
    }
  }

  // ── MFA code submission ────────────────────────────────────────────────────
  const handleMFACodeSubmit = async (code: string) => {
    const response = await fetch('/api/submit-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code })
    })

    if (!response.ok) {
      const text = await response.text()
      throw new Error(text || 'Failed to submit code')
    }

    setShowMFAModal(false)
    termLog(`[INFO] Verification code submitted — automation resuming.`)
  }

  const getTotalFiles = () => queue.reduce((sum, item) => sum + item.quantity, 0)


  // ChoiceButton component for Step 4 contacts
  const ChoiceButton = ({
    label, selected, disabled = false, onClick
  }: { label: string; selected: boolean; disabled?: boolean; onClick: () => void }) => (
    <Button
      onClick={onClick}
      disabled={disabled}
      className={`
        w-full h-auto min-h-[3rem] py-3 px-4 text-left text-sm font-medium
        whitespace-normal leading-snug transition-all
        ${selected
          ? "bg-blue-600 hover:bg-blue-700 text-white ring-2 ring-blue-400"
          : "bg-slate-700 hover:bg-slate-600 text-slate-200 border border-slate-600"
        }
        ${disabled ? "opacity-50 cursor-not-allowed" : ""}
      `}
    >
      <span className="flex items-start gap-2">
        {disabled && <Lock className="w-3.5 h-3.5 mt-0.5 flex-none text-slate-400" />}
        <span>{label}</span>
      </span>
    </Button>
  )


  // ============================================================================
  // RENDER - Modern, Centered, Responsive Layout
  // ============================================================================
  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <>
      {/* Blocks app until applicant contact is saved */}
      <ApplicationContactModal
        isOpen={showApplicationContactModal}
        onSaveSuccess={() => {
          setShowApplicationContactModal(false)
          setIsApplicationReady(true)
          setContactStatus(prev => ({ ...prev, test: true }))
        }}
      />

      {/* MFA code entry — shown when backend sends WAITING_FOR_CODE via SSE */}
      <MFAModal
        isOpen={showMFAModal}
        onSubmit={handleMFACodeSubmit}
      />

      {isApplicationReady && (
        <div className="min-h-screen w-full bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 pb-32 md:pb-40">

          {/* Header */}
          <header className="sticky top-0 z-40 border-b border-slate-700/50 backdrop-blur-sm bg-slate-900/95 shadow-md">
            <Container>
              <div className="flex items-center justify-between py-4 md:py-5">
                <PageHeader
                  icon={
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg">
                      <FileText className="w-6 h-6 text-white" />
                    </div>
                  }
                  title="Permit Management System"
                  subtitle="Streamline your permit workflow"
                />
                <Button
                  onClick={() => setIsContactModalOpen(true)}
                  className="bg-blue-600 hover:bg-blue-700 text-white gap-2 shadow-md"
                >
                  <Users className="w-4 h-4" />
                  Contact Info
                </Button>
              </div>
            </Container>
          </header>

          {/* Main Content */}
          <main className="py-8 md:py-12 space-y-8">
            <Container>

              {/* Step 1: Creation Method */}
              <Section title="Step 1: Creation Method" subtitle="Who is creating this file?">
                <Card>
                  <div className="flex flex-col sm:flex-row gap-4">
                    {(["Public", "Employee"] as CreationMethod[]).map(method => (
                      <Button
                        key={method}
                        onClick={() => setSelectedCreationMethod(method)}
                        className={`flex-1 h-14 text-base font-semibold transition-all ${
                          selectedCreationMethod === method
                            ? "bg-blue-600 hover:bg-blue-700 text-white ring-2 ring-blue-400"
                            : "bg-slate-700 hover:bg-slate-600 text-slate-200 border border-slate-600"
                        }`}
                      >
                        {method}
                      </Button>
                    ))}
                  </div>
                </Card>
              </Section>

              {/* Step 2: File Type */}
              <Section
                title="Step 2: File Type"
                subtitle="Select the category of file to create."
                className={selectedCreationMethod ? "" : "opacity-50 pointer-events-none"}
              >
                <Card>
                  <Grid cols={2}>
                    {(["Permit", "LDR", "Pre Consultation", "General Inquiry"] as FileType[]).map(type => (
                      <Button
                        key={type}
                        onClick={() => {
                          setSelectedFileType(type)
                          setSelectedPermitType(null)
                          setSelectedLDRType(null)
                          setSelectedPermitStatus(null)
                          setSelectedLDRStatus(null)
                          setContacts({ rpoRelation: null, tenantRelation: null, authAgentRelation: null })
                        }}
                        className={`h-14 text-base font-semibold transition-all ${
                          selectedFileType === type
                            ? "bg-blue-600 hover:bg-blue-700 text-white ring-2 ring-blue-400"
                            : "bg-slate-700 hover:bg-slate-600 text-slate-200 border border-slate-600"
                        }`}
                      >
                        {type}
                      </Button>
                    ))}
                  </Grid>
                </Card>
              </Section>

              {/* Step 3: Details */}
              {selectedFileType && selectedCreationMethod && (
                <Section title="Step 3: Details" subtitle="Configure the details for this file">
                  <Grid cols={1}>
                    <Card>
                      <div className="space-y-6">
                        {selectedFileType === "Permit" && (
                          <div>
                            <Label className="text-sm font-semibold text-slate-300 mb-3 block">Permit Type</Label>
                            <Grid cols={2}>
                              {permitTypes.map(type => (
                                <Button
                                  key={type}
                                  onClick={() => {
                                    setSelectedPermitType(type)
                                    setContacts({ rpoRelation: null, tenantRelation: null, authAgentRelation: null })
                                  }}
                                  className={`h-12 text-sm font-semibold transition-all ${
                                    selectedPermitType === type
                                      ? "bg-blue-600 hover:bg-blue-700 text-white ring-2 ring-blue-400"
                                      : "bg-slate-700 hover:bg-slate-600 text-slate-200 border border-slate-600"
                                  }`}
                                >
                                  {type}
                                </Button>
                              ))}
                            </Grid>
                          </div>
                        )}

                        {selectedFileType === "LDR" && (
                          <div>
                            <Label className="text-sm font-semibold text-slate-300 mb-3 block">LDR Type</Label>
                            <div className="space-y-2">
                              {ldrTypes.map(type => (
                                <Button
                                  key={type}
                                  onClick={() => setSelectedLDRType(type)}
                                  className={`w-full h-12 text-sm font-semibold transition-all ${
                                    selectedLDRType === type
                                      ? "bg-blue-600 hover:bg-blue-700 text-white ring-2 ring-blue-400"
                                      : "bg-slate-700 hover:bg-slate-600 text-slate-200 border border-slate-600"
                                  }`}
                                >
                                  {type}
                                </Button>
                              ))}
                            </div>
                          </div>
                        )}

                        {selectedFileType === "Permit" && selectedPermitType && (
                          <div>
                            <Label className="text-sm font-semibold text-slate-300 mb-3 block">Permit Status</Label>
                            <div className="max-h-64 overflow-y-auto custom-scrollbar space-y-2 pr-2">
                              {permitStatuses.map(status => (
                                <Button
                                  key={status}
                                  onClick={() => setSelectedPermitStatus(status)}
                                  variant="outline"
                                  className={`w-full justify-start text-left px-4 py-2 h-auto min-h-10 text-xs font-medium transition-all ${
                                    selectedPermitStatus === status
                                      ? "bg-blue-600 hover:bg-blue-700 text-white ring-2 ring-blue-400 border-blue-500"
                                      : "bg-slate-700 hover:bg-slate-600 text-slate-200 border border-slate-600"
                                  }`}
                                >
                                  {status}
                                </Button>
                              ))}
                            </div>
                          </div>
                        )}

                        {selectedFileType === "LDR" && selectedLDRType && (
                          <div>
                            <Label className="text-sm font-semibold text-slate-300 mb-3 block">LDR Status</Label>
                            <div className="max-h-64 overflow-y-auto custom-scrollbar space-y-2 pr-2">
                              {ldrStatuses.map(status => (
                                <Button
                                  key={status}
                                  onClick={() => setSelectedLDRStatus(status)}
                                  variant="outline"
                                  className={`w-full justify-start text-left px-4 py-2 h-auto min-h-10 text-xs font-medium transition-all ${
                                    selectedLDRStatus === status
                                      ? "bg-blue-600 hover:bg-blue-700 text-white ring-2 ring-blue-400 border-blue-500"
                                      : "bg-slate-700 hover:bg-slate-600 text-slate-200 border border-slate-600"
                                  }`}
                                >
                                  {status}
                                </Button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Quantity */}
                        <div>
                          <Label className="text-sm font-semibold text-slate-300 mb-3 block">Quantity</Label>
                          <div className="flex items-center gap-4 max-w-xs">
                            <Button
                              onClick={() => setQuantity(Math.max(1, quantity - 1))}
                              className="flex-shrink-0 h-12 w-12 bg-slate-700 hover:bg-slate-600 text-white"
                              variant="outline"
                            >
                              <Minus className="w-4 h-4" />
                            </Button>
                            <div className="flex-1 bg-slate-700 rounded-lg border border-slate-600 h-12 flex items-center justify-center">
                              <span className="text-2xl font-bold text-white">{quantity}</span>
                            </div>
                            <Button
                              onClick={() => setQuantity(quantity + 1)}
                              className="flex-shrink-0 h-12 w-12 bg-slate-700 hover:bg-slate-600 text-white"
                              variant="outline"
                            >
                              <Plus className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>

                        <Button
                          onClick={addToQueue}
                          disabled={!canAddToQueue()}
                          className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white text-base font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                          Add to Queue
                        </Button>
                      </div>
                    </Card>
                  </Grid>
                </Section>
              )}

              {/* Step 4: Contacts */}
              {selectedFileType === "Permit" && selectedPermitType && (
                <Section title="Step 4: Contacts" subtitle="Define the contact relationships for this file">
                  <Card>
                    <div className="space-y-6">

                      {isStandardPermit && (
                        <div className="space-y-6">
                          <div className="bg-slate-700/40 rounded-lg p-4 border border-slate-600">
                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Contacts on this file type</p>
                            <p className="text-slate-300 text-sm">Applicant Contact · RPO · Tenant · Authorized Agent</p>
                          </div>

                          <div>
                            <div className="flex items-center gap-2 mb-3">
                              <Label className="text-sm font-semibold text-slate-300">RPO Relationship</Label>
                              {!contactStatus.rpo && (
                                <span className="flex items-center gap-1 text-xs bg-amber-900/60 text-amber-300 px-2 py-0.5 rounded-full border border-amber-700">
                                  <Lock className="w-3 h-3" />
                                  Not configured
                                </span>
                              )}
                            </div>
                            <Grid cols={1}>
                              <ChoiceButton
                                label="RPO is the same person as the Applicant Contact"
                                selected={effectiveRpoRelation === "RPO = Applicant Contact"}
                                disabled={!contactStatus.rpo}
                                onClick={() => setContacts(prev => ({ ...prev, rpoRelation: "RPO = Applicant Contact" }))}
                              />
                              <ChoiceButton
                                label="RPO is a different person from the Applicant Contact"
                                selected={effectiveRpoRelation === "RPO = Different Person"}
                                disabled={!contactStatus.rpo}
                                onClick={() => setContacts(prev => ({ ...prev, rpoRelation: "RPO = Different Person" }))}
                              />
                            </Grid>
                          </div>

                          <div>
                            <Label className="text-sm font-semibold text-slate-300 mb-3 block">Tenant Relationship</Label>
                            <Grid cols={1}>
                              <ChoiceButton
                                label="Tenant is the same person as the RPO"
                                selected={contacts.tenantRelation === "Tenant = RPO"}
                                onClick={() => setContacts(prev => ({ ...prev, tenantRelation: "Tenant = RPO" }))}
                              />
                              <ChoiceButton
                                label="Tenant is a different person from the RPO"
                                selected={contacts.tenantRelation === "Tenant = Different Person"}
                                disabled={!contactStatus.tenant}
                                onClick={() => setContacts(prev => ({ ...prev, tenantRelation: "Tenant = Different Person" }))}
                              />
                            </Grid>
                          </div>

                          <div>
                            <Label className="text-sm font-semibold text-slate-300 mb-3 block">Authorized Agent</Label>
                            <Grid cols={1}>
                              <ChoiceButton
                                label="No Authorized Agent on this file"
                                selected={contacts.authAgentRelation === "Auth. Agent = None"}
                                onClick={() => setContacts(prev => ({ ...prev, authAgentRelation: "Auth. Agent = None" }))}
                              />
                              <ChoiceButton
                                label="Authorized Agent is a different person"
                                selected={contacts.authAgentRelation === "Auth. Agent = Different Person"}
                                disabled={!contactStatus.agent}
                                onClick={() => setContacts(prev => ({ ...prev, authAgentRelation: "Auth. Agent = Different Person" }))}
                              />
                            </Grid>
                          </div>
                        </div>
                      )}

                      {isEncroachmentPermit && (
                        <div className="space-y-6">
                          <div className="bg-slate-700/40 rounded-lg p-4 border border-slate-600">
                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Contacts on this file type</p>
                            <p className="text-slate-300 text-sm">Applicant Contact · Tenant · Authorized Agent</p>
                          </div>

                          <div>
                            <Label className="text-sm font-semibold text-slate-300 mb-3 block">Tenant Relationship</Label>
                            <Grid cols={1}>
                              <ChoiceButton
                                label="Tenant is the same person as Applicant Contact"
                                selected={contacts.tenantRelation === "Tenant = Applicant Contact"}
                                onClick={() => setContacts(prev => ({ ...prev, tenantRelation: "Tenant = Applicant Contact" }))}
                              />
                              <ChoiceButton
                                label="Tenant is a different person from Applicant Contact"
                                selected={contacts.tenantRelation === "Tenant = Different Person"}
                                disabled={!contactStatus.tenant}
                                onClick={() => setContacts(prev => ({ ...prev, tenantRelation: "Tenant = Different Person" }))}
                              />
                            </Grid>
                          </div>

                          <div>
                            <Label className="text-sm font-semibold text-slate-300 mb-3 block">Authorized Agent</Label>
                            <Grid cols={1}>
                              <ChoiceButton
                                label="No Authorized Agent on this file"
                                selected={contacts.authAgentRelation === "Auth. Agent = None"}
                                onClick={() => setContacts(prev => ({ ...prev, authAgentRelation: "Auth. Agent = None" }))}
                              />
                              <ChoiceButton
                                label="Authorized Agent is a different person"
                                selected={contacts.authAgentRelation === "Auth. Agent = Different Person"}
                                disabled={!contactStatus.agent}
                                onClick={() => setContacts(prev => ({ ...prev, authAgentRelation: "Auth. Agent = Different Person" }))}
                              />
                            </Grid>
                          </div>
                        </div>
                      )}
                    </div>
                  </Card>
                </Section>
              )}

              {/* Processing Queue */}
              <Section
                title="Processing Queue"
                subtitle={`${getTotalFiles()} file${getTotalFiles() !== 1 ? 's' : ''} in queue`}
              >
                <Card>
                  {queue.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12">
                      <FileText className="w-16 h-16 text-slate-500 mb-4 opacity-50" />
                      <p className="text-slate-300 text-lg font-semibold mb-2">No files in queue</p>
                      <p className="text-slate-400 text-sm text-center">Select file type and options above to add files</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {queue.map(item => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg border border-slate-600 hover:bg-slate-700/70 transition-all"
                        >
                          <div className="flex items-center gap-4 flex-1">
                            <div className="w-12 h-12 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0">
                              <span className="text-lg font-bold text-white">{item.quantity}</span>
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 flex-wrap mb-1">
                                <span className={`text-xs px-2 py-1 rounded font-semibold ${
                                  item.creationMethod === "Public"
                                    ? "bg-green-700/30 text-green-300 border border-green-600"
                                    : "bg-purple-700/30 text-purple-300 border border-purple-600"
                                }`}>
                                  {item.creationMethod}
                                </span>
                                <span className="font-semibold text-slate-100">{item.fileType}</span>
                                {item.subType && (
                                  <span className="text-xs px-2 py-1 rounded bg-blue-600 text-white font-medium">{item.subType}</span>
                                )}
                              </div>
                              {item.status && item.status !== "No Status" && (
                                <div className="text-xs text-slate-400">
                                  Status: <span className="text-slate-200 font-medium">{item.status}</span>
                                </div>
                              )}
                            </div>
                          </div>
                          <Button
                            onClick={() => removeFromQueue(item.id)}
                            className="bg-red-600 hover:bg-red-700 text-white h-10 w-10 p-0 flex-shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}

                      {queue.length > 0 && (
                        <Button
                          onClick={handleSubmit}
                          disabled={isLoading}
                          className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white text-base font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-all mt-4"
                        >
                          {isLoading ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Processing...
                            </>
                          ) : (
                            `Process ${getTotalFiles()} File${getTotalFiles() !== 1 ? 's' : ''}`
                          )}
                        </Button>
                      )}
                    </div>
                  )}
                </Card>
              </Section>
            </Container>
          </main>

          <TerminalPanel lines={terminalLines} isLoading={isLoading} />
        </div>
      )}

      <ContactModal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        onSaveSuccess={async () => {
          try {
            const response = await fetch("/api/contact-status")
            if (response.ok) setContactStatus(await response.json())
          } catch (err) {
            console.error("Error reloading contact status:", err)
          }
        }}
      />
    </>
  )
}

export default App
