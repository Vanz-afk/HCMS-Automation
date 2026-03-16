// CSS styles for this component
import './App.css'
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { FileText, Loader2, Plus, Minus, Trash2, Terminal, Users, Lock } from "lucide-react"
//import { decode } from 'punycode'
import { ContactModal } from '@/components/ContactModal'
import { ApplicationContactModal } from '@/components/ApplicationContactModal'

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

// This is the clean output format sent to the backend
//XANDER TODO: Use the boolean flags in runRecipe.js/server.js to decide which .env prefix to load for each contact role.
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

//VANSH TODO: Read the .env file and return the following in THE SAME format, where boolean is replaced with true or false: { "hasRPO": boolean, "hasTenant": boolean, "hasAuthAgent": boolean }
//Keep in mind that ALL THREE fields must be filled to count as "has contact info set up" for the application contact check on app load, but for the form logic, they can be mixed and matched 
//(e.g. you could have RPO and Tenant filled out but no Auth Agent, so you'd show the RPO and Tenant fields in the form but skip the Auth Agent fields)
interface ContactStatus {
  agent: boolean   // AGENT_* fields in .env
  rpo: boolean     // RPO_* fields in .env
  tenant: boolean  // TENANT_* fields in .env
  test: boolean    // TEST_* applicant (wierdly named)
}

//JACKSON NOTE: each user is atomic. all fields are full or none. you are able to have scenarios where Tenant is applicant, therefore there is no tenant. if tenant is blank, we assume tenant = applicant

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

  //
  const [contactStatus, setContactStatus] = useState<ContactStatus>({
    agent: false,
    rpo: false,
    tenant: false,
    test: false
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
        if (!response.ok) {
          throw new Error("Failed to fetch contact status")
        }
        const status = await response.json()
        setContactStatus(status)
<<<<<<< Updated upstream
        
        if (status.test) {
          // Test contact exists, proceed normally
          setIsApplicationReady(true)
        } else {
          // Test contact doesn't exist, show modal
=======

        if (status.test) {
          // Submitter exists — app is ready to use
          setIsApplicationReady(true)
        } else {
          // Submitter not configured — block with modal
>>>>>>> Stashed changes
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

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//NEW AS OF 6/17/24: These boolean flags are used to determine which contact roles to show in Step 4 of the form, and also which credentials 
//to use in the backend when looking up contacts for each item. We determine these flags based on the selected permit type because currently 
//only Sign/BLU/Entrance have RPO contacts, and only Encroachment has Tenant contacts. 
//In the future, if we add more permit types or mix and match contact roles more, we may want to move this logic into a separate function that 
//checks the permit type against a config object that defines which roles each type has.
const isStandardPermit: boolean =
  selectedPermitType === "BLU" ||
  selectedPermitType === "Sign" ||
  selectedPermitType === "Entrance"

const isEncroachmentPermit: boolean =
  selectedPermitType === "Encroachment Sign" ||
  selectedPermitType === "Encroachment Util" ||
  selectedPermitType === "Encroachment Other"

  //All this is doing is making it so that if RPO is blank in the .env then it is defualted to Applicant contact
const effectiveRpoRelation: RPORelation | null =
    (isStandardPermit && !contactStatus.rpo)
      ? "RPO = Applicant Contact"
      : contacts.rpoRelation

//*** JACKSON COME BACK TO THIS LATER */

  //if RPO=Applicant Contact and Tenant = RPO then Tenant = Applicant Contact, so we need to check for that and set Tenant relation to Applicant if RPO relation is Applicant
  //This means that we DO NOT pull from the tenant portion of the .env file and instead pull from the applicant contact portion
// const effectiveTenantRelation: TenantRelation | (isEncroachmentPermit && !contactStatus.hasTenantContact)
//     ? "Tenant = Applicant Contact"
//     : contacts.tenantRelation === "Tenant = RPO" && effectiveRpoRelation === "RPO = Applicant Contact"
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

  // ============================================================================
  // VALIDATION
  // ============================================================================
  const canAddToQueue = () => {
    if (!selectedCreationMethod) return false
    if (!selectedFileType) return false
    if (selectedFileType === "Permit" && (!selectedPermitType || !selectedPermitStatus)) return false
    if (selectedFileType === "LDR" && (!selectedLDRType || !selectedLDRStatus)) return false
    
    //NEW AS OF 6/17/24: Step 4 validation > blocks "add to queue" until all contact choices are selected

    //Check which contact roles are required based on permit type, and validate that the user has made a selection for those roles in the form (contacts state)
    //"Wait Jackson! Why are you not using contacts.rpoRelation directly? Why are you creating this effectiveRpoRelation variable?"
    //Because if the user doesn't have an RPO contact set up in the .env, we are defaulting to "RPO = Applicant Contact" for standard permits, so we need to use this effectiveRpoRelation variable to reflect that default logic in our validation. If we just checked contacts.rpoRelation, 
    //it would be null and fail validation even though we are treating it as "RPO = Applicant Contact" under the hood.
    if (selectedFileType === "Permit"){
      if (!effectiveRpoRelation) return false
      if (!contacts.tenantRelation) return false
      if (!contacts.authAgentRelation) return false
    }
    if (isEncroachmentPermit){
      //Theres no RPO for enchroachment so we skip that check
      if (!contacts.tenantRelation) return false
      if (!contacts.authAgentRelation) return false
    }

    //HARDIK TODO: Afer the week of March the 16th, we need contact validation for LDR, PC, GI

    return true
  }

  // ============================================================================
  // ADD TO QUEUE
  // ============================================================================
  const addToQueue = () => {
    if (!canAddToQueue()) return

    //NEW AS OF 6/17/24: Here we add a snapshot of the .env file in case anything is changed
    const contactsInfoSnapshot: ContactInfo = {
      rpoRelation: effectiveRpoRelation,
      tenantRelation: contacts.tenantRelation,
      authAgentRelation: contacts.authAgentRelation,
    }

    const newItem: QueueItem = {
      id: `${selectedFileType}-${Date.now()}`,
      creationMethod: selectedCreationMethod!,
      fileType: selectedFileType!,
      subType: selectedFileType === "Permit" ? selectedPermitType! : selectedFileType === "LDR" ? selectedLDRType! : undefined,
      status: selectedFileType === "Permit" ? selectedPermitStatus! : selectedFileType === "LDR" ? selectedLDRStatus! : "No Status",
      quantity,
      timestamp: new Date().toLocaleString(),
      contacts: (isStandardPermit || isEncroachmentPermit ? contactsInfoSnapshot : undefined) //Added to JSON file sent to backend so backend can determine which credentials to use when looking up contacts for this item
    }

    setQueue(prev => [...prev, newItem])
    termLog(`Queued: ${newItem.quantity}x ${newItem.fileType}${newItem.subType ? ` (${newItem.subType})` : ''} [${newItem.creationMethod}]`)
    
    setSelectedFileType(null)
    setSelectedPermitType(null)
    setSelectedLDRType(null)
    setSelectedPermitStatus(null)
    setSelectedLDRStatus(null)
    setQuantity(1)
    //reset step 4 for the next file
    setContacts({ rpoRelation: null, tenantRelation: null, authAgentRelation: null })
  }

  const removeFromQueue = (id: string) => {
    setQueue(prev => prev.filter(item => item.id !== id))
    termLog(`Removed item from queue.`)
  }

  // ============================================================================
  // BUILD OUTPUT RECORDS
  // Converts internal queue format into the clean format the backend expects

  ////NEW AS OF 6/17/24: Contacts: Allows us to pass contact info down to the backend
  //Syntax time! The ...() syntax is called the "spread operator". It takes an object and spreads its key-value pairs into a new object. In this case, if item.contacts exists, we create a new Contacts object with boolean flags based on the relations defined in item.contacts, and then we spread that into our output record. 
  //If item.contacts doesn't exist, we skip this part entirely and the output record won't have a Contacts field. This is a common pattern in JavaScript/TypeScript to conditionally add fields to an object.
  // ============================================================================
  const buildOutputRecords = (items: QueueItem[]): OutputRecord[] => {
    return items.map(item => ({
      Site: item.creationMethod,
      Type: item.fileType,
      SubType: item.subType ?? "N/A",
      Status: item.status ?? "No Status",
      Amount: item.quantity,
      ...(item.contacts ? { 
        Contacts: {
          RPOIsADiffPerson:    item.contacts.rpoRelation       === "RPO = Different Person",
          TenantIsADiffPerson: item.contacts.tenantRelation    === "Tenant = Different Person",
          TenantIsRPO:         item.contacts.tenantRelation    === "Tenant = RPO",
          TenantIsApplicant:   item.contacts.tenantRelation    === "Tenant = Applicant Contact",
          AuthAgentIsSet:      item.contacts.authAgentRelation === "Auth. Agent = Different Person",
        }
      } : {})
    }))
  }

  // ============================================================================
  // SUBMIT / PROCESS QUEUE
  //
  // HOW THE NETWORKING WORKS:
  //
  // We use two separate mechanisms to talk to the backend:
  //
  // 1. HTTP POST (fetch)
  //    - Used to SEND the queue data to the backend as a JSON file
  //    - One-shot: we send it, backend says OK or not, done
  //    - Think of it like sending an email
  //
  // 2. Server-Sent Events (SSE) via EventSource
  //    - Used to RECEIVE ongoing status updates FROM the backend
  //    - The connection stays open after the POST
  //    - The backend can push messages to us at any time (e.g. "Created file 3/10")
  //    - Think of it like a radio broadcast — backend talks, we listen
  //
  // WHY NOT WEBSOCKETS?
  //    - SSE is simpler and one-directional (server → client only), which is all we need
  //    - WebSockets are bidirectional (both sides talk), more complex, overkill here
  //
  // ============================================================================
  const handleSubmit = async () => {
    if (queue.length === 0) return
    
    setIsLoading(true)
    termLog("=".repeat(50))
    termLog("Submitting queue to backend...")

    // Build and log the output JSON
    const outputRecords = buildOutputRecords(queue)
    const jsonPayload = JSON.stringify(outputRecords, null, 2)
    
    // Log the full JSON to terminal (and browser console) for testing
    termLog("JSON Payload being sent:")
    jsonPayload.split('\n').forEach(line => termLog(`  ${line}`))

    try {
      //POST to /api/process with the JSON payload, Vite proxies this to the backend server at localhost:3001/api/process
      termLog("POST /api/process → sending JSON...")

      const response = await fetch('/api/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: jsonPayload
      })

      if (!response.ok) {
        termLog(`[ERROR] POST failed with status: ${response.status}`)
        setIsLoading(false)
        return
      }

      ///response.body is a live pipe directly to every res.write() call in the backend — we can read it as a stream to get real-time updates without waiting for the whole response to finish (which it won't until we send "DONE")
      //.body! means we're sure the body exists (it should for a fetch response)
      const reader = await response.body!.getReader()
      const decoder = new TextDecoder() //decodes bytes into text
      
      //just in case the TCP splits one SSE message into multiple chunks, we buffer it until we get a full message (ending with \n\n)
      let buffer = ''

      //Can you believe this entire block was written in 2 seconds by copilot before I could even react...there goes my career I guess
      //What does this while loop do? It waits for new data from the backend, adds it to the buffer, and whenever it sees a complete message (ending with \n\n), it processes it. If the message is "DONE", it knows the backend is finished and closes everything out.
      while (true) {
        const { done, value } = await reader.read() //wait for the next chunk of data from the backend (this resolves whenever the backend does a res.write, which it does after every file is processed to send an update to us)
        if (done) break // Stream finished (should only happen after backend sends "DONE"), exit loop

        buffer += decoder.decode(value)// Add the new chunk to our buffer

        // Process complete messages (ending with \n\n)
        while (true) {
          const newlineIndex = buffer.indexOf('\n\n')
          if (newlineIndex === -1) break // No complete message yet

            const rawMessage = buffer.substring(0, newlineIndex)
            buffer = buffer.substring(newlineIndex + 2) // Remove processed message and \n\n
          // Strip the "data: " prefix that SSE always adds.
          // Without this, message is "data: DONE" which never equals "DONE",
          // so the spinner never stops and the queue never clears.
          const message = rawMessage.replace(/^data:\s*/, '').trim()

        

          // Special sentinel value — backend sends this to signal it's finished
          if (message === "DONE") {
            termLog("[OK] SERVER finished processing all files.")
            termLog("=".repeat(50))
            reader.cancel()
            setIsLoading(false)
            setQueue([])
            return
          }

          termLog(`[SERVER] ${message}`)
        }
      }

    } catch (err) {
      // This catches network errors (backend not running, wrong URL, etc.)
      termLog(`[ERROR] Could not reach server: ${err}`)
      termLog("[INFO] Make sure server.js is running: node server.js inside the backend/ folder")
      setIsLoading(false)
      setQueue([])
      return
    }

  }

  const getTotalFiles = () => queue.reduce((sum, item) => sum + item.quantity, 0)

// ============================================================================
  // NEW AS OF 16/3/26: CHOICE BUTTON HELPER
  //
  // Renders one of the two mutually-exclusive buttons in a Step 4 choice group.
  //
  // Mutual exclusivity is automatic ... both buttons in a group write to the SAME
  // state field with different values. The `selected` prop on each checks if
  // state === its own value. Click B > state becomes B > A turns grey, B turns blue.
  // No "deselect the other one" code ever needed.
  //
  // disabled: prevents clicking AND shows a lock icon + reduced opacity.
  // Since .env is pre-configured, disabled will be false in normal operation.
  // ============================================================================
  const ChoiceButton = ({
    label,
    selected,
    disabled = false,
    onClick,
  }: {
    label:     string
    selected:  boolean
    disabled?: boolean
    onClick:   () => void
  }) => (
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
  // RENDER
  // This is just the JSX layout of the app — a lot of Tailwind CSS classes for styling. Backend logic ends here so don't bother looking past here
  // ============================================================================
  return (
    <>
      {/* Application Contact Modal - blocks app until saved */}
      <ApplicationContactModal
        isOpen={showApplicationContactModal}
        onSaveSuccess={() => {
          setShowApplicationContactModal(false)
          setIsApplicationReady(true)
<<<<<<< Updated upstream
=======
          // Mark test contact as ready in local state so the rest of the app
          // reflects reality without needing to re-fetch the endpoint
>>>>>>> Stashed changes
          setContactStatus(prev => ({ ...prev, test: true }))
        }}
      />

      {/* Main App - only show if application contact is set up */}
      {isApplicationReady && (
        // Full viewport width and height, two-column layout: left = form, right = terminal
        <div className="h-screen w-screen flex overflow-hidden bg-slate-900">

          {/* ====== LEFT PANEL: Form (scrollable) ====== */}
          <div className="flex flex-col flex-1 overflow-hidden">

            {/* Header */}
            <header className="flex-none bg-slate-800 border-b border-slate-700 shadow-xl px-8 py-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg">
                    <FileText className="w-6 h-6 text-slate-100" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold text-slate-100">Permit Management System</h1>
                    <p className="text-slate-400 text-sm">Streamline your permit workflow</p>
                  </div>
                </div>
                <Button
                  onClick={() => setIsContactModalOpen(true)}
                  className="bg-blue-600 hover:bg-blue-700 text-white gap-2"
                >
                  <Users className="w-4 h-4" />
                  Contact Info
                </Button>
              </div>
            </header>

            {/* Scrollable form content */}
            <div className="flex-1 overflow-y-auto px-8 py-6 space-y-6">

          {/* ====== STEP 1: CREATION METHOD ====== */}
          <section className="bg-slate-800 rounded-xl border border-slate-700 p-6 shadow-xl">
            <Label className="text-base font-semibold text-slate-100 mb-1 block">Step 1: Creation Method</Label>
            <p className="text-slate-400 text-sm mb-4">Who is creating this file?</p>
            <div className="grid grid-cols-2 gap-4 max-w-xs">
              {(["Public", "Employee"] as CreationMethod[]).map(method => (
                <Button
                  key={method}
                  onClick={() => setSelectedCreationMethod(method)}
                  className={`h-14 text-base font-semibold transition-all ${
                    selectedCreationMethod === method
                      ? "bg-blue-600 hover:bg-blue-700 text-white ring-2 ring-blue-400"
                      : "bg-slate-700 hover:bg-slate-600 text-slate-200 border border-slate-600"
                  }`}
                >
                  {method}
                </Button>
              ))}
            </div>
          </section>

          {/* ====== STEP 2: FILE TYPE ====== */}
          <section className={`bg-slate-800 rounded-xl border border-slate-700 p-6 shadow-xl transition-opacity ${!selectedCreationMethod ? "opacity-40 pointer-events-none" : ""}`}>
            <Label className="text-base font-semibold text-slate-100 mb-1 block">Step 2: File Type</Label>
            <p className="text-slate-400 text-sm mb-4">Select the category of file to create.</p>
            <div className="grid grid-cols-4 gap-3">
              {(["Permit", "LDR", "Pre Consultation", "General Inquiry"] as FileType[]).map(type => (
                <Button
                  key={type}
                  onClick={() => {
                    setSelectedFileType(type)
                    setSelectedPermitType(null)
                    setSelectedLDRType(null)
                    setSelectedPermitStatus(null)
                    setSelectedLDRStatus(null)
                    setContacts({ rpoRelation: null, tenantRelation: null, authAgentRelation: null }) //New as of 6/17/24
                  }}
                  className={`h-14 text-sm font-semibold transition-all ${
                    selectedFileType === type
                      ? "bg-blue-600 hover:bg-blue-700 text-white ring-2 ring-blue-400"
                      : "bg-blue-500 hover:bg-blue-600 text-white"
                  }`}
                >
                  {type}
                </Button>
              ))}
            </div>
          </section>

          {/* ====== STEP 3: DETAILS ====== */}
          {selectedFileType && selectedCreationMethod && (
            <section className="bg-slate-800 rounded-xl border border-slate-700 p-6 shadow-xl">
              <Label className="text-base font-semibold text-slate-100 mb-4 block">Step 3: Details</Label>
              <div className="grid grid-cols-2 gap-8">

                {/* LEFT: Type & Status */}
                <div className="space-y-5">
                  {selectedFileType === "Permit" && (
                    <div>
                      <Label className="text-sm font-semibold text-slate-300 mb-2 block">Permit Type</Label>
                      <div className="grid grid-cols-2 gap-2">
                        {permitTypes.map(type => (

                          //NEW AS OF 6/17/24: Reset step 4 contact choices whenever user changes permit type
                          <Button key={type} onClick={() => {
                            setSelectedPermitType(type)
                            setContacts({rpoRelation: null, tenantRelation: null, authAgentRelation: null})
                          }}
                            className={`h-12 text-sm font-semibold transition-all ${selectedPermitType === type ? "bg-blue-600 hover:bg-blue-700 text-white ring-2 ring-blue-400" : "bg-blue-500 hover:bg-blue-600 text-white"}`}>
                            {type}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedFileType === "LDR" && (
                    <div>
                      <Label className="text-sm font-semibold text-slate-300 mb-2 block">LDR Type</Label>
                      <div className="space-y-2">
                        {ldrTypes.map(type => (
                          <Button key={type} onClick={() => setSelectedLDRType(type)}
                            className={`w-full h-12 text-sm font-semibold transition-all ${selectedLDRType === type ? "bg-blue-600 hover:bg-blue-700 text-white ring-2 ring-blue-400" : "bg-blue-500 hover:bg-blue-600 text-white"}`}>
                            {type}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedFileType === "Permit" && selectedPermitType && (
                    <div>
                      <Label className="text-sm font-semibold text-slate-300 mb-2 block">Permit Status</Label>
                      <div className="space-y-2 max-h-72 overflow-y-auto custom-scrollbar pr-1">
                        {permitStatuses.map(status => (
                          <Button key={status} onClick={() => setSelectedPermitStatus(status)}
                            className={`w-full h-10 justify-start text-left px-3 text-xs font-medium transition-all ${selectedPermitStatus === status ? "bg-blue-600 hover:bg-blue-700 text-white ring-2 ring-blue-400" : "bg-blue-500 hover:bg-blue-600 text-white"}`}>
                            {status}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedFileType === "LDR" && selectedLDRType && (
                    <div>
                      <Label className="text-sm font-semibold text-slate-300 mb-2 block">LDR Status</Label>
                      <div className="space-y-2 max-h-72 overflow-y-auto custom-scrollbar pr-1">
                        {ldrStatuses.map(status => (
                          <Button key={status} onClick={() => setSelectedLDRStatus(status)}
                            className={`w-full h-10 justify-start text-left px-3 text-xs font-medium transition-all ${selectedLDRStatus === status ? "bg-blue-600 hover:bg-blue-700 text-white ring-2 ring-blue-400" : "bg-blue-500 hover:bg-blue-600 text-white"}`}>
                            {status}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {(selectedFileType === "Pre Consultation" || selectedFileType === "General Inquiry") && (
                    <div className="bg-slate-700/50 rounded-lg p-5 border border-slate-600">
                      <p className="text-slate-300 text-center text-sm">{selectedFileType} selected. Set quantity and add to queue.</p>
                    </div>
                  )}
                </div>

                {/* RIGHT: Quantity + Add Button */}
                <div className="space-y-5">
                  <div>
                    <Label className="text-sm font-semibold text-slate-300 mb-2 block">Quantity</Label>
                    <div className="flex items-center gap-3">
                      <Button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="w-12 h-12 bg-blue-600 hover:bg-blue-700 text-white">
                        <Minus className="w-4 h-4" />
                      </Button>
                      <div className="flex-1 bg-slate-700 rounded-lg border border-slate-600 h-16 flex items-center justify-center">
                        <span className="text-3xl font-bold text-white">{quantity}</span>
                      </div>
                      <Button onClick={() => setQuantity(quantity + 1)} className="w-12 h-12 bg-blue-600 hover:bg-blue-700 text-white">
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <Button onClick={addToQueue} disabled={!canAddToQueue()}
                    className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white text-base font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-all">
                    Add to Queue
                  </Button>
                </div>
              </div>
            </section>
          )}

          {/* ======================================================================
            STEP 4: CONTACTS

            Only shown when a Permit sub-type is selected.
            Standard (BLU/Sign/Entrance) → 3 choices
            Encroachment → 2 choices (no RPO)
            LDR/PC/GI → TODO placeholder

            disabled on "Different Person" options uses contactStatus — since
            .env is pre-configured these will all be true (unlocked).
          ====================================================================== */}
          {selectedFileType === "Permit" && selectedPermitType && (
            <section className="bg-slate-800 rounded-xl border border-slate-700 p-6 shadow-xl">
              <Label className="text-base font-semibold text-slate-100 mb-1 block">Step 4: Contacts</Label>
              <p className="text-slate-400 text-sm mb-5">Define the contact relationships for this file.</p>

              {/* ---- STANDARD: BLU, Sign, Entrance ---- */}
              {isStandardPermit && (
                <div className="space-y-6">

                  <div className="bg-slate-700/40 rounded-lg p-4 border border-slate-600">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Contacts on this file type</p>
                    <p className="text-slate-300 text-sm">Applicant Contact · RPO · Tenant · Authorized Agent</p>
                  </div>

                  {/* Choice 1: RPO */}
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Label className="text-sm font-semibold text-slate-300">Choice 1 — RPO Relationship</Label>
                      {!contactStatus.rpo && (
                        <span className="flex items-center gap-1 text-xs bg-amber-900/60 text-amber-300 px-2 py-0.5 rounded-full border border-amber-700">
                          <Lock className="w-3 h-3" />
                          Locked — RPO not configured
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {/*
                        Both buttons use effectiveRpoRelation for `selected`, not
                        contacts.rpoRelation directly. When hasRPOContact is false,
                        effectiveRpoRelation is forced to "RPO = Applicant Contact"
                        so that button always shows as selected even without a click.
                      */}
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
                    </div>
                  </div>

                  {/* Choice 2: Tenant (Standard) */}
                  <div>
                    <Label className="text-sm font-semibold text-slate-300 mb-3 block">Choice 2 — Tenant Relationship</Label>
                    <div className="grid grid-cols-2 gap-3">
                      {/* "Tenant = RPO" reuses whatever RPO resolved to — no separate .env slot needed, never disabled */}
                      <ChoiceButton
                        label="The Tenant is the same person as the RPO"
                        selected={contacts.tenantRelation === "Tenant = RPO"}
                        onClick={() => setContacts(prev => ({ ...prev, tenantRelation: "Tenant = RPO" }))}
                      />
                      {/* "Different Person" needs TENANT_* in .env */}
                      <ChoiceButton
                        label="The Tenant is a different person from the RPO"
                        selected={contacts.tenantRelation === "Tenant = Different Person"}
                        disabled={!contactStatus.tenant}
                        onClick={() => setContacts(prev => ({ ...prev, tenantRelation: "Tenant = Different Person" }))}
                      />
                    </div>
                  </div>

                  {/* Choice 3: Auth Agent */}
                  <div>
                    <Label className="text-sm font-semibold text-slate-300 mb-3 block">Choice 3 — Authorized Agent</Label>
                    <div className="grid grid-cols-2 gap-3">
                      {/* "None" never needs a separate contact — never disabled */}
                      <ChoiceButton
                        label="There is no Authorized Agent on this file"
                        selected={contacts.authAgentRelation === "Auth. Agent = None"}
                        onClick={() => setContacts(prev => ({ ...prev, authAgentRelation: "Auth. Agent = None" }))}
                      />
                      <ChoiceButton
                        label="There is an Authorized Agent who is a different person"
                        selected={contacts.authAgentRelation === "Auth. Agent = Different Person"}
                        disabled={!contactStatus.agent}
                        onClick={() => setContacts(prev => ({ ...prev, authAgentRelation: "Auth. Agent = Different Person" }))}
                      />
                    </div>
                  </div>

                </div>
              )}

              {/* ---- ENCROACHMENT: Encroachment Sign, Util, Other ---- */}
              {isEncroachmentPermit && (
                <div className="space-y-6">

                  <div className="bg-slate-700/40 rounded-lg p-4 border border-slate-600">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Contacts on this file type</p>
                    <p className="text-slate-300 text-sm">Applicant Contact · Tenant · Authorized Agent</p>
                  </div>

                  {/* Choice 1: Tenant (Encroachment — no RPO) */}
                  <div>
                    <Label className="text-sm font-semibold text-slate-300 mb-3 block">Choice 1 — Tenant Relationship</Label>
                    <div className="grid grid-cols-2 gap-3">
                      <ChoiceButton
                        label="The Tenant is the same person as the Applicant Contact"
                        selected={contacts.tenantRelation === "Tenant = Applicant Contact"}
                        onClick={() => setContacts(prev => ({ ...prev, tenantRelation: "Tenant = Applicant Contact" }))}
                      />
                      <ChoiceButton
                        label="The Tenant is a different person from the Applicant Contact"
                        selected={contacts.tenantRelation === "Tenant = Different Person"}
                        disabled={!contactStatus.tenant}
                        onClick={() => setContacts(prev => ({ ...prev, tenantRelation: "Tenant = Different Person" }))}
                      />
                    </div>
                  </div>

                  {/* Choice 2: Auth Agent */}
                  <div>
                    <Label className="text-sm font-semibold text-slate-300 mb-3 block">Choice 2 — Authorized Agent</Label>
                    <div className="grid grid-cols-2 gap-3">
                      <ChoiceButton
                        label="There is no Authorized Agent on this file"
                        selected={contacts.authAgentRelation === "Auth. Agent = None"}
                        onClick={() => setContacts(prev => ({ ...prev, authAgentRelation: "Auth. Agent = None" }))}
                      />
                      <ChoiceButton
                        label="There is an Authorized Agent who is a different person"
                        selected={contacts.authAgentRelation === "Auth. Agent = Different Person"}
                        disabled={!contactStatus.agent}
                        onClick={() => setContacts(prev => ({ ...prev, authAgentRelation: "Auth. Agent = Different Person" }))}
                      />
                    </div>
                  </div>

                </div>
              )}

              {/* TODO: Add contact layouts for LDR, Pre Consultation, General Inquiry */}
              {!isStandardPermit && !isEncroachmentPermit && (
                <div className="bg-slate-700/30 rounded-lg p-8 text-center border-2 border-dashed border-slate-600">
                  <p className="text-slate-400 text-sm font-semibold">No contact options for this file type yet.</p>
                  <p className="text-slate-500 text-xs mt-1">TODO: Define contact fields for LDR, Pre Consultation, and General Inquiry.</p>
                </div>
              )}

            </section>
          )}

          {/* ====== QUEUE SECTION ====== */}
          <section className="bg-slate-800 rounded-xl border border-slate-700 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-xl font-bold text-slate-100">Processing Queue</h3>
                <p className="text-slate-400 text-sm mt-0.5">{getTotalFiles()} file{getTotalFiles() !== 1 ? 's' : ''} in queue</p>
              </div>
              {queue.length > 0 && (
                <Button onClick={handleSubmit} disabled={isLoading}
                  className="h-12 px-6 bg-blue-600 hover:bg-blue-700 text-white text-base font-bold transition-all">
                  {isLoading ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Processing...</>
                  ) : (
                    `Process ${getTotalFiles()} File${getTotalFiles() !== 1 ? 's' : ''}`
                  )}
                </Button>
              )}
            </div>

            {queue.length === 0 ? (
              <div className="bg-slate-700/30 rounded-lg p-12 text-center border-2 border-dashed border-slate-600">
                <FileText className="w-12 h-12 text-slate-500 mx-auto mb-3" />
                <p className="text-slate-300 text-lg font-semibold">No files in queue</p>
                <p className="text-slate-400 mt-1 text-sm">Select file type and options above to add files</p>
              </div>
            ) : (
              <div className="space-y-2">
                {queue.map(item => (
                  <div key={item.id}
                    className="bg-slate-700 rounded-lg border border-slate-600 p-4 flex items-center justify-between hover:bg-slate-600 transition-all">
                    <div className="flex items-center gap-4 flex-1">
                      <div className="w-12 h-12 rounded-lg bg-blue-600 flex items-center justify-center">
                        <span className="text-xl font-bold text-white">{item.quantity}</span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className={`text-xs px-2 py-0.5 rounded font-semibold ${item.creationMethod === "Public" ? "bg-green-700 text-green-100" : "bg-purple-700 text-purple-100"}`}>
                            {item.creationMethod}
                          </span>
                          <span className="font-bold text-white">{item.fileType}</span>
                          {item.subType && (
                            <span className="text-xs px-2 py-0.5 rounded bg-blue-600 text-white font-medium">{item.subType}</span>
                          )}
                        </div>
                        {item.status && item.status !== "No Status" && (
                          <div className="text-xs text-slate-400">Status: <span className="text-white">{item.status}</span></div>
                        )}
                      </div>
                    </div>
                    <Button onClick={() => removeFromQueue(item.id)} className="bg-red-600 hover:bg-red-700 text-white h-9 w-9 p-0">
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* ====== RIGHT PANEL: Terminal ====== */}
      {/* Fixed width panel, full height, dark terminal aesthetic                                          ISSUE WITH VIEWPORT HERE!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!*/}
      <div className="w-full md:w-1/3 lg:w-[480px] flex-none flex flex-col bg-slate-950 border-l border-slate-700"> 

        {/* Terminal header bar */}
        <div className="flex-none flex items-center gap-3 px-5 py-4 bg-slate-900 border-b border-slate-700">
          <Terminal className="w-4 h-4 text-green-400" />
          <span className="text-sm font-mono font-semibold text-green-400">System Output</span>
          {/* Three macOS-style dots for aesthetic */}
          <div className="ml-auto flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500/60" />
            <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
            <div className="w-3 h-3 rounded-full bg-green-500/60" />
          </div>
        </div>

        {/* Terminal output — scrollable, newest lines at bottom */}
        <div className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed custom-scrollbar"
          // This ref trick auto-scrolls to bottom when new lines are added
          ref={(el) => { if (el) el.scrollTop = el.scrollHeight }}>
          {terminalLines.map((line, i) => {
            // Color-code lines based on prefix for readability
            let color = "text-slate-300"
            if (line.includes("[ERROR]")) color = "text-red-400"
            else if (line.includes("[OK]")) color = "text-green-400"
            else if (line.includes("[BACKEND]")) color = "text-cyan-400"
            else if (line.includes("[SYSTEM]")) color = "text-yellow-400"
            else if (line.includes("[INFO]")) color = "text-blue-400"

            return (
              <div key={i} className={`${color} mb-0.5 whitespace-pre-wrap break-all`}>
                {line}
              </div>
            )
          })}
        </div>

        {/* Terminal footer — shows connection status */}
        <div className="flex-none px-4 py-2 bg-slate-900 border-t border-slate-700 flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isLoading ? "bg-yellow-400 animate-pulse" : "bg-green-500"}`} />
          <span className="text-xs font-mono text-slate-400">
            {isLoading ? "Processing — SSE stream open..." : "Idle"}
          </span>
        </div>
      </div>

      {/* ====== CUSTOM SCROLLBAR STYLES ====== */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(51,65,85,0.3); border-radius: 3px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(59,130,246,0.5); border-radius: 3px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(59,130,246,0.7); }
      `}</style>

      {/* Contact Modal NEW AS OF 16/03/26*/}
      <ContactModal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        onSaveSuccess={async () => {
<<<<<<< Updated upstream
          // Reload contact status after saving
=======
          // When the user saves a contact in the modal, re-fetch status so
          // Step 4 buttons immediately unlock without a page refresh
>>>>>>> Stashed changes
          try {
            const response = await fetch("/api/contact-status")
            if (response.ok) {
              const status = await response.json()
              setContactStatus(status)
            }
          } catch (err) {
            console.error("Error reloading contact status:", err)
          }
        }}
      />
      </div>
      )}
    </>
  )
}

export default App