"use client"

import React, { createContext, useContext, useRef, useCallback } from 'react'

type DashboardContextType = {
  refetchDashboardData: () => Promise<void>
  registerRefetch: (fn?: (() => Promise<void>) | null) => void
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined)

// Hook para acceder a la función de recarga
export const useDashboardRefresher = () => {
  const context = useContext(DashboardContext)
  if (context === undefined) {
    throw new Error('useDashboardRefresher debe ser usado dentro de DashboardProvider')
  }
  return context
}

// Componente Provider
export const DashboardProvider: React.FC<React.PropsWithChildren<{}>> = ({ children }) => {
  const fnRef = useRef<(() => Promise<void>) | null>(null)

  const refetchDashboardData = useCallback(async () => {
    if (fnRef.current) {
      try {
        await fnRef.current()
      } catch (e) {
        // swallow errors from the registered fetch to avoid breaking callers
        console.error('Error in registered dashboard refetch:', e)
      }
    }
  }, [])

  const registerRefetch = (fn?: (() => Promise<void>) | null) => {
    fnRef.current = fn ?? null
  }

  const contextValue: DashboardContextType = {
    refetchDashboardData,
    registerRefetch,
  }

  return <DashboardContext.Provider value={contextValue}>{children}</DashboardContext.Provider>
}

export default DashboardProvider
