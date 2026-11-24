import { useEffect, useRef, useState } from 'react'

export default function useAdminPolling(refresh, interval = 30000) {
  const refreshRef = useRef(refresh)
  const [lastUpdated, setLastUpdated] = useState(() => new Date())

  useEffect(() => {
    refreshRef.current = refresh
  }, [refresh])

  useEffect(() => {
    const timer = window.setInterval(async () => {
      try {
        await refreshRef.current()
        setLastUpdated(new Date())
      } catch {
        // Keep the last successful update time visible if a refresh fails.
      }
    }, interval)
    return () => window.clearInterval(timer)
  }, [interval])

  return lastUpdated
}
