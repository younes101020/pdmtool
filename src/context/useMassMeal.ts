import { useContext } from 'react'
import { MassMealContext } from './MassMealState'

export function useMassMeal() {
  const context = useContext(MassMealContext)
  if (!context) {
    throw new Error('useMassMeal doit être utilisé dans MassMealProvider.')
  }
  return context
}
