import { useState } from 'react'
import { RouterProvider } from '@tanstack/react-router'
import { MassMealProvider } from './context/MassMealContext'
import { createAppRouter } from './routes'
import './App.css'

export default function App() {
  const [router] = useState(createAppRouter)

  return (
    <MassMealProvider>
      <RouterProvider router={router} />
    </MassMealProvider>
  )
}
