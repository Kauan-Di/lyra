import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import type { Food } from './foodApi.ts'
import { FoodSearch } from './FoodSearch.tsx'

type Props = {
  onSelect: (food: Food) => void
  whenEmpty: ReactNode
  backLabel: string
  onBack: () => void
  sharedOnly?: boolean
}

export function FoodPicker({ onSelect, whenEmpty, backLabel, onBack, sharedOnly }: Props) {
  const [query, setQuery] = useState('')

  return (
    <div className="flex flex-col gap-2">
      <FoodSearch query={query} onQueryChange={setQuery} onSelect={onSelect} whenEmpty={whenEmpty} sharedOnly={sharedOnly} />
      <Button type="button" variant="ghost" onClick={onBack}>
        {backLabel}
      </Button>
    </div>
  )
}
