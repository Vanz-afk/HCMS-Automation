// CSS styles for this component
import './App.css'
// React hooks: useState allows us to manage component state (data that can change)
import { useState } from "react"
// Import custom UI components we built
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
// Import icons from lucide-react library (visual icons for UI)
import { FileText, Download, Loader2, Plus, Minus, Trash2 } from "lucide-react"

// ============================================================================
// TYPE DEFINITIONS (TypeScript Syntax Explanation)
// ============================================================================
// In TypeScript, "type" creates a custom data type. The "|" symbol means "OR"
// These types restrict values to ONLY the listed options (prevents typos/errors)

// Permit types - the different kinds of permits available
type PermitType = "BLU" | "Encroachment" | "Utility" | "Sign" | "Other" | "Entrance"
// Land Development Review types
type LDRType = "Site Specific" | "Non-Site Specific"
// Top-level file categories
type FileType = "Permit" | "LDR" | "Pre Consultation" | "General Inquiry"

// Status types for permits - all possible statuses a permit can have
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

// Status types for LDR - all possible statuses an LDR can have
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

// ============================================================================
// INTERFACE DEFINITIONS (TypeScript Objects with Type Safety)
// ============================================================================
// An "interface" is like a blueprint for an object - it defines what properties
// an object MUST have and what types those properties should be
// The "?" symbol means the property is optional (doesn't have to exist)

// QueueItem: represents a single item waiting to be processed
interface QueueItem {
  id: string                                        // Unique identifier
  fileType: FileType                               // What type of file it is
  subType?: PermitType | LDRType                  // Sub-category (optional)
  status?: PermitStatus | LDRStatus | "No Status" // Current status (optional)
  quantity: number                                 // How many of this item
  timestamp: string                                // When it was added
}

// PermitRecord: represents a permit that has been processed/saved
interface PermitRecord {
  id: string           // Unique identifier
  type: FileType       // What type of file it is
  content: string      // Details about the permit
  timestamp: string    // When it was processed
}

// ============================================================================
// MAIN APP COMPONENT
// ============================================================================
// This is the main React component that renders the entire permit management app
function App() {

  // ============================================================================
  // STATE VARIABLES (Data that can change and trigger re-renders)
  // ============================================================================
  // useState is a React hook that creates a state variable and a function to update it
  // Syntax: const [variableName, setVariableName] = useState<TYPE>(initialValue)
  // When state changes, React automatically re-renders the component
  
  // Track which file type user selected (Permit, LDR, etc.)
  const [selectedFileType, setSelectedFileType] = useState<FileType | null>(null)
  // Track which permit type user selected (BLU, Encroachment, etc.)
  const [selectedPermitType, setSelectedPermitType] = useState<PermitType | null>(null)
  // Track which LDR type user selected (Site Specific, etc.)
  const [selectedLDRType, setSelectedLDRType] = useState<LDRType | null>(null)
  // Track which permit status user selected
  const [selectedPermitStatus, setSelectedPermitStatus] = useState<PermitStatus | null>(null)
  // Track which LDR status user selected
  const [selectedLDRStatus, setSelectedLDRStatus] = useState<LDRStatus | null>(null)
  // Track how many files user wants to process
  const [quantity, setQuantity] = useState(1)
  // Array of items waiting to be processed
  const [queue, setQueue] = useState<QueueItem[]>([])
  // Boolean flag: true when processing is happening, false when done
  const [isLoading, setIsLoading] = useState(false)
  // Array of permits that have been processed
  const [permits, setPermits] = useState<PermitRecord[]>([])

  // ============================================================================
  // CONSTANT DATA ARRAYS (Options displayed to user)
  // ============================================================================
  // These arrays hold the options that appear in dropdown buttons
  // They're typed so TypeScript knows they only contain valid PermitType values
  
  // Available permit type options
  const permitTypes: PermitType[] = ["BLU", "Encroachment", "Utility", "Sign", "Other", "Entrance"]
  // Available LDR type options
  const ldrTypes: LDRType[] = ["Site Specific", "Non-Site Specific"]
  
  // All possible permit statuses - displayed when user selects a permit type
  const permitStatuses: PermitStatus[] = [
    "No Status",
    "Permit Application On Hold",
    "Permit Approved (Pending Payment)",
    "No Permit Required",
    "Permit Canceled",
    "Post permit issuance",
    "Pending payment",
    "Permit Expired",
    "Permit Issued",
    "PSC CMO",
    "Approval menu from manager",
    "Permit application declined",
    "Permit application withdrawn by client",
    "Permit replacement",
    "Permit version update"
  ]

  // All possible LDR statuses - displayed when user selects an LDR type
  const ldrStatuses: LDRStatus[] = [
    "No Status",
    "LDR Review processes",
    "Initial review complete",
    "Initial review complete / final comments",
    "Interim correspondence",
    "No LDR required",
    "Withdraw",
    "Final correspondence",
    "Clarification"
  ]

  // ============================================================================
  // HELPER FUNCTIONS (Utility functions used throughout the component)
  // ============================================================================

  // DEPRECATED: This function checks if user selected Permit or LDR
  // (Can be removed - not currently used)
  const showSubTypeSelection = () => {
    return selectedFileType === "Permit" || selectedFileType === "LDR"
  }

  // DEPRECATED: This function checks if status selection should be shown
  // (Can be removed - not currently used)
  const showStatusSelection = () => {
    if (!selectedFileType) return false
    if (selectedFileType === "Permit" && !selectedPermitType) return false
    if (selectedFileType === "LDR" && !selectedLDRType) return false
    return true
  }

  // ============================================================================
  // VALIDATION FUNCTION
  // ============================================================================
  // This function checks if user has selected enough options to add to queue
  // Returns true/false which determines if the "Add to Queue" button is enabled
  const canAddToQueue = () => {
    // If no file type selected, can't add
    if (!selectedFileType) return false
    // For Permits: need both permit type AND status selected
    if (selectedFileType === "Permit" && (!selectedPermitType || !selectedPermitStatus)) return false
    // For LDR: need both LDR type AND status selected
    if (selectedFileType === "LDR" && (!selectedLDRType || !selectedLDRStatus)) return false
    // For other types (Pre Consultation, General Inquiry): just need quantity > 0
    if ((selectedFileType === "Pre Consultation" || selectedFileType === "General Inquiry") && !selectedPermitStatus && !selectedLDRStatus) {
      return quantity > 0
    }
    // If all validation passed, return true
    return true
  }

  // ============================================================================
  // ACTION FUNCTION: Add item to queue
  // ============================================================================
  // This function creates a new QueueItem and adds it to the queue state
  const addToQueue = () => {
    // Don't proceed if validation fails
    if (!canAddToQueue()) return

    // Create a new queue item object with all the data
    // The "!" symbol in TypeScript means "I know this is not null, trust me bro dw"
    const newItem: QueueItem = {
      id: `${selectedFileType}-${Date.now()}`,  // Create unique ID using timestamp
      fileType: selectedFileType!,               // The file type user selected
      // Use ternary operators (? :) to pick correct subtype based on fileType
      subType: selectedFileType === "Permit" ? selectedPermitType! : selectedFileType === "LDR" ? selectedLDRType! : undefined,
      // Similarly, pick correct status based on fileType
      status: selectedFileType === "Permit" ? selectedPermitStatus! : selectedFileType === "LDR" ? selectedLDRStatus! : "No Status",
      quantity,                             // How many files
      timestamp: new Date().toLocaleString() // Current date/time as text
    }

    // Add new item to queue: ...prev means "keep all previous items, then add new one"
    setQueue(prev => [...prev, newItem])
    
    // Reset all selections so form is cleared
    setSelectedFileType(null)
    setSelectedPermitType(null)
    setSelectedLDRType(null)
    setSelectedPermitStatus(null)
    setSelectedLDRStatus(null)
    setQuantity(1)
  }

  // ============================================================================
  // ACTION FUNCTION: Remove item from queue
  // ============================================================================
  // This function removes an item from the queue by its ID
  // filter() keeps only items where the id doesn't match the one to remove
  const removeFromQueue = (id: string) => {
    setQueue(prev => prev.filter(item => item.id !== id))
  }

  // ============================================================================
  // ACTION FUNCTION: Submit/Process queue
  // ============================================================================
  // This function "processes" all items in the queue and moves them to history
  // Takes the contents of the queue, packages it up in a JSON file file format and sends it to Hardik's backend
 
 async function sendJsonAndRecieveDataArray(jsonString: string) {
      
  const blob = new Blob([jsonString], { type: 'application/json' });
  const formData = new FormData();
  formData.append('file', blob, 'data.json');

      //Sent the JSON file to the backend and wait for response
      //THIS FILE PATH IS SUBJECT TO CHANGE
      try{
        const response = await fetch('../../backend',{
          method: 'POST',
          body: formData,
        });

        //Ensure 200 status code
        if (!response.ok) throw new Error('Failed to upload');

        //Parse response JSON to get array of file numbers
        const data: { fileNumbers: string[] } = await response.json();
        return data.fileNumbers;
   
      } catch(err){
        console.error('Error', err)
        return null;
      }
    }

  const handleSubmit = () => {
    // Don't process if queue is empty
    if (queue.length === 0) return
    
    // Show loading indicator
    setIsLoading(true)
    
    // Use setTimeout to simulate processing delay (2000ms = 2 seconds)
    setTimeout(() => {
      

    //Send data to JSON format for backend processing
    const dataStr = JSON.stringify(queue, null, 2)

    //Display to the user that the site is "loading" (really it's just the backend running the tests)
    setIsLoading(true)

    //Actually send data to backend and recieve array of file numbers
    sendJsonAndRecieveDataArray(dataStr);


    console.log("JSON Data to send to backend:", dataStr)
    
     
      //TO DO DISPLAY LOADING WHEEL ON SCREEN
      //npx shadcn@latest add progress
      
     
      // Clear the queue
      setQueue([])
      // Hide loading indicator
      setIsLoading(false)

      //TO DO DOWNLOAD FILE NUMBERS TO USER"S COMPUTER

    }, 2000)
  }

  // ============================================================================
  // ACTION FUNCTION: Download permits as JSON file
  // ============================================================================
  // This function converts permit data to JSON and downloads it as a file
  const handleDownload = () => {
    // Convert JavaScript object to JSON string (null, 2 = nicely formatted with 2-space indent)
    const dataStr = JSON.stringify(permits, null, 2)
    // Create a Blob (binary data) from the string
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    // Create a temporary URL that points to the blob
    const url = URL.createObjectURL(dataBlob)
    // Create a fake link element
    const link = document.createElement('a')
    // Set the link to point to our blob
    link.href = url
    // Set the filename for when user downloads
    link.download = 'permits-data.json'
    // Simulate clicking the link (triggers download)
    link.click()
    // Clean up the temporary URL to free up memory
    URL.revokeObjectURL(url)
  }

  // ============================================================================
  // CALCULATION FUNCTION: Get total files in queue
  // ============================================================================
  // This function adds up all quantities in the queue
  // reduce() is like a loop that accumulates a single value
  // (sum = accumulator, item = current item being processed)
  const getTotalFiles = () => {
    return queue.reduce((sum, item) => sum + item.quantity, 0)
  }

  // ============================================================================
  // RETURN / RENDER (JSX - The HTML/UI that users see)
  // ============================================================================
  // JSX looks like HTML but it's actually JavaScript! The curly braces {} 
  // let us inject JavaScript values into HTML. className is used instead of class.
  return (
    // Main container: full height, dark background, flexbox layout
    <div className="min-h-screen w-full flex flex-col bg-slate-900">
      {/* ====== HEADER SECTION ====== */}
      <header className="flex-none bg-slate-800 border-b border-slate-700 shadow-xl">
        <div className="w-full px-8 py-6">
          <div className="flex items-center gap-4">
            {/* Icon box */}
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg">
              {/* FileText is an icon from lucide-react library */}
              <FileText className="w-7 h-7 text-slate-100" />
            </div>
            {/* Title section */}
            <div>
              <h1 className="text-3xl font-bold text-slate-100">Permit Management System</h1>
              <p className="text-slate-400">Streamline your permit workflow</p>
            </div>
          </div>
        </div>
      </header>

      {/* ====== MAIN CONTENT SECTION ====== */}
      <main className="flex-1 w-full px-8 py-8 overflow-y-auto">
        <div className="w-full space-y-8">
          {/* ====== FILE TYPE SELECTION SECTION ====== */}
          <section className="bg-slate-800 rounded-xl border border-slate-700 p-8 shadow-xl">
            {/* File Type Selection */}
            <div className="mb-8">
              <Label className="text-lg font-semibold text-slate-100 mb-4 block">Select File Type</Label>
              {/* Create 4 buttons (one for each file type) */}
              {/* as FileType[] tells TypeScript to treat this array as FileType type */}
              <div className="grid grid-cols-4 gap-4">
                {(["Permit", "LDR", "Pre Consultation", "General Inquiry"] as FileType[]).map(type => (
                  <Button
                    key={type}
                    onClick={() => {
                      // Update selected file type and reset everything else
                      setSelectedFileType(type)
                      setSelectedPermitType(null)
                      setSelectedLDRType(null)
                      setSelectedPermitStatus(null)
                      setSelectedLDRStatus(null)
                    }}
                    // Conditional styling: if this button is selected, show blue, oStherwise gray
                    className={`h-16 text-lg font-semibold transition-all ${
                      selectedFileType === type
                        ? "bg-blue-600 hover:bg-blue-700 text-white"
                        : "bg-blue-500 hover:bg-blue-600 text-white"
                    }`}
                  >
                    {type}
                  </Button>
                ))}
              </div>
            </div>

            {/* ====== DYNAMIC FIELDS (shows different options based on file type) ====== */}
            {/* && means "only render this if selectedFileType is truthy (not null)" */}
            {selectedFileType && (
              <div className="grid grid-cols-2 gap-8">
                {/* ====== LEFT COLUMN: Permit/LDR Type & Status Selection ====== */}
                <div className="space-y-6">
                  {/* PERMIT TYPE BUTTONS - Only shown if user selected "Permit" */}
                  {selectedFileType === "Permit" && (
                    <div>
                      <Label className="text-lg font-semibold text-slate-100 mb-4 block">Permit Type</Label>
                      {/* Create button for each permit type (6 buttons total) */}
                      <div className="grid grid-cols-2 gap-3">
                        {permitTypes.map(type => (
                          <Button
                            key={type}
                            onClick={() => setSelectedPermitType(type)}
                            className={`h-14 text-base font-semibold transition-all ${
                              selectedPermitType === type
                                ? "bg-blue-600 hover:bg-blue-700 text-white"
                                : "bg-blue-500 hover:bg-blue-600 text-white"
                            }`}
                          >
                            {type}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* LDR TYPE BUTTONS - Only shown if user selected "LDR" */}
                  {selectedFileType === "LDR" && (
                    <div>
                      <Label className="text-lg font-semibold text-slate-100 mb-4 block">LDR Type</Label>
                      {/* Create button for each LDR type (2 buttons total) */}
                      <div className="space-y-3">
                        {ldrTypes.map(type => (
                          <Button
                            key={type}
                            onClick={() => setSelectedLDRType(type)}
                            className={`w-full h-14 text-base font-semibold transition-all ${
                              selectedLDRType === type
                                ? "bg-blue-600 hover:bg-blue-700 text-white"
                                : "bg-blue-500 hover:bg-blue-600 text-white"
                            }`}
                          >
                            {type}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* PERMIT STATUS BUTTONS - Only shown if user selected "Permit" AND a permit type */}
                  {selectedFileType === "Permit" && selectedPermitType && (
                    <div>
                      <Label className="text-lg font-semibold text-slate-100 mb-4 block">Permit Status</Label>
                      {/* Create button for each permit status - scrollable list */}
                      <div className="space-y-2 max-h-96 overflow-y-auto custom-scrollbar pr-2">
                        {permitStatuses.map(status => (
                          <Button
                            key={status}
                            onClick={() => setSelectedPermitStatus(status)}
                            className={`w-full h-12 justify-start text-left px-4 text-sm font-medium transition-all ${
                              selectedPermitStatus === status
                                ? "bg-blue-600 hover:bg-blue-700 text-white"
                                : "bg-blue-500 hover:bg-blue-600 text-white"
                            }`}
                          >
                            {status}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* LDR STATUS BUTTONS - Only shown if user selected "LDR" AND an LDR type */}
                  {selectedFileType === "LDR" && selectedLDRType && (
                    <div>
                      <Label className="text-lg font-semibold text-slate-100 mb-4 block">LDR Status</Label>
                      {/* Create button for each LDR status - scrollable list */}
                      <div className="space-y-2 max-h-96 overflow-y-auto custom-scrollbar pr-2">
                        {ldrStatuses.map(status => (
                          <Button
                            key={status}
                            onClick={() => setSelectedLDRStatus(status)}
                            className={`w-full h-12 justify-start text-left px-4 text-sm font-medium transition-all ${
                              selectedLDRStatus === status
                                ? "bg-blue-600 hover:bg-blue-700 text-white"
                                : "bg-blue-500 hover:bg-blue-600 text-white"
                            }`}
                          >
                            {status}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* MESSAGE FOR SIMPLE FILE TYPES - Only shown for Pre Consultation or General Inquiry */}
                  {(selectedFileType === "Pre Consultation" || selectedFileType === "General Inquiry") && (
                    <div className="bg-slate-700/50 rounded-lg p-6 border border-slate-600">
                      <p className="text-slate-300 text-center">
                        {/* Inject the selected file type into the message */}
                        {selectedFileType} selected. Set quantity and add to queue.
                      </p>
                    </div>
                  )}
                </div>

                {/* ====== RIGHT COLUMN: Quantity Controls & Add Button ====== */}
                <div className="space-y-6">
                  {/* QUANTITY SECTION */}
                  <div>
                    <Label className="text-lg font-semibold text-slate-100 mb-4 block">Quantity</Label>
                    <div className="flex items-center gap-4">
                      {/* MINUS BUTTON - Decreases quantity (but not below 1) */}
                      <Button
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        className="w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        {/* Minus is an icon from lucide-react */}
                        <Minus className="w-5 h-5" />
                      </Button>
                      {/* QUANTITY DISPLAY BOX - Shows current quantity */}
                      <div className="flex-1 bg-slate-700 rounded-lg border border-slate-600 h-20 flex items-center justify-center">
                        <span className="text-4xl font-bold text-white">{quantity}</span>
                      </div>
                      {/* PLUS BUTTON - Increases quantity */}
                      <Button
                        onClick={() => setQuantity(quantity + 1)}
                        className="w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        {/* Plus is an icon from lucide-react */}
                        <Plus className="w-5 h-5" />
                      </Button>
                    </div>
                  </div>

                  {/* ADD TO QUEUE BUTTON */}
                  <Button
                    onClick={addToQueue}
                    disabled={!canAddToQueue()}
                    className="w-full h-16 bg-blue-600 hover:bg-blue-700 text-white text-lg font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    Add to Queue
                  </Button>
                </div>
              </div>
            )}
          </section>

          {/* ====== PROCESSING QUEUE SECTION ====== */}
          <section className="bg-slate-800 rounded-xl border border-slate-700 p-8 shadow-xl">
            {/* Header with title and submit button */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-2xl font-bold text-slate-100">Processing Queue</h3>
                {/* getTotalFiles() counts all items in queue, shows plural if needed */}
                <p className="text-slate-400 mt-1">
                  {getTotalFiles()} file{getTotalFiles() !== 1 ? 's' : ''} in queue
                </p>
              </div>
              {/* Only show submit button if queue has items */}
              {queue.length > 0 && (
                <Button
                  onClick={handleSubmit}
                  disabled={isLoading}
                  className="h-14 px-8 bg-blue-600 hover:bg-blue-700 text-white text-lg font-bold transition-all"
                >
                  {/* Show loading spinner and text while processing, otherwise show button text */}
                  {isLoading ? (
                    <>
                      {/* Loader2 is a spinning icon from lucide-react */}
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    `Process ${getTotalFiles()} File${getTotalFiles() !== 1 ? 's' : ''}`
                  )}
                </Button>
              )}
            </div>

            {/* Show empty state if no items in queue, otherwise show queue items */}
            {queue.length === 0 ? (
              <div className="bg-slate-700/30 rounded-lg p-16 text-center border-2 border-dashed border-slate-600">
                <FileText className="w-16 h-16 text-slate-500 mx-auto mb-4" />
                <p className="text-slate-300 text-xl font-semibold">No files in queue</p>
                <p className="text-slate-400 mt-2">Select file type and options above to add files</p>
              </div>
            ) : (
              /* QUEUE ITEMS LIST */
              <div className="space-y-3">
                {/* map() creates a div for each item in the queue array */}
                {queue.map(item => (
                  <div
                    key={item.id}
                    className="bg-slate-700 rounded-lg border border-slate-600 p-5 flex items-center justify-between hover:bg-slate-600 transition-all"
                  >
                    {/* LEFT SIDE: Item details */}
                    <div className="flex items-center gap-5 flex-1">
                      {/* Quantity badge */}
                      <div className="w-14 h-14 rounded-lg bg-blue-600 flex items-center justify-center">
                        <span className="text-2xl font-bold text-white">{item.quantity}</span>
                      </div>
                      {/* Item info */}
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <span className="font-bold text-white text-lg">{item.fileType}</span>
                          {/* Only show subtype badge if subtype exists */}
                          {item.subType && (
                            <span className="text-sm px-3 py-1 rounded bg-blue-600 text-white font-medium">
                              {item.subType}
                            </span>
                          )}
                        </div>
                        {/* Only show status if it exists and isn't "No Status" */}
                        {item.status && item.status !== "No Status" && (
                          <div className="text-sm text-slate-400">
                            Status: <span className="text-white">{item.status}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    {/* RIGHT SIDE: Delete button */}
                    <Button
                      onClick={() => removeFromQueue(item.id)}
                      className="bg-red-600 hover:bg-red-700 text-white h-10 w-10 p-0"
                    >
                      {/* Trash2 is a delete icon from lucide-react */}
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* ====== PROCESSING HISTORY SECTION ====== */}
          {/* Only show history section if there are processed permits */}
          {permits.length > 0 && (
            <section className="grid grid-cols-3 gap-8">
              {/* HISTORY LIST (takes up 2 columns) */}
              <div className="col-span-2 bg-slate-800 rounded-xl border border-slate-700 p-8 shadow-xl">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-2xl font-bold text-slate-100">Processing History</h3>
                  {/* Download button to save permits as JSON file */}
                  <Button
                    onClick={handleDownload}
                    className="bg-blue-600 hover:bg-blue-700 text-white h-12 px-6"
                  >
                    {/* Download is an icon from lucide-react */}
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                </div>
                <div className="space-y-3">
                  {/* Show only the first 5 most recent permits */}
                  {permits.slice(0, 5).map(permit => (
                    <div
                      key={permit.id}
                      className="bg-slate-700 rounded-lg border border-slate-600 p-5 hover:bg-slate-600 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-bold text-white text-lg">{permit.type}</div>
                          <div className="text-slate-300 mt-1">{permit.content}</div>
                        </div>
                        <div className="text-sm text-slate-400">{permit.timestamp}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* STATISTICS BOX (takes up 1 column) */}
              <div className="bg-slate-800 rounded-xl border border-slate-700 p-8 shadow-xl">
                <h3 className="text-xl font-bold text-slate-100 mb-6">Statistics</h3>
                <div className="text-center">
                  {/* Big circular badge showing total number of processed permits */}
                  <div className="inline-flex items-center justify-center w-28 h-28 rounded-full bg-blue-600 mb-4">
                    <p className="text-4xl font-bold text-white">{permits.length}</p>
                  </div>
                  <p className="text-slate-400 font-medium">Total Processed</p>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>

      {/* ====== CUSTOM CSS STYLES ====== */}
      {/* This styles the scrollbar for the status lists to match our design */}
      <style>{`
        /* Custom scrollbar styling for the status list containers */
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px; /* Width of scrollbar */
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(51, 65, 85, 0.3); /* Track background color */
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(59, 130, 246, 0.5); /* Scrollbar thumb color (blue) */
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(59, 130, 246, 0.7); /* Scrollbar thumb color on hover (darker blue) */
        }
      `}</style>
    </div>
  )
}

// ============================================================================
// EXPORT STATEMENT
// ============================================================================
// Export the App component so other files can import and use it
// (Usually imported in main.tsx to render the app in the browser)
export default App