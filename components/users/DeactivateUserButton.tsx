"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { UserX } from "lucide-react"
import { UsersService } from "@/lib/api/users"

interface DeactivateUserButtonProps {
  userId: number
  userName: string
  onDeactivated?: () => void
  onApiError?: (error: Error) => void
  disabled?: boolean
}

export default function DeactivateUserButton({ userId, userName, onDeactivated, onApiError, disabled = false }: DeactivateUserButtonProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleDeactivate = async () => {
    setIsLoading(true)
    try {
      await UsersService.deactivateUserApiCall(userId)
      setIsOpen(false)
      if (onDeactivated) {
        onDeactivated()
      }
    } catch (error: any) {
      console.error("Error desactivando usuario:", error)
      if (onApiError) {
        onApiError(error)
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(true)}
        className="bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100 hover:text-yellow-800 transition-colors duration-150 dark:bg-transparent dark:text-yellow-300 dark:hover:bg-yellow-600/10 dark:hover:text-yellow-200"
        disabled={disabled}
        title={disabled ? "No puedes desactivar tu propia cuenta" : "Desactivar usuario"}
      >
        <UserX className="h-4 w-4" />
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Desactivar usuario</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas desactivar a <strong>{userName}</strong>? El usuario no podrá acceder al sistema hasta que sea reactivado.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setIsOpen(false)} disabled={isLoading}>
                Cancelar
              </Button>
              <Button
                variant="default"
                onClick={handleDeactivate}
                disabled={isLoading}
                className="bg-yellow-500 text-white hover:bg-yellow-600 transition-colors duration-150"
              >
                {isLoading ? "Desactivando..." : "Desactivar"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
