import './App.css'

import { Button } from "@/components/ui/button"
 import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

function App() {
  return (
    <DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button variant="outline">Please Choose a File Type</Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent>
    <DropdownMenuGroup>
      <DropdownMenuLabel>Permit</DropdownMenuLabel>
      <DropdownMenuItem>LDR</DropdownMenuItem>
      <DropdownMenuItem>Pre Consultation</DropdownMenuItem>
      <DropdownMenuItem>General Inquiry</DropdownMenuItem>
    </DropdownMenuGroup>
  </DropdownMenuContent>
</DropdownMenu>
  )
}
 
export default App
