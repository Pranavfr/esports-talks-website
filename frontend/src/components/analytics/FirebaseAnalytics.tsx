'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { getApp, getApps, initializeApp } from 'firebase/app'
import {
  type Analytics,
  getAnalytics,
  isSupported,
  logEvent,
} from 'firebase/analytics'

const firebaseConfig = {
  apiKey: 'AIzaSyBGuJdvTM34k4mDC-4pO-BDqqCYLAov0Io',
  authDomain: 'esportstalks-c6b53.firebaseapp.com',
  projectId: 'esportstalks-c6b53',
  storageBucket: 'esportstalks-c6b53.firebasestorage.app',
  messagingSenderId: '432876988404',
  appId: '1:432876988404:web:bfbd3057c70a4b6fd33ba1',
  measurementId: 'G-KJZ6NW9SYJ',
}

/**
 * Initializes Firebase Analytics once in the browser and logs App Router
 * client-side page transitions without requiring a Suspense boundary.
 */
export function FirebaseAnalytics() {
  const pathname = usePathname()
  const analyticsRef = useRef<Analytics | null>(null)
  const lastTrackedPathRef = useRef<string | null>(null)

  useEffect(() => {
    let active = true

    async function init() {
      try {
        if (!(await isSupported()) || !active) return
        const app = getApps().length ? getApp() : initializeApp(firebaseConfig)
        const analytics = getAnalytics(app)
        if (!active) return
        analyticsRef.current = analytics
        // getAnalytics triggers the initial page_view on load; record it to prevent duplicates.
        lastTrackedPathRef.current = `${window.location.pathname}${window.location.search}`
      } catch {
        // Ignore analytics initialization errors (e.g., blocked third-party scripts).
      }
    }

    init()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const analytics = analyticsRef.current
    if (!analytics) return

    const currentPath = `${pathname}${window.location.search}`
    if (lastTrackedPathRef.current === currentPath) return

    lastTrackedPathRef.current = currentPath
    logEvent(analytics, 'page_view', {
      page_path: currentPath,
      page_location: window.location.href,
      page_title: document.title,
    })
  }, [pathname])

  return null
}
