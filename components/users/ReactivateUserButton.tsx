"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { UserCheck } from "lucide-react"
import { UsersService } from "@/lib/api/users"

interface ReactivateUserButtonProps {
  userId: number
  userName: string
  onReactivated?: () => void
  onApiError?: (error: Error) => void
}

export default function ReactivateUserButton({ userId, userName, onReactivated, onApiError }: ReactivateUserButtonProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleReactivate = async () => {
    setIsLoading(true)
    try {
      await UsersService.reactivateUserApiCall(userId)
      setIsOpen(false)
      if (onReactivated) {
        onReactivated()
      }
    } catch (error: any) {
      console.error("Error reactivando usuario:", error)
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
        className="bg-green-50 text-green-700 border-green-200 hover:bg-green-100 hover:text-green-800 transition-colors duration-150 dark:bg-transparent dark:text-green-300 dark:hover:bg-green-600/10 dark:hover:text-green-200"
        title="Reactivar usuario"
      >
        <UserCheck className="h-4 w-4" />
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reactivar usuario</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas reactivar a <strong>{userName}</strong>? El usuario podrá volver a acceder al sistema.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setIsOpen(false)} disabled={isLoading}>
                Cancelar
              </Button>
              <Button
                variant="default"
                onClick={handleReactivate}
                disabled={isLoading}
                className="bg-green-500 text-white hover:bg-green-600 transition-colors duration-150"
              >
                {isLoading ? "Reactivando..." : "Reactivar"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
